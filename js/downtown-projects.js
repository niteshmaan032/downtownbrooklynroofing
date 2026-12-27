/* ==========================================================================
   Downtown Brooklyn Roofing: projects.html only (loads after js/downtown.js)
     1. Filter chips   [data-pj-filter] buttons with aria-pressed. A card can
                       sit in more than one group (data-cat="shingle replacement").
                       The polite live region [data-pj-status] says what shows.
     2. Pager          8 photos a page, numbered square boxes ([data-pj-pager]).
                       A filter goes back to page 1. Never "Show N more".
     3. Lightbox       native <dialog id="dt-pj-lightbox">: Esc closes it and
                       focus stays inside. Prev / Next (and the arrow keys, and
                       a swipe on touch screens) walk through every photo the
                       current filter shows, across pages. Focus goes back to
                       the card it ended on (switching to its page if needed).
   Each card: .dt-pj-item[data-cat] holding an <img>, a [data-pj-open] button,
   and [data-pj-tag], [data-pj-title], [data-pj-scope] text.
   Without JS every card shows; the chips, pager and lightbox simply do nothing.
   ========================================================================== */
(function () {
  'use strict';

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var grid = document.querySelector('[data-pj-grid]');
  if (!grid) return;
  var items = $$('.dt-pj-item', grid);
  var chips = $$('[data-pj-filter]');
  var status = document.querySelector('[data-pj-status]');
  var pager = document.querySelector('[data-pj-pager]');
  var PER_PAGE = 8;
  var ARROW = '<svg aria-hidden="true"><use href="#dt-i-arrow"/></svg>';
  var group = 'all', label = 'all project', page = 1;


  /* 1. Filter chips ---------------------------------------------------------- */
  function inGroup(item, g) {
    if (g === 'all') return true;
    return (' ' + (item.getAttribute('data-cat') || '') + ' ').indexOf(' ' + g + ' ') > -1;
  }
  // Every photo in the current filter, on any page (the lightbox walks these).
  function shown() { return items.filter(function (item) { return inGroup(item, group); }); }

  // Photo counts on the chips
  chips.forEach(function (chip) {
    var count = chip.querySelector('[data-pj-count]');
    if (!count) return;
    var g = chip.getAttribute('data-pj-filter');
    count.textContent = items.filter(function (item) { return inGroup(item, g); }).length;
  });

  function applyFilter(chip) {
    group = chip.getAttribute('data-pj-filter');
    label = chip.getAttribute('data-pj-label') || chip.textContent.trim().toLowerCase();
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
    page = 1;
    render(false);
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { applyFilter(chip); });
  });


  /* 2. Pager ------------------------------------------------------------------ */
  function pageCount() { return Math.max(1, Math.ceil(shown().length / PER_PAGE)); }

  function render(scroll) {
    var list = shown();
    var pages = pageCount();
    page = Math.min(Math.max(1, page), pages);
    var from = (page - 1) * PER_PAGE;
    items.forEach(function (item) { item.hidden = true; });
    list.slice(from, from + PER_PAGE).forEach(function (item) { item.hidden = false; });
    renderPager(pages);
    if (status) status.textContent = 'Showing ' + label + ' photos, page ' + page + ' of ' + pages + '.';
    if (scroll) {
      var top = grid.getBoundingClientRect().top;
      if (top < 0) window.scrollTo(0, window.pageYOffset + top - 150);
    }
  }

  function renderPager(pages) {
    if (!pager) return;
    pager.hidden = false;
    var html = '<button class="dt-pj-pager__btn dt-pj-pager__step dt-pj-pager__step--prev" type="button" data-page="prev" aria-label="Previous page"' + (page === 1 ? ' disabled' : '') + '>' + ARROW + '<span class="dt-pj-pager__word">Prev</span></button><ol class="dt-pj-pager__list">';
    for (var n = 1; n <= pages; n++) {
      html += '<li><button class="dt-pj-pager__btn" type="button" data-page="' + n + '" aria-label="Page ' + n + '"' + (n === page ? ' aria-current="page"' : '') + '>' + n + '</button></li>';
    }
    html += '</ol><button class="dt-pj-pager__btn dt-pj-pager__step" type="button" data-page="next" aria-label="Next page"' + (page === pages ? ' disabled' : '') + '><span class="dt-pj-pager__word">Next</span>' + ARROW + '</button>';
    pager.innerHTML = html;
  }

  if (pager) {
    pager.addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-page]');
      if (!btn || btn.disabled) return;
      var to = btn.getAttribute('data-page');
      page = to === 'prev' ? page - 1 : to === 'next' ? page + 1 : +to;
      render(true);
      var current = pager.querySelector('[aria-current="page"]');
      if (current) current.focus({ preventScroll: true });
    });
  }
  render(false);


  /* 3. Lightbox ---------------------------------------------------------------- */
  var lb = document.getElementById('dt-pj-lightbox');
  if (!lb) return;
  var q = function (sel) { return lb.querySelector(sel); };
  var el = {
    img: q('[data-lb-img]'), tag: q('[data-lb-tag]'), title: q('[data-lb-title]'), scope: q('[data-lb-scope]'),
    count: q('[data-lb-count]'), prev: q('[data-lb-prev]'), next: q('[data-lb-next]'), close: q('[data-lb-close]'),
    stage: q('.dt-pj-lb__stage')
  };
  var list = [], index = 0;
  var text = function (item, sel) { var n = item.querySelector(sel); return n ? n.textContent.trim() : ''; };

  function showPhoto() {
    var item = list[index];
    var img = item.querySelector('img');
    img.loading = 'eager';
    el.img.src = img.currentSrc || img.src;
    el.img.alt = img.alt;
    el.img.width = +img.getAttribute('width');
    el.img.height = +img.getAttribute('height');
    el.tag.textContent = text(item, '[data-pj-tag]');
    el.title.textContent = text(item, '[data-pj-title]');
    el.scope.textContent = text(item, '[data-pj-scope]');
    if (el.count) el.count.textContent = (index + 1) + ' of ' + list.length;
    el.prev.hidden = el.next.hidden = list.length < 2;
  }

  function open(item) {
    list = shown();
    index = Math.max(0, list.indexOf(item));
    showPhoto();
    document.documentElement.classList.add('dt-pj-lock');
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    el.close.focus();
  }
  function close() {
    if (typeof lb.close === 'function' && lb.open) lb.close();
    else { lb.removeAttribute('open'); onClosed(); }
  }
  function onClosed() {
    document.documentElement.classList.remove('dt-pj-lock');
    var item = list[index];
    var btn = item && item.querySelector('[data-pj-open]');
    if (!btn) return;
    if (item.hidden) {
      page = Math.floor(shown().indexOf(item) / PER_PAGE) + 1;
      render(false);
    }
    btn.focus({ preventScroll: true });
    var r = item.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) item.scrollIntoView({ block: 'center' });
  }
  function step(d) {
    if (list.length < 2) return;
    index = (index + d + list.length) % list.length;
    showPhoto();
  }

  items.forEach(function (item) {
    var btn = item.querySelector('[data-pj-open]');
    if (btn) btn.addEventListener('click', function () { open(item); });
  });
  el.prev.addEventListener('click', function () { step(-1); });
  el.next.addEventListener('click', function () { step(1); });
  el.close.addEventListener('click', close);
  lb.addEventListener('close', onClosed);
  // A click on the dimmed backdrop (the dialog box itself, outside its content) closes it.
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Escape' && typeof lb.showModal !== 'function') close();
  });

  // Swipe between photos on touch screens.
  var sx = null;
  el.stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  el.stage.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
}());
