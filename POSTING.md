# Posting to a dev diary

1. Put media in `media/<slug>/`. Images: `.webp`, about 1280 px wide. Clips: short, muted, under ~5 MB:
   `ffmpeg -i in.mp4 -an -t 15 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -movflags +faststart media/chronos/clip.mp4`
2. Add a post to `devlog/<slug>.json` (any order, newest shows first):
   `{ "date": "YYYY-MM-DD", "title": "...", "body": ["paragraph", "..."], "media": [{ "video": "media/chronos/clip.mp4", "caption": "..." }] }`
   Text marks: `==highlight==`, `*italic*`. Image: `{ "img": "...", "caption": "...", "square": true }`.
3. `node build.mjs`, check `<slug>/index.html` locally, commit, push.

New project diary: copy `devlog/chronos.json` with a new slug, run the build, link it from `index.html`.
