
// site.js — shared by index.html and projects.html.
// The two pages have different DOMs (no hero or timeline on projects.html, no
// featured cards on index.html), so every init and every scroll-handler branch
// guards on the element existing, never on the page URL.

// ── HELPERS ──────────────────────────────────────────────────────────

const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE    = window.matchMedia('(pointer: fine)').matches;


// ── PHYSICS BUBBLES (copied!) ────────────────────────────────────────

const GRAVITY = 0.8, DAMPING = 0.7, MIN_VELOCITY = 2;
const LIFETIME = 2000, MAX_H = 5;
let activeBubbles = [], physicsRunning = false;

class PhysicsBubble {
    constructor(el, top, left) {
        this.el = el; this.y = top; this.x = left;
        this.vy = 0;
        this.vx = Math.random() * MAX_H * 2 - MAX_H;
        this.t0 = Date.now(); this.removed = false;
        el.style.left = left + 'px';
        el.style.top  = top  + 'px';
        el.style.transform = 'translate(-50%,-50%)';
        el.style.opacity = '1';
    }
    update() {
        if (this.removed) return false;
        const r = this.el.getBoundingClientRect();
        const W = window.innerWidth, H = window.innerHeight;
        this.vy += GRAVITY; this.vx *= 0.99;
        this.y += this.vy; this.x += this.vx;
        if (this.y + r.height/2 >= H) {
            this.y = H - r.height/2;
            this.vy = Math.abs(this.vy) > MIN_VELOCITY ? -this.vy * DAMPING : 0;
            if (!this.vy) this.vx = 0;
        }
        if (this.x - r.width/2 <= 0) { this.vx = Math.abs(this.vx) * DAMPING; this.x = r.width/2; }
        if (this.x + r.width/2 >= W) { this.vx = -Math.abs(this.vx) * DAMPING; this.x = W - r.width/2; }
        this.el.style.top  = this.y + 'px';
        this.el.style.left = this.x + 'px';
        const elapsed = Date.now() - this.t0;
        if (elapsed > LIFETIME) {
            const fade = (elapsed - LIFETIME) / 500;
            this.el.style.opacity = Math.max(0, 1 - fade);
            if (fade > 1) { this.el.remove(); this.removed = true; return false; }
        }
        return true;
    }
}

function physicsTick() {
    activeBubbles = activeBubbles.filter(b => b.update());
    if (activeBubbles.length) requestAnimationFrame(physicsTick);
    else physicsRunning = false;
}
function startPhysics() {
    if (!physicsRunning) { physicsRunning = true; requestAnimationFrame(physicsTick); }
}

window.copyAndBounce = (e, text) => {
    e.preventDefault();
    const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch(_) {}
        document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(fallbackCopy);
    } else fallbackCopy();

    const container = $('#floating-notification-container');
    if (!container) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const bubble = document.createElement('div');
    bubble.textContent = 'Copied!';
    bubble.className = 'bounce-bubble bg-accent-neon text-primary-dark';
    container.appendChild(bubble);
    activeBubbles.push(new PhysicsBubble(bubble, rect.top + rect.height/2, rect.left + rect.width/2));
    startPhysics();
};


// ── AMBIENT THREE.JS — wireframe icosahedron with orbital rings ─────
//
// One dim object, fixed behind the content, that idles slowly and
// responds to scroll + mouse. Quiet by design. A band of light walks
// over the vertex points (per-vertex colours, 240 verts, no shader).

let amScene, amCam, amRenderer, amGroup, ringGroup, amHolder;
let amBaseY = 0, amT = 0, amLast = 0;
let mx = 0, my = 0, tmx = 0, tmy = 0;
let amPtsCol = null, amPtsPos = null;

function makeRing(radius, color, opacity) {
    const N = 128, pts = [];
    for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2;
        pts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineLoop(geo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

function placeAmbient() {
    const desk = window.innerWidth >= 768;
    amGroup.position.x = desk ? 1.95 : 0;
    amBaseY = desk ? 0.1 : 0.35;
    amGroup.scale.setScalar(desk ? 1 : 0.7);
    amRenderer.domElement.style.opacity = desk ? '1' : '0.5';
}

function ambientLoop(now) {
    requestAnimationFrame(ambientLoop);
    if (document.hidden) { amLast = now; return; }
    const dt = Math.min((now - amLast) / 1000, 0.05);
    amLast = now;
    amT += dt;

    mx += (tmx - mx) * 0.04;
    my += (tmy - my) * 0.04;
    const sy = window.scrollY;

    amGroup.rotation.y = amT * 0.10 + sy * 0.00060 + mx * 0.25;
    amGroup.rotation.x = 0.42      + sy * 0.00022 + my * 0.18;
    amGroup.rotation.z = 0.08;
    amGroup.position.y = amBaseY + Math.sin(amT * 0.5) * 0.07;
    ringGroup.rotation.z = Math.sin(amT * 0.25) * 0.18;

    // light band travelling over the vertices, top to bottom
    if (amPtsCol) {
        const c = amPtsCol.array, p = amPtsPos;
        for (let i = 0; i < c.length; i += 3) {
            const w = 0.5 + 0.5 * Math.sin(p[i + 1] * 2.4 - amT * 1.3 + p[i] * 0.5);
            const b = 0.18 + 0.82 * w * w * w;
            c[i]     = 0.10 + 0.20 * b;
            c[i + 1] = 0.40 + 0.45 * b;
            c[i + 2] = 0.42 + 0.58 * b;
        }
        amPtsCol.needsUpdate = true;
    }

    amRenderer.render(amScene, amCam);
}

function initAmbient() {
    amHolder = $('#ambient-canvas');
    if (!amHolder || typeof THREE === 'undefined' || REDUCED) return;

    amScene = new THREE.Scene();
    amCam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 50);
    amCam.position.z = 6;

    // no WebGL (old GPU, disabled in settings, headless): the page is fine without it
    try { amRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
    catch (_) { amRenderer = null; return; }
    amRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    amRenderer.setSize(window.innerWidth, window.innerHeight);
    amRenderer.setClearColor(0x000000, 0);
    amHolder.appendChild(amRenderer.domElement);

    amGroup = new THREE.Group();

    const icoGeo = new THREE.IcosahedronGeometry(1.35, 1);
    amGroup.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(icoGeo),
        new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.30 })));

    amPtsPos = icoGeo.attributes.position.array;
    amPtsCol = new THREE.Float32BufferAttribute(new Float32Array(amPtsPos.length), 3);
    icoGeo.setAttribute('color', amPtsCol);
    amGroup.add(new THREE.Points(icoGeo,
        new THREE.PointsMaterial({ vertexColors: true, size: 0.05, transparent: true, opacity: 0.85 })));

    ringGroup = new THREE.Group();
    ringGroup.add(makeRing(2.0,  0x2dd4bf, 0.14));
    ringGroup.add(makeRing(2.26, 0x38bdf8, 0.08));
    ringGroup.rotation.x = Math.PI / 2.4;
    amGroup.add(ringGroup);

    amScene.add(amGroup);
    placeAmbient();

    window.addEventListener('resize', () => {
        amCam.aspect = window.innerWidth / window.innerHeight;
        amCam.updateProjectionMatrix();
        amRenderer.setSize(window.innerWidth, window.innerHeight);
        placeAmbient();
    }, { passive: true });

    if (FINE) {
        window.addEventListener('pointermove', e => {
            tmx = e.clientX / window.innerWidth  - 0.5;
            tmy = e.clientY / window.innerHeight - 0.5;
        }, { passive: true });
    }

    amLast = performance.now();
    requestAnimationFrame(ambientLoop);
}


// ── UNIFIED SCROLL UI (progress, header, nav, cue, timeline) ─────────

let uiTicking = false;
const els = {};

function updateScrollUI() {
    const sy = window.scrollY;

    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (els.progress) els.progress.style.width = (max > 0 ? sy / max * 100 : 0) + '%';

    if (els.header) els.header.classList.toggle('scrolled', sy > 24);
    if (els.cue) els.cue.style.opacity = Math.max(0, 1 - sy / 260);
    if (amHolder && amRenderer)
        amHolder.style.opacity = String(1 - 0.5 * Math.min(sy / 1800, 1));

    // hero drifts down slower than the page and fades as you leave it
    if (els.heroInner && !REDUCED) {
        els.heroInner.style.opacity = clamp01(1 - sy / 650);
        els.heroInner.style.transform = 'translateY(' + (sy * 0.22).toFixed(1) + 'px)';
    }

    // ghost numerals parallax against their section headers
    if (els.ghosts && !REDUCED) {
        const mid = window.innerHeight / 2;
        els.ghosts.forEach(g => {
            const r = g.parentElement.getBoundingClientRect();
            if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
            const d = (r.top + r.height / 2 - mid) * 0.14;
            g.style.setProperty('--py', d.toFixed(1) + 'px');
        });
    }

    // timeline draw + dots
    if (els.timeline && els.tlFill) {
        const r = els.timeline.getBoundingClientRect();
        const p = clamp01((window.innerHeight * 0.72 - r.top) / r.height);
        els.tlFill.style.transform = 'scaleY(' + p + ')';
        const fillPx = p * els.timeline.offsetHeight;
        els.tlEntries.forEach(en =>
            en.classList.toggle('lit', en.offsetTop + 34 <= fillPx));
    }

    // active nav link
    if (els.sections && els.sections.length) {
        let cur = els.sections[0].id;
        els.sections.forEach(s => { if (sy >= s.offsetTop - 140) cur = s.id; });
        els.navLinks.forEach(l =>
            l.classList.toggle('nav-active', l.getAttribute('href') === '#' + cur));
    }

    // reveal safety net (layer 3, see SCROLL REVEAL below)
    sweepReveals(window.innerHeight * 0.15);
}

function onScroll() {
    if (uiTicking) return;
    uiTicking = true;
    requestAnimationFrame(() => { updateScrollUI(); uiTicking = false; });
}


// ── SCROLL REVEAL ────────────────────────────────────────────────────
//
// Three layers, because an IntersectionObserver on its own is not enough:
//  1. a synchronous pass at DOMContentLoaded reveals anything already inside the
//     viewport. projects.html opens straight onto a card, and a tall viewport on
//     index shows the Experience header — those must not wait for an observer
//     callback, and in a background tab (cmd-click from the nav) the observer
//     delivers nothing at all until the tab is shown;
//  2. the observer reveals everything that scrolls in later, at 12% in view;
//  3. the scroll handler sweeps anything still pending whose top is above 85% of
//     the viewport — a safety net that, in normal conditions, never fires before
//     the observer would (it covers elements far taller than the viewport and
//     pages that were loaded hidden).

let revealObserver = null;

function revealNow(el) {
    if (el.classList.contains('visible')) return;
    el.classList.add('visible');
    if (revealObserver) revealObserver.unobserve(el);
}

function inViewport(el, bottomMargin) {
    const r = el.getBoundingClientRect();
    return r.top < window.innerHeight - (bottomMargin || 0) && r.bottom > 0;
}

function sweepReveals(bottomMargin) {
    if (!els.pending || !els.pending.length) return;
    els.pending = els.pending.filter(el => {
        if (el.classList.contains('visible')) return false;
        if (!inViewport(el, bottomMargin)) return true;
        revealNow(el);
        return false;
    });
}

function initReveal() {
    els.pending = $$('.reveal');
    revealObserver = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) revealNow(e.target); });
    }, { threshold: 0.12 });
    // read a computed value first so the browser has the hidden start state on record
    // and the 0.9s transition plays, instead of the element popping in
    els.pending.forEach(el => { void getComputedStyle(el).opacity; });
    sweepReveals(0);                                         // layer 1
    els.pending.forEach(el => revealObserver.observe(el));   // layer 2
}


// ── PAGE POSITION — deep links, hashchange, Back/Forward ─────────────
//
// Two things the browser would normally do on its own are done here instead:
//
//  * Deep links. index's signpost links to projects.html#backquest / #nexus /
//    #notables. Native scroll-to-fragment is unreliable on this page: under
//    `scroll-behavior: smooth` it is an animation, which does not run in a
//    background tab and can land after the layout has moved (Tailwind CDN classes
//    and web fonts arrive after the parser has passed the target).
//  * Back/Forward. Chrome's `scrollRestoration: auto` only tries while the document
//    is still loading, and this page's heights keep changing for a moment after
//    that, so Back to index would land at the top. We remember scrollY per path
//    in sessionStorage on pagehide and restore it ourselves on back_forward/reload.
//
// Both paths seat the page instantly, settle the reveal of what is now in view
// (transition off, so nothing is moving), then re-seat every frame for 2.5s while
// heights settle — stopping on any wheel/touch/key input — and hand smooth
// scrolling back afterwards. `scroll-margin-top` on the anchors (CSS) keeps a
// card's top edge clear of the fixed header. A bfcache restore (`pageshow` with
// `persisted`) keeps its own scroll position; we only reveal what is in view.

let userScrolled = false;

function settleRevealsThrough(target) {
    (els.pending || []).slice().forEach(el => {
        const atOrAbove = el === target || el.contains(target) ||
            !!(target.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
        if (atOrAbove) settleNow(el);
    });
}

function settleInView() {
    (els.pending || []).slice().forEach(el => { if (inViewport(el, 0)) settleNow(el); });
}

// reveal with the transition switched off for this one element, so it is simply there
function settleNow(el) {
    if (el.classList.contains('visible')) return;
    el.style.transition = 'none';
    revealNow(el);
    setTimeout(() => { el.style.transition = ''; }, 60);
}

function hashTarget() {
    const id = decodeURIComponent(location.hash.slice(1));
    return id ? document.getElementById(id) : null;
}

// the offset a target sits below the viewport top: its own scroll-margin, or the
// page's scroll-padding (the fixed header) for plain sections like #projects
function targetOffset(target) {
    const own  = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const page = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return Math.max(own, page);
}

function seatAt(top) {
    top = Math.max(0, Math.round(top));
    if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, left: 0, behavior: 'instant' });
}

function seatTarget(target) {
    seatAt(target.getBoundingClientRect().top + window.scrollY - targetOffset(target));
}

function jumpToHash() {
    const target = hashTarget();
    if (!target) return;
    settleRevealsThrough(target);
    void target.offsetTop;                                   // flush layout
    seatTarget(target);
}

function initPosition() {
    const root = document.documentElement;
    const key  = 'kk-scroll:' + location.pathname;
    const remember = () => { try { sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch (_) {} };

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.addEventListener('pagehide', remember);
    document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });
    ['wheel', 'touchstart', 'keydown'].forEach(t =>
        window.addEventListener(t, () => { userScrolled = true; }, { passive: true, once: true }));

    // same-document hash change (nav link, or a new deep link in the address bar)
    window.addEventListener('hashchange', () => { jumpToHash(); });

    // bfcache restore: the document is exactly as it was left, scroll included
    window.addEventListener('pageshow', e => { if (e.persisted) sweepReveals(0); });

    // what does this load need: a remembered position (Back/Forward, reload), or a hash?
    const navType = (performance.getEntriesByType('navigation')[0] || {}).type;
    let saved = 0;
    if (navType === 'back_forward' || navType === 'reload') {
        try { saved = parseInt(sessionStorage.getItem(key), 10) || 0; } catch (_) {}
    }
    const target = saved ? null : hashTarget();
    if (!saved && !target) return;

    // the browser's own fragment scroll must not be a smooth animation that lands after
    // ours; make it instant for the settle window and give smooth scrolling back after
    root.style.scrollBehavior = 'auto';
    const seat = () => {
        if (target) seatTarget(target); else seatAt(saved);
    };
    const onLoaded = () => {
        if (target) settleRevealsThrough(target);
        seat();
        if (!target) settleInView();
        const deadline = performance.now() + 2500;
        const tick = () => {
            if (userScrolled || performance.now() > deadline || (target && hashTarget() !== target)) {
                root.style.scrollBehavior = '';
                return;
            }
            seat();
            requestAnimationFrame(tick);
        };
        tick();
    };
    if (document.readyState === 'complete') onLoaded();
    else window.addEventListener('load', onLoaded, { once: true });
}


// ── CARD FX — cursor-tracked glow + gentle 3D tilt ───────────────────

function initCardFX() {
    if (!FINE) return;
    $$('.card').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            card.style.setProperty('--mx', x + 'px');
            card.style.setProperty('--my', y + 'px');
            if (!REDUCED) {
                const px = x / r.width - 0.5, py = y / r.height - 0.5;
                card.style.transform =
                    'perspective(900px) rotateX(' + (-py * 3.5).toFixed(2) + 'deg)' +
                    ' rotateY(' + (px * 3.5).toFixed(2) + 'deg) translateY(-4px)';
            }
        }, { passive: true });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
}


// ── CURSOR GLOW + HERO MOUSE PARALLAX ────────────────────────────────

function initCursorFX() {
    if (!FINE || REDUCED) return;
    const glow = $('#cursor-glow');
    const heroMouse = $('#hero-mouse');
    if (!glow) return;
    let tx = window.innerWidth / 2, ty = window.innerHeight * 0.4;
    let gx = tx, gy = ty, hx = 0, hy = 0, seen = false;

    window.addEventListener('pointermove', e => {
        tx = e.clientX; ty = e.clientY;
        if (!seen) { seen = true; gx = tx; gy = ty; glow.style.opacity = '1'; }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
    document.documentElement.addEventListener('mouseenter', () => { if (seen) glow.style.opacity = '1'; });

    (function loop() {
        requestAnimationFrame(loop);
        if (document.hidden) return;
        gx += (tx - gx) * 0.09;
        gy += (ty - gy) * 0.09;
        glow.style.transform = 'translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
        if (heroMouse) {
            const nx = tx / window.innerWidth - 0.5, ny = ty / window.innerHeight - 0.5;
            hx += (nx - hx) * 0.05;
            hy += (ny - hy) * 0.05;
            heroMouse.style.transform =
                'translate(' + (-hx * 12).toFixed(1) + 'px,' + (-hy * 9).toFixed(1) + 'px)';
        }
    })();
}


// ── MAGNETIC BUTTONS ─────────────────────────────────────────────────

function initMagnets() {
    if (!FINE || REDUCED) return;
    const STRENGTH = 0.22, MAX = 9;
    $$('[data-magnet]').forEach(el => {
        el.style.transition = 'transform 0.3s cubic-bezier(0.22,1,0.36,1)';
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            let dx = (e.clientX - (r.left + r.width  / 2)) * STRENGTH;
            let dy = (e.clientY - (r.top  + r.height / 2)) * STRENGTH;
            dx = Math.max(-MAX, Math.min(MAX, dx));
            dy = Math.max(-MAX, Math.min(MAX, dy));
            el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        }, { passive: true });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
}


// ── HEADER LOGO RIPPLE ───────────────────────────────────────────────

function initRipple() {
    const logo = $('#header-logo');
    const cont = $('#ripple-container');
    if (!logo || !cont) return;
    // on projects.html the logo is a real link back to index.html — let it navigate
    if (!(logo.getAttribute('href') || '').startsWith('#')) return;
    logo.addEventListener('click', e => {
        if (window.scrollY >= 10) return;
        e.preventDefault();
        const r = logo.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'ripple';
        el.style.left = r.left + r.width/2 + 'px';
        el.style.top  = r.top  + r.height/2 + 'px';
        cont.appendChild(el);
        el.addEventListener('animationend', () => el.remove());
    });
}


// ── INIT ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // each effect is optional; one failing must not take the rest of the page with it
    [initAmbient, initCardFX, initCursorFX, initMagnets, initRipple].forEach(f => {
        try { f(); } catch (err) { console.warn(f.name + ' skipped:', err); }
    });

    // cache scroll-UI elements
    els.progress  = $('#scroll-progress');
    els.header    = document.querySelector('header');
    els.cue       = $('#scroll-cue');
    els.heroInner = $('#hero-inner');
    els.ghosts    = $$('.sec-ghost');
    els.timeline  = $('#timeline');
    els.tlFill    = $('#tl-fill');
    els.tlEntries = $$('.tl-entry');
    els.sections  = $$('section');
    els.navLinks  = $$('.nav-link');

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollUI();

    // scroll reveal + hash targets (defined above; each guards on what the page has)
    initReveal();
    initPosition();

});
