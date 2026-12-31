import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const version = (file) => createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 8)
const ASSETS = { 'diary.css': version('diary.css'), 'diary.js': version('diary.js'), 'player.js': version('radio/player.js') }
const stamp = (html) => html.replace(/((?:diary\.(?:css|js))|player\.js)(\?v=[0-9a-f]+)?"/g, (_, file) => `${file}?v=${ASSETS[file]}"`)

// The boombox is drawn once, in the diary. From there it goes to the pages of the little radio and, small, to the corner of every page.
const boombox = /<div class="tunes"[\s\S]*?<\/a><\/span>\s*<\/div>/.exec(readFileSync('index.html', 'utf8'))[0]
const drawing = /<svg class="boombox"[\s\S]*?<\/svg>/.exec(boombox)[0]
const cornerBox = `<aside class="tunes corner" ${/data-eteris-only="[^"]*"/.exec(boombox)[0]} data-keep data-state="off" aria-label="Radio">
  <button type="button" aria-label="Play">${drawing}
    <span class="note n1" aria-hidden="true">&#9834;</span><span class="note n2" aria-hidden="true">&#9835;</span><span class="note n3" aria-hidden="true">&#9834;</span><span class="tune-key" aria-hidden="true"></span></button>
  ${/<a href="[^"]*">/.exec(boombox)[0].replace('>', ' target="_blank" rel="noopener">')}more on Eteris</a>
</aside>`

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const UNDERLINES = ['M2 6 Q 30 1, 60 6 T 118 4', 'M2 5 Q 40 9, 70 4 T 118 6', 'M2 4 Q 25 8, 55 5 T 118 6']
const INK = ['#a98bff', '#ff6fae', '#6fd8b8']

const SITE = 'https://fumbledcorner.com'
const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'FumbledCorner', url: `${SITE}/` }

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (s) => escapeHtml(s).replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\*(.+?)\*/g, '<em>$1</em>')
const plain = (s) => String(s).replace(/==(.+?)==/g, '$1').replace(/\*(.+?)\*/g, '$1')
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
const prettyDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

const underline = (i) =>
  `<svg class="draw wobble" viewBox="0 0 120 10" preserveAspectRatio="none"><path d="${UNDERLINES[i % 3]}" fill="none" stroke="${INK[i % 3]}" stroke-width="2.5" stroke-linecap="round"/></svg>`

const tapes = (color) => `<span class="tape l ${color}" aria-hidden="true"></span><span class="tape r ${color}" aria-hidden="true"></span>`

const postId = (p) => p.id ?? p.date

function media(item, tape) {
  const shape = item.tall ? ' tall' : item.square ? ' square' : ''
  const caption = item.caption ? `<figcaption>${inline(item.caption)}</figcaption>` : ''
  if (item.video) {
    const poster = item.poster ? ` poster="../${escapeHtml(item.poster)}"` : ''
    return `<figure class="polaroid shot${shape}">${tapes(tape)}<video src="../${escapeHtml(item.video)}"${poster} autoplay muted loop playsinline ${item.tall ? `tabindex="0" aria-label="Clip: ${escapeHtml(item.caption ?? '')}. Tap to pause or play"` : 'controls'} preload="metadata"></video>${caption}</figure>`
  }
  return `<figure class="polaroid shot${shape}">${tapes(tape)}<img src="../${escapeHtml(item.img)}" alt="${escapeHtml(item.alt ?? item.caption ?? '')}" loading="lazy">${caption}</figure>`
}

function post(p, i, tape) {
  const body = p.body.map((line) => `<p>${inline(line)}</p>`).join('\n        ')
  const shots = p.media?.length ? `<div class="${p.crew ? 'crew' : 'shots'}">${p.media.map((m) => media(m, tape)).join('')}</div>` : ''
  return `
      <article class="post leaf" id="${escapeHtml(postId(p))}">
        <span class="when">${prettyDate(p.date)}${underline(i)}</span>
        <h2>${inline(p.title)}</h2>
        ${body}
        ${shots}
      </article>`
}

function structuredData(log, posts, url) {
  const game = { '@type': 'VideoGame', name: log.title, description: log.game.description, genre: log.game.genre, gamePlatform: log.game.platform, creativeWorkStatus: log.game.status, image: `${SITE}/${log.cover}`, publisher: ORG }
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    name: `${log.title} dev diary`,
    url,
    description: log.description,
    publisher: ORG,
    about: game,
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: plain(p.title),
      url: `${url}#${postId(p)}`,
      datePublished: p.date,
      author: ORG,
      image: `${SITE}/${p.media?.find((m) => m.img)?.img ?? log.cover}`,
    })),
  }
}

function page(log) {
  const posts = [...log.posts].sort((a, b) => b.date.localeCompare(a.date))
  const url = `${SITE}/${log.slug}/`
  const title = `${log.title} dev diary`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · FumbledCorner</title>
<meta name="description" content="${escapeHtml(log.description)}">
<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../diary.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FumbledCorner">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(log.description)}">
<meta property="og:image" content="${SITE}/${escapeHtml(log.og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escapeHtml(log.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
${jsonLd(structuredData(log, posts, url))}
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
      <figure class="polaroid" style="margin:0">${tapes(log.tape)}<img src="../${escapeHtml(log.cover)}" alt="${escapeHtml(log.coverAlt)}"><figcaption>${escapeHtml(log.title)}</figcaption></figure>
      <div>
        <span class="pill ${log.live ? 'live' : 'soon'}">${escapeHtml(log.pill)}</span>
        <h1>${escapeHtml(log.title)}</h1>
        <p class="hand">${inline(log.blurb)}</p>${log.play ? `
        <div class="links"><a class="btn main" href="${escapeHtml(log.play.url)}">${escapeHtml(log.play.text)}</a></div>` : ''}
      </div>
    </header>
    <p class="entry-text">${inline(log.intro)}</p>
    </div>
${posts.map((p, i) => post(p, i, log.tape)).join('\n')}
  </div>
</div>
<footer>made with &#9825; and a lot of oops &#183; a little corner of the <a href="https://moonbits.dev/">moonbits.dev</a> studio &#183; &#169; ${new Date().getFullYear()} FumbledCorner</footer>
${cornerBox}
<script src="../radio/player.js"></script>
<script src="../diary.js"></script>
</body>
</html>
`
}

const sitemap = [`  <url><loc>${SITE}/</loc></url>`, `  <url><loc>${SITE}/radio/</loc></url>`]
for (const file of readdirSync('devlog').filter((f) => f.endsWith('.json'))) {
  const log = JSON.parse(readFileSync(`devlog/${file}`, 'utf8'))
  mkdirSync(log.slug, { recursive: true })
  writeFileSync(`${log.slug}/index.html`, stamp(page(log)))
  const newest = log.posts.map((p) => p.date).sort().at(-1)
  sitemap.push(`  <url><loc>${SITE}/${log.slug}/</loc>${newest ? `<lastmod>${newest}</lastmod>` : ''}</url>`)
  console.log(`${log.slug}/index.html: ${log.posts.length} post(s)`)
}
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join('\n')}\n</urlset>\n`)

for (const file of ['index.html', 'radio/index.html', 'radio/play/index.html']) {
  writeFileSync(file, stamp(readFileSync(file, 'utf8')).replace(/<!-- boombox -->[\s\S]*?<!-- \/boombox -->/, () => `<!-- boombox -->${boombox}<!-- /boombox -->`).replace(/<!-- corner -->[\s\S]*?<!-- \/corner -->/, () => `<!-- corner -->${cornerBox}<!-- /corner -->`))
}
console.log('index.html: asset versions', ASSETS)
