# Changelog — Image fit: opened images fit the screen

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [SemVer](https://semver.org/lang/ru/).
Format: Keep a Changelog; versioning: SemVer.

## [1.1.0] — 2026-12-26

### Добавлено / Added
- reactor.cc и joyreactor: картинки из постов открываются в просмотрщике по размеру экрана вместо окна сайта; жест «назад» закрывает картинку; длинные комиксы вписываются по ширине. Картинки в ленте не шире экрана. Настройки `VIEWER_SITES`, `LONG_STRIP_RATIO`.
  reactor.cc and joyreactor: post images open in a viewer that fits the screen instead of the site popup; back closes it; long strips fit the width. Feed images never exceed the screen width.

### Исправлено / Fixed
- Отдельно открытая картинка: после тапа мобильный браузер отдалял страницу, и исходный размер не был виден; место тапа определялось неверно.
  Image documents: after a tap the mobile browser zoomed the page out, hiding the original size; the tapped point was computed wrongly.

## [1.0.0] — 2026-12-26

### Добавлено / Added
- Первая версия: картинка, открытая по прямой ссылке, вписывается в экран; тап переключает исходный размер (в месте тапа) и обратно; маленькие картинки не растягиваются; обычные страницы и SVG не затрагиваются.
  First release: directly opened images fit the screen; tap toggles the original size (at the tapped point) and back; small images are not upscaled; regular pages and SVG are untouched.
