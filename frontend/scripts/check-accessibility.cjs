// Run from any directory: node frontend/scripts/check-accessibility.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');

// Catch missing semantics on either portfolio and every hobby page.
for (const page of ['index.html', 'index-pro.html', 'frontend/games.html', 'frontend/geography.html', 'frontend/military.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.match(html, /<a class="skip-link" href="#main-content">/, page);
  assert.match(html, /<main id="main-content" tabindex="-1">/, page);
  assert.equal((html.match(/<main\b/g) || []).length, 1, page);
  assert.match(html, /<a class="header__logo-container" href="[^"#]+"/, page);
  assert.match(html, /<button type="button" class="header__main-ham-menu-cont"[^>]*aria-expanded="false"[^>]*aria-controls="mobile-navigation"/, page);
  assert.match(html, /<nav id="mobile-navigation"/, page);
  if (!page.startsWith('frontend/')) {
    assert.match(html, /<dialog[^>]*aria-labelledby="journey-modal-title"/, page);
    assert.match(html, /id="contact-form-msg"[^>]*role="status"/, page);
  }
}

// Exercise actual menu, focus and dialog handlers in a small DOM substitute.
// Native browser focus trapping and screen reader announcements still need manual checks.
let active;
function element(tag = 'div') {
  const classes = new Set();
  return {
    tag, children: [], attrs: {}, listeners: {}, dataset: {},
    classList: {
      add: name => classes.add(name), remove: name => classes.delete(name),
      contains: name => classes.has(name),
      toggle(name, on) { if (on) classes.add(name); else classes.delete(name); }
    },
    style: { setProperty() {} },
    setAttribute(name, value) { this.attrs[name] = value; },
    getAttribute(name) { return this.attrs[name] ?? null; },
    hasAttribute(name) { return name in this.attrs; },
    addEventListener(name, handler) { this.listeners[name] = handler; },
    removeEventListener(name) { delete this.listeners[name]; },
    appendChild(child) { this.children.push(child); },
    focus(options) { active = this; this.focusOptions = options; },
    querySelector() { return this.heading || null; },
    getBoundingClientRect() { return { height: 88 }; },
    showModal() { this.open = true; }, close() { this.open = false; },
    set innerHTML(value) { this.children = []; },
  };
}
const header = element(), menu = element(), toggle = element('button');
const hamburger = element('img'), closeIcon = element('img'), mobileLink = element('li');
const dialog = element('dialog'), status = element('p');
const selectors = {
  '.header': header, '.header__content': header,
  '.header__main-ham-menu-cont': toggle, '.header__sm-menu': menu,
  '.header__main-ham-menu': hamburger, '.header__main-ham-menu-close': closeIcon,
};
const ids = { journeyModal: dialog, 'contact-form-msg': status };
const document = Object.assign(element(), {
  readyState: 'loading', documentElement: element('html'), body: element('body'),
  querySelector: selector => selectors[selector] || null,
  querySelectorAll: selector => selector === '.header__sm-menu-link' ? [mobileLink] : [],
  getElementById: id => ids[id] || null, createElement: element,
});
const context = vm.createContext({
  document, CONFIG: {}, location: new URL('http://localhost:8080/index.html'), URL,
  history: { pushState() {} },
  window: { scrollY: 0, innerHeight: 900, scrollTo() {}, addEventListener() {}, matchMedia: () => ({ matches: true, addEventListener() {} }) },
  requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout, clearTimeout,
});
vm.runInContext(fs.readFileSync(path.join(root, 'frontend/index.js'), 'utf8'), context);

toggle.listeners.click();
assert.equal(toggle.getAttribute('aria-expanded'), 'true');
assert.ok(menu.classList.contains('header__sm-menu--active'));
header.listeners.keydown({ key: 'Escape' });
assert.equal(toggle.getAttribute('aria-expanded'), 'false');
assert.equal(active, toggle, 'Escape returns focus to the menu button');
toggle.listeners.click();
mobileLink.listeners.click();
assert.equal(toggle.getAttribute('aria-expanded'), 'false', 'Navigation closes the menu');

const section = element('section');
section.heading = element('h2');
context.sectionUnderTest = section;
vm.runInContext('focusSection(sectionUnderTest)', context);
assert.equal(active, section.heading, 'Section navigation focuses its heading');
assert.equal(active.getAttribute('tabindex'), '-1', 'Heading is not an extra Tab stop');
assert.equal(active.focusOptions.preventScroll, true, 'Focus preserves the custom scroll animation');

// Activating an actual section link must invoke that focus transfer.
ids.about = section;
section.getBoundingClientRect = () => ({ top: 400 });
document.documentElement.scrollHeight = 3000;
const link = element('a');
link.href = 'http://localhost:8080/index.html#about';
let prevented = false;
active = toggle;
document.listeners.click({
  target: { closest: () => link }, button: 0,
  preventDefault() { prevented = true; },
});
assert.ok(prevented, 'Section activation uses the smooth navigation handler');
assert.equal(active, section.heading, 'Section activation transfers focus');

for (const url of [undefined, 'https://example.com']) {
  context.cardUnderTest = { title: 'Keyboard-accessible details', url };
  vm.runInContext('openJourneyModal(cardUnderTest)', context);
  const close = dialog.children.find(child => child.className === 'journey-modal__close');
  assert.ok(close, 'Details always have a close button, even without a source link');
  assert.equal(close.textContent, '\u00d7');
  assert.equal(close.getAttribute('aria-label'), 'Close card details');
  assert.equal(active, close, 'Opening details focuses Close');
  const panel = dialog.children.find(child => child.className === 'journey-modal__panel');
  assert.ok(panel, 'Card scrolls separately from the close control');
  assert.ok(!panel.children.includes(close), 'Close control stays outside the card');
  const body = panel.children.find(child => child.className === 'journey-modal__body');
  assert.ok(body.children.some(child => child.id === 'journey-modal-title'));
  let stopped = false;
  close.listeners.click({ stopPropagation() { stopped = true; } });
  assert.ok(stopped);
  assert.equal(dialog.open, false);
}
const card = vm.runInContext('createCardNode(cardUnderTest)', context);
assert.equal(card.getAttribute('tabindex'), '0', 'Cards remain keyboard reachable');
card.listeners.keydown({ key: 'Enter', target: { closest: () => null }, preventDefault() {} });
assert.equal(dialog.open, true, 'Enter still opens card details');
vm.runInContext('closeJourneyModal()', context);
card.listeners.keydown({ key: 'Enter', target: { closest: () => link }, preventDefault() {} });
assert.equal(dialog.open, false, 'Source links do not accidentally open details');
vm.runInContext("showFormMsg('Delivery failed', false)", context);
assert.equal(status.textContent, 'Delivery failed');
assert.equal(status.dataset.state, 'error');
console.log('Accessibility markup and interaction checks passed (5 pages).');
