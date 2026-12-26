// ==UserScript==
// @name            Image fit: opened images fit the screen
// @name:ru         Картинки по размеру экрана
// @namespace       https://github.com/Rolarn/Tamper-scripts
// @version         1.0.0
// @description     When an image is opened on its own (a direct link to a .jpg/.png/.webp…), it is shrunk to fit the screen. Tap toggles between "fit" and the original size.
// @description:ru  Картинка, открытая отдельно (прямая ссылка на .jpg/.png/.webp…), уменьшается до размера экрана. Тап переключает «по экрану» и исходный размер.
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

  // Работаем только на «страницах-картинках», которые браузер строит сам, когда открывают прямую
  // ссылку на изображение. На обычных страницах ничего не трогаем: правило «все картинки не шире
  // экрана» ломает карты, слайдеры и галереи с увеличением. SVG — это документ, а не картинка.
  // Only image documents, which the browser builds itself when a direct image link is opened.
  // Regular pages are left alone: a blanket "no image wider than the screen" rule breaks maps,
  // sliders and zoomable galleries. SVG is a document, not an image, so it is skipped.
  const type = document.contentType || '';
  if (!type.startsWith('image/') || type.includes('svg')) return;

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

  // !important — потому что браузер сам вешает на картинку свои классы и размеры.
  // !important because the browser puts its own classes and sizes on the image.
  const css = document.createElement('style');
  css.textContent = `
    html, body { margin: 0 !important; padding: 0 !important; width: 100%; height: 100%; background: #111 !important; }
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
    fit = !fit;
    apply();
    if (!fit) {
      // Открываем исходный размер в точке тапа, а не в левом верхнем углу.
      // Show the original size around the tapped point, not at the top-left corner.
      const fx = Number.isFinite(e.offsetX) && img.clientWidth ? e.offsetX / img.clientWidth : 0.5;
      const fy = Number.isFinite(e.offsetY) && img.clientHeight ? e.offsetY / img.clientHeight : 0.5;
      window.scrollTo(img.naturalWidth * fx - window.innerWidth / 2, img.naturalHeight * fy - window.innerHeight / 2);
    }
  }, true);
})();
