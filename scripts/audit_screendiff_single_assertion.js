const fs = require('fs');
const path = require('path');
const parser = require('@typescript-eslint/parser');

function findScreendiffFiles(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name !== 'node_modules' && !entry.name.endsWith('-snapshots') && !entry.name.startsWith('.')) {
                results = results.concat(findScreendiffFiles(fullPath));
            }
        } else if (entry.name.endsWith('_screendiff_test.ts')) {
            results.push(fullPath);
        }
    }
    return results;
}

function findSnapshotDirs(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        const fullPath = path.join(dir, entry.name);
        if (entry.name.endsWith('-snapshots')) {
            results.push(fullPath);
        } else {
            results = results.concat(findSnapshotDirs(fullPath));
        }
    }
    return results;
}

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function traverse(node, visitor) {
    if (!node || typeof node !== 'object') return;
    visitor(node);
    for (const key in node) {
        if (key === 'parent' || key === 'tokens' || key === 'comments') continue;
        const child = node[key];
        if (Array.isArray(child)) {
            for (const item of child) {
                traverse(item, visitor);
            }
        } else if (child && typeof child === 'object' && child.type) {
            traverse(child, visitor);
        }
    }
}

function matchesPngPatterns(baseName, pngPatterns) {
    if (pngPatterns.exact.has(baseName)) {
        return true;
    }
    return pngPatterns.regexes.some((regex) => regex.test(baseName));
}

function auditScreendiffCode(code, filename = 'test.ts') {
    const ast = parser.parse(code, {
        ecmaVersion: 2022,
        sourceType: 'module',
        loc: true,
        range: true,
    });

    const testCases = [];
    const violations = [];
    const disabledTests = [];
    const waitForTimeoutCalls = [];
    const pngPatterns = {
        exact: new Set(),
        regexes: [],
    };

    traverse(ast, (node) => {
        if (node.type === 'Literal' && typeof node.value === 'string' && node.value.endsWith('.png')) {
            pngPatterns.exact.add(node.value);
        } else if (node.type === 'TemplateLiteral' && node.quasis && node.quasis.length > 0) {
            const rawJoined = node.quasis.map(q => q.value.raw).join('${...}');
            if (rawJoined.endsWith('.png')) {
                const regexSource = `^${node.quasis.map(q => escapeRegExp(q.value.raw)).join('.+')}$`;
                pngPatterns.regexes.push(new RegExp(regexSource));
            }
        }

        if (node.type === 'CallExpression') {
            if (
                node.callee &&
                node.callee.type === 'MemberExpression' &&
                node.callee.property &&
                node.callee.property.name === 'waitForTimeout'
            ) {
                waitForTimeoutCalls.push({
                    file: filename,
                    line: node.loc ? node.loc.start.line : 0,
                });
            }

            let isTestCall = false;
            let modifier = null;
            let testTitle = 'unknown';

            if (node.callee.type === 'Identifier' && node.callee.name === 'test') {
                isTestCall = true;
            } else if (
                node.callee.type === 'MemberExpression' &&
                node.callee.object &&
                node.callee.object.type === 'Identifier' &&
                node.callee.object.name === 'test' &&
                node.callee.property &&
                ['only', 'skip', 'fixme'].includes(node.callee.property.name)
            ) {
                isTestCall = true;
                modifier = node.callee.property.name;
            }

            if (isTestCall && node.arguments && node.arguments.length >= 2) {
                const firstArg = node.arguments[0];
                if (firstArg.type === 'Literal' && typeof firstArg.value === 'string') {
                    testTitle = firstArg.value;
                } else if (firstArg.type === 'TemplateLiteral' && firstArg.quasis && firstArg.quasis.length > 0) {
                    testTitle = firstArg.quasis.map(q => q.value.raw).join('${...}');
                }

                const screenshots = [];
                const testBody = node.arguments[1];

                traverse(testBody, (innerNode) => {
                    if (
                        innerNode.type === 'CallExpression' &&
                        innerNode.callee &&
                        innerNode.callee.type === 'MemberExpression' &&
                        innerNode.callee.property &&
                        innerNode.callee.property.name === 'toHaveScreenshot'
                    ) {
                        const line = innerNode.loc ? innerNode.loc.start.line : 0;
                        let snapshotName = 'auto';
                        if (innerNode.arguments && innerNode.arguments.length > 0) {
                            const arg0 = innerNode.arguments[0];
                            if (arg0.type === 'Literal' && typeof arg0.value === 'string') {
                                snapshotName = arg0.value;
                            } else if (arg0.type === 'TemplateLiteral') {
                                snapshotName = arg0.quasis.map(q => q.value.raw).join('${...}');
                            }
                        }
                        screenshots.push({ line, snapshotName });
                    }
                });

                const testInfo = {
                    file: filename,
                    line: node.loc.start.line,
                    title: testTitle,
                    modifier,
                    screenshotCount: screenshots.length,
                    screenshots,
                };

                testCases.push(testInfo);
                if (screenshots.length > 1) {
                    violations.push(testInfo);
                }
                if (modifier) {
                    disabledTests.push(testInfo);
                }
            }
        }
    });

    return {
        testCases,
        violations,
        disabledTests,
        waitForTimeoutCalls,
        pngPatterns,
    };
}

const LINUX_SNAPSHOT_SUFFIX_RE = /-(chromium|firefox|webkit)-linux\.png$/;

function auditSnapshotDirectory(dir, patternsBySpec) {
    const snapshotDirs = findSnapshotDirs(dir);
    const orphanedSnapshotDirs = [];
    const nonLinuxSnapshots = [];
    const unusedSnapshots = [];

    for (const snapDir of snapshotDirs) {
        const expectedSpec = snapDir.replace(/-snapshots$/, '');
        const patterns = patternsBySpec.get(expectedSpec);
        if (!patterns) {
            orphanedSnapshotDirs.push(snapDir);
            continue;
        }

        for (const entry of fs.readdirSync(snapDir, { withFileTypes: true })) {
            if (entry.name === '.DS_Store') continue;
            const fullEntry = path.join(snapDir, entry.name);
            if (!entry.isFile() || !LINUX_SNAPSHOT_SUFFIX_RE.test(entry.name)) {
                nonLinuxSnapshots.push({ dir: snapDir, file: entry.name, path: fullEntry });
                continue;
            }
            const baseName = entry.name.replace(LINUX_SNAPSHOT_SUFFIX_RE, '.png');
            if (!matchesPngPatterns(baseName, patterns)) {
                unusedSnapshots.push({ dir: snapDir, file: entry.name, expectedBase: baseName, path: fullEntry });
            }
        }
    }

    return {
        snapshotDirCount: snapshotDirs.length,
        orphanedSnapshotDirs,
        nonLinuxSnapshots,
        unusedSnapshots,
    };
}

function auditScreendiffDirectory(dir) {
    const files = findScreendiffFiles(dir);
    const allTests = [];
    const allViolations = [];
    const allDisabledTests = [];
    const allWaitForTimeoutCalls = [];
    const patternsBySpec = new Map();

    for (const file of files) {
        try {
            const code = fs.readFileSync(file, 'utf8');
            const {
                testCases,
                violations,
                disabledTests,
                waitForTimeoutCalls,
                pngPatterns,
            } = auditScreendiffCode(code, file);
            allTests.push(...testCases);
            allViolations.push(...violations);
            allDisabledTests.push(...disabledTests);
            allWaitForTimeoutCalls.push(...waitForTimeoutCalls);
            patternsBySpec.set(file, pngPatterns);
        } catch (err) {
            console.error(`Failed to parse ${file}: ${err.message}`);
        }
    }

    const {
        snapshotDirCount,
        orphanedSnapshotDirs,
        nonLinuxSnapshots,
        unusedSnapshots,
    } = auditSnapshotDirectory(dir, patternsBySpec);

    return {
        fileCount: files.length,
        snapshotDirCount,
        allTests,
        violations: allViolations,
        disabledTests: allDisabledTests,
        waitForTimeoutCalls: allWaitForTimeoutCalls,
        orphanedSnapshotDirs,
        nonLinuxSnapshots,
        unusedSnapshots,
    };
}

function main() {
    const rootDir = path.resolve(__dirname, '..');
    const clientSrcDir = path.resolve(__dirname, '../client/src');
    console.log(`Auditing screendiff test files in ${clientSrcDir}...`);
    const {
        fileCount,
        snapshotDirCount,
        allTests,
        violations,
        disabledTests,
        waitForTimeoutCalls,
        orphanedSnapshotDirs,
        nonLinuxSnapshots,
        unusedSnapshots,
    } = auditScreendiffDirectory(clientSrcDir);

    console.log(`Found ${fileCount} screendiff test files (${snapshotDirCount} snapshot dirs).`);
    console.log(`Total test cases analyzed: ${allTests.length}`);
    console.log(`Tests with > 1 screenshot assertions: ${violations.length}`);
    console.log(`Skipped/focused tests (test.skip/only/fixme): ${disabledTests.length}`);
    console.log(`Arbitrary waitForTimeout() calls: ${waitForTimeoutCalls.length}`);
    console.log(`Orphaned *-snapshots directories: ${orphanedSnapshotDirs.length}`);
    console.log(`Non-Linux snapshot files: ${nonLinuxSnapshots.length}`);
    console.log(`Unused snapshot PNG files: ${unusedSnapshots.length}`);

    const hasFailures =
        violations.length > 0 ||
        disabledTests.length > 0 ||
        waitForTimeoutCalls.length > 0 ||
        orphanedSnapshotDirs.length > 0 ||
        nonLinuxSnapshots.length > 0 ||
        unusedSnapshots.length > 0;

    if (hasFailures) {
        console.error('\n❌ VIOLATIONS FOUND:');
        for (const v of violations) {
            const relFile = path.relative(rootDir, v.file);
            console.error(`\nFile: ${relFile}:${v.line}`);
            console.error(`Test: "${v.title}"`);
            console.error(`Screenshot count: ${v.screenshotCount}`);
            v.screenshots.forEach(s => console.error(`  - Line ${s.line}: toHaveScreenshot("${s.snapshotName}")`));
        }
        for (const t of disabledTests) {
            const relFile = path.relative(rootDir, t.file);
            console.error(`Disabled/focused test (test.${t.modifier}): ${relFile}:${t.line} "${t.title}"`);
        }
        for (const w of waitForTimeoutCalls) {
            const relFile = path.relative(rootDir, w.file);
            console.error(`Disallowed waitForTimeout(): ${relFile}:${w.line}`);
        }
        for (const d of orphanedSnapshotDirs) {
            console.error(`Orphaned snapshot directory: ${path.relative(rootDir, d)}`);
        }
        for (const s of nonLinuxSnapshots) {
            console.error(`Non-Linux snapshot file: ${path.relative(rootDir, s.path)}`);
        }
        for (const s of unusedSnapshots) {
            console.error(`Unused snapshot file: ${path.relative(rootDir, s.path)} (no matching "${s.expectedBase}" in spec)`);
        }
        process.exit(1);
    } else {
        console.log('\n✅ AUDIT PASSED: Screendiff rules & snapshot hygiene verified!');
        process.exit(0);
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    findScreendiffFiles,
    findSnapshotDirs,
    auditScreendiffCode,
    auditScreendiffDirectory,
};
