(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mascot = document.querySelector('.mascot');
  if (mascot) mascot.addEventListener('click', function () {
    mascot.classList.remove('trip');
    void mascot.offsetWidth;
    mascot.classList.add('trip');
    setTimeout(function () { mascot.classList.remove('trip'); }, 1200);
  });

  document.querySelectorAll('.draw path').forEach(function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); });
  var seen = new IntersectionObserver(function (items) {
    items.forEach(function (it) { if (it.isIntersecting) { it.target.classList.add('on'); seen.unobserve(it.target); } });
  }, { threshold: 0.6 });
  document.querySelectorAll('.draw').forEach(function (el) { seen.observe(el); });

  if (!calm) {
    var boil = document.getElementById('boil'), seed = 1;
    setInterval(function () { seed = seed % 3 + 1; boil.setAttribute('seed', seed); }, 160);
  }

  document.querySelectorAll('.sticker').forEach(function (s) {
    var sx, sy, ox = 0, oy = 0, base = getComputedStyle(s).transform;
    base = base === 'none' ? '' : base;
    s.addEventListener('pointerdown', function (e) {
      s.setPointerCapture(e.pointerId);
      sx = e.clientX - ox; sy = e.clientY - oy;
      s.style.transition = 'none';
    });
    s.addEventListener('pointermove', function (e) {
      if (!s.hasPointerCapture(e.pointerId)) return;
      ox = e.clientX - sx; oy = e.clientY - sy;
      s.style.transform = 'translate(' + ox + 'px,' + oy + 'px) ' + base + ' scale(1.15)';
    });
    s.addEventListener('pointerup', function () { s.style.transform = 'translate(' + ox + 'px,' + oy + 'px) ' + base; });
  });

  /* clips stop when a page is turned, so start the ones you can see again */
  function clips() {
    document.querySelectorAll('video').forEach(function (v) {
      if (calm || !v.offsetWidth) v.pause();
      else { var p = v.play(); if (p) p.catch(function () {}); }
    });
  }
  if (calm) document.querySelectorAll('video').forEach(function (v) { v.autoplay = false; v.pause(); });

  document.querySelectorAll('.tall video').forEach(function (v) {
    function toggle() { if (v.paused) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }
    v.addEventListener('click', toggle);
    v.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
  });

  /* a polaroid with more than one photo: changes by itself. A tap shows the next one, or opens the page it links to */
  document.querySelectorAll('.pics').forEach(function (fig) {
    var imgs = fig.querySelectorAll('.stack img'), cap = fig.querySelector('figcaption'), n = 0, timer;
    function go() {
      imgs[n].classList.remove('on');
      n = (n + 1) % imgs.length;
      imgs[n].classList.add('on');
      cap.textContent = imgs[n].dataset.cap;
    }
    function again() { clearInterval(timer); if (!calm) timer = setInterval(function () { if (!document.hidden) go(); }, 3400); }
    if (!fig.querySelector('a')) fig.addEventListener('click', function () { go(); again(); });
    again();
  });

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var note = btn.parentNode.querySelector('.copied');
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      var mail = function () { if (/^[^\s<]+@[^\s<]+$/.test(text)) location.href = 'mailto:' + text; else window.prompt('copy this:', text); };
      var done = function () {
        if (!note) return;
        note.textContent = btn.dataset.copied || 'copied!! \u2661';
        clearTimeout(btn.hideNote);
        btn.hideNote = setTimeout(function () { note.textContent = ''; }, 2600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { mail(); });
      else mail();
    });
  });

  // The small radio in the corner hides while the big one of the page can be seen.
  var corner = document.querySelector('.corner'), big = document.querySelector('.tunes:not(.corner)');
  if (corner && big) {
    corner.classList.add('away');
    new IntersectionObserver(function (seen) { corner.classList.toggle('away', seen[seen.length - 1].isIntersecting); }).observe(big);
  }

  document.querySelectorAll('[data-open]').forEach(function (btn) {
    var dlg = document.getElementById(btn.dataset.open);
    btn.addEventListener('click', function () { dlg.showModal(); });
    dlg.querySelectorAll('[data-close]').forEach(function (x) { x.addEventListener('click', function () { dlg.close(); }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  });

  document.querySelectorAll('.letter-form').forEach(function (form) {
    var status = form.querySelector('.letter-status');
    var send = form.querySelector('[type=submit]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      send.disabled = true;
      status.textContent = 'folding it up...';
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.success) throw new Error(res.message);
          form.reset();
          status.textContent = 'sent!! thank you \u2661';
          setTimeout(function () { form.closest('dialog').close(); status.textContent = ''; }, 2200);
        })
        .catch(function () { status.textContent = 'oops, it fell over. copy my email instead?'; })
        .then(function () { send.disabled = false; });
    });
  });

  var book = document.querySelector('.book[data-per-page]');
  if (book) notebook(book);

  function notebook(book) {
    var store = book.querySelector('.leaves');
    var leaves = Array.prototype.slice.call(store.children);
    var perPage = Number(book.dataset.perPage) || 2;
    var wide = matchMedia('(min-width: 901px)');
    var pages = [], spread = 0, busy = false, left, right, rings, next, prev;

    var intro = leaves[0] && leaves[0].classList.contains('intro') ? [leaves[0]] : null;
    var rest = intro ? leaves.slice(1) : leaves;
    if (intro) pages.push(intro);
    for (var i = 0; i < rest.length; i += perPage) pages.push(rest.slice(i, i + perPage));
    if (pages.length % 2) pages.push([]);
    var spreads = pages.length / 2;

    function el(tag, cls, html) {
      var n = document.createElement(tag);
      n.className = cls;
      if (html) n.innerHTML = html;
      return n;
    }

    function fill(page, index, clone) {
      page.textContent = '';
      var inner = el('div', 'page-inner');
      pages[index].forEach(function (leaf) {
        var node = clone ? leaf.cloneNode(true) : leaf;
        if (clone) node.querySelectorAll('.draw').forEach(function (d) { d.classList.add('on'); });
        inner.appendChild(node);
      });
      page.appendChild(inner);
      page.appendChild(el('span', 'folio', String(index + 1)));
      return page;
    }

    function sheet(side, index) {
      return fill(el('section', 'page ' + side), index, true);
    }

    function show(s) {
      leaves.forEach(function (leaf) { store.appendChild(leaf); });
      fill(left, s * 2, false);
      fill(right, s * 2 + 1, false);
      spread = s;
      prev.hidden = s === 0;
      next.hidden = s >= spreads - 1;
      clips();
    }

    function settle() {
      var tallest = 0;
      left.style.height = right.style.height = '';
      for (var s = 0; s < spreads; s++) {
        fill(left, s * 2, false);
        fill(right, s * 2 + 1, false);
        tallest = Math.max(tallest, left.offsetHeight, right.offsetHeight);
      }
      left.style.height = right.style.height = tallest + 'px';
      show(spread);
    }

    function turn(dir) {
      var to = spread + dir;
      if (busy || to < 0 || to >= spreads) return;
      if (calm) { show(to); return; }
      busy = true;
      var flip = el('div', 'flip ' + (dir > 0 ? 'fwd' : 'back'));
      if (dir > 0) {
        flip.appendChild(sheet('right', spread * 2 + 1));
        var back = sheet('left', to * 2);
        back.classList.add('face-back');
        flip.appendChild(back);
        fill(right, to * 2 + 1, true);
      } else {
        flip.appendChild(sheet('left', spread * 2));
        var backPrev = sheet('right', to * 2 + 1);
        backPrev.classList.add('face-back');
        flip.appendChild(backPrev);
        fill(left, to * 2, true);
      }
      book.appendChild(flip);
      flip.addEventListener('animationend', function (e) {
        if (e.target !== flip) return;
        flip.remove();
        show(to);
        busy = false;
      });
    }

    function build() {
      if (spreads < 1 || left) return;
      book.classList.add('paged');
      left = el('section', 'page left');
      right = el('section', 'page right');
      rings = el('div', 'rings');
      next = el('button', 'turn next', '<span>next page &#8631;</span>');
      prev = el('button', 'turn prev', '<span>&#8630; back</span>');
      next.type = prev.type = 'button';
      next.setAttribute('aria-label', 'Next page');
      prev.setAttribute('aria-label', 'Previous page');
      next.addEventListener('click', function () { turn(1); });
      prev.addEventListener('click', function () { turn(-1); });
      book.insertBefore(left, store);
      book.insertBefore(rings, store);
      book.insertBefore(right, store);
      book.appendChild(next);
      book.appendChild(prev);
      var target = location.hash && document.getElementById(location.hash.slice(1));
      var start = 0;
      if (target) pages.forEach(function (pg, idx) { if (pg.indexOf(target) >= 0) start = Math.floor(idx / 2); });
      spread = start;
      settle();
    }

    function unbuild() {
      if (!left) return;
      leaves.forEach(function (leaf) { store.appendChild(leaf); });
      [left, right, rings, next, prev].forEach(function (n) { n.remove(); });
      left = null;
      book.classList.remove('paged');
    }

    document.addEventListener('keydown', function (e) {
      if (!left || e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') turn(1);
      if (e.key === 'ArrowLeft') turn(-1);
    });
    wide.addEventListener('change', function () { wide.matches ? build() : unbuild(); });
    var resizing;
    addEventListener('resize', function () {
      clearTimeout(resizing);
      resizing = setTimeout(function () { if (left && !busy) settle(); }, 150);
    });
    if (wide.matches) build();
  }
})();
