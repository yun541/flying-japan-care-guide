const bookingForm = document.getElementById('booking-form');
const bookingDate = document.getElementById('booking-date');
const bookingTime = document.getElementById('booking-time');
const bookingMode = document.getElementById('booking-mode');
const bookingPickup = document.getElementById('booking-pickup');
const bookingResult = document.getElementById('booking-result');
const bookingResultTitle = document.getElementById('booking-result-title');
const bookingDateTime = document.getElementById('booking-result-datetime');
const bookingModeResult = document.getElementById('booking-result-mode');
const bookingPickupResult = document.getElementById('booking-result-pickup');
const { monthly, fees } = JSON.parse(document.getElementById('pricing-config').textContent);
const estimateRows = document.getElementById('estimate-rows');
const estimateTemplate = document.getElementById('estimate-row-template');
const estimateAdd = document.getElementById('estimate-add');
const estimateRegion = document.getElementById('estimate-region');
const estimateCertificate = document.getElementById('estimate-certificate');
const estimateGrand = document.getElementById('estimate-grand');
const estimateCopyStatus = document.getElementById('estimate-copy-status');
const faqSearch = document.getElementById('faq-search');
const faqCategory = document.getElementById('faq-category');
const faqItems = [...document.querySelectorAll('.faq-list details')];
const maxMonths = 12;
const formatCurrency = new Intl.NumberFormat('en-US');
const translations = new WeakMap();
const translatedAttributes = { label: 'aria-label', alt: 'alt', placeholder: 'placeholder', content: 'content' };
const labels = {
  ko: {
    time: '일본 시간', amount: '참고 합계', copied: '견적을 복사했습니다.', selectCopy: '합계를 선택했습니다. 복사 단축키를 사용하세요.',
    tiers: { oneMonth: '1개월 단가', twoToFiveMonths: '2–5개월 단가', sixMonthsOrMore: '6개월 이상 단가' },
    tier: (quantity, unit) => `합계 ${quantity}개월분 · ${unit} 적용`,
  },
  ja: {
    time: '日本時間', amount: '参考合計', copied: '試算金額をコピーしました。', selectCopy: '合計を選択しました。コピーのショートカットを使用してください。',
    tiers: { oneMonth: '1か月の単価', twoToFiveMonths: '2〜5か月の単価', sixMonthsOrMore: '6か月以上の単価' },
    tier: (quantity, unit) => `合計${quantity}か月分・${unit}を適用`,
  },
};
let language = 'ko';

function applyLanguage(root) {
  const selector = ['[data-ja]', ...Object.keys(translatedAttributes).map(key => `[data-ja-${key}]`)].join(',');
  for (const node of root.querySelectorAll(selector)) {
    if (!translations.has(node)) {
      translations.set(node, {
        text: node.dataset.ja === undefined ? null : node.textContent,
        attributes: Object.fromEntries(Object.entries(translatedAttributes).map(([key, attr]) => [key, node.getAttribute(attr)])),
      });
    }
    const original = translations.get(node);
    if (original.text !== null) node.textContent = language === 'ja' ? node.dataset.ja : original.text;
    for (const [key, attr] of Object.entries(translatedAttributes)) {
      const japanese = node.getAttribute(`data-ja-${key}`);
      if (japanese !== null) node.setAttribute(attr, language === 'ja' ? japanese : original.attributes[key]);
    }
  }
}

function yen(amount) {
  return `¥${formatCurrency.format(amount)}`;
}

function addEstimateRow() {
  const row = estimateTemplate.content.firstElementChild.cloneNode(true);
  const dose = row.querySelector('.estimate-dose');
  const quantity = row.querySelector('.estimate-quantity');
  for (const { dose: value } of monthly) dose.add(new Option(`${value} mg`, value));
  for (let value = 1; value <= maxMonths; value += 1) quantity.add(new Option(value, value));
  estimateRows.append(row);
  applyLanguage(row);
  return dose;
}

function updateEstimate() {
  const items = [...estimateRows.children].map(row => ({
    row,
    dose: Number(row.querySelector('.estimate-dose').value),
    quantity: row.querySelector('.estimate-quantity'),
  }));
  const totalMonths = items.reduce((total, item) => total + Number(item.quantity.value), 0);
  const tier = totalMonths >= 6 ? 'sixMonthsOrMore' : totalMonths >= 2 ? 'twoToFiveMonths' : 'oneMonth';
  let base = 0;

  for (const { row, dose, quantity } of items) {
    const amount = Number(quantity.value);
    const subtotal = monthly.find(item => item.dose === dose)[tier] * amount;
    base += subtotal;
    row.querySelector('.estimate-line-price').textContent = yen(subtotal);
    row.querySelector('.estimate-remove').hidden = items.length === 1;
    const available = maxMonths - totalMonths + amount;
    for (const option of quantity.options) option.disabled = Number(option.value) > available;
  }

  const shipping = estimateRegion.checked ? fees.regionalShipping : fees.standardShipping;
  const documentFee = estimateCertificate.checked ? fees.customsCertificate : 0;
  const copy = labels[language];
  estimateAdd.disabled = totalMonths >= maxMonths;
  document.getElementById('estimate-tier').textContent = copy.tier(totalMonths, copy.tiers[tier]);
  document.getElementById('estimate-shipping-row').hidden = shipping === 0;
  document.getElementById('estimate-shipping').textContent = yen(shipping);
  document.getElementById('estimate-document-row').hidden = documentFee === 0;
  document.getElementById('estimate-document').textContent = yen(documentFee);
  estimateGrand.textContent = yen(base + shipping + documentFee);
  estimateCopyStatus.textContent = '';
}

function filterFaq() {
  const query = faqSearch.value.trim().normalize('NFKC').toLocaleLowerCase(language);
  const category = faqCategory.value;
  let visible = 0;
  for (const item of faqItems) {
    const matchesCategory = category === 'all' || item.dataset.topic === category;
    item.hidden = !matchesCategory || !item.textContent.normalize('NFKC').toLocaleLowerCase(language).includes(query);
    if (!item.hidden) visible += 1;
  }
  document.getElementById('faq-no-results').hidden = visible !== 0;
}

function updatePickupOptions() {
  for (const option of bookingPickup.options) {
    const available = !option.dataset.bookingMode || option.dataset.bookingMode === bookingMode.value;
    option.hidden = !available;
    option.disabled = !available || option.hasAttribute('data-unavailable');
  }
  if (bookingPickup.selectedOptions[0]?.disabled) bookingPickup.selectedIndex = 0;
}

function updateBookingResult() {
  const selectedDate = new Date(`${bookingDate.value}T12:00:00+09:00`);
  const date = new Intl.DateTimeFormat(language, {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
  }).format(selectedDate);
  bookingDateTime.textContent = `${date} ${bookingTime.value} (${labels[language].time})`;
  bookingModeResult.textContent = bookingMode.selectedOptions[0].textContent;
  bookingPickupResult.textContent = bookingPickup.selectedOptions[0].textContent;
}

const languageButtons = [...document.querySelectorAll('[data-language]')];
for (const button of languageButtons) {
  button.addEventListener('click', () => {
    language = button.dataset.language;
    document.documentElement.lang = language;
    for (const option of languageButtons) option.setAttribute('aria-pressed', String(option === button));
    applyLanguage(document);
    updateEstimate();
    if (!bookingResult.hidden) updateBookingResult();
    filterFaq();
  });
}

estimateAdd.addEventListener('click', () => {
  const select = addEstimateRow();
  updateEstimate();
  select.focus();
});
estimateRows.addEventListener('click', event => {
  const remove = event.target.closest('.estimate-remove');
  if (!remove) return;
  remove.closest('.estimate-row').remove();
  updateEstimate();
  estimateAdd.focus();
});
for (const field of [estimateRows, estimateRegion, estimateCertificate]) field.addEventListener('change', updateEstimate);
document.getElementById('estimate-copy').addEventListener('click', async () => {
  const copy = labels[language];
  try {
    await navigator.clipboard.writeText(`${copy.amount} ${estimateGrand.textContent}`);
    estimateCopyStatus.textContent = copy.copied;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(estimateGrand);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    estimateCopyStatus.textContent = copy.selectCopy;
  }
});
addEstimateRow();
updateEstimate();

faqSearch.addEventListener('input', filterFaq);
faqCategory.addEventListener('change', filterFaq);

const routePanels = [...document.querySelectorAll('[data-care-route]')];
const routeChoices = [...document.querySelectorAll('[data-route-choice]')];
const routeAnchors = {
  '#guide-online': 'online',
  '#guide-visit': 'visit',
  '#guide-prepare': 'online',
  '#guide-receive': 'online',
};

function showRoute(route) {
  for (const panel of routePanels) panel.hidden = panel.dataset.careRoute !== route;
  for (const choice of routeChoices) {
    if (choice.dataset.routeChoice === route) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  }
}

function revealAnchor(hash) {
  const route = routeAnchors[hash];
  if (route) showRoute(route);
  const disclosure = document.getElementById(hash.slice(1))?.closest('details');
  if (disclosure) disclosure.open = true;
}

for (const link of document.querySelectorAll('a[href^="#"]')) {
  if (link.classList.contains('skip-link')) continue;
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.dataset.routeChoice) {
      event.preventDefault();
      showRoute(link.dataset.routeChoice);
      history.replaceState(history.state, '', link.hash);
      return;
    }
    if (link.dataset.bookingRoute) {
      bookingMode.value = link.dataset.bookingRoute;
      updatePickupOptions();
      bookingResult.hidden = true;
      bookingForm.hidden = false;
    }
    revealAnchor(link.hash);
  });
}

showRoute('online');
revealAnchor(location.hash);
window.addEventListener('hashchange', () => revealAnchor(location.hash));
bookingMode.addEventListener('change', updatePickupOptions);
updatePickupOptions();

bookingDate.value = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(Date.now() + 86_400_000);

bookingForm.addEventListener('submit', event => {
  event.preventDefault();
  updateBookingResult();
  bookingForm.hidden = true;
  bookingResult.hidden = false;
  bookingResultTitle.focus();
});

document.getElementById('booking-again').addEventListener('click', () => {
  bookingResult.hidden = true;
  bookingForm.hidden = false;
  bookingDate.focus();
});

document.getElementById('booking-submit').disabled = false;
