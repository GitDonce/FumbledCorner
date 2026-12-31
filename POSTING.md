# Posting to a dev diary

1. Put media in `media/<slug>/`. Images: `.webp`, about 1280 px wide. Clips: short, muted, under ~5 MB:
   `ffmpeg -i in.mp4 -an -t 15 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -movflags +faststart media/chronos/clip.mp4`
2. Add a post to `devlog/<slug>.json` (any order, newest shows first):
   `{ "date": "YYYY-MM-DD", "title": "...", "body": ["paragraph", "..."], "media": [{ "video": "media/chronos/clip.mp4", "caption": "..." }] }`
   Text marks: `==highlight==`, `*italic*`. Image: `{ "img": "...", "alt": "what the image shows", "caption": "...", "square": true }`. Upright phone pictures and clips: `"tall": true`. Two posts on one day need an `"id"` each. `"crew": true` on a post shows its pictures as a grid of 2:3 pixel portraits.
3. `node build.mjs`, check `<slug>/index.html` locally, commit, push.

The build also rewrites `sitemap.xml` (lastmod = newest post date) and the page's share card and structured data.

New project diary: copy `devlog/chronos.json` with a new slug, set `coverAlt`, `game` and a 1200x630 share image in `og` / `ogAlt`, run the build, link it from `index.html`.

A game that is out: `"live": true` turns its label green, `"play": { "text": "...", "url": "..." }` puts a button under its name.
