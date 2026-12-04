/*
 * Jelflix search – Netflix-style search box for Jellyfin Web.
 * Click the magnifier in the header: it expands into a text field.
 * Results appear while you type; clearing the field returns to the previous page.
 *
 * TV: in Jellyfin's TV layout an on-screen keyboard opens on the left, like Netflix on a TV.
 * Arrow keys / remote D-pad move, OK types, Back closes. Right from the keyboard edge jumps
 * to the results, left from the first result column jumps back.
 *
 * Load with the "JavaScript Injector" plugin, or as a <script> in jellyfin-web's index.html.
 */
(function () {
  'use strict';
  if (window.__jelflixSearch) return;
  window.__jelflixSearch = true;

  var PLACEHOLDER = 'Titel, Personen, Genres';
  var DEBOUNCE_MS = 300;
  // 'tv': on-screen keyboard only in Jellyfin's TV layout, 'always', or 'never'
  var KEYBOARD = window.JELFLIX_SEARCH_KEYBOARD || 'tv';
  var KEYS = 'abcdefghijklmnopqrstuvwxyzäöüß1234567890'.split('');
  var COLS = 6;
  var BACK_KEYS = ['Escape', 'GoBack', 'BrowserBack'];
  var BACK_KEYCODES = [461, 10009]; // webOS, Tizen remote "Back"

  var style = document.createElement('style');
  style.textContent = [
    '.jf-search{display:flex;align-items:center;height:2.2em;border:1px solid transparent;transition:border-color .3s,background-color .3s}',
    '.jf-search.open{background:rgba(0,0,0,.75);border-color:#fff}',
    '.jf-search-input{width:0;padding:0;border:0;background:transparent;color:#fff;font:inherit;font-size:.95em;outline:none;transition:width .3s ease,padding .3s ease}',
    '.jf-search.open .jf-search-input{width:min(16em,40vw);padding:0 .4em}',
    '.jf-search-input::-webkit-search-cancel-button{display:none}',
    '.jf-search-icon,.jf-search-clear{background:none;border:0;color:#fff;cursor:pointer;padding:0 .5em;height:100%;display:flex;align-items:center}',
    '.jf-search-icon:focus-visible,.jf-search-clear:focus-visible{outline:2px solid #fff}',
    '.jf-search-clear{visibility:hidden;font-size:1.3em;line-height:1}',
    '.jf-search.open.has-text .jf-search-clear{visibility:visible}',
    '.jf-search-hidden{display:none!important}',
    /* on-screen keyboard */
    '.jf-kb{position:fixed;left:3.3%;top:5.5em;width:20em;display:none;grid-template-columns:repeat(' + COLS + ',1fr);gap:.3em;z-index:99;animation:jf-kb-in .3s ease-out}',
    'body.jf-kb-open .jf-kb{display:grid}',
    'body.jf-kb-open .page:not(.hide){padding-left:calc(20em + 6.6%)!important}',
    '.jf-kb-text{grid-column:1/-1;min-height:1.6em;margin-bottom:.4em;padding-bottom:.3em;border-bottom:1px solid #555;color:#fff;font-size:1.4em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.jf-kb-text:empty::before{content:attr(data-placeholder);color:#777}',
    '.jf-kb button{height:2.2em;border:0;border-radius:2px;background:transparent;color:#b3b3b3;font:inherit;font-size:1.15em;cursor:pointer;transition:background-color .15s,color .15s,transform .15s}',
    '.jf-kb button.wide{grid-column:span 3;background:rgba(255,255,255,.08);font-size:1em}',
    '.jf-kb button:hover{color:#fff}',
    '.jf-kb button:focus{background:#fff;color:#000;outline:none;transform:scale(1.1)}',
    '@keyframes jf-kb-in{from{opacity:0;transform:translateX(-16px)}}',
    '@media (prefers-reduced-motion:reduce){.jf-search,.jf-search-input,.jf-kb,.jf-kb button{transition:none;animation:none}}'
  ].join('\n');
  document.head.appendChild(style);

  var box, input, timer, kb, kbText, grid = [], pos = { r: 1, c: 0 };
  var enteredFromHash = null; // page we came from, to return to on close

  function onSearchPage() { return /^#\/search/.test(location.hash); }

  function useKeyboard() {
    if (KEYBOARD === 'always') return true;
    if (KEYBOARD !== 'tv') return false;
    return document.documentElement.classList.contains('layout-tv') || document.body.classList.contains('layout-tv');
  }

  function nativeInput() {
    return document.querySelector('.page:not(.hide) input[type="search"]:not(.jf-search-input)');
  }

  // React ignores plain .value writes; use the native setter so onChange fires
  function setNativeValue(el, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // guard: a class write always fires the MutationObserver, even with no change
  function open() { if (!box.classList.contains('open')) box.classList.add('open'); }
  function close() { if (box.classList.contains('open')) box.classList.remove('open'); }

  function search(q) {
    box.classList.toggle('has-text', !!input.value);
    if (kbText) kbText.textContent = input.value;
    if (!q) {
      if (!onSearchPage()) return;
      if (useKeyboard()) { // TV: stay on the search page, like Netflix
        var n = nativeInput();
        if (n) setNativeValue(n, '');
      } else if (enteredFromHash !== null) {
        history.back();
      }
      return;
    }
    if (onSearchPage()) {
      var el = nativeInput();
      if (el) { setNativeValue(el, q); return; }
      location.replace('#/search.html?query=' + encodeURIComponent(q));
      return;
    }
    enteredFromHash = location.hash;
    location.hash = '#/search.html?query=' + encodeURIComponent(q);
  }

  function changed() {
    clearTimeout(timer);
    box.classList.toggle('has-text', !!input.value);
    if (kbText) kbText.textContent = input.value;
    timer = setTimeout(function () { search(input.value.trim()); }, DEBOUNCE_MS);
  }

  function exit() {
    clearTimeout(timer);
    input.value = '';
    box.classList.remove('has-text');
    kbText.textContent = '';
    if (onSearchPage()) {
      if (enteredFromHash !== null) {
        history.back();
      } else {
        var n = nativeInput();
        if (n) setNativeValue(n, '');
      }
    }
    close();
    var a = document.activeElement;
    if (a && (box.contains(a) || kb.contains(a))) a.blur();
  }

  function isBackKey(e) {
    return BACK_KEYS.indexOf(e.key) !== -1 || BACK_KEYCODES.indexOf(e.keyCode) !== -1;
  }

  /* ---------- on-screen keyboard ---------- */

  function key(label, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (cls) b.className = cls;
    kb.appendChild(b);
    return b;
  }

  function buildKeyboard() {
    kb = document.createElement('div');
    kb.className = 'jf-kb';
    kb.setAttribute('role', 'group');
    kb.setAttribute('aria-label', 'Bildschirmtastatur');
    kbText = document.createElement('div');
    kbText.className = 'jf-kb-text';
    kbText.setAttribute('aria-live', 'polite');
    kbText.dataset.placeholder = PLACEHOLDER;
    kb.appendChild(kbText);

    var space = key('Leerzeichen', 'wide');
    var del = key('⌫', 'wide');
    del.setAttribute('aria-label', 'Löschen');
    space.addEventListener('click', function () { type(' '); });
    del.addEventListener('click', backspace);

    // grid[r][c] -> button; wide keys fill several cells
    grid = [[space, space, space, del, del, del]];
    KEYS.forEach(function (ch, i) {
      var b = key(ch);
      b.addEventListener('click', function () { type(ch); });
      var r = 1 + Math.floor(i / COLS);
      (grid[r] = grid[r] || []).push(b);
    });
    grid.forEach(function (row, r) {
      row.forEach(function (b, c) {
        if (b.dataset.r === undefined) { b.dataset.r = r; b.dataset.c = c; }
      });
    });

    kb.addEventListener('focusin', function (e) {
      var b = e.target;
      // keep the column when focus lands on a wide key from below
      if (b.dataset.r !== undefined && grid[pos.r] && grid[pos.r][pos.c] !== b) {
        pos = { r: +b.dataset.r, c: +b.dataset.c };
      }
    });
    kb.addEventListener('keydown', onKeyboardKey);
    document.body.appendChild(kb);
  }

  function type(ch) { input.value += ch; changed(); }
  function backspace() { input.value = input.value.slice(0, -1); changed(); }

  function focusKey() {
    var row = grid[pos.r];
    pos.c = Math.min(pos.c, row.length - 1);
    row[pos.c].focus();
  }

  function focusResults() {
    var page = document.querySelector('.page:not(.hide)');
    if (!page) return false;
    var items = page.querySelectorAll('.card, .card button, .card a, .listItem');
    for (var i = 0; i < items.length; i++) {
      if (items[i].tabIndex >= 0 && items[i].offsetParent) { items[i].focus(); return true; }
    }
    return false;
  }

  function onKeyboardKey(e) {
    var handled = true;
    if (e.key === 'ArrowLeft') {
      if (pos.c > 0) { pos.c = grid[pos.r][pos.c - 1] === grid[pos.r][pos.c] ? 0 : pos.c - 1; focusKey(); }
    } else if (e.key === 'ArrowRight') {
      var row = grid[pos.r];
      var next = pos.c + 1;
      while (next < row.length && row[next] === row[pos.c]) next++;
      if (next < row.length) { pos.c = next; focusKey(); } else focusResults();
    } else if (e.key === 'ArrowUp') {
      if (pos.r > 0) { pos.r--; focusKey(); }
    } else if (e.key === 'ArrowDown') {
      if (pos.r < grid.length - 1) { pos.r++; focusKey(); }
    } else if (e.key === 'Backspace') {
      backspace();
    } else if (isBackKey(e)) {
      exit();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
      type(e.key.toLowerCase()); // physical keyboard still works
    } else {
      handled = false; // Enter / Space click the focused key
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  // Left from the first result column returns to the keyboard
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' || !document.body.classList.contains('jf-kb-open')) return;
    var cur = document.activeElement;
    var page = document.querySelector('.page:not(.hide)');
    if (!cur || !page || !page.contains(cur)) return;
    var r = cur.getBoundingClientRect();
    var cards = page.querySelectorAll('.card, .listItem');
    for (var i = 0; i < cards.length; i++) {
      var o = cards[i].getBoundingClientRect();
      if (o.width && o.right <= r.left + 1 && o.bottom > r.top && o.top < r.bottom) return;
    }
    e.preventDefault();
    e.stopPropagation();
    focusKey();
  }, true);

  /* ---------- header box ---------- */

  function build(headerButton) {
    box = document.createElement('div');
    box.className = 'jf-search';
    box.innerHTML =
      '<button type="button" class="jf-search-icon" aria-label="Suchen">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg></button>' +
      '<input type="search" class="jf-search-input" autocomplete="off" aria-label="Suchen">' +
      '<button type="button" class="jf-search-clear" aria-label="Suche löschen">&times;</button>';
    input = box.querySelector('input');
    input.placeholder = PLACEHOLDER;

    box.querySelector('.jf-search-icon').addEventListener('click', function () {
      open();
      if (!useKeyboard()) { input.focus(); return; }
      pos = { r: 1, c: 0 };
      if (!onSearchPage()) {
        enteredFromHash = location.hash;
        location.hash = '#/search.html';
      }
      kbFocusPending = true;
    });
    box.querySelector('.jf-search-clear').addEventListener('click', function () {
      input.value = '';
      search('');
      input.focus();
    });
    input.addEventListener('input', changed);
    input.addEventListener('keydown', function (e) {
      if (!isBackKey(e)) return;
      e.preventDefault();
      e.stopPropagation();
      exit();
    });
    input.addEventListener('blur', function () {
      if (!input.value && !onSearchPage()) close();
    });

    headerButton.parentNode.insertBefore(box, headerButton);
    headerButton.classList.add('jf-search-hidden');
    if (!kb) buildKeyboard();
  }

  var kbFocusPending = false;

  // Jellyfin renders header and pages late (SPA), so keep watching the DOM
  function check() {
    var btn = document.querySelector('.headerSearchButton:not(.jf-search-hidden)');
    if (btn && (!box || !box.isConnected)) build(btn);
    if (!box) return;

    var tv = useKeyboard();
    if (onSearchPage()) open();
    var showKb = tv && onSearchPage() && box.classList.contains('open');
    if (document.body.classList.contains('jf-kb-open') !== showKb) {
      document.body.classList.toggle('jf-kb-open', showKb);
      if (showKb) kbFocusPending = true;
    }
    if (showKb && kbFocusPending) {
      kbFocusPending = false;
      focusKey();
    }
    if (!onSearchPage()) return;

    var el = nativeInput();
    if (el && !el.dataset.jfSynced) {
      el.dataset.jfSynced = '1';
      var fields = el.closest('.searchFields');
      if (fields) fields.classList.add('jf-search-hidden');
      if (input.value.trim() && el.value !== input.value.trim()) setNativeValue(el, input.value.trim());
      else if (!input.value && el.value) { input.value = el.value; box.classList.add('has-text'); kbText.textContent = el.value; }
      if (!tv) input.focus();
    }
  }

  var scheduled = false;
  new MutationObserver(function () {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () { scheduled = false; check(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  window.addEventListener('hashchange', function () {
    if (!box || onSearchPage()) return;
    enteredFromHash = null;
    input.value = '';
    kbText.textContent = '';
    box.classList.remove('has-text');
    if (document.activeElement !== input) close();
  });

  check();
})();
