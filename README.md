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

## Customize

Change the colors in the `:root` block at the top of `jelflix.css`, e.g. `--jf-red`.

Not affiliated with Netflix. No Netflix logos or assets are included.
