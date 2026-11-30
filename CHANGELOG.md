# Changelog

## v1.16.1

- The floating glass on phones bends what is behind it: where the lens runs (Chromium) the tab bar, the top bar's buttons, the blog's bar and the drawer's ring have a light blur, so the bending at the rim shows instead of being blurred away. Elsewhere they keep the stronger blur (`--ps-glass-float-blur`).
- The top bar's buttons get the lens, and its menus (the service switcher) are clear glass on phones, with no solid panel inside.

## v1.16.0

- Phones get a new layout. No bars across the screen: the top bar is only its buttons, floating as clear glass, and the tab bar is a floating glass pill. Both slide away while the page scrolls down and come back when it scrolls up.
- The drawer is a floating frame that fits the part of the screen the browser leaves visible, so its foot (the account) is never hidden behind the browser bar. A tap beside it, a swipe to the left, Esc, the X in its corner or following one of its links closes it.
- `js/shell.js` owns the drawer for every app: any `[data-ps-menu-toggle]` opens it (`data-ps-menu="open"` on `<html>`), `[data-ps-menu-close]` closes it, and `PlainShowShell.openMenu()`/`closeMenu()` do it from code. Apps keep no state of their own for it.
- Blog-style top navigation is a floating glass pill on phones, with its sheet opening below it.
- Narrower margins on phones (8 px), and toasts sit above the tab bar.
- `--ps-glass-float`, `--ps-glass-float-edge` and `--ps-glass-float-shadow`: the clear glass of what floats over the page.

## v1.15.2

- The sidebar and the content move together: the frame keeps its shape while it grows and shrinks, what is inside it widens with it, and the content beside it changes size at the same speed and easing.
- `data-ps-shell-moving` on `<html>` while the sidebar moves, for app animations that should hold still meanwhile.

## v1.15.1

- A folded sidebar stays folded from the first moment on every PlainShow site: `Theme::attributes()` prints it on `<html>` from the shared `ps_sidebar` cookie.
- Snappier: the sidebar opens at once and only its edge moves (the content makes room in one step), and the glass lens bends in one pass instead of three (no colour split unless a surface asks for `--ps-glass-dispersion`).
- The folded rail shows only icons: sub-items, meters and other extras (Cloud's folders, storage and calendars) wait for the open sidebar.
- The account menu at the foot of a folded sidebar opens at full width, above the avatar.

## v1.15.0

- Calmer glass: no sheen, no bright rim and no shadow on frames; only the frame around a box is see-through, its inner panel is solid again. Buttons, tabs and active items look as before.
- On computers the sidebar floats: a gap from the screen's edges, the frame's corners, a glass frame around a solid panel. Its toggle (`js/shell.js`, the `ps_sidebar` cookie for every site) folds it to a rail of icons with the PlainShow mark; pointing at the rail opens it while the pointer stays. The content always makes room, so the sidebar never covers it. Phones keep the drawer.
- The lens waits until a surface has its new size before bending again.

## v1.14.0

- Liquid glass instead of the frosted blur. Frames, page headings, the sidebar, top bars, the tab bar, menus and toasts are clear glass with a specular rim and a soft depth; buttons, active items, tabs and inputs are glass chips and wells inside it.
- The lens (`ui/js/glass.js`): in Chrome, Edge and other Chromium browsers what is behind the glass bends around its rim, with a hint of colour split. It loads by itself with `plainshow.js` or `backdrop.js`; Firefox and Safari keep the glass without the bending.
- `.ps-glass` (with `--thick`, `--clear`, `--flat`), `.ps-glass-chip`, `.ps-glass-well` and the `--ps-glass-*` tokens, for app surfaces of their own. Menus stay nearly solid, as they open inside glass bars.
- Less transparency when the system asks for it (`prefers-reduced-transparency`).
- `demo/glass.html`: the glass on a dashboard-like page.

## v1.13.1

- The backdrop's light is as gentle in every theme colour as in orange: teal and yellow, which look brighter, are toned down.

## v1.13.0

- Theme colours: PlainShow orange, or teal, indigo, red or yellow, chosen in the dashboard's Design studio and shared by every site (the `ps_accent` cookie, `Theme`). Buttons, links, focus, rings, gradients, the gradient frame, the logo, the icon, the backdrop's light and the error pages all follow it.
- Bree Serif is the serif for titles.
- Text in five greys (`--ps-text-strong` to `--ps-text-faint`); the light theme's text is dark grey, never black.
- The gradient frame (`.ps-frame--gradient`) is the real one: the glass shell with a gradient ring around the inner panel, as page headings.

## v1.12.0

- `Platform`: every app's address and a few server facts come from `/etc/plainshow/platform.json`, so PlainShow runs on any domain. Sign-in fills in Login's address and the return address from it, and the language cookie follows the platform's domain.

## 1.11.1

- The page heading is a real frame: the glass shell with the inner panel, as `.ps-frame` and `.ps-frame__panel`, drawn by `.ps-page-head` alone. `--gradient` puts the orange ring around the inner panel, as on widgets.

## 1.11.0

- The page heading (`.ps-page-head`) sits in a frame of its own, so it reads well on any backdrop. `.ps-page-head--gradient` gives it the orange ring, for an app's main page.

## 1.10.0

- Backdrop: large, soft orange blobs that fade in, drift while slowly changing shape, and fade out while others appear. Calmer and less yellow than 1.9, and the light shows only on the glyphs, not on the page between them. They still move away from the pointer.

## 1.9.0

- Backdrop: five embers from deep orange to warm yellow instead of two orange lights. They breathe, change colour slowly, warm the page with a faint haze, glow yellow where they meet, and move away from the pointer so you can chase them (brighter while they flee). Three on phones; still when reduced motion is on.

## 1.8.0

- `bin/i18n-check.py` lists the texts an app's language file is missing.
- AGENTS.md: how languages work across PlainShow.

## 1.7.0

- Languages: English, Dutch and Swedish. `Lang` picks the visitor's language (the `ps_lang` cookie shared by every site, else the browser) and translates texts from `<lang>.json` dictionaries; `Lang::menuSwitch()` and `[data-ps-lang]` buttons switch it everywhere.
- Error and updating pages speak the visitor's language.

## 1.6.0

- Error pages for 401, 403, 404, 429, 500 and 503, and an "updating" page shown while a service installs a new version (`ui/errors`, made by `php bin/errors.php`).
- AGENTS.md: how the platform, versions and releases work.

## 1.5.0

- Roles: `user` replaces `member`; any role name is accepted.

## 1.4.0

- Widget requests can name the person's own account in the extension (`Widgets::sign(..., account: ...)`, `Widgets::verifyWithAccount`), signed with the rest. Requests without one are signed exactly as before.

## 1.3.1

- Clearer glass: a lighter blur and a more see-through panel, so the backdrop reads through every frame.

## 1.3.0

- Frames are glass all the way through: the shell is more see-through and blurs the backdrop, and the panel is slightly see-through so the blur shows across the whole box. Solid boxes where the browser cannot blur.

## 1.2.0

- `PhpSessionAuth::trySilentSignIn()`: on a public page, ask the login service once, invisibly (`prompt=none`), whether the person is signed in there; they come back signed in or as a guest. At most every ten minutes, and only for real page loads.

## 1.1.1

- Gauges draw their fill again; labels stay on one line.

## 1.1.0

- Backdrop (`js/backdrop.js`, `.ps-backdrop`): the sidebar's glyphs scattered over the page, a shade off the background, with two orange lights drifting across that light them up and quicken a little when the pointer moves. Still for reduced motion.
- Frames are frosted glass: the outer shell is see-through and blurs the backdrop. The sidebar too.
- `.ps-me`: the person at the foot of the sidebar, with a menu that opens upwards (`.ps-dropdown__menu--up`).
- `.ps-chain`: rows that share a box, small inner corners and rounder outer ones; `--row` for side by side.
- `.ps-gauge`: a filled bar with its label, in red, orange, yellow, green or blue.
- `.ps-switcher__trigger`: a larger service switcher icon.

## 1.0.0

- First stable release, for PlainShow 1.0. Nothing changed since 0.7.0; apps require `^1.0` from here.

## 0.7.0

- `OpenApi::build`: an extension's API as OpenAPI 3.1, from its router's routes and short notes. Used by plainshow.se/api.

## 0.6.0

- `Signed`: requests one PlainShow app makes to another on someone's behalf (the API gateway, personal API tokens), signed over method, path, time, person, context and body. `Signed::identity` turns a verified request into an `Identity`.

## 0.5.1

- Security: wildcard rules such as `*.view` no longer match core's own capabilities. Before this, the default member and guest rules granted `core.audit.view` and `core.system.view`, so they could read the audit log. Core capabilities are now granted by name only.

## 0.5.0

- Outfit is now the face for all text (`--ps-font-text`). The serif moves to titles and smaller titles through `--ps-font-title`: headings, page, frame, modal and widget titles, `.ps-title` and `.ps-heading`. `.ps-reading` and `.ps-serif` keep the serif for long reading text such as blog posts.

## 0.4.0

- `Widgets::sign` and `Widgets::verify`: core asks extensions for dashboard widget data with a signed, short-lived request naming the person.

## 0.3.1

- Eyebrows are muted again; `.ps-eyebrow--accent` makes one orange.

## 0.3.0

- New brand: the orange painted wordmark (`brand/plainshow-logo.webp`) and triangle mark (`brand/plainshow-icon.webp`), with new favicons. `.ps-brand__logo` and `.ps-brand__mark` replace the old icon and text wordmark.
- PlainShow orange (`--ps-accent`) is the primary colour. Primary buttons, focus rings, active navigation, tabs, loaders, meters and the gradient use it instead of blue and purple. `.ps-btn--light` keeps the white button.
- Source Serif 4 replaces Newsreader as the main face. It sits centred next to icons and reads heavier; body text is set at weight 430.
- Outfit replaces Hanken Grotesk as the secondary face.
- `.ps-page-head__title`, `__text` and `__actions` for page titles on the page.

## 0.2.0

- The serif is now the main face, including body text. The sans is kept for small interface text.
- A seven-step type scale (`--ps-text-xs` to `--ps-text-3xl`) replaces every fixed text size, with `.ps-text-*` classes and the `check-type` lint.
- Top navigation (`.ps-topnav`) with a phone sheet, page container (`.ps-page`) and photo hero (`.ps-hero`).

## 0.1.1

- Base element rules use `:where()`, so buttons styled on links keep their colours.

## 0.1.0

- OIDC client with PKCE, state and nonce, and RS256 verification against the login service's JWKS.
- `PhpSessionAuth` for single sign-on in plain PHP apps, including front-channel logout.
- `Access` rules for services and capabilities, shared by login and core.
- UI kit: tokens, `ps-frame` nested boxes, buttons, badges, list rows, forms, app shell, account menu, avatar, table, modal, widgets and loaders.
- Self-hosted fonts (Hanken Grotesk, Newsreader, IBM Plex Mono, Cal Sans, plus specimen candidates) and boxicons.
