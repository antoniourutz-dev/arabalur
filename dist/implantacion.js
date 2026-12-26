'use strict';

// The URL represents one of three examples. No company data is saved.
const scenarios = ['logistica', 'industria', 'alimentacion'];
const current = () => new URL(location.href);
function getLanguage() {
  const language = current().searchParams.get('lang');
  if (language === 'eu' || language === 'es') return language;
  try {
    return JSON.parse(localStorage.getItem('arlr-lang')) === 'eu' ? 'eu' : 'es';
  } catch {
    return 'es';
  }
}

function renderSelection() {
  const url = current();
  const id = url.hash.slice(1);
  const target = document.getElementById(id);
  const lang = target?.closest('.book')?.lang || getLanguage();
  const j = target?.closest('.case')?.dataset.j ??
    String(Math.max(0, scenarios.indexOf(url.searchParams.get('caso'))));
  document.documentElement.lang = lang;
  document.title = (lang === 'eu' ? 'Enpresak Araban kokatzea' :
    'Implantación de empresas en Álava') + ' · ArabaLur';
  document.querySelectorAll('.case').forEach(el => el.hidden = el.dataset.j !== j);
  document.querySelectorAll('.menu button').forEach(el =>
    el.setAttribute('aria-pressed', String(el.dataset.j === j)));
  if (target) {
    // Preserve the selected case when leaving a deep link for a shared section.
    url.searchParams.set('lang', lang);
    url.searchParams.set('caso', scenarios[j]);
    if (url.href !== location.href) history.replaceState(null, '', url);
    target.scrollIntoView();
  }
}

document.querySelectorAll('.menu button').forEach(button => {
  button.onclick = () => {
    const url = current();
    url.searchParams.set('caso', scenarios[button.dataset.j]);
    url.hash = 'lista-' + document.documentElement.lang;
    history.pushState(null, '', url);
    renderSelection();
  };
});

document.querySelectorAll('.lang').forEach(button => {
  button.onclick = () => {
    const book = button.closest('.book');
    const sections = [...book.querySelectorAll('[id]')].filter(el =>
      el.offsetHeight && el.getBoundingClientRect().top <= 170);
    const section = sections.at(-1)?.id.split('-')[0] || 'inicio';
    const url = current();
    url.searchParams.set('lang', button.dataset.lang);
    url.hash = section + '-' + button.dataset.lang;
    try {
      localStorage.setItem('arlr-lang', JSON.stringify(button.dataset.lang));
    } catch {}
    history.pushState(null, '', url);
    renderSelection();
  };
});
window.addEventListener('popstate', renderSelection);
window.addEventListener('hashchange', renderSelection);
renderSelection();

let closed = [];
window.addEventListener('beforeprint', () => {
  closed = [...document.querySelectorAll('.case:not([hidden]) details:not([open])')];
  closed.forEach(el => el.open = true);
});
window.addEventListener('afterprint', () => closed.forEach(el => el.open = false));
