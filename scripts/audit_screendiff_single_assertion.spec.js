const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
    auditScreendiffCode,
    auditScreendiffDirectory,
} = require('./audit_screendiff_single_assertion');

describe('audit_screendiff_single_assertion', () => {
    it('should detect valid test with exactly 1 toHaveScreenshot', () => {
        const sampleCode = `
            import { test, expect } from '@playwright/test';
            test('valid test 1', async ({ page }) => {
                await page.goto('/');
                await expect(page).toHaveScreenshot('home.png');
            });
        `;
        const { testCases, violations, disabledTests, waitForTimeoutCalls } = auditScreendiffCode(sampleCode, 'sample.ts');
        assert.strictEqual(testCases.length, 1);
        assert.strictEqual(testCases[0].screenshotCount, 1);
        assert.strictEqual(violations.length, 0);
        assert.strictEqual(disabledTests.length, 0);
        assert.strictEqual(waitForTimeoutCalls.length, 0);
    });

    it('should detect violations when a test has multiple toHaveScreenshot calls', () => {
        const sampleCode = `
            import { test, expect } from '@playwright/test';
            test('invalid test with two screenshots', async ({ page }) => {
                await page.goto('/');
                await expect(page).toHaveScreenshot('home1.png');
                await page.click('button');
                await expect(page).toHaveScreenshot('home2.png');
            });
        `;
        const { testCases, violations } = auditScreendiffCode(sampleCode, 'sample.ts');
        assert.strictEqual(testCases.length, 1);
        assert.strictEqual(testCases[0].screenshotCount, 2);
        assert.strictEqual(violations.length, 1);
        assert.strictEqual(violations[0].title, 'invalid test with two screenshots');
        assert.strictEqual(violations[0].screenshots.length, 2);
    });

    it('should handle test.only and test.skip modifiers and report disabled tests', () => {
        const sampleCode = `
            import { test, expect } from '@playwright/test';
            test.only('focused test', async ({ page }) => {
                await expect(page).toHaveScreenshot('focused.png');
            });
            test.skip('skipped test with violation', async ({ page }) => {
                await expect(page).toHaveScreenshot('s1.png');
                await expect(page).toHaveScreenshot('s2.png');
            });
        `;
        const { testCases, violations, disabledTests } = auditScreendiffCode(sampleCode, 'sample.ts');
        assert.strictEqual(testCases.length, 2);
        assert.strictEqual(violations.length, 1);
        assert.strictEqual(violations[0].title, 'skipped test with violation');
        assert.strictEqual(disabledTests.length, 2);
        assert.strictEqual(disabledTests[0].modifier, 'only');
        assert.strictEqual(disabledTests[1].modifier, 'skip');
    });

    it('should detect waitForTimeout calls', () => {
        const sampleCode = `
            import { test, expect } from '@playwright/test';
            test('flaky wait test', async ({ page }) => {
                await page.waitForTimeout(250);
                await expect(page).toHaveScreenshot('waited.png');
            });
        `;
        const { waitForTimeoutCalls } = auditScreendiffCode(sampleCode, 'sample.ts');
        assert.strictEqual(waitForTimeoutCalls.length, 1);
    });

    it('should detect orphaned snapshot dirs, non-linux baselines, and unused PNGs while matching template literals', () => {
        const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'screendiff-audit-'));
        try {
            const specPath = path.join(tmpRoot, 'example_screendiff_test.ts');
            fs.writeFileSync(
                specPath,
                `
                import { test, expect } from '@playwright/test';
                test('exact snapshot', async ({ page }) => {
                    await expect(page).toHaveScreenshot('used.png');
                });
                for (const kind of ['a', 'b']) {
                    test('template ' + kind, async ({ page }) => {
                        await expect(page).toHaveScreenshot(\`panel-\${kind}.png\`);
                    });
                }
                `
            );

            const snapDir = `${specPath}-snapshots`;
            fs.mkdirSync(snapDir);
            fs.writeFileSync(path.join(snapDir, 'used-chromium-linux.png'), '');
            fs.writeFileSync(path.join(snapDir, 'panel-a-chromium-linux.png'), '');
            fs.writeFileSync(path.join(snapDir, 'stale-chromium-linux.png'), '');
            fs.writeFileSync(path.join(snapDir, 'used-chromium-darwin.png'), '');
            fs.writeFileSync(path.join(snapDir, '.DS_Store'), '');

            const orphanDir = path.join(tmpRoot, 'deleted_screendiff_test.ts-snapshots');
            fs.mkdirSync(orphanDir);

            const result = auditScreendiffDirectory(tmpRoot);
            assert.strictEqual(result.orphanedSnapshotDirs.length, 1);
            assert.strictEqual(result.orphanedSnapshotDirs[0], orphanDir);
            assert.strictEqual(result.nonLinuxSnapshots.length, 1);
            assert.strictEqual(result.nonLinuxSnapshots[0].file, 'used-chromium-darwin.png');
            assert.strictEqual(result.unusedSnapshots.length, 1);
            assert.strictEqual(result.unusedSnapshots[0].file, 'stale-chromium-linux.png');
        } finally {
            fs.rmSync(tmpRoot, { recursive: true, force: true });
        }
    });

    it('should verify current codebase has zero screendiff or snapshot hygiene violations', () => {
        const clientSrcDir = path.resolve(__dirname, '../client/src');
        const {
            fileCount,
            allTests,
            violations,
            disabledTests,
            waitForTimeoutCalls,
            orphanedSnapshotDirs,
            nonLinuxSnapshots,
            unusedSnapshots,
        } = auditScreendiffDirectory(clientSrcDir);
        assert.ok(fileCount > 0, 'Should find screendiff test files');
        assert.ok(allTests.length > 0, 'Should find screendiff test cases');
        assert.strictEqual(violations.length, 0, `Expected 0 multi-screenshot violations but found ${violations.length}`);
        assert.strictEqual(disabledTests.length, 0, `Expected 0 skipped/focused tests but found ${disabledTests.length}`);
        assert.strictEqual(waitForTimeoutCalls.length, 0, `Expected 0 waitForTimeout calls but found ${waitForTimeoutCalls.length}`);
        assert.strictEqual(orphanedSnapshotDirs.length, 0, `Expected 0 orphaned snapshot dirs but found ${orphanedSnapshotDirs.length}`);
        assert.strictEqual(nonLinuxSnapshots.length, 0, `Expected 0 non-Linux snapshots but found ${nonLinuxSnapshots.length}`);
        assert.strictEqual(unusedSnapshots.length, 0, `Expected 0 unused snapshots but found ${unusedSnapshots.length}`);
    });
});
