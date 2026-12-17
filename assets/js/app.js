// Restore the palette before loading the stylesheet. With no preference CSS follows the OS.
const root = document.documentElement;
try {
  const saved = localStorage.getItem('pr-theme');
  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
} catch {}

document.addEventListener('DOMContentLoaded', () => {
  const find = selector => document.querySelector(selector);
  const theme = find('#theme-toggle');
  const media = matchMedia('(prefers-color-scheme: dark)');
  const dark = () => root.hasAttribute('data-theme') ? root.dataset.theme === 'dark' : media.matches;
  const langs = document.querySelectorAll('.language-switch button');
  const texts = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
  const email = find('#email');
  const address = email.textContent;
  const copy = find('#copy');
  const output = find('output');
  let resetStatus;

  function describeTheme() {
    const en = root.lang === 'en';
    theme.setAttribute('aria-pressed', String(dark()));
    theme.setAttribute('aria-label', en ? 'Dark theme' : 'Тёмная тема');
    theme.title = dark() ? (en ? 'Switch to light theme' : 'Светлая тема')
                         : (en ? 'Switch to dark theme' : 'Тёмная тема');
  }

  theme.onclick = () => {
    root.dataset.theme = dark() ? 'light' : 'dark';
    try { localStorage.setItem('pr-theme', root.dataset.theme); } catch {}
    describeTheme();
  };
  if (media.addEventListener) media.addEventListener('change', describeTheme);
  else media.addListener(describeTheme);

  function setLanguage(lang) {
    const en = lang === 'en';
    root.lang = lang;
    texts.forEach(([el, ru]) => el.textContent = en ? el.dataset.en : ru);
    document.title = find('h1').textContent.trim();
    langs.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
    copy.title = en ? 'Copy email' : 'Скопировать почту';
    copy.setAttribute('aria-label', copy.title);
    output.textContent = '';
    describeTheme();
    const card = [
      'BEGIN:VCARD', 'VERSION:3.0',
      en ? 'N:Rozanov;Pavel;;;' : 'N:Розанов;Павел;;;',
      'FN:' + document.title, 'EMAIL;TYPE=INTERNET:' + address,
      'URL:https://pavelrozanov.com/', 'END:VCARD', ''
    ].join('\r\n');
    find('#save').href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(card);
  }
  langs.forEach(button => button.onclick = () => setLanguage(button.lang));
  setLanguage(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ru');

  copy.onclick = async () => {
    const en = root.lang === 'en';
    try {
      await navigator.clipboard.writeText(address);
      output.textContent = en ? 'Email copied' : 'Адрес скопирован';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      output.textContent = en ? 'Email selected. Choose Copy' : 'Адрес выделен. Выберите «Копировать»';
    }
    clearTimeout(resetStatus);
    resetStatus = setTimeout(() => output.textContent = '', 3500);
  };
});
