// Прогон скрипта на модели страницы Inoreader с поддельной сетью.
// Runs the script against a simulated Inoreader page with a fake network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const SRC = await readFile(new URL('../scripts/inoreader-photo-inline/inoreader-photo-inline.user.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PHOTO = '{"1":"Photo_Tumblr"}';
const OTHER = '{"2":"IT"}';
const entry = (id, href, tags) => `<div id="article_${id}" class="ar" data-tags='${tags}'>
  <div class="article_header"><div class="article_header_text"><a id="burl_${id}" href="${href}"><span class="article_header_title">Title ${id}</span></a></div></div>
  <div class="article_full_contents" style="display:none"></div></div>`;

function setup(src = SRC) {
  const dom = new JSDOM(`<body><div id="reader_pane">
    ${entry(1, 'https://someblog.tumblr.com/post/831719253556248576', PHOTO)}
    ${entry(2, 'https://gone.tumblr.com/post/111111222222', PHOTO)}
    ${entry(3, 'https://gone.tumblr.com/post/333333444444', PHOTO)}
    ${entry(4, 'https://news.example/x', OTHER)}
    ${entry(5, 'https://news.example/y', OTHER)}
  </div></body>`, { url: 'https://www.inoreader.com/feed/abc', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  const io = { opened: [], downloads: [], requests: [] };

  w.open = (u) => { io.opened.push(u); return {}; };
  w.URL.createObjectURL = () => 'blob:x';
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { if (this.download) io.downloads.push(this.download); };
  w.GM_registerMenuCommand = () => {};
  w.GM_setClipboard = () => {};
  w.GM_xmlhttpRequest = (o) => {
    io.requests.push(o.url);
    setTimeout(() => {
      if (o.responseType === 'blob') return o.onload({ status: 200, response: new w.Blob(['x'], { type: 'image/png' }) });
      if (o.url.includes('someblog.tumblr.com/api')) {
        return o.onload({ status: 200, responseText: 'var tumblr_api_read = ' + JSON.stringify({ posts: [{
          slug: 'ave-estel', 'regular-title': '',
          'regular-body': '<div class="npf_row"><figure><img src="https://64.media.tumblr.com/a/b/s640x960/f.png" ' +
            'srcset="https://64.media.tumblr.com/a/b/s640x960/f.png 640w, https://64.media.tumblr.com/a/b/s1280x1920/f.png 1280w"/>' +
            '</figure></div><p>Ave Estel </p>',
        }] }) + ';' });
      }
      return o.onload({ status: 404, responseText: '' }); // удалённые посты / deleted posts
    }, 5);
  };

  // Модель Inoreader: тап по строке раскрывает запись и сворачивает остальные.
  // Inoreader model: tapping a row expands that entry and collapses the others.
  w.document.addEventListener('mouseup', (e) => {
    const art = e.target.closest('.ar');
    if (!art) return;
    for (const fc of w.document.querySelectorAll('.article_full_contents')) fc.style.display = 'none';
    const fc = art.querySelector('.article_full_contents');
    if (!fc.querySelector('.orig')) {
      // У записи 2 есть превью Inoreader: src — его копия, data-original-src — заглушка Tumblr.
      // Entry 2 has an Inoreader preview: src = Inoreader copy, data-original-src = Tumblr placeholder.
      const preview = art.id === 'article_2'
        ? '<img src="https://www.inoreader.com/camo/abc/prev.jpg" data-original-src="https://64.media.tumblr.com/p/q/s500x750/removed.jpg">'
        : '';
      fc.insertAdjacentHTML('afterbegin', `<div class="orig">toolbar${preview}</div>`);
    }
    fc.style.display = '';
  });

  w.eval(src);
  return { w, io, $: (s) => w.document.querySelector(s) };
}

test('Inoreader: полный сценарий / full flow', async (t) => {
  const { w, io, $ } = setup();
  await sleep(200);
  const main = $('.tmx-fab .tmx-fab-save');
  const next = $('.tmx-fab .tmx-fab-skip');

  await t.test('кнопки видны, ничего не открыто / buttons visible, nothing open', () => {
    assert.equal($('.tmx-fab').style.display, 'flex');
    assert.equal(main.disabled, true);
  });

  next.click();
  await sleep(400);

  await t.test('берётся самый большой размер / largest size is used', () => {
    assert.match($('#article_1 .tmx-box img').src, /s1280x1920\/f\.png$/);
    assert.equal(main.disabled, false);
    assert.equal(main.classList.contains('tmx-normal'), false);
  });

  await t.test('следующие записи подгружаются заранее / upcoming entries are prefetched', () => {
    assert.ok(io.requests.some((u) => u.includes('gone.tumblr.com')));
  });

  await t.test('фото-папка: кнопка «открыть пост» открывает без перехода / photo folder: open-post button, no advance', () => {
    const tabBtn = $('.tmx-fab .tmx-fab-tab');
    assert.equal(tabBtn.style.display, 'flex');
    tabBtn.click();
    assert.equal(io.opened.at(-1), 'https://someblog.tumblr.com/post/831719253556248576');
    assert.notEqual($('#article_1 .article_full_contents').style.display, 'none', 'запись осталась открытой / entry stays open');
  });

  main.click();
  await sleep(500);

  await t.test('имя файла из подписи, затем переход / caption file name, then next entry', () => {
    assert.equal(io.downloads[0], 'Ave Estel_248576.png');
    assert.notEqual($('#article_2 .article_full_contents').style.display, 'none');
  });

  await sleep(300);

  await t.test('удалённый пост: вид Inoreader и сохранение его копии / deleted post: native view, saves Inoreader copy', async () => {
    const fc = $('#article_2 .article_full_contents');
    assert.equal($('#article_2 .tmx-box'), null);
    assert.equal(fc.classList.contains('tmx-photo'), false);
    assert.ok($('#article_2 .orig img'));
    assert.equal(main.disabled, false);
    main.click();
    await sleep(500);
    assert.ok(io.requests.includes('https://www.inoreader.com/camo/abc/prev.jpg'));
    assert.equal(io.downloads[1], 'Title 2_222222.png');
  });

  await sleep(300);

  await t.test('удалённый пост без превью: кнопка «открыть пост» / no preview: main button opens the post', async () => {
    assert.equal($('#article_3 .tmx-box'), null);
    assert.ok($('#article_3 .tmx-skip'));
    assert.equal(main.classList.contains('tmx-normal'), true);
    assert.equal(main.disabled, false);
    await sleep(400);
    assert.equal($('#article_3 .tmx-box'), null, 'скрипт не берётся повторно / not picked up again');
  });

  next.click();
  await sleep(400);

  await t.test('обычная лента: открыть пост без автоперехода / regular feed: open post, no auto-advance', async () => {
    assert.equal($('#article_4 .tmx-box'), null);
    assert.equal(main.classList.contains('tmx-normal'), true);
    assert.equal($('.tmx-fab .tmx-fab-tab').style.display, 'none', 'без дубля в обычной ленте / no duplicate in regular feeds');
    main.click();
    await sleep(50);
    assert.equal(io.opened.at(-1), 'https://news.example/x');
    assert.notEqual($('#article_4 .article_full_contents').style.display, 'none');
  });

  await t.test('в покое скрипт не трогает страницу / idle script does not touch the page', async () => {
    let mutations = 0;
    const mo = new w.MutationObserver((list) => { mutations += list.length; });
    mo.observe(w.document.body, { childList: true, subtree: true, attributes: true });
    await sleep(600);
    mo.disconnect();
    assert.equal(mutations, 0);
  });

  w.close();
});

// ---------- Перескоки и кнопка «назад» (2.2.0) / Jumps and the back button (2.2.0) ----------

// jsdom не создаёт «настоящих» кликов — для этих тестов проверку isTrusted снимаем.
// jsdom cannot create trusted clicks, so the isTrusted check is lifted for these tests.
const TRUSTING_SRC = SRC.replaceAll('e.isTrusted', 'true');

function tapTitle(w, id) {
  const a = w.document.getElementById('burl_' + id);
  a.dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
  a.dispatchEvent(new w.MouseEvent('mouseup', { bubbles: true, cancelable: true })); // Inoreader раскрывает / Inoreader expands
  a.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

const isOpenEntry = ($, id) => $(`#article_${id} .article_full_contents`).style.display !== 'none';

test('Тап по заголовку свёрнутой записи открывает её, а не следующую / tapping a collapsed title opens that entry, not the next', async () => {
  const { w, $ } = setup(TRUSTING_SRC);
  await sleep(100);
  tapTitle(w, 1);
  await sleep(500);
  assert.equal(isOpenEntry($, 1), true);
  assert.equal(isOpenEntry($, 2), false);
  w.close();
});

test('Тап по заголовку уже открытой записи — пост и следующая запись / tapping an open title opens the post and moves on', async () => {
  const { w, $ } = setup(TRUSTING_SRC);
  await sleep(100);
  $('.tmx-fab .tmx-fab-skip').click(); // открыть первую запись / open the first entry
  await sleep(300);
  tapTitle(w, 1);
  await sleep(500);
  assert.equal(isOpenEntry($, 2), true);
  w.close();
});

test('Кнопка «предыдущая запись» / previous-entry button', async () => {
  const { w, $ } = setup();
  await sleep(100);
  const prev = $('.tmx-fab .tmx-fab-prev');
  const next = $('.tmx-fab .tmx-fab-skip');
  assert.equal(prev.disabled, true, 'ничего не открыто / nothing open');
  next.click();
  await sleep(300);
  assert.equal(prev.disabled, true, 'первая запись / first entry');
  next.click();
  await sleep(300);
  assert.equal(isOpenEntry($, 2), true);
  assert.equal(prev.disabled, false);
  prev.click();
  await sleep(300);
  assert.equal(isOpenEntry($, 1), true);
  assert.equal(isOpenEntry($, 2), false);
  w.close();
});

test('Кнопки: квадратная зона нажатия с кружком внутри / buttons: square hit area with a circle inside', async () => {
  const { w } = setup();
  await sleep(100);
  const buttons = [...w.document.querySelectorAll('.tmx-fab button')];
  assert.deepEqual(buttons.map((b) => b.className.split(' ')[0]), ['tmx-fab-tab', 'tmx-fab-prev', 'tmx-fab-save', 'tmx-fab-skip']);
  for (const b of buttons) assert.ok(b.querySelector(':scope > .tmx-dot > svg'), b.className);
  w.close();
});
