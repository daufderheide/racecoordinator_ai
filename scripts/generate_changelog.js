const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO_URL = 'https://github.com/daufderheide/racecoordinator_ai';

function getExistingTags() {
  try {
    const output = execSync('git tag -l', { encoding: 'utf8' });
    return output.split('\n').map(t => t.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function parseSemver(tag) {
  const match = (tag || '').match(/^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-([a-zA-Z]+)(?:\.(\d+))?)?/);
  if (!match) return { major: 0, minor: 0, patch: 0, prereleaseType: null, prereleaseNum: 0, raw: tag };
  return {
    major: parseInt(match[1], 10) || 0,
    minor: parseInt(match[2], 10) || 0,
    patch: parseInt(match[3], 10) || 0,
    prereleaseType: match[4] || null,
    prereleaseNum: match[5] ? parseInt(match[5], 10) : 0,
    raw: tag
  };
}

function compareSemver(a, b) {
  const vA = parseSemver(a);
  const vB = parseSemver(b);
  if (vA.major !== vB.major) return vB.major - vA.major;
  if (vA.minor !== vB.minor) return vB.minor - vA.minor;
  if (vA.patch !== vB.patch) return vB.patch - vA.patch;

  if (!vA.prereleaseType && vB.prereleaseType) return -1;
  if (vA.prereleaseType && !vB.prereleaseType) return 1;

  if (vA.prereleaseNum !== vB.prereleaseNum) {
    return vB.prereleaseNum - vA.prereleaseNum;
  }
  return 0;
}

function findPreviousTag(currentTag, isPrerelease, customTags) {
  const tags = customTags !== undefined ? customTags : getExistingTags();
  const currentParsed = parseSemver(currentTag);
  const isPre = isPrerelease === 'true' || isPrerelease === true || currentTag.includes('beta') || currentTag.includes('alpha');

  // Both official releases and beta prereleases accumulate changes from the previous official release
  const officialTags = tags.filter(t => {
    const p = parseSemver(t);
    if (p.prereleaseType) return false;
    // Must be strictly older than currentTag
    return compareSemver(currentTag, t) < 0;
  }).sort(compareSemver);

  if (officialTags.length > 0) {
    return officialTags[0];
  }

  // Official releases only compare against prior official releases (return null for initial release)
  if (!isPre) {
    return null;
  }

  // Fallback for pre-1.0 development (when no official tag existed yet)
  const olderTags = tags.filter(t => {
    if (t === currentTag) return false;
    return compareSemver(currentTag, t) < 0;
  }).sort(compareSemver);

  return olderTags.length > 0 ? olderTags[0] : null;
}

function getCommits(fromTag, toRef) {
  try {
    let validFromTag = fromTag;
    if (validFromTag) {
      try {
        execSync(`git rev-parse --verify ${validFromTag}`, { stdio: 'ignore' });
      } catch {
        validFromTag = null;
      }
    }
    let targetRef = toRef || 'HEAD';
    if (toRef) {
      try {
        execSync(`git rev-parse --verify ${toRef}`, { stdio: 'ignore' });
      } catch {
        targetRef = 'HEAD';
      }
    }
    const range = validFromTag ? `${validFromTag}..${targetRef}` : targetRef;
    const cmd = `git log ${range} --pretty=format:"%h|%s|%an"`;
    const output = execSync(cmd, { encoding: 'utf8' }).trim();
    if (!output) return [];

    return output.split('\n').map(line => {
      const parts = line.split('|');
      const hash = parts[0] ? parts[0].trim() : '';
      const author = parts.length > 2 ? parts.slice(2).join('|').trim() : '';
      const subject = parts[1] ? parts[1].trim() : '';
      return { hash, subject, author };
    }).filter(c => c.hash && c.subject);
  } catch {
    return [];
  }
}

function formatInitialReleaseSection(tag = 'v1.0.0') {
  return `### 🎉 Initial Release

Initial release.

View the full commit history on [GitHub](${REPO_URL}/commits/${tag}).`;
}

function linkifyCommitText(text, repoUrl = REPO_URL) {
  if (!text) return '';

  const protectedLinks = [];
  const protect = (str) => {
    protectedLinks.push(str);
    return `\x00LINK_${protectedLinks.length - 1}\x00`;
  };

  // Protect existing markdown links [text](url) and autolinks <url>
  let result = text.replace(/(\[[^\]]+\]\([^\)]+\)|<https?:\/\/[^>]+>)/g, (match) => protect(match));

  // 1. Convert GitHub issue/pull URLs for current repo to clean [#123](url)
  const escapedRepo = repoUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const thisRepoIssueRegex = new RegExp(`${escapedRepo}\\/(issues|pull)\\/(\\d+)`, 'g');
  result = result.replace(thisRepoIssueRegex, (match, type, num) => {
    return protect(`[#${num}](${repoUrl}/${type}/${num})`);
  });

  // 2. Convert GitHub issue/pull URLs for other repos to [owner/repo#123](url)
  const otherRepoIssueRegex = /https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/(issues|pull)\/(\d+)/g;
  result = result.replace(otherRepoIssueRegex, (match, owner, repo, type, num) => {
    if (owner === 'daufderheide' && repo === 'racecoordinator_ai') return match;
    return protect(`[${owner}/${repo}#${num}](${match})`);
  });

  // 3. Convert any other HTTP/HTTPS URLs to <url>
  result = result.replace(/(https?:\/\/[^\s)<>]+)/g, (match, url) => {
    let cleanUrl = url;
    let trailing = '';
    const punctMatch = cleanUrl.match(/([.,;:]+)$/);
    if (punctMatch) {
      trailing = punctMatch[1];
      cleanUrl = cleanUrl.slice(0, -trailing.length);
    }
    return `${protect(`<${cleanUrl}>`)}${trailing}`;
  });

  // 4. Convert standalone issue numbers like (#870) or #870 (not preceded by [ or / or & or alphanumeric, not followed by alphanumeric)
  result = result.replace(/(?<![[/&a-zA-Z0-9])#(\d+)(?![\]a-zA-Z0-9])/g, (_, num) => {
    return protect(`[#${num}](${repoUrl}/issues/${num})`);
  });

  // Restore protected links
  result = result.replace(/\x00LINK_(\d+)\x00/g, (_, index) => protectedLinks[Number(index)]);

  return result;
}

function formatBetaCommitList(commits, previousTag) {
  if (!commits || commits.length === 0) {
    const prevNote = previousTag ? ` since \`${previousTag}\`` : '';
    return `### 📋 Beta Changes & Commits\n\n*No additional code commits recorded${prevNote}.*`;
  }

  const prevText = previousTag ? ` since \`${previousTag}\`` : '';
  const lines = commits.map(c => {
    const commitLink = `[\`${c.hash}\`](${REPO_URL}/commit/${c.hash})`;
    const authorStr = c.author ? ` *(${c.author})*` : '';
    return `- ${commitLink} ${linkifyCommitText(c.subject)}${authorStr}`;
  });

  return `### 📋 Beta Changes & Commits\n\nChanges included in this preview build${prevText}:\n\n${lines.join('\n')}`;
}

function formatOfficialReleaseNotes(commits, previousTag, isBeta = false) {
  const features = [];
  const bugFixes = [];
  const improvements = [];

  const noisePrefixes = ['chore:', 'test:', 'screendiff:', 'ci:', 'docs:', 'style:', 'build:'];

  for (const c of commits) {
    const subject = c.subject.trim();

    // Check noise
    const lower = subject.toLowerCase();
    if (noisePrefixes.some(np => lower.startsWith(np) || lower.startsWith(`${np}(`))) {
      continue;
    }
    if (lower.startsWith('merge branch') || lower.startsWith('merge remote-tracking') || lower.startsWith('merge pull request')) {
      continue;
    }

    const commitLink = `([${c.hash}](${REPO_URL}/commit/${c.hash}))`;

    // Conventional match
    const featMatch = subject.match(/^feat(?:\(([^)]+)\))?!?:\s*(.+)$/i);
    const fixMatch = subject.match(/^fix(?:\(([^)]+)\))?!?:\s*(.+)$/i);
    const perfMatch = subject.match(/^(?:perf|refactor)(?:\(([^)]+)\))?!?:\s*(.+)$/i);

    if (featMatch) {
      const rawScope = featMatch[1] ? featMatch[1].trim() : '';
      if (!isBeta && rawScope.toLowerCase() === 'beta') {
        continue; // Exclude beta-scoped features from official release notes
      }
      const scopePrefix = rawScope ? `**${rawScope}**: ` : '';
      const text = linkifyCommitText(featMatch[2].trim());
      features.push(`- ${scopePrefix}${text} ${commitLink}`);
    } else if (fixMatch) {
      const rawScope = fixMatch[1] ? fixMatch[1].trim() : '';
      if (!isBeta && rawScope.toLowerCase() === 'beta') {
        continue; // Exclude beta-scoped fixes from official release notes
      }
      const scopePrefix = rawScope ? `**${rawScope}**: ` : '';
      const text = linkifyCommitText(fixMatch[2].trim());
      bugFixes.push(`- ${scopePrefix}${text} ${commitLink}`);
    } else if (perfMatch) {
      const rawScope = perfMatch[1] ? perfMatch[1].trim() : '';
      if (!isBeta && rawScope.toLowerCase() === 'beta') {
        continue; // Exclude beta-scoped improvements from official release notes
      }
      const scopePrefix = rawScope ? `**${rawScope}**: ` : '';
      const text = linkifyCommitText(perfMatch[2].trim());
      improvements.push(`- ${scopePrefix}${text} ${commitLink}`);
    } else if (/^add\s+/i.test(subject) || /^implement\s+/i.test(subject) || /^support\s+/i.test(subject)) {
      features.push(`- ${linkifyCommitText(subject)} ${commitLink}`);
    } else if (/^fix\s+/i.test(subject) || /^resolve\s+/i.test(subject) || /^correct\s+/i.test(subject)) {
      bugFixes.push(`- ${linkifyCommitText(subject)} ${commitLink}`);
    }
  }

  const sections = [];

  if (features.length > 0) {
    sections.push(`### 🚀 New Features\n\n${features.join('\n')}`);
  }
  if (bugFixes.length > 0) {
    sections.push(`### 🐛 Bug Fixes\n\n${bugFixes.join('\n')}`);
  }
  if (improvements.length > 0) {
    sections.push(`### ⚡ Improvements & Refactoring\n\n${improvements.join('\n')}`);
  }

  if (sections.length === 0) {
    return `### 🛠️ Updates & Maintenance\n\n- General maintenance, stability enhancements, and updated dependencies.`;
  }

  return sections.join('\n\n');
}

function readScopedOverrideFile(overrideFile, tag) {
  if (!overrideFile || !fs.existsSync(overrideFile)) {
    return '';
  }
  const raw = fs.readFileSync(overrideFile, 'utf8').trim();
  if (!raw) {
    return '';
  }
  const lines = raw.split(/\r?\n/);
  const firstNonEmptyIdx = lines.findIndex(line => line.trim().length > 0);
  if (firstNonEmptyIdx === -1) {
    return '';
  }
  const match = lines[firstNonEmptyIdx]
    .trim()
    .match(/^<!--\s*release:\s*v?([^\s>]+)\s*-->$/i);
  const expectedVer = (tag || '').replace(/^v/, '');
  if (!match || match[1].replace(/^v/, '') !== expectedVer) {
    console.warn(
      `Ignoring ${path.basename(overrideFile)}: missing or mismatched <!-- release: ${tag} --> header.`
    );
    return '';
  }
  return lines.slice(firstNonEmptyIdx + 1).join('\n').trim();
}

function generateChangelog(tag, isPrerelease, options = {}) {
  const isPre = isPrerelease === 'true' || isPrerelease === true || tag.includes('beta') || tag.includes('alpha');
  const overrideNotes =
    options.overrideNotes || readScopedOverrideFile(options.overrideFile, tag);

  if (overrideNotes) {
    return overrideNotes;
  }

  const previousTag = options.customPreviousTag !== undefined
    ? options.customPreviousTag
    : findPreviousTag(tag, isPre, options.customTags);

  const rawVer = tag.replace(/^v/, '');

  // 1. Initial official release (v1.0.0) without previous official tag
  if (!isPre && (rawVer === '1.0.0' || !previousTag)) {
    return formatInitialReleaseSection(tag);
  }

  // 2. Beta & Official releases: filtered conventional changelist
  const commits = options.customCommits !== undefined
    ? options.customCommits
    : getCommits(previousTag, options.toRef || tag);

  let notes = formatOfficialReleaseNotes(commits, previousTag, isPre);

  if (previousTag) {
    notes += `\n\n<details>\n<summary>🔍 <b>Full Commit History</b></summary>\n\n<p>View full commit comparison on <a href="${REPO_URL}/compare/${previousTag}...${tag}">GitHub</a></p>\n</details>`;
  }

  return notes;
}

function parseChangelogSections(content) {
  const headerMatch = content.match(/^(# Changelog[\s\S]*?\n\n)(?=## \[)/);
  let header;
  let body;
  if (headerMatch) {
    header = headerMatch[1];
    body = content.slice(headerMatch[1].length);
  } else {
    const simpleHeaderMatch = content.match(/^(# Changelog[\s\S]*?\n\n)/);
    if (simpleHeaderMatch) {
      header = simpleHeaderMatch[1];
      body = content.slice(simpleHeaderMatch[1].length);
    } else {
      header = '# Changelog\n\n';
      body = content;
    }
  }

  const rawSections = body.split(/(?=^## \[)/m).filter(s => s.trim().length > 0);
  const sections = rawSections.map(s => {
    const tagMatch = s.match(/^## \[([^\]]+)\]/);
    const tag = tagMatch ? tagMatch[1] : '';
    return { tag, content: s.trim() };
  }).filter(s => s.tag);

  return { header, sections };
}

function filterChangelogSections(sections) {
  const isBetaTag = (t) => {
    const p = parseSemver(t);
    return Boolean(p.prereleaseType === 'beta' || t.includes('beta'));
  };

  const officialSections = sections.filter(s => !isBetaTag(s.tag)).sort((a, b) => compareSemver(a.tag, b.tag));
  const betaSections = sections.filter(s => isBetaTag(s.tag)).sort((a, b) => compareSemver(a.tag, b.tag));

  let finalBeta = null;
  if (betaSections.length > 0) {
    const newestBeta = betaSections[0];
    if (officialSections.length === 0 || compareSemver(newestBeta.tag, officialSections[0].tag) < 0) {
      finalBeta = newestBeta;
    }
  }

  return finalBeta ? [finalBeta, ...officialSections] : officialSections;
}

function updateChangelogMarkdown(filePath, tag, releaseNotes, dateStr) {
  const date = dateStr || new Date().toISOString().substring(0, 10);
  const newSection = {
    tag,
    content: `## [${tag}] - ${date}\n\n${releaseNotes}`.trim()
  };

  if (!fs.existsSync(filePath)) {
    const initialContent = `# Changelog\n\nAll notable changes to Race Coordinator AI are documented in this file.\n\n${newSection.content}\n`;
    fs.writeFileSync(filePath, initialContent, 'utf8');
    return initialContent;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const { header, sections } = parseChangelogSections(content);

  // Combine new section with existing sections, excluding any entry with the same tag
  const combined = [newSection, ...sections.filter(s => s.tag !== tag)];
  const filtered = filterChangelogSections(combined);

  const updated = `${header}${filtered.map(s => s.content).join('\n\n')}\n`;
  fs.writeFileSync(filePath, updated, 'utf8');
  return updated;
}

function main() {
  const tag = process.argv[2] || process.env.TAG || 'v1.0.0';
  const isPrerelease = process.argv[3] || process.env.IS_PRERELEASE || 'false';
  const toRef = process.argv[4] || tag;
  const overrideNotes = process.env.RELEASE_NOTES_OVERRIDE || '';
  const repoRoot = process.env.GITHUB_WORKSPACE || process.cwd();
  const overrideFile = path.resolve(repoRoot, 'RELEASE_NOTES.md');

  try {
    const notes = generateChangelog(tag, isPrerelease, {
      overrideNotes,
      overrideFile,
      toRef
    });

    console.log(`Generated Changelog for ${tag}:\n`);
    console.log(notes);

    // Save changelog snippet for GitHub Action release_body.md
    const snippetPath = path.resolve(repoRoot, 'changelog_snippet.md');
    fs.writeFileSync(snippetPath, notes, 'utf8');

    // Update root CHANGELOG.md and help center changelog.md if official or beta
    if (!tag.includes('alpha')) {
      const rootChangelog = path.resolve(repoRoot, 'CHANGELOG.md');
      const docsChangelog = path.resolve(repoRoot, 'help_center', 'docs', 'changelog.md');
      updateChangelogMarkdown(rootChangelog, tag, notes);
      updateChangelogMarkdown(docsChangelog, tag, notes);
    }
  } catch (err) {
    console.error(`Error generating changelog: ${err.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  findPreviousTag,
  parseSemver,
  compareSemver,
  getCommits,
  formatInitialReleaseSection,
  formatBetaCommitList,
  formatOfficialReleaseNotes,
  generateChangelog,
  parseChangelogSections,
  filterChangelogSections,
  linkifyCommitText,
  updateChangelogMarkdown
};
