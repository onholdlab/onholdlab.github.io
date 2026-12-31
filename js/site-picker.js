/* The native control stays in charge of URL, translations and stored preferences. */
function sitePicker(select) {
  const language = select.id === 'lang';
  const root = document.createElement('span');
  root.className = language ? 'picker picker-language' : 'picker';
  root.innerHTML = '<button type="button" class="picker-key" aria-expanded="false" aria-controls="picker-options"></button><span id="picker-options" class="picker-options" role="group" hidden></span>';
  const [key, list] = root.children;
  const buttons = Array.from(select.options, option => {
    const b = document.createElement('button');
    b.type = 'button';
    b.value = option.value;
    if (language) b.lang = b.value === 'zh' ? 'zh-Hant' : b.value;
    b.onclick = () => {
      select.value = b.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close(true);
    };
    list.append(b);
    return b;
  });

  function sync() {
    const label = select.getAttribute('aria-label');
    key.textContent = select.selectedOptions[0].textContent;
    key.setAttribute('aria-label', label + ' · ' + key.textContent);
    list.setAttribute('aria-label', label);
    buttons.forEach((b, i) => {
      b.textContent = select.options[i].textContent;
      b.setAttribute('aria-pressed', String(i === select.selectedIndex));
    });
  }
  function close(restore) {
    list.hidden = true;
    key.setAttribute('aria-expanded', 'false');
    if (restore) key.focus();
  }
  function open() {
    list.hidden = false;
    key.setAttribute('aria-expanded', 'true');
    buttons[select.selectedIndex].scrollIntoView({ block: 'nearest' });
  }
  key.onclick = () => list.hidden ? open() : close(false);
  root.onkeydown = event => {
    if (event.key === 'Escape' && !list.hidden) return close(true);
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (list.hidden) open();
    const i = buttons.indexOf(event.target);
    const n = buttons.length;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 :
      event.key === 'ArrowDown' ? (i + 1) % n : i < 0 ? n - 1 : (i + n - 1) % n;
    buttons[next].focus();
  };
  document.addEventListener('click', e => { if (!root.contains(e.target)) close(false); });
  root.onfocusout = () => requestAnimationFrame(() => {
    if (!root.contains(document.activeElement)) close(false);
  });
  select.addEventListener('change', sync);
  if (!language) window.addEventListener('hashchange', () => { sync(); close(false); });
  sync();
  select.after(root);
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  select.classList.add('picker-source');
}
