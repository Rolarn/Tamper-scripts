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
  const scrolls = [];
  w.scrollTo = (x, y) => scrolls.push([x, y]);
  w.eval(SRC);
  const tap = () => img.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  return { w, img, body: w.document.body, tap, scrolls };
}

test('Картинка открывается по размеру экрана / image opens fitted to the screen', () => {
  const { w, body } = page('image/jpeg');
  assert.equal(body.classList.contains('tmx-fit'), true);
  assert.equal(w.document.querySelector('meta[name="viewport"]').content, 'width=device-width, initial-scale=1');
  assert.match(w.document.querySelector('style').textContent, /max-width: 100vw !important/);
});

test('Тап — исходный размер, ещё тап — снова по экрану / tap toggles original size and back', () => {
  const { body, tap, scrolls } = page('image/png');
  tap();
  assert.equal(body.classList.contains('tmx-full'), true);
  assert.equal(body.classList.contains('tmx-fit'), false);
  assert.equal(scrolls.length, 1, 'прокрутка к месту тапа / scrolls to the tapped point');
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
