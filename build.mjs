import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const UNDERLINES = ['M2 6 Q 30 1, 60 6 T 118 4', 'M2 5 Q 40 9, 70 4 T 118 6', 'M2 4 Q 25 8, 55 5 T 118 6']
const INK = ['#a98bff', '#ff6fae', '#6fd8b8']

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (s) => escapeHtml(s).replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\*(.+?)\*/g, '<em>$1</em>')
const prettyDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

const underline = (i) =>
  `<svg class="draw wobble" viewBox="0 0 120 10" preserveAspectRatio="none"><path d="${UNDERLINES[i % 3]}" fill="none" stroke="${INK[i % 3]}" stroke-width="2.5" stroke-linecap="round"/></svg>`

const tapes = (color) => `<span class="tape l ${color}" aria-hidden="true"></span><span class="tape r ${color}" aria-hidden="true"></span>`

function media(item, tape) {
  const caption = item.caption ? `<figcaption>${inline(item.caption)}</figcaption>` : ''
  if (item.video) {
    const poster = item.poster ? ` poster="../${escapeHtml(item.poster)}"` : ''
    return `<figure class="polaroid shot">${tapes(tape)}<video src="../${escapeHtml(item.video)}"${poster} autoplay muted loop playsinline controls preload="metadata"></video>${caption}</figure>`
  }
  const square = item.square ? ' square' : ''
  return `<figure class="polaroid shot${square}">${tapes(tape)}<img src="../${escapeHtml(item.img)}" alt="${escapeHtml(item.alt ?? item.caption ?? '')}" loading="lazy">${caption}</figure>`
}

function post(p, i, tape) {
  const body = p.body.map((line) => `<p>${inline(line)}</p>`).join('\n        ')
  const shots = p.media?.length ? `<div class="shots">${p.media.map((m) => media(m, tape)).join('')}</div>` : ''
  return `
      <article class="post leaf" id="${escapeHtml(p.date)}">
        <span class="when">${prettyDate(p.date)}${underline(i)}</span>
        <h2>${inline(p.title)}</h2>
        ${body}
        ${shots}
      </article>`
}

function page(log) {
  const posts = [...log.posts].sort((a, b) => b.date.localeCompare(a.date))
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(log.title)} dev diary · FumbledCorner</title>
<meta name="description" content="${escapeHtml(log.description)}">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../diary.css">
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="wobble"><feTurbulence id="boil" type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
</svg>
<div class="book" data-per-page="1">
  <div class="leaves page">
    <div class="leaf intro">
    <a class="back-link" href="../">&#8592; back to the diary</a>
    <header class="proj">
      <figure class="polaroid" style="margin:0">${tapes(log.tape)}<img src="../${escapeHtml(log.cover)}" alt="${escapeHtml(log.title)}"><figcaption>${escapeHtml(log.title)}</figcaption></figure>
      <div>
        <span class="pill soon">${escapeHtml(log.pill)}</span>
        <h1>${escapeHtml(log.title)}</h1>
        <p class="hand">${inline(log.blurb)}</p>
      </div>
    </header>
    <p class="entry-text">${inline(log.intro)}</p>
    </div>
${posts.map((p, i) => post(p, i, log.tape)).join('\n')}
  </div>
</div>
<footer>made with &#9825; and a lot of oops &#183; a little corner of the <a href="https://moonbits.dev/">moonbits.dev</a> studio &#183; &#169; ${new Date().getFullYear()} FumbledCorner</footer>
<script src="../diary.js"></script>
</body>
</html>
`
}

for (const file of readdirSync('devlog').filter((f) => f.endsWith('.json'))) {
  const log = JSON.parse(readFileSync(`devlog/${file}`, 'utf8'))
  mkdirSync(log.slug, { recursive: true })
  writeFileSync(`${log.slug}/index.html`, page(log))
  console.log(`${log.slug}/index.html: ${log.posts.length} post(s)`)
}
