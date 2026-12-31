// 保留靜態頁的完整標題與連結，只將版本與狀態分開排版。
for (const link of document.querySelectorAll('.up h4 a')) {
  const text = link.firstChild;
  const match = text.textContent.match(/^(.+) (V\d+\.\d+) (.+)$/);
  if (!match) continue;
  const part = (className, value) => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = value;
    return span;
  };
  const meta = document.createElement('span');
  meta.className = 'release';
  meta.append(part('version', match[2]), ' ', part('status', match[3]), link.querySelector('.go'));
  text.replaceWith(part('work-name', match[1]), ' ', meta);
}
