/*
 * Jelflix search – Netflix-style search box for Jellyfin Web.
 * Click the magnifier in the header: it expands into a text field.
 * Results appear while you type; clearing the field returns to the previous page.
 *
 * Load with the "JavaScript Injector" plugin, or as a <script> in jellyfin-web's index.html.
 */
(function () {
  'use strict';
  if (window.__jelflixSearch) return;
  window.__jelflixSearch = true;

  var PLACEHOLDER = 'Titel, Personen, Genres';
  var DEBOUNCE_MS = 300;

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
    '@media (prefers-reduced-motion:reduce){.jf-search,.jf-search-input{transition:none}}'
  ].join('\n');
  document.head.appendChild(style);

  var box, input, timer;
  var enteredFromHash = null; // page we came from, to return to when the field is cleared

  function onSearchPage() { return /^#\/search/.test(location.hash); }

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
    if (!q) {
      if (onSearchPage() && enteredFromHash !== null) history.back();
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
      input.focus();
    });
    box.querySelector('.jf-search-clear').addEventListener('click', function () {
      input.value = '';
      search('');
      input.focus();
    });
    input.addEventListener('input', function () {
      clearTimeout(timer);
      box.classList.toggle('has-text', !!input.value);
      timer = setTimeout(function () { search(input.value.trim()); }, DEBOUNCE_MS);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      clearTimeout(timer);
      input.value = '';
      search('');
      close();
      input.blur();
    });
    input.addEventListener('blur', function () {
      if (!input.value && !onSearchPage()) close();
    });

    headerButton.parentNode.insertBefore(box, headerButton);
    headerButton.classList.add('jf-search-hidden');
  }

  // Jellyfin renders header and pages late (SPA), so keep watching the DOM
  function check() {
    var btn = document.querySelector('.headerSearchButton:not(.jf-search-hidden)');
    if (btn && (!box || !box.isConnected)) build(btn);
    if (!box || !onSearchPage()) return;

    open();
    var el = nativeInput();
    if (el && !el.dataset.jfSynced) {
      el.dataset.jfSynced = '1';
      var fields = el.closest('.searchFields');
      if (fields) fields.classList.add('jf-search-hidden');
      if (input.value.trim() && el.value !== input.value.trim()) setNativeValue(el, input.value.trim());
      else if (!input.value && el.value) { input.value = el.value; box.classList.add('has-text'); }
      input.focus();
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
    box.classList.remove('has-text');
    if (document.activeElement !== input) close();
  });

  check();
})();
