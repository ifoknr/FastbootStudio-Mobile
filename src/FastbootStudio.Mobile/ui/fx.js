'use strict';
// Motion and sound for the pages: page and sheet transitions, the press spring, Liquid Tabs, Range
// Dials, Slide to Confirm and the soft click. Eases from IFOKNR's library-UI. Every movement is
// skipped under reduced motion. The click is a 100 ms cut of "hi75-soft" from library-UI
// sounds/button-sounds (MIT, (c) Josh Comeau).

const fx = (() => {
  const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const OUT = 'cubic-bezier(0.16,1,0.3,1)', SPRING = 'cubic-bezier(0.3,1.15,0.5,1)', EXIT = 'cubic-bezier(0.5,0,0.7,1)';
  const rm = () => RM.matches;
  const anim = (el, k, o) => { try { return el.animate(k, o); } catch (e) { return null; } };

  // ---- sound. Android WebView and iOS both start audio only inside a user gesture
  // (touchend/click, not a finger's pointerdown), so the pool is unlocked on the first one and
  // every click plays through a pool of <audio> elements; WebAudio is not used.
  // On or off comes from the app's settings (the WebView keeps no DOM storage): see setSound.
  let soundOn = true, unlocked = false, pool = [], pi = 0;
  const VOL = 0.55;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    for (let i = 0; i < 4; i++) { const a = new Audio('click.mp3'); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.volume = VOL; pool.push(a); }
    pool.slice(1).forEach(a => {
      a.muted = true;
      const p = a.play();
      if (p && p.then) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }, () => { a.muted = false; });
      else { a.pause(); a.muted = false; }
    });
  }
  function click() {
    if (!soundOn || !unlocked || !pool.length) return;
    const a = pool[pi++ % pool.length];
    try { a.currentTime = 0; a.muted = false; a.volume = VOL; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no audio */ }
  }
  const pressable = e => {
    const b = e.target.closest && e.target.closest('#root button, #root [role=switch], #root [role=tab]');
    return b && !b.disabled && b.getAttribute('role') !== 'slider' ? b : null;
  };

  // ---- press: down to 0.97 fast, spring back on release
  let pressed = null;
  document.addEventListener('pointerdown', e => {
    const b = pressable(e);
    if (!b) return;
    click();
    if (rm()) return;
    pressed = b;
    const a = anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(0.97)' }], { duration: 110, easing: 'ease-out', fill: 'forwards' });
    if (a) a.id = 'press';
  }, true);
  function release() {
    if (!pressed) return;
    const b = pressed;
    pressed = null;
    if (b.getAnimations) b.getAnimations().forEach(a => { if (a.id === 'press') a.cancel(); });
    if (b.isConnected) anim(b, [{ transform: 'scale(0.97)' }, { transform: 'scale(1)' }], { duration: 340, easing: SPRING });
  }
  ['pointerup', 'pointercancel', 'dragstart'].forEach(t => document.addEventListener(t, release, true));
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, e => {
    if (unlocked) return;
    unlock();
    if (t !== 'keydown' && pressable(e)) click();
  }, true));

  // ---- the layer that keeps a closing sheet on screen while it slides away
  let layer = null;
  const L = () => {
    if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.className = 'fxl'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
    return layer;
  };

  let before = null;
  // Called by render() before the page is replaced.
  function pre(root) {
    const sheet = root.querySelector('.sheet'), ind = root.querySelector('nav.ltabs');
    before = { sheet: sheet ? sheet.dataset.k : null, tab: ind ? +ind.dataset.i : null };
    if (sheet && !rm()) before.sheetClone = [root.querySelector('.scrim'), sheet].filter(Boolean).map(n => n.cloneNode(true));
  }

  const dialsSeen = new Set();
  // Called by render() after the page is replaced; view says whether the page changed.
  function post(root, view, lastView, dir) {
    const b = before || {};
    before = null;
    const sheet = root.querySelector('.sheet');
    const sheetKey = sheet ? sheet.dataset.k : null;
    // a sheet that closed slides down from where it was
    if (b.sheet && b.sheet !== sheetKey && b.sheetClone) {
      const host = L();
      b.sheetClone.forEach(n => {
        host.appendChild(n);
        const k = n.classList.contains('scrim') ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: 'translateY(100%)' }];
        const a = anim(n, k, { duration: 220, easing: EXIT, fill: 'forwards' });
        if (a) a.onfinish = () => n.remove(); else n.remove();
      });
    }
    if (rm()) { finishDials(root); return; }
    // a sheet that opened rises with a spring
    if (sheet && sheetKey !== b.sheet) {
      const s = root.querySelector('.scrim');
      if (s) anim(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: OUT });
      anim(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 460, easing: SPRING });
    }
    // a new page slides in from the side it is on, its blocks one after the other
    if (view !== lastView && lastView) {
      const m = root.querySelector('main');
      if (m) {
        const dx = dir * 16 * (document.documentElement.dir === 'rtl' ? -1 : 1);
        anim(m, [{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, easing: OUT });
        [].slice.call(m.children, 0, 8).forEach((n, i) => anim(n, [{ opacity: 0, transform: `translate(${dx * 0.75}px, ${dir ? 0 : 8}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 60 + i * 50, easing: OUT, fill: 'backwards' }));
      }
    }
    // Liquid Tabs: the leading edge moves first, the trailing edge follows
    const nav = root.querySelector('nav.ltabs');
    if (nav && b.tab != null && +nav.dataset.i !== b.tab) {
      const ind = nav.querySelector('.ind'), n = +nav.dataset.n, i = +nav.dataset.i, f = b.tab;
      const S = k => `calc(4px + (100% - 8px) * ${k} / ${n})`, E = k => `calc(4px + (100% - 8px) * ${n - 1 - k} / ${n})`;
      const fw = i > f;
      anim(ind, [{ insetInlineStart: S(f) }, { insetInlineStart: S(i) }], { duration: fw ? 360 : 200, easing: OUT });
      anim(ind, [{ insetInlineEnd: E(f) }, { insetInlineEnd: E(i) }], { duration: fw ? 200 : 360, easing: OUT });
    }
    // Range Dials fill from zero the first time they show
    root.querySelectorAll('.dial[data-key]').forEach(d => {
      if (dialsSeen.has(d.dataset.key)) return;
      dialsSeen.add(d.dataset.key);
      const arc = d.querySelector('.arc'), knob = d.querySelector('.knob'), v = +d.dataset.v, len = +d.dataset.len;
      anim(arc, [{ strokeDashoffset: len }, { strokeDashoffset: len * (1 - v / 100) }], { duration: 700, easing: OUT });
      anim(knob, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${270 * v / 100}deg)` }], { duration: 700, easing: OUT });
      const num = d.querySelector('strong .n');
      if (num) countUp(num, v);
    });
  }
  function finishDials(root) { root.querySelectorAll('.dial[data-key]').forEach(d => dialsSeen.add(d.dataset.key)); }
  function countUp(el, to) {
    const t0 = performance.now(), D = 700;
    (function step(now) {
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      if (!el.isConnected) return;
      el.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  // ---- Slide to Confirm: drag the knob; it commits at 85%, and returns if let go before
  let drag = null, idle = [], downOn = null;
  // The page waits to be drawn again until a drag ends: drawn mid-drag, the slide would be reset under the finger.
  function settled() { const f = idle; idle = []; f.forEach(fn => fn()); }
  const geo = s => { const k = s.querySelector('.knob'); return { k, max: s.clientWidth - k.offsetWidth - 8 }; };
  const sg = () => document.documentElement.dir === 'rtl' ? -1 : 1;
  function paint(s, p, live) {
    const { k, max } = geo(s), x = Math.round(p * max);
    s.classList.toggle('live', !!live);
    s.style.setProperty('--x', sg() * x + 'px');
    s.style.setProperty('--p', p);
    k.setAttribute('aria-valuenow', Math.round(p * 100));
  }
  function commit(s) {
    // The typed partition name is taken now, when the slide completes, and the box is locked:
    // text changed during the closing animation is never what gets sent.
    const typed = document.querySelector('[data-in=typed]');
    if (typed) { s.dataset.typed = typed.value.trim(); typed.readOnly = true; }
    paint(s, 1, false);
    s.classList.add('done');
    const k = s.querySelector('.knob');
    k.disabled = true;
    click();
    setTimeout(() => { if (window.fbsSlideDone) window.fbsSlideDone(s); }, rm() ? 60 : 380);
  }
  document.addEventListener('pointerdown', e => {
    const k = e.target.closest && e.target.closest('.slide .knob');
    if (!k || k.disabled) return;
    const s = k.closest('.slide');
    if (s.classList.contains('done')) return;
    try { k.setPointerCapture(e.pointerId); } catch (_) { /* old WebView */ }
    drag = { s, x0: e.clientX, max: geo(s).max };
    downOn = k;
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    // The page drew itself again mid-drag (an event from the bridge): this slide is gone.
    if (!drag.s.isConnected) { drag = null; settled(); return; }
    const p = Math.min(1, Math.max(0, (e.clientX - drag.x0) * sg() / drag.max));
    if (p >= 0.85) { const s = drag.s; drag = null; commit(s); settled(); return; }
    paint(drag.s, p, true);
  });
  const up = () => { if (!drag) return; const s = drag.s; drag = null; if (s.isConnected) paint(s, 0, false); settled(); };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  // A click on the knob: a tap with a finger (a pointerdown came first) only shows which way to
  // slide; a click with no finger behind it is a screen reader's "activate" (TalkBack's double
  // tap) or a switch, and confirms like Enter. The knob is disabled until a typed name matches.
  document.addEventListener('click', e => {
    const k = e.target.closest && e.target.closest('.slide .knob');
    const tapped = downOn === k;
    downOn = null;
    if (!k || k.disabled) return;
    const s = k.closest('.slide');
    if (s.classList.contains('done')) return;
    if (!tapped) { commit(s); return; }
    if (rm()) return;
    s.classList.remove('nudge');
    void s.offsetWidth;
    s.classList.add('nudge');
    setTimeout(() => s.classList.remove('nudge'), 700);
  });
  document.addEventListener('keydown', e => {
    const k = e.target.closest && e.target.closest('.slide .knob');
    if (!k || k.disabled) return;
    const s = k.closest('.slide'), rtl = sg() < 0;
    let p = +(s.style.getPropertyValue('--p') || 0);
    // Up and Down too: a screen reader's swipe on a slider sends them (role=slider).
    if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === 'ArrowUp') p += 0.25;
    else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === 'ArrowDown') p -= 0.25;
    // Intentional: Enter, Space and End complete the slide, as pressing the old focused button did.
    // The knob is disabled until the typed name matches, so the keyboard passes the same guards
    // as a drag, and the bridge checks the name again.
    else if (e.key === 'Enter' || e.key === ' ' || e.key === 'End') p = 1;
    else if (e.key === 'Home' || e.key === 'Escape') p = 0;
    else return;
    e.preventDefault();
    p = Math.min(1, Math.max(0, p));
    if (p >= 0.85) commit(s); else paint(s, p, false);
  });

  return {
    pre, post, rm, OUT, SPRING,
    /** True while a finger holds a slide's knob. */
    dragging: () => !!drag,
    /** Runs fn once no slide is held (at once when none is). */
    whenSettled(fn) { if (drag) { if (!idle.includes(fn)) idle.push(fn); } else fn(); },
    get sound() { return soundOn; },
    // quiet: set from the saved settings at start-up, without the click.
    setSound(on, quiet) { soundOn = on !== false; if (soundOn && !quiet) click(); },
  };
})();
