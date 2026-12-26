// ==UserScript==
// @name            Image fit: opened images fit the screen
// @name:ru         Картинки по размеру экрана
// @namespace       https://github.com/Rolarn/Tamper-scripts
// @version         1.1.0
// @description     When an image is opened on its own (a direct link to a .jpg/.png/.webp…), it is shrunk to fit the screen. On reactor.cc, images in posts open in a viewer that fits the screen. Tap toggles between "fit" and the original size.
// @description:ru  Картинка, открытая отдельно (прямая ссылка на .jpg/.png/.webp…), уменьшается до размера экрана. На reactor.cc картинки из постов открываются в просмотрщике по размеру экрана. Тап переключает «по экрану» и исходный размер.
// @author          Rolarn
// @license         MIT
// @homepageURL     https://github.com/Rolarn/Tamper-scripts/tree/main/scripts/image-fit
// @homepage        https://github.com/Rolarn/Tamper-scripts/tree/main/scripts/image-fit
// @supportURL      https://github.com/Rolarn/Tamper-scripts/issues
// @updateURL       https://raw.githubusercontent.com/Rolarn/Tamper-scripts/main/scripts/image-fit/image-fit.meta.js
// @downloadURL     https://raw.githubusercontent.com/Rolarn/Tamper-scripts/main/scripts/image-fit/image-fit.user.js
// @match           *://*/*
// @grant           none
// @run-at          document-end
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // ================= НАСТРОЙКИ / SETTINGS =================
  // Сайты, где картинки из постов открываем в своём просмотрщике (вместе с поддоменами).
  // Sites whose post images open in our viewer (subdomains included).
  const VIEWER_SITES = ['reactor.cc', 'joyreactor.cc', 'joyreactor.com'];
  // Длинные картинки (комиксы-«простыни»): если высота больше ширины во столько раз, вписываем
  // по ширине и листаем вниз — целиком на экране их было бы не прочитать.
  // Long strips: if height / width exceeds this, fit the width and scroll down instead — fitted
  // whole they would be unreadable.
  const LONG_STRIP_RATIO = 3;
  // =========================================================

  const type = document.contentType || '';
  const host = location.hostname;
  if (type.startsWith('image/')) {
    // SVG — это документ, а не картинка. / SVG is a document, not an image.
    if (!type.includes('svg')) setupImageDocument();
  } else if (VIEWER_SITES.some((site) => host === site || host.endsWith('.' + site))) {
    setupViewer();
  }

  // =========================================================
  // Картинка открыта отдельно / An image opened on its own
  // =========================================================
  // «Страница-картинка», которую браузер строит сам для прямой ссылки на изображение. На обычных
  // страницах общее правило «все картинки не шире экрана» не применяем: оно ломает карты, слайдеры
  // и галереи с увеличением.
  // The image document a browser builds for a direct image link. Regular pages get no blanket
  // "no image wider than the screen" rule: it breaks maps, sliders and zoomable galleries.
  function setupImageDocument() {
    const img = document.body?.querySelector('img');
    if (!img) return;

    // Мобильный браузер по умолчанию считает страницу шириной ~980 px — тогда «ширина экрана» в CSS
    // не совпадает с настоящей. Ширина по устройству; увеличивать пальцами по-прежнему можно.
    // Mobile browsers assume a ~980 px wide page by default, so CSS "screen width" would not match
    // the real one. Use the device width; pinch zoom still works.
    if (!document.querySelector('meta[name="viewport"]')) {
      const meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1';
      (document.head || document.documentElement).appendChild(meta);
    }

    // Прокручивается body, а не вся страница: иначе мобильный браузер отдаляет страницу под большую
    // картинку, и исходный размер не виден.
    // body scrolls instead of the page: otherwise a mobile browser zooms the page out to the large
    // image and the original size is never seen.
    // !important — потому что браузер сам вешает на картинку свои классы и размеры.
    // !important because the browser puts its own classes and sizes on the image.
    const css = document.createElement('style');
    css.textContent = `
      html { overflow: hidden !important; background: #111 !important; }
      body { position: fixed; inset: 0; margin: 0 !important; padding: 0 !important; width: auto !important;
             height: auto !important; background: #111 !important; }
      body.tmx-fit { display: flex !important; align-items: center; justify-content: center; overflow: hidden; }
      body.tmx-fit img { max-width: 100vw !important; max-height: 100vh !important; max-height: 100dvh !important;
                         width: auto !important; height: auto !important; object-fit: contain; margin: auto !important;
                         cursor: zoom-in; }
      body.tmx-full { display: block !important; overflow: auto; }
      body.tmx-full img { max-width: none !important; max-height: none !important; width: auto !important;
                          height: auto !important; margin: 0 !important; cursor: zoom-out; }
    `;
    (document.head || document.documentElement).appendChild(css);

    let fit = true;
    const apply = () => {
      document.body.classList.toggle('tmx-fit', fit);
      document.body.classList.toggle('tmx-full', !fit);
    };
    apply();

    // Тап — переключить «по экрану» ↔ «исходный размер». Свой переключатель браузера гасим,
    // иначе он сработает вместе с нашим и вернёт всё обратно.
    // Tap toggles "fit" ↔ "original size". The browser's own toggle is stopped, otherwise it would
    // fire along with ours and undo it.
    img.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      // Картинка и так меньше экрана — переключать нечего. / Already smaller than the screen: nothing to toggle.
      if (fit && img.naturalWidth <= window.innerWidth && img.naturalHeight <= window.innerHeight) return;
      // Точку тапа считаем до смены размера. / Take the tapped point before the size changes.
      const r = img.getBoundingClientRect();
      const fx = r.width ? (e.clientX - r.left) / r.width : 0.5;
      const fy = r.height ? (e.clientY - r.top) / r.height : 0.5;
      fit = !fit;
      apply();
      // Исходный размер открываем в точке тапа, «по экрану» — без остатка прокрутки.
      // Original size opens at the tapped point; "fit" keeps no leftover scroll.
      document.body.scrollLeft = fit ? 0 : img.clientWidth * fx - document.body.clientWidth / 2;
      document.body.scrollTop = fit ? 0 : img.clientHeight * fy - document.body.clientHeight / 2;
    }, true);
  }

  // =========================================================
  // Просмотрщик для сайтов / Viewer for sites
  // =========================================================
  // Реактор открывает картинку в своём окне, и на телефоне она уходит за края. Подстраиваться под
  // чужое окно ненадёжно, поэтому тап по картинке-ссылке перехватываем до сайта и показываем её сами.
  // Reactor opens images in its own popup, where they run off a phone screen. Patching that popup is
  // fragile, so a tap on an image link is taken before the site sees it and shown in our viewer.
  function setupViewer() {
    const IMAGE_LINK_RE = /\/pics\/(?:post|comment)\/.+\.(?:jpe?g|png|gif|webp|bmp)(?:\?|$)/i;
    const OPEN_CLASS = 'tmx-viewer-open'; // по нему video-player-tweaks не трогает видео под окном / tells video-player-tweaks to ignore videos underneath

    const css = document.createElement('style');
    css.textContent = `
      img[src*="/pics/post/"], img[src*="/pics/comment/"] { max-width: 100% !important; height: auto !important; }
      html.${OPEN_CLASS} { overflow: hidden !important; }
      .tmx-viewer { position: fixed; z-index: 2147483647; display: flex; overflow: auto; margin: 0; padding: 0;
                    background: rgba(0,0,0,.93); overscroll-behavior: contain; -webkit-tap-highlight-color: transparent; }
      .tmx-viewer > img { flex: none; margin: auto !important; padding: 0 !important; border: 0 !important;
                    width: auto !important; height: auto !important; max-width: 100% !important;
                    max-height: 100% !important; cursor: zoom-in; }
      .tmx-viewer.tmx-long > img { max-height: none !important; }
      .tmx-viewer.tmx-full > img { max-width: none !important; max-height: none !important; cursor: zoom-out; }
      .tmx-viewer-close { position: fixed; z-index: 2147483647; width: 48px; height: 48px; margin: 0; padding: 0;
                    border: none; border-radius: 50%; background: rgba(0,0,0,.55); color: #fff;
                    font: 24px/48px sans-serif; text-align: center; cursor: pointer; }
    `;
    (document.head || document.documentElement).appendChild(css);

    let box = null;
    let closeBtn = null;
    let img = null;

    // Окно ставим точно на видимую часть страницы: если она увеличена пальцами или шире экрана,
    // обычное «на весь экран» оказалось бы больше самого экрана.
    // Place the viewer over the visible part of the page: if the page is pinch-zoomed or wider than
    // the screen, a plain "full screen" box would be larger than the screen itself.
    function place() {
      if (!box) return;
      const vv = window.visualViewport;
      const r = vv
        ? { x: vv.offsetLeft, y: vv.offsetTop, w: vv.width, h: vv.height }
        : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
      Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      Object.assign(closeBtn.style, { left: r.x + r.w - 56 + 'px', top: r.y + 8 + 'px' });
    }

    function markLong() {
      box?.classList.toggle('tmx-long', img.naturalWidth > 0 && img.naturalHeight / img.naturalWidth > LONG_STRIP_RATIO);
    }

    function toggleSize(e) {
      const full = box.classList.contains('tmx-full');
      // Уже показана в исходном размере — переключать нечего. / Already at original size: nothing to toggle.
      if (!full && img.naturalWidth <= img.clientWidth) return;
      const r = img.getBoundingClientRect();
      const fx = r.width ? (e.clientX - r.left) / r.width : 0.5;
      const fy = r.height ? (e.clientY - r.top) / r.height : 0.5;
      box.classList.toggle('tmx-full', !full);
      // Точка под пальцем остаётся в центре. / Keep the tapped point in the centre.
      box.scrollLeft = img.clientWidth * fx - box.clientWidth / 2;
      box.scrollTop = img.clientHeight * fy - box.clientHeight / 2;
    }

    function open(fullUrl, thumbUrl) {
      if (box) return;
      box = document.createElement('div');
      box.className = 'tmx-viewer';
      img = document.createElement('img');
      img.alt = '';
      img.addEventListener('load', markLong);
      // Сразу показываем уже загруженную картинку из поста, полную подставляем, когда придёт.
      // Не пришла — остаётся картинка из поста.
      // Show the already loaded post image at once and swap in the full one when it arrives.
      // If it never does, the post image stays.
      img.src = thumbUrl || fullUrl;
      if (thumbUrl && thumbUrl !== fullUrl) {
        const target = img;
        const loader = new Image();
        loader.addEventListener('load', () => { if (target === img) target.src = fullUrl; }, { once: true });
        loader.src = fullUrl;
      }
      box.appendChild(img);

      closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'tmx-viewer-close';
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Закрыть / Close');
      closeBtn.addEventListener('click', (e) => { e.stopPropagation(); close(); });
      box.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === img) toggleSize(e); else close();
      });

      document.documentElement.classList.add(OPEN_CLASS);
      document.body.append(box, closeBtn);
      place();
      markLong();
      // Запись в истории — чтобы жест «назад» закрывал картинку, а не уводил со страницы.
      // A history entry, so the back gesture closes the image instead of leaving the page.
      history.pushState({ tmxViewer: true }, '');
    }

    function remove() {
      if (!box) return;
      box.remove();
      closeBtn.remove();
      box = closeBtn = img = null;
      document.documentElement.classList.remove(OPEN_CLASS);
    }

    function close() {
      remove();
      if (history.state?.tmxViewer) history.back();
    }

    window.addEventListener('popstate', remove);
    window.addEventListener('resize', place, { passive: true });
    window.addEventListener('keydown', (e) => { if (box && e.key === 'Escape') close(); });

    // Перехват на window (capture) — раньше обработчиков сайта. Клики с Ctrl, Shift и средней
    // кнопкой оставляем браузеру: ими открывают новую вкладку.
    // Capture on window runs before the site's handlers. Ctrl/Shift/middle clicks stay with the
    // browser: they open a new tab.
    window.addEventListener('click', (e) => {
      if (e.button || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
      const link = e.target.closest?.('a[href]');
      const thumb = link?.querySelector('img');
      if (!thumb || !IMAGE_LINK_RE.test(link.href)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      open(link.href, thumb.currentSrc || thumb.src);
    }, true);
  }
})();
