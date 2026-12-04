# Jelflix

Netflix-style theme for Jellyfin Web (10.9 / 10.10).

Dark `#141414` background, red accents, hover zoom on posters, large backdrop with fade on the detail page, white "Play" button, red progress bars and player slider.

## Install

1. Jellyfin: **Dashboard → General → Custom CSS code**.
2. Paste the content of [`jelflix.css`](jelflix.css), or import it:

   ```css
   @import url("https://cdn.jsdelivr.net/gh/fvh02/jelflix@main/jelflix.css");
   ```

   The import only works if the repository is public.
3. Save, then reload the browser (Ctrl+F5).
4. User settings: **Display → Theme → Dark**.

## Netflix-style search (optional)

`jelflix-search.js` replaces the header magnifier with an expanding search box. Results show while you type; clearing the box returns to the previous page; Escape closes it.

On a TV (Jellyfin's TV layout) an on-screen keyboard opens on the left, like Netflix on a TV: arrow keys / remote D-pad move, OK types, Back closes; right from the keyboard edge jumps into the results, left from the first result column jumps back. `KEYBOARD` at the top of the file: `'tv'` (default), `'always'` or `'never'`.

Custom CSS cannot run JavaScript, so load it with one of:

- the **JavaScript Injector** plugin: paste the content of `jelflix-search.js`, or
- a `<script src="jelflix-search.js"></script>` in jellyfin-web's `index.html` (overwritten on updates).

Placeholder text and delay: `PLACEHOLDER` and `DEBOUNCE_MS` at the top of the file.

Test against a mock page: `node test/search.test.js` (needs Playwright).

## Customize

Change the colors in the `:root` block at the top of `jelflix.css`, e.g. `--jf-red`.

Not affiliated with Netflix. No Netflix logos or assets are included.
