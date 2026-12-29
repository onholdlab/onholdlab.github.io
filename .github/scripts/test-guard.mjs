// Run from main. Compare Git objects without loading code from the proposed tree.
import { decide, needsSecond } from './review.mjs';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const cfg = JSON.parse(readFileSync('.claude/hooks/config.json', 'utf8'));
const { BASE_SHA, HEAD_SHA } = process.env;
let level = 0;
const git = (...args) => execFileSync('git', ['--literal-pathspecs', ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const under = (p, dir) => p === dir.replace(/\/$/, '') || p.startsWith(dir.replace(/\/$/, '') + '/');
const base = git('merge-base', BASE_SHA, HEAD_SHA).trim();
const diff = ['diff', '--no-renames', '--no-ext-diff', '--no-textconv'];

const problems = [];
// NUL delimiters preserve literal paths. Moves are reported as a deletion and an addition.
const changes = git(...diff, '--name-status', '-z', base, HEAD_SHA).split('\0');
for (let i = 0; i < changes.length - 1; i += 2) {
  const status = changes[i];
  const path = changes[i + 1];
  const isTest = (cfg.testDirs || []).some(d => under(path, d));
  const isHarness = path === 'AGENTS.md' || (cfg.harnessPaths || []).some(d => under(path, d));
  if (!isTest && !isHarness) continue;
  const displayPath = JSON.stringify(path);
  if (isHarness) {
    level = 3;
    problems.push(`改了 harness：${status} ${displayPath}`);
    continue;
  }
  const patch = git(...diff, '--text', '-U0', base, HEAD_SHA, '--', path);
  if (needsSecond(patch)) {
    level = Math.max(level, 2);
    problems.push('需複審：' + displayPath);
  }
  if (status === 'A') continue;
  if (status !== 'M') {
    level = Math.max(level, 2);
    problems.push(`刪除、搬移或更換既有測試的檔案類型：${status} ${displayPath}`);
    continue;
  }
  // Force text comparison so a PR's .gitattributes cannot hide removed lines.
  const [, deleted] = git(...diff, '--text', '--diff-algorithm=minimal', '--numstat', '-z', base, HEAD_SHA, '--', path).split('\t', 2);
  if (deleted !== '0') {
    level = Math.max(level, 1);
    problems.push('改寫既有測試：' + displayPath);
  }
}

console.log({ head: HEAD_SHA, level, problems });
const { REVIEW_FILE, TEST_REVIEWER_IDS, OWNER_ID, AUTHOR_ID } = process.env;
const comments = REVIEW_FILE ? JSON.parse(readFileSync(REVIEW_FILE, 'utf8')).flat() : [];
if (!decide({ comments, level, sha: HEAD_SHA, ids: TEST_REVIEWER_IDS, owner: OWNER_ID, author: AUTHOR_ID })) {
  console.error('審查未通過，請看 .github/scripts/REVIEW.md。標籤不能替代本次提交的審查。');
  process.exit(1);
}
