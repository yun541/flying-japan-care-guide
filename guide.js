const translations = new WeakMap();
const attributes = { label: 'aria-label', alt: 'alt', content: 'content' };
const translatedNodes = document.querySelectorAll('[data-ja], [data-ja-label], [data-ja-alt], [data-ja-content]');
const languageButtons = [...document.querySelectorAll('[data-language]')];

function showLanguage(language) {
  document.documentElement.lang = language;
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }

  for (const node of translatedNodes) {
    if (!translations.has(node)) {
      translations.set(node, {
        text: node.textContent,
        attributes: Object.fromEntries(Object.values(attributes).map(attribute => [attribute, node.getAttribute(attribute)])),
      });
    }
    const initial = translations.get(node);
    if (node.dataset.ja !== undefined) node.textContent = language === 'ja' ? node.dataset.ja : initial.text;
    for (const [key, attribute] of Object.entries(attributes)) {
      const japanese = node.getAttribute('data-ja-' + key);
      if (japanese !== null) node.setAttribute(attribute, language === 'ja' ? japanese : initial.attributes[attribute]);
    }
  }
}

for (const button of languageButtons) {
  button.addEventListener('click', () => showLanguage(button.dataset.language));
}

const routePanels = [...document.querySelectorAll('[data-care-route]')];
const routeChoices = [...document.querySelectorAll('[data-route-choice]')];

function showRoute(id) {
  if (!['guide-online', 'guide-visit'].includes(id)) return;
  const route = id.slice('guide-'.length);
  for (const panel of routePanels) panel.hidden = panel.dataset.careRoute !== route;
  for (const choice of routeChoices) {
    if (choice.dataset.routeChoice === route) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  }
}

for (const link of document.querySelectorAll('a[href^="#guide-"]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    showRoute(link.hash.slice(1));
    if (link.dataset.routeChoice) {
      event.preventDefault();
      history.replaceState(history.state, '', link.hash);
    }
  });
}

function revealAnchor() {
  const id = location.hash.slice(1);
  showRoute(id);
  const details = document.getElementById(id)?.closest('details');
  if (details) details.open = true;
}

revealAnchor();
window.addEventListener('hashchange', revealAnchor);
