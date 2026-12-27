/* ==========================================================================
   Downtown Brooklyn Roofing: blog.html topic filter + numbered pager
   Loads after js/downtown.js.
   - Twelve posts a page on every screen size, with numbered square boxes
     (never "Show N more"). The pager shows even when one page is enough.
   - "All Articles": the newest post sits in the featured block on page 1
     and the grid pages through the other posts.
   - A topic: the featured block hides and every matching post goes through
     the grid, the newest one included.
   - The topic and page are kept in the address (?topic=flat&page=2), so the
     Back button from a post returns to the same page of the list.
   - Without JS every post shows and the pager stays hidden.
   ========================================================================== */
(function () {
  'use strict';
  var PER_PAGE = 12;
  var grid = document.querySelector('[data-dt-blog-grid]');
  if (!grid) return;

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var chips = $$('.dt-bl-chip[data-filter]');
  var cards = $$('.dt-bl-card', grid);
  var featured = document.querySelector('[data-dt-blog-featured]');
  var count = document.querySelector('[data-dt-blog-count]');
  var pager = document.querySelector('[data-dt-blog-pager]');
  var list = document.getElementById('articles');
  var heading = document.getElementById('dt-bl-articles-title');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ARROW = '<svg aria-hidden="true"><use href="#dt-i-arrow"/></svg>';
  var topics = chips.map(function (c) { return c.getAttribute('data-filter'); });
  var topic = 'all';
  var page = 1;

  // Start from the address, so Back from a post lands on the same list page.
  try {
    var params = new URLSearchParams(window.location.search);
    if (topics.indexOf(params.get('topic')) !== -1) topic = params.get('topic');
    var p = parseInt(params.get('page'), 10);
    if (p > 1) page = p;
  } catch (e) { /* old browser: start on page 1 */ }

  function isPost(card) {
    if (card.hasAttribute('data-featured')) return topic !== 'all' && card.getAttribute('data-topic') === topic;
    return topic === 'all' || card.getAttribute('data-topic') === topic;
  }

  /* Page numbers to show: all of them up to 5 pages, otherwise
     1 … (current - 1) current (current + 1) … last. */
  function pageItems(pages) {
    var items = [];
    var i;
    if (pages <= 5) { for (i = 1; i <= pages; i++) items.push(i); return items; }
    var keep = [1, page - 1, page, page + 1, pages]
      .filter(function (n, idx, arr) { return n >= 1 && n <= pages && arr.indexOf(n) === idx; })
      .sort(function (a, b) { return a - b; });
    keep.forEach(function (n, idx) {
      if (idx && n - keep[idx - 1] > 1) items.push('gap');
      items.push(n);
    });
    return items;
  }

  function renderPager(pages) {
    if (!pager) return;
    pager.hidden = false;
    var html = '<button class="dt-bl-pager__btn dt-bl-pager__step dt-bl-pager__step--prev" type="button" data-page="prev" aria-label="Previous page"' + (page === 1 ? ' disabled' : '') + '>' + ARROW + '<span class="dt-bl-pager__word">Prev</span></button>';
    html += '<ol class="dt-bl-pager__list">';
    pageItems(pages).forEach(function (n) {
      if (n === 'gap') { html += '<li class="dt-bl-pager__gap" aria-hidden="true">&hellip;</li>'; return; }
      html += '<li><button class="dt-bl-pager__btn" type="button" data-page="' + n + '" aria-label="Page ' + n + '"' + (n === page ? ' aria-current="page"' : '') + '>' + n + '</button></li>';
    });
    html += '</ol>';
    html += '<button class="dt-bl-pager__btn dt-bl-pager__step" type="button" data-page="next" aria-label="Next page"' + (page === pages ? ' disabled' : '') + '><span class="dt-bl-pager__word">Next</span>' + ARROW + '</button>';
    html += '<p class="dt-sr" aria-live="polite">Page ' + page + ' of ' + pages + '</p>';
    pager.innerHTML = html;
  }

  function remember() {
    if (!window.history || !history.replaceState) return;
    var q = [];
    if (topic !== 'all') q.push('topic=' + topic);
    if (page > 1) q.push('page=' + page);
    var url = window.location.pathname + (q.length ? '?' + q.join('&') : '') + window.location.hash;
    try { history.replaceState(history.state, '', url); } catch (e) { /* file:// in some browsers */ }
  }

  function render() {
    var all = topic === 'all';
    var posts = cards.filter(isPost);
    var pages = Math.max(1, Math.ceil(posts.length / PER_PAGE));
    if (page > pages) page = pages;
    var onPage = posts.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    cards.forEach(function (card) { card.hidden = onPage.indexOf(card) === -1; });
    if (featured) featured.hidden = !(all && page === 1);
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === topic)); });

    var total = posts.length + (all && featured ? 1 : 0);
    if (count) count.textContent = 'Showing ' + total + (total === 1 ? ' article' : ' articles');
    renderPager(pages);
    remember();
  }

  function toListTop() {
    if (!list) return;
    list.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  function setTopic(value) {
    topic = value;
    page = 1;
    render();
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { setTopic(chip.getAttribute('data-filter')); });
  });

  // Topic cards lower on the page: filter, then jump up to the list.
  $$('[data-topic-link]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      setTopic(link.getAttribute('data-topic-link'));
      toListTop();
    });
  });

  if (pager) {
    pager.addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-page]');
      if (!btn || btn.disabled || btn.getAttribute('aria-current') === 'page') return;
      var v = btn.getAttribute('data-page');
      page = v === 'prev' ? page - 1 : v === 'next' ? page + 1 : parseInt(v, 10);
      render();
      toListTop();
    });
  }

  render();
}());
