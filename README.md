# JVRetroBlog

[Open the retro blog](https://retro.justinverstijnen.nl/) · [Original blog](https://justinverstijnen.nl/blog/)

A standalone Windows XP–inspired reader for Justin Verstijnen’s technical blog. The original Hugo repository is unchanged.

## Publishing

GitHub Actions runs on pushes to main, on demand and every two hours at minute 17 UTC. The schedule can be delayed. To refresh manually, open **Actions → Publish retro blog → Run workflow**.

The modern-only /getting-started/ page is excluded. Other Places follows the About page, with a bundled fallback. The builder follows pagination on the live blog, extracts each article, sanitizes the markup and converts internal links to reader routes. Screenshots remain hosted at their original URLs. Search covers titles, excerpts and categories. The reader uses hash URLs and asks search engines to index the original site only.

If a fetch or validation fails the previous deployment stays online. Check the Actions log if the original Hugo templates change. The archive guard rejects fewer than 190 entries to catch pagination failures. GitHub may disable scheduled workflows after 60 days without repository activity. Re-enable the workflow from Actions if needed.

## Development

Use Node.js 24. Run `npm ci`, then `npm run build`. Serve the generated `dist/` directory over HTTP (for example `npx serve dist`). Set `LOCAL_CACHE=1` for repeated local builds with saved source HTML. Unset it for a fresh build.

## Custom domain

Use **Settings → Pages → Custom domain** for `retro.justinverstijnen.nl`. The Azure DNS zone `justinverstijnen.nl` needs a CNAME named `retro` pointing to `justinverstijnen.github.io` without a path. Enable HTTPS enforcement once GitHub has issued the certificate.
