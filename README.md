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

## What CSS can do, and what needs plugins

Jellyfin's Custom CSS cannot run JavaScript. The theme covers everything that works with CSS alone:

- page fade, cards sliding in row by row, hover zoom with a short delay
- slow zoom on the detail backdrop, title and buttons rising in
- button press feedback, dialogs popping in
- all animations off when the OS asks for reduced motion

These Netflix features need JavaScript, so they need a plugin:

| Feature | Plugin |
|---|---|
| Netflix-style search, TV on-screen keyboard | **JavaScript Injector** + `jelflix-search.js` (this repo) |
| Rotating hero banner on the home page | **Media Bar** |
| Trailer autoplay on poster hover | **JavaScript Injector** + own script (not included) |
| Card expanding into an info panel on hover | **JavaScript Injector** + own script (not included) |

Plugin names are from memory and not verified. Before installing, check that the plugin still exists and supports your Jellyfin version.

TV apps (LG webOS, Samsung Tizen, Android TV) only get the CSS and JavaScript if they load the server's web interface and the plugin injects into it there.

## Customize

Change the colors in the `:root` block at the top of `jelflix.css`, e.g. `--jf-red`.

Not affiliated with Netflix. No Netflix logos or assets are included.
