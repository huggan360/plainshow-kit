/*
 * PlainShow shell: the sidebar's fold on computers, the drawer and the
 * floating bars on phones.
 *
 * Adds a toggle to every .ps-sidebar (in its brand row) that folds the
 * sidebar to a rail of icons or keeps it open. The choice is the ps_sidebar
 * cookie, shared by every PlainShow site like the language, and shows as
 * data-ps-sidebar="collapsed" or "open" on <html>; the stylesheet does the
 * rest (pointing at the rail opens it while the pointer stays).
 *
 * Phones (below 992 px): the sidebar is a drawer. Any [data-ps-menu-toggle]
 * opens it (data-ps-menu="open" on <html>); a tap beside it, a swipe to the
 * left, Esc, the toggle (an X there), [data-ps-menu-close] or following one
 * of its links closes it. Apps keep no state of their own for it. While the
 * page scrolls down, data-ps-bars="hidden" on <html> slides the top bar and
 * the tab bar away; scrolling up brings them back.
 *
 * Loaded by plainshow.js and backdrop.js, or on its own. Sidebars that come
 * and go (React) get their toggle by themselves.
 */
(function () {
    'use strict';
    if (window.PlainShowShell) return;

    var COOKIE = 'ps_sidebar';
    var LABELS = {
        en: ['Fold the sidebar', 'Keep the sidebar open', 'Close the menu'],
        nl: ['Zijbalk inklappen', 'Zijbalk open houden', 'Menu sluiten'],
        sv: ['Fäll ihop sidofältet', 'Håll sidofältet öppet', 'Stäng menyn']
    };
    var root = document.documentElement;
    var phone = window.matchMedia('(max-width: 991px)');

    function readCookie(name) {
        var match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : null;
    }
    function cookieDomain(host) {
        if (/^[\d.]+$/.test(host) || host.indexOf('.') < 0) return '';
        var labels = host.split('.');
        return labels.length > 2 ? labels.slice(1).join('.') : host;
    }
    function collapsed() { return root.getAttribute('data-ps-sidebar') === 'collapsed'; }
    function label() {
        var texts = LABELS[(root.getAttribute('lang') || 'en').slice(0, 2).toLowerCase()] || LABELS.en;
        if (phone.matches) return texts[2];
        return collapsed() ? texts[1] : texts[0];
    }
    function sync() {
        document.querySelectorAll('.ps-sidebar__toggle').forEach(function (button) {
            button.setAttribute('aria-label', label());
            button.setAttribute('title', label());
            button.setAttribute('aria-pressed', collapsed() ? 'false' : 'true');
        });
    }
    function set(state) {
        root.setAttribute('data-ps-sidebar', state);
        var domain = cookieDomain(location.hostname);
        document.cookie = COOKIE + '=' + state + '; path=/; max-age=31536000; SameSite=Lax' + (domain ? '; domain=' + domain : '') + (location.protocol === 'https:' ? '; Secure' : '');
        sync();
    }

    function addToggle(sidebar) {
        if (sidebar.querySelector('.ps-sidebar__toggle')) return;
        var row = sidebar.querySelector('.ps-sidebar__brand');
        if (!row) return;
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'ps-sidebar__toggle';
        ['bx-sidebar', 'bx-x'].forEach(function (name) {
            var icon = document.createElement('i');
            icon.className = 'bx ' + name;
            icon.setAttribute('aria-hidden', 'true');
            button.appendChild(icon);
        });
        button.addEventListener('click', function (event) {
            event.preventDefault();
            if (phone.matches) menu(false);
            else set(collapsed() ? 'open' : 'collapsed');
            button.blur();
        });
        row.appendChild(button);
        sync();
    }
    function scan(node) {
        if (node.nodeType !== 1) return;
        if (node.matches('.ps-sidebar')) addToggle(node);
        node.querySelectorAll('.ps-sidebar').forEach(addToggle);
    }

    if (!root.hasAttribute('data-ps-sidebar')) root.setAttribute('data-ps-sidebar', readCookie(COOKIE) === 'collapsed' ? 'collapsed' : 'open');

    /* The drawer on phones. */
    function menuOpen() { return root.getAttribute('data-ps-menu') === 'open'; }
    function menu(open) {
        if (open === menuOpen()) return;
        if (open) { root.setAttribute('data-ps-menu', 'open'); bars(false); }
        else root.removeAttribute('data-ps-menu');
        document.querySelectorAll('[data-ps-menu-toggle]').forEach(function (button) { button.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    }
    // Capture, so a tap beside the open drawer only closes it and does
    // nothing to what lies under the shade.
    document.addEventListener('click', function (event) {
        var target = event.target;
        if (!(target instanceof Element)) return;
        if (target.closest('[data-ps-menu-toggle]')) {
            event.preventDefault();
            menu(!menuOpen());
            return;
        }
        if (!menuOpen()) return;
        if (target.classList.contains('ps-shell') || target.closest('[data-ps-menu-close]')) {
            event.preventDefault();
            event.stopPropagation();
            menu(false);
        } else if (target.closest('.ps-sidebar') && target.closest('a[href], .ps-nav__item')) {
            menu(false);
        }
    }, true);
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menuOpen() && !document.querySelector('.ps-sidebar .is-open, .ps-sidebar [aria-expanded="true"]')) menu(false);
    });
    var swipe = null;
    document.addEventListener('touchstart', function (event) {
        swipe = menuOpen() && event.touches.length === 1 && event.target.closest && event.target.closest('.ps-sidebar')
            ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    document.addEventListener('touchend', function (event) {
        if (!swipe || !event.changedTouches.length) return;
        var dx = event.changedTouches[0].clientX - swipe.x, dy = event.changedTouches[0].clientY - swipe.y;
        swipe = null;
        if (dx < -60 && Math.abs(dy) < Math.abs(dx)) menu(false);
    }, { passive: true });
    window.addEventListener('pageshow', function () { menu(false); });
    phone.addEventListener('change', function () { if (!phone.matches) menu(false); bars(false); sync(); });

    /* The floating bars on phones slide away while the page scrolls down. */
    var barsHidden = false, travel = 0, places = new WeakMap();
    function bars(hide) {
        if (hide === barsHidden) return;
        barsHidden = hide;
        if (hide) root.setAttribute('data-ps-bars', 'hidden');
        else root.removeAttribute('data-ps-bars');
    }
    function busy() {
        return menuOpen() || !!document.querySelector('.ps-topbar [aria-expanded="true"], .ps-topnav [aria-expanded="true"], .ps-topnav.is-open, .ps-topbar .is-open, .ps-tabbar :focus-visible, .ps-topbar :focus-visible');
    }
    document.addEventListener('scroll', function (event) {
        if (!phone.matches) return;
        var target = event.target, y, max, key;
        if (target === document || target === document.documentElement || target === document.body) {
            key = root; y = window.scrollY; max = document.documentElement.scrollHeight - window.innerHeight;
        } else if (target.nodeType === 1 && target.clientHeight > window.innerHeight * 0.6 && !target.closest('.ps-sidebar')) {
            key = target; y = target.scrollTop; max = target.scrollHeight - target.clientHeight;
        } else return;
        var last = places.has(key) ? places.get(key) : y;
        places.set(key, y);
        var step = y - last;
        if (y < 56 || y >= max - 2 || busy()) { travel = 0; bars(false); return; }
        if (step === 0) return;
        if ((step > 0) !== (travel > 0)) travel = 0;
        travel += step;
        if (travel > 24) bars(true);
        else if (travel < -12) bars(false);
    }, { capture: true, passive: true });

    window.PlainShowShell = {
        fold: function () { set('collapsed'); },
        open: function () { set('open'); },
        openMenu: function () { menu(true); },
        closeMenu: function () { menu(false); },
        toggleMenu: function () { menu(!menuOpen()); },
        showBars: function () { travel = 0; bars(false); }
    };

    // While the sidebar's column moves, <html> carries data-ps-shell-moving.
    function moving(event) {
        if (event.propertyName !== 'grid-template-columns' || !event.target.classList || !event.target.classList.contains('ps-shell')) return;
        if (event.type === 'transitionrun') root.setAttribute('data-ps-shell-moving', '');
        else root.removeAttribute('data-ps-shell-moving');
    }
    ['transitionrun', 'transitionend', 'transitioncancel'].forEach(function (type) { document.addEventListener(type, moving); });

    function start() {
        scan(document.body);
        new MutationObserver(function (records) {
            records.forEach(function (record) { record.addedNodes.forEach(scan); });
        }).observe(document.body, { childList: true, subtree: true });
        // Animate only changes made after the page is drawn, not the first look.
        requestAnimationFrame(function () { requestAnimationFrame(function () { root.setAttribute('data-ps-shell-ready', ''); }); });
    }
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
})();
