export function needsSecond(diff) {
  const lines = diff.split('\n');
  const added = lines.filter(s => s.startsWith('+') && !s.startsWith('+++ ')).join('\n');
  const removed = lines.filter(s => s.startsWith('-') && !s.startsWith('--- ')).join('\n');
  const count = text => (text.match(/\b(?:assert|expect|test|it)\s*[.(]/g) || []).length;
  return /\.(?:skip|todo|only|fixme)\b|\b(?:xit|xtest|xdescribe)\s*\(/.test(added)
    || count(removed) > count(added)
    || /\b(?:toBeLessThan|toBeGreaterThan|toBeCloseTo|timeout)\w*\b|[<>]=?\s*\d/.test(removed);
}

// Only the trusted workflow reads reviewer identities and comments from GitHub.
// Decisions never come from files, labels or a PR description in the proposed tree.
export function decide({ comments, level, sha, ids='', owner, author }) {
  if (level === 0) return true;
  if (![1, 2, 3].includes(level)) return false;
  if (!/^[0-9a-f]{40}$/.test(sha) || !owner || !author) return false;
  const allowed = new Set(ids.split(',').map(id => id.trim()).filter(id => /^[1-9]\d*$/.test(id)));
  const votes = new Map();
  let personal;
  for (const c of comments) {
    const id = String(c.user?.id);
    const [line, ...details] = (c.body || '').split(/\r?\n/);
    const [prefix, head, vote, ...extra] = line.split(' ');
    if (prefix !== 'guard-review' || head !== sha || extra.length) continue;
    if (!['spec','change','evidence'].every((key,i) =>
      details[i]?.startsWith(key + ':') && details[i].slice(key.length+1).trim())) continue;
    if (id === String(owner)) {
      if (vote === 'owner-approve' || vote === 'owner-reject') personal = vote;
    } else if (id !== String(author) && allowed.has(id) && ['approve','reject','escalate'].includes(vote)) {
      votes.set(id, vote);
    }
  }
  if (personal) return personal === 'owner-approve';
  const decisions = [...votes.values()];
  if (level >= 3 || decisions.includes('reject')) return false;
  const required = decisions.includes('escalate') ? 2 : level;
  return decisions.filter(v => v === 'approve').length >= required;
}
