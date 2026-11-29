/*
 * PlainShow shell: the sidebar's fold on computers.
 *
 * Adds a toggle to every .ps-sidebar (in its brand row) that folds the
 * sidebar to a rail of icons or keeps it open. The choice is the ps_sidebar
 * cookie, shared by every PlainShow site like the language, and shows as
 * data-ps-sidebar="collapsed" or "open" on <html>; the stylesheet does the
 * rest (pointing at the rail opens it while the pointer stays). Phones keep
 * the drawer and never see the toggle.
 *
 * Loaded by plainshow.js and backdrop.js, or on its own. Sidebars that come
 * and go (React) get their toggle by themselves.
 */
(function () {
    'use strict';
    if (window.PlainShowShell) return;

    var COOKIE = 'ps_sidebar';
    var LABELS = {
        en: ['Fold the sidebar', 'Keep the sidebar open'],
        nl: ['Zijbalk inklappen', 'Zijbalk open houden'],
        sv: ['Fäll ihop sidofältet', 'Håll sidofältet öppet']
    };
    var root = document.documentElement;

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
        var icon = document.createElement('i');
        icon.className = 'bx bx-sidebar';
        icon.setAttribute('aria-hidden', 'true');
        button.appendChild(icon);
        button.addEventListener('click', function (event) {
            event.preventDefault();
            set(collapsed() ? 'open' : 'collapsed');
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
    window.PlainShowShell = { fold: function () { set('collapsed'); }, open: function () { set('open'); } };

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
