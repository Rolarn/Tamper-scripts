import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const SRC = await readFile(new URL('../scripts/image-fit/image-fit.user.js', import.meta.url), 'utf8');

// Модель страницы-картинки браузера: в body одна картинка. / Model of a browser image document: one img in body.
function page(contentType, { naturalWidth = 3000, naturalHeight = 2000 } = {}) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><img src="https://cdn.example/big.jpg"></body></html>',
    { url: 'https://cdn.example/big.jpg', runScripts: 'outside-only' });
  const w = dom.window;
  Object.defineProperty(w.document, 'contentType', { value: contentType });
  const img = w.document.querySelector('img');
  Object.defineProperty(img, 'naturalWidth', { value: naturalWidth });
  Object.defineProperty(img, 'naturalHeight', { value: naturalHeight });
  w.eval(SRC);
  const tap = () => img.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  return { w, img, body: w.document.body, tap };
}

test('Картинка открывается по размеру экрана / image opens fitted to the screen', () => {
  const { w, body } = page('image/jpeg');
  assert.equal(body.classList.contains('tmx-fit'), true);
  assert.equal(w.document.querySelector('meta[name="viewport"]').content, 'width=device-width, initial-scale=1');
  assert.match(w.document.querySelector('style').textContent, /max-width: 100vw !important/);
});

test('Тап — исходный размер, ещё тап — снова по экрану / tap toggles original size and back', () => {
  const { body, tap } = page('image/png');
  tap();
  assert.equal(body.classList.contains('tmx-full'), true);
  assert.equal(body.classList.contains('tmx-fit'), false);
  tap();
  assert.equal(body.classList.contains('tmx-fit'), true);
});

test('Маленькая картинка: переключать нечего / small image: nothing to toggle', () => {
  const { body, tap } = page('image/webp', { naturalWidth: 300, naturalHeight: 200 });
  tap();
  assert.equal(body.classList.contains('tmx-fit'), true);
});

test('Обычные страницы и SVG не трогаем / regular pages and SVG are left alone', () => {
  for (const type of ['text/html', 'image/svg+xml']) {
    const { w, body } = page(type);
    assert.equal(body.classList.contains('tmx-fit'), false, type);
    assert.equal(w.document.querySelector('style'), null, type);
  }
});

// ---------- Просмотрщик на реакторе (1.1.0) / Reactor viewer (1.1.0) ----------

const FULL = 'https://img1.reactor.cc/pics/post/full/pic-1.jpeg';
const THUMB = 'https://img1.reactor.cc/pics/post/pic-1.jpeg';

function sitePage(url = 'https://reactor.cc/') {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <a id="post" href="${FULL}"><img src="${THUMB}"></a>
    <a id="tag" href="https://reactor.cc/tag/x"><img src="https://img1.reactor.cc/pics/avatar/tag/1"></a>
  </body></html>`, { url, runScripts: 'outside-only' });
  const w = dom.window;
  const site = { popups: 0 };
  // Сайт открывает картинку в своём окне. / The site opens images in its own popup.
  for (const a of w.document.querySelectorAll('a')) a.addEventListener('click', (e) => { e.preventDefault(); site.popups++; });
  w.eval(SRC);
  const click = (sel, init = {}) => w.document.querySelector(sel)
    .dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
  return { w, site, click, viewer: () => w.document.querySelector('.tmx-viewer') };
}

test('Реактор: тап по картинке открывает просмотрщик вместо окна сайта / tap opens our viewer, not the site popup', () => {
  for (const url of ['https://reactor.cc/', 'https://anime.reactor.cc/post/1', 'https://joyreactor.cc/']) {
    const { w, site, click, viewer } = sitePage(url);
    click('#post img');
    assert.ok(viewer(), url);
    assert.equal(site.popups, 0);
    assert.equal(viewer().querySelector('img').src, THUMB, 'сразу видна картинка из поста / post image shown at once');
    assert.ok(w.document.documentElement.classList.contains('tmx-viewer-open'));
  }
});

test('Реактор: закрытие — фоном, кнопкой и жестом «назад» / closes by backdrop, button and back', () => {
  for (const how of ['.tmx-viewer', '.tmx-viewer-close', 'back']) {
    const { w, click, viewer } = sitePage();
    click('#post img');
    if (how === 'back') w.dispatchEvent(new w.Event('popstate'));
    else click(how);
    assert.equal(viewer(), null, how);
    assert.equal(w.document.querySelector('.tmx-viewer-close'), null, how);
    assert.equal(w.document.documentElement.classList.contains('tmx-viewer-open'), false, how);
  }
});

test('Реактор: другие ссылки и Ctrl+клик — сайту / other links and Ctrl+click stay with the site', () => {
  const { site, click, viewer } = sitePage();
  click('#tag img');
  click('#post img', { ctrlKey: true });
  assert.equal(viewer(), null);
  assert.equal(site.popups, 2);
});

test('Чужие сайты не затрагиваются / other sites are not affected', () => {
  for (const url of ['https://example.com/', 'https://notreactor.cc/']) {
    const { site, click, viewer } = sitePage(url);
    click('#post img');
    assert.equal(viewer(), null, url);
    assert.equal(site.popups, 1);
  }
});
