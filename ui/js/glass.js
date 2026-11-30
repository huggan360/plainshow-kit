/*
 * PlainShow liquid glass: the lens.
 *
 * The stylesheet draws the glass in every browser (tint, a light blur, the
 * specular rim and depth). This adds what makes it liquid glass: what is
 * behind a surface bends around its rim, as through the thick rounded edge
 * of a real pane, with a hint of colour split where the bending is strongest.
 *
 * How: for every glass surface it draws a displacement map made for that
 * surface's size and corners (flat in the middle, bending inwards over the
 * rim, following a convex bezel), wraps it in an SVG filter, and sets
 * --ps-glass-url on the surface; the stylesheet puts it in front of the blur
 * in backdrop-filter. Only Chromium runs SVG filters behind an element, so
 * elsewhere this does nothing and the CSS glass stays as it is.
 *
 * Surfaces: .ps-glass, [data-ps-glass], frames, page headings, bars (and
 * the floating buttons and pills they become on phones), menus and toasts.
 * Each may set, in CSS:
 *   --ps-glass-bezel       width of the bending rim (18px)
 *   --ps-glass-refraction  how far it bends, in px (30; 0 turns the lens off)
 *   --ps-glass-dispersion  colour split, 0 to 1 (0: it costs three passes)
 * data-ps-glass="flat" turns the lens off for one element. Glass inside
 * other glass gets no lens (it could only bend its parent, not the page).
 *
 * Loaded by plainshow.js and backdrop.js, or on its own. Surfaces that come
 * and go (React) are found by themselves; PlainShowGlass.refresh() redoes all.
 */
(function () {
    'use strict';
    if (window.PlainShowGlass) return;

    var SELECTOR = '.ps-glass, [data-ps-glass], .ps-frame, .ps-page-head, .ps-sidebar, .ps-topbar, .ps-topbar .ps-btn, .ps-topnav, .ps-topnav__inner, .ps-topnav__sheet, .ps-tabbar, .ps-toast, .ps-dropdown__menu, .ps-switcher__panel';
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var MAP_SCALE = 0.5;     // the map is drawn at half size and stretched; it is smooth
    var MAP_MAX = 1200;      // longest side of a map, in map pixels
    var PRUNE_MS = 4000;     // filters no surface uses are removed after this

    function blink() {
        var brands = navigator.userAgentData && navigator.userAgentData.brands;
        if (brands && brands.length) return brands.some(function (b) { return /Chromium/.test(b.brand); });
        return /\bChrome\/\d/.test(navigator.userAgent) && !/\bEdge\/\d/.test(navigator.userAgent);
    }
    var supported = blink()
        && !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#a) blur(1px)'))
        && typeof ResizeObserver === 'function';
    var lowPower = (navigator.hardwareConcurrency || 8) <= 4 || window.matchMedia('(pointer: coarse)').matches;
    var lessTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)');

    var api = { supported: supported, refresh: function () {}, attach: function () {}, selector: SELECTOR };
    window.PlainShowGlass = api;
    if (!supported) return;

    var defs = null;
    var filters = {};            // key -> { id, node, users, idleSince }
    var surfaces = new Map();    // element -> key
    var serial = 0;
    var queue = new Set();
    var scheduled = false;

    function ensureDefs() {
        if (defs) return defs;
        var svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.style.position = 'absolute';
        svg.style.width = '0';
        svg.style.height = '0';
        svg.style.overflow = 'hidden';
        svg.style.pointerEvents = 'none';
        defs = document.createElementNS(SVG_NS, 'defs');
        svg.appendChild(defs);
        document.body.appendChild(svg);
        return defs;
    }

    /*
     * The displacement map. Red and green carry the x and y offset (128 is
     * none). Inside the rim the offset points inwards, strongest at the
     * edge and fading to nothing at the bezel's inner side, so the picture
     * behind is drawn in from further inside, as a convex edge does.
     */
    function drawMap(w, h, radius, bezel) {
        var scale = Math.min(MAP_SCALE, MAP_MAX / Math.max(w, h));
        var mw = Math.max(2, Math.round(w * scale));
        var mh = Math.max(2, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = mw;
        canvas.height = mh;
        var ctx = canvas.getContext('2d');
        var image = ctx.createImageData(mw, mh);
        var data = image.data;
        var cx = w / 2, cy = h / 2;
        // Corners rounder than the surface's own when the bezel is wider, so
        // the rim turns smoothly there instead of meeting in a mitre.
        radius = Math.min(Math.max(radius, bezel), cx, cy);
        var ix = cx - radius, iy = cy - radius;      // the straight part of each side
        var sx = w / mw, sy = h / mh;
        var i = 0;
        for (var y = 0; y < mh; y++) {
            var py = (y + 0.5) * sy - cy;
            var ay = Math.abs(py);
            var qy = ay - iy;
            for (var x = 0; x < mw; x++, i += 4) {
                var px = (x + 0.5) * sx - cx;
                var ax = Math.abs(px);
                var qx = ax - ix;
                var ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0;
                var outside = Math.sqrt(ox * ox + oy * oy);
                var depth = radius - outside - Math.min(Math.max(qx, qy), 0);   // distance in from the edge
                var r = 128, g = 128;
                if (depth < bezel) {
                    var nx, ny;
                    if (qx > 0 && qy > 0) { nx = ox / outside; ny = oy / outside; }
                    else if (qx > qy) { nx = 1; ny = 0; }
                    else { nx = 0; ny = 1; }
                    if (px < 0) nx = -nx;
                    if (py < 0) ny = -ny;
                    // A convex bezel: the surface's slope, steep at the edge, level inside.
                    var u = Math.max(depth, 0) / bezel;
                    var m = Math.pow(1 - u, 2.2);
                    r = 128 - nx * m * 127;
                    g = 128 - ny * m * 127;
                }
                data[i] = r;
                data[i + 1] = g;
                data[i + 2] = 128;
                data[i + 3] = 255;
            }
        }
        ctx.putImageData(image, 0, 0);
        return canvas.toDataURL('image/png');
    }

    function el(name, attrs) {
        var node = document.createElementNS(SVG_NS, name);
        for (var k in attrs) node.setAttribute(k, attrs[k]);
        return node;
    }

    function makeFilter(w, h, radius, bezel, refraction, dispersion) {
        var id = 'ps-glass-' + (++serial);
        var filter = el('filter', {
            id: id, x: 0, y: 0, width: w, height: h,
            filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB'
        });
        filter.appendChild(el('feImage', { href: drawMap(w, h, radius, bezel), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }));
        if (dispersion > 0) {
            // Blue bends a little more than red; each channel is moved on its own and added back up.
            var spread = 0.08 * dispersion;
            var channels = [
                ['r', 1 - spread, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
                ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
                ['b', 1 + spread, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']
            ];
            channels.forEach(function (c) {
                filter.appendChild(el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: (refraction * c[1]).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + c[0] }));
                filter.appendChild(el('feColorMatrix', { in: 'd' + c[0], type: 'matrix', values: c[2], result: 'c' + c[0] }));
            });
            filter.appendChild(el('feComposite', { in: 'cr', in2: 'cg', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'rg' }));
            filter.appendChild(el('feComposite', { in: 'rg', in2: 'cb', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0 }));
        } else {
            filter.appendChild(el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: refraction, xChannelSelector: 'R', yChannelSelector: 'G' }));
        }
        ensureDefs().appendChild(filter);
        return { id: id, node: filter, users: 0, idleSince: 0 };
    }

    function number(style, name, fallback) {
        var value = parseFloat(style.getPropertyValue(name));
        return isNaN(value) ? fallback : value;
    }

    function insideGlass(node) {
        for (var p = node.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            var s = getComputedStyle(p);
            if ((s.backdropFilter && s.backdropFilter !== 'none') || (s.filter && s.filter !== 'none')) return true;
        }
        return false;
    }

    function release(node) {
        var key = surfaces.get(node);
        if (key === undefined) return;
        surfaces.delete(node);
        var f = key && filters[key];
        if (f && --f.users <= 0) { f.users = 0; f.idleSince = Date.now(); }
    }

    function clear(node) {
        release(node);
        surfaces.set(node, '');
        node.style.removeProperty('--ps-glass-url');
    }

    function update(node) {
        if (!node.isConnected) { release(node); node.style && node.style.removeProperty('--ps-glass-url'); return; }
        if (lessTransparency.matches || node.getAttribute('data-ps-glass') === 'flat') return clear(node);
        var style = getComputedStyle(node);
        var refraction = number(style, '--ps-glass-refraction', 30);
        var w = node.offsetWidth, h = node.offsetHeight;
        if (!(refraction > 0) || w < 16 || h < 16 || style.backdropFilter === 'none' || style.display === 'none' || insideGlass(node)) return clear(node);

        var radiusText = style.borderTopLeftRadius;
        var radius = parseFloat(radiusText) || 0;
        if (/%$/.test(radiusText)) radius = Math.min(w, h) * radius / 100;
        radius = Math.min(radius, w / 2, h / 2);
        var bezel = Math.min(number(style, '--ps-glass-bezel', 18), w / 2, h / 2);
        var dispersion = lowPower ? 0 : Math.max(0, Math.min(1, number(style, '--ps-glass-dispersion', 0)));
        var key = [w, h, Math.round(radius), Math.round(bezel), refraction, dispersion].join('-');

        if (surfaces.get(node) === key) return;
        release(node);
        var f = filters[key] || (filters[key] = makeFilter(w, h, radius, bezel, refraction, dispersion));
        f.users++;
        surfaces.set(node, key);
        node.style.setProperty('--ps-glass-url', 'url(#' + f.id + ')');
    }

    function prune() {
        var now = Date.now();
        Object.keys(filters).forEach(function (key) {
            var f = filters[key];
            if (f.users === 0 && f.idleSince && now - f.idleSince > PRUNE_MS) {
                f.node.remove();
                delete filters[key];
            }
        });
    }

    function flush() {
        scheduled = false;
        var nodes = Array.from(queue);
        queue.clear();
        nodes.forEach(update);
        prune();
    }

    function schedule(node) {
        queue.add(node);
        if (!scheduled) {
            scheduled = true;
            requestAnimationFrame(flush);
        }
    }

    // While a surface changes size (the sidebar folding, the content making
    // room) its lens is set aside and made again once the size holds still.
    var settling = new Map();
    var resizes = new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
            var node = entry.target;
            var key = surfaces.get(node);
            if (key && key.indexOf(node.offsetWidth + '-' + node.offsetHeight + '-') === 0) return;   // the size its lens was made for
            if (key) clear(node);
            clearTimeout(settling.get(node));
            settling.set(node, setTimeout(function () { settling.delete(node); schedule(node); }, 160));
        });
    });

    function attach(node) {
        if (surfaces.has(node)) { schedule(node); return; }
        surfaces.set(node, '');
        resizes.observe(node);
        schedule(node);
    }

    function scan(root) {
        if (root.nodeType !== 1) return;
        if (root.matches(SELECTOR)) attach(root);
        root.querySelectorAll(SELECTOR).forEach(attach);
    }

    function forget(root) {
        if (root.nodeType !== 1) return;
        var gone = [root].concat(Array.from(root.querySelectorAll(SELECTOR)));
        gone.forEach(function (node) {
            if (!surfaces.has(node) || node.isConnected) return;
            resizes.unobserve(node);
            release(node);
        });
    }

    function refresh() {
        surfaces.forEach(function (key, node) { schedule(node); });
        scan(document.body);
    }

    function start() {
        document.documentElement.classList.add('ps-glass-lens');
        scan(document.body);
        new MutationObserver(function (records) {
            records.forEach(function (record) {
                record.addedNodes.forEach(scan);
                record.removedNodes.forEach(forget);
            });
        }).observe(document.body, { childList: true, subtree: true });
        // A theme, a colour or a class can turn glass on or off (menus, the mobile sidebar).
        new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'class'] });
        lessTransparency.addEventListener && lessTransparency.addEventListener('change', refresh);
    }

    api.refresh = refresh;
    api.attach = attach;
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
})();
