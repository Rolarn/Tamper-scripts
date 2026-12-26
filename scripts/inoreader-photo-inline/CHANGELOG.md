# Changelog — Inoreader: inline photos & quick navigation

Формат — [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), версии — [SemVer](https://semver.org/lang/ru/).
Format: Keep a Changelog; versioning: SemVer.

## [2.2.0] — 2026-12-26

### Исправлено / Fixed
- Тап по записи иногда открывал следующую за ней. Главная причина: Inoreader раскрывает запись уже при отпускании пальца, раньше клика, и скрипт принимал тап по заголовку свёрнутой записи за «тап по заголовку открытой записи» (открыть пост и перейти дальше). Теперь учитывается, была ли запись открыта до касания.
  Tapping an entry sometimes opened the next one: Inoreader expands entries on mouseup, before click, so a tap on a collapsed entry's title was taken for a tap on an open one. The open state is now taken before the touch.
- Убрано запасное нажатие клавиши J при переходе: если Inoreader подгружал текст записи дольше секунды, оно перелистывало ещё на одну запись.
  Removed the J-key fallback, which skipped one more entry when Inoreader loaded an entry slowly.

### Добавлено / Added
- Кнопка ← «предыдущая запись». / Previous-entry button.

### Изменено / Changed
- Кнопки аккуратнее: кружки 44 px вместо 58 px в прозрачных квадратных зонах нажатия 56×56, стоящих вплотную и выровненных по центру.
  Neater buttons: 44 px circles (was 58 px) inside touching, centred 56×56 transparent hit areas.

## [2.1.0] — 2026-12-20

### Добавлено / Added
- В фото-папках над синей кнопкой — маленькая зелёная кнопка ↗ «открыть пост в новой вкладке»: открывает пост и остаётся на текущей записи. В обычных лентах не показывается — там пост открывает основная кнопка.
  In photo folders, a small green ↗ button above the blue one opens the post in a new tab without moving on. Hidden in regular feeds, where the main button already does this.

## [2.0.0] — 2026-11-13

### Изменено / Changed
- Скрипт переехал в репозиторий и обновляется из него автоматически (`@updateURL` / `@downloadURL`).
  The script now lives in this repository and updates from it automatically.
- **Новый `@namespace` и `@name`**: Tampermonkey считает это другим скриптом — старую копию (1.x) удалите вручную.
  **New `@namespace` and `@name`**: Tampermonkey treats it as a different script — remove the old 1.x copy manually.
- Название и описание на английском и русском (`@name:ru`), комментарии в коде на двух языках.
  Bilingual name/description and code comments.
- Добавлены `@author`, `@license MIT`, `@homepageURL`, `@supportURL`, `@noframes`.

### Удалено / Removed
- Неиспользуемые стили кнопок «Повторить» / «Открыть пост» внутри записи (заменены в 1.5).
  Unused in-entry "Retry" / "Open post" button styles (superseded in 1.5).

## [1.5.0] — 2026-11-13
### Изменено / Changed
- Если фото поста получить не удалось, скрипт убирает свой блок и показывает запись так, как её показывает Inoreader; синяя кнопка сохраняет отрисованное превью или становится «открыть пост».
  If the post photo cannot be fetched, the entry is shown natively; the main button saves the rendered preview or turns into "open post".

## [1.4.0] — 2026-11-13
### Изменено / Changed
- Полная переработка: ограниченный кэш, безопасная разблокировка кнопки, наблюдатель только за раскрытием записей, приоритеты загрузки картинок.
  Rewrite: bounded cache, safe button unlocking, observer limited to entry expansion, image fetch priorities.

## [1.3.0] — 2026-11-12
### Добавлено / Added
- Имя файла из подписи под фото + короткий номер поста. / File name from the photo caption + short post id.

## [1.2.0] — 2026-11-12
### Добавлено / Added
- Кнопки во всём Inoreader; в обычных лентах первая кнопка открывает пост. / Buttons everywhere; in regular feeds the main button opens the post.

## [1.1.0] — 2026-11-12
### Изменено / Changed
- Плавающие круглые кнопки вместо кнопок под фото; исходное имя файла. / Floating round buttons; original file name.

## [1.0.0] — 2026-11-11
### Добавлено / Added
- Первая версия: фото из поста Tumblr прямо в Inoreader, «сохранить и дальше». / First release.
