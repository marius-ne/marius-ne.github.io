/*
 * Site behaviour, no dependencies.
 *
 * 1. Light / dark toggle (remembers an explicit choice, otherwise follows the system).
 * 2. Contents for posts with `toc: true`, built from the h2/h3 headings.
 *    Wide screens: fixed on the left (as on darioamodei.com). Otherwise: on top.
 * 3. Footnotes written as markdown footnotes ([^1]) are shown
 *      >= 1280px:              as sidenotes in the right margin (as on LessWrong),
 *      768-1279px with hover:  as a popover while hovering the reference,
 *      otherwise:              inline below the line, toggled by tapping the reference.
 *    The footnote list at the end of the post always stays in place.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ---------------------------------------------------------------------
   * 1. Theme toggle
   * ------------------------------------------------------------------- */

  var toggle = document.querySelector('.theme-toggle');

  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function syncToggle() {
    if (toggle) toggle.setAttribute('aria-pressed', currentTheme() === 'dark' ? 'true' : 'false');
  }

  if (toggle) {
    syncToggle();
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      syncToggle();
    });
  }

  if (window.matchMedia) {
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (e) {
      var stored = null;
      try { stored = localStorage.getItem('theme'); } catch (err) { /* ignore */ }
      if (stored !== 'light' && stored !== 'dark') {
        root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
        syncToggle();
      }
    };
    if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
    else if (systemDark.addListener) systemDark.addListener(onSystemChange);
  }

  /* ---------------------------------------------------------------------
   * Posts only from here on
   * ------------------------------------------------------------------- */

  var post = document.querySelector('.post');
  var body = post && post.querySelector('.post-body');
  if (!body) return;

  var mqWide = window.matchMedia('(min-width: 1280px)');
  var mqPopover = window.matchMedia('(min-width: 768px) and (hover: hover)');

  function listen(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }

  /* ---------------------------------------------------------------------
   * 2. Contents
   * ------------------------------------------------------------------- */

  (function buildToc() {
    var toc = post.querySelector('.toc');
    if (!toc) return;

    var headings = Array.prototype.filter.call(
      body.querySelectorAll('h2[id], h3[id]'),
      function (h) { return !h.closest('.footnotes, .sidenotes, .pub-details'); }
    );
    if (headings.length < 2) return;

    var details = document.createElement('details');
    var summary = document.createElement('summary');
    summary.textContent = 'Contents';
    details.appendChild(summary);

    var list = document.createElement('ol');
    var sublist = null;
    var entries = [];

    headings.forEach(function (h) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + h.id;
      var label = h.cloneNode(true);
      forEach(label.querySelectorAll('sup, .fn-inline'), function (n) { n.parentNode.removeChild(n); });
      a.textContent = label.textContent.trim();
      li.appendChild(a);
      entries.push({ link: a, heading: h });

      if (h.tagName === 'H3' && list.lastElementChild) {
        if (!sublist) {
          sublist = document.createElement('ol');
          list.lastElementChild.appendChild(sublist);
        }
        sublist.appendChild(li);
      } else {
        list.appendChild(li);
        sublist = null;
      }
    });

    details.appendChild(list);
    toc.appendChild(details);
    details.open = true;
    toc.hidden = false;

    // On wide screens the contents are a fixed side column and cannot be collapsed.
    summary.addEventListener('click', function (e) {
      if (mqWide.matches) e.preventDefault();
    });
    listen(mqWide, function () { if (mqWide.matches) details.open = true; });

    // Highlight the section being read.
    var ticking = false;
    function spy() {
      ticking = false;
      var current = null;
      var threshold = window.innerHeight * 0.25;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].heading.getBoundingClientRect().top - threshold <= 0) current = entries[i];
        else break;
      }
      entries.forEach(function (entry) {
        if (entry === current) entry.link.setAttribute('aria-current', 'true');
        else entry.link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(spy);
      }
    }, { passive: true });
    spy();
  })();

  /* ---------------------------------------------------------------------
   * 3. Footnotes
   * ------------------------------------------------------------------- */

  (function setupFootnotes() {
    var notes = {};
    forEach(body.querySelectorAll('.footnotes li[id]'), function (li) {
      var clone = li.cloneNode(true);
      forEach(clone.querySelectorAll('.reversefootnote, [role="doc-backlink"]'), function (b) {
        var prev = b.previousSibling;
        // kramdown puts a non-breaking space before the back link
        if (prev && prev.nodeType === 3) prev.nodeValue = prev.nodeValue.replace(/ +$/, '');
        b.parentNode.removeChild(b);
      });
      notes[li.id] = clone.innerHTML.trim();
    });

    var seen = {};
    var items = [];
    forEach(body.querySelectorAll('a.footnote[href^="#"]'), function (ref) {
      var id = decodeURIComponent(ref.getAttribute('href').slice(1));
      if (!notes[id]) return;
      items.push({ ref: ref, id: id, first: !seen[id] });
      seen[id] = true;
    });
    if (!items.length) return;

    /* Sidenotes (one per footnote, next to its first reference) */

    var aside = document.createElement('aside');
    aside.className = 'sidenotes';
    // The footnote list at the end stays the accessible version of these notes.
    aside.setAttribute('aria-hidden', 'true');

    items.forEach(function (item) {
      if (!item.first) return;
      var el = document.createElement('div');
      el.className = 'sidenote';
      el.innerHTML = '<span class="sidenote-num">' + item.ref.textContent + '</span>' +
        '<div class="sidenote-body">' + notes[item.id] + '</div>';
      forEach(el.querySelectorAll('a, button, input, iframe'), function (n) { n.setAttribute('tabindex', '-1'); });
      aside.appendChild(el);
      item.sidenote = el;

      var on = function () { el.classList.add('is-active'); item.ref.classList.add('is-active'); };
      var off = function () { el.classList.remove('is-active'); item.ref.classList.remove('is-active'); };
      item.ref.addEventListener('mouseenter', on);
      item.ref.addEventListener('mouseleave', off);
      el.addEventListener('mouseenter', on);
      el.addEventListener('mouseleave', off);
    });
    body.appendChild(aside);

    var layoutQueued = false;

    function layoutSidenotes() {
      layoutQueued = false;
      if (!mqWide.matches) return;

      var top0 = body.getBoundingClientRect().top;
      var gap = 12;
      var obstacles = Array.prototype.map.call(body.querySelectorAll('.figure--wide'), function (f) {
        var r = f.getBoundingClientRect();
        return [r.top - top0, r.bottom - top0];
      });

      var cursor = 0;
      items.forEach(function (item) {
        if (!item.sidenote) return;
        var el = item.sidenote;
        var line = item.ref.closest('sup') || item.ref;
        // Align the note's first line with the line that holds the reference.
        var top = line.getBoundingClientRect().top - top0 - 2;
        top = Math.max(top, cursor);
        var height = el.offsetHeight;
        obstacles.forEach(function (o) {
          if (top < o[1] && top + height > o[0]) top = o[1] + gap;
        });
        el.style.top = top + 'px';
        cursor = top + height + gap;
      });

      // Make room if the last notes run past the end of the text.
      body.style.minHeight = '';
      if (cursor > body.offsetHeight) body.style.minHeight = cursor + 'px';
    }

    function queueLayout() {
      if (!layoutQueued) {
        layoutQueued = true;
        window.requestAnimationFrame(layoutSidenotes);
      }
    }

    window.addEventListener('resize', queueLayout);
    window.addEventListener('load', queueLayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueLayout);
    forEach(body.querySelectorAll('img, iframe'), function (m) { m.addEventListener('load', queueLayout); });
    if (window.ResizeObserver) {
      var lastWidth = 0;
      new ResizeObserver(function (entries) {
        var w = entries[0].contentRect.width;
        if (w !== lastWidth) { lastWidth = w; queueLayout(); }
      }).observe(body);
    }

    /* Popover */

    var popover = document.createElement('div');
    popover.className = 'fn-popover';
    popover.id = 'fn-popover';
    popover.setAttribute('role', 'tooltip');
    popover.hidden = true;
    document.body.appendChild(popover);
    var hideTimer = null;

    function showPopover(item) {
      window.clearTimeout(hideTimer);
      popover.innerHTML = notes[item.id];
      popover.hidden = false;

      var r = item.ref.getBoundingClientRect();
      var w = popover.offsetWidth;
      var h = popover.offsetHeight;
      var viewW = document.documentElement.clientWidth;
      var left = r.left + r.width / 2 - w / 2;
      left = Math.max(12, Math.min(left, viewW - w - 12));
      var top = r.bottom + 8;
      if (top + h > window.innerHeight - 8 && r.top - h - 8 > 0) top = r.top - h - 8;

      popover.style.left = (left + window.pageXOffset) + 'px';
      popover.style.top = (top + window.pageYOffset) + 'px';
      item.ref.setAttribute('aria-describedby', 'fn-popover');
    }

    function hidePopover(delay) {
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(function () {
        popover.hidden = true;
        items.forEach(function (item) { item.ref.removeAttribute('aria-describedby'); });
      }, delay);
    }

    popover.addEventListener('mouseenter', function () { window.clearTimeout(hideTimer); });
    popover.addEventListener('mouseleave', function () { hidePopover(150); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hidePopover(0);
    });

    /* Inline notes */

    function toggleInline(item) {
      var anchor = item.ref.closest('sup') || item.ref;
      var next = anchor.nextElementSibling;
      if (next && next.classList.contains('fn-inline')) {
        next.parentNode.removeChild(next);
        item.ref.setAttribute('aria-expanded', 'false');
        return;
      }
      var span = document.createElement('span');
      span.className = 'fn-inline';
      span.setAttribute('role', 'note');
      span.innerHTML = notes[item.id];
      anchor.parentNode.insertBefore(span, anchor.nextSibling);
      item.ref.setAttribute('aria-expanded', 'true');
    }

    function removeInline() {
      forEach(body.querySelectorAll('.fn-inline'), function (n) { n.parentNode.removeChild(n); });
      items.forEach(function (item) { item.ref.removeAttribute('aria-expanded'); });
    }

    /* Mode switching */

    function mode() {
      if (mqWide.matches) return 'sidenotes';
      if (mqPopover.matches) return 'popover';
      return 'inline';
    }

    function applyMode() {
      var m = mode();
      post.setAttribute('data-footnotes', m);
      if (m !== 'popover') hidePopover(0);
      if (m !== 'inline') removeInline();
      if (m === 'sidenotes') queueLayout();
      else body.style.minHeight = '';
    }

    items.forEach(function (item) {
      item.ref.addEventListener('mouseenter', function () { if (mode() === 'popover') showPopover(item); });
      item.ref.addEventListener('focus', function () { if (mode() === 'popover') showPopover(item); });
      item.ref.addEventListener('mouseleave', function () { if (mode() === 'popover') hidePopover(150); });
      item.ref.addEventListener('blur', function () { if (mode() === 'popover') hidePopover(150); });

      item.ref.addEventListener('click', function (e) {
        var m = mode();
        if (m === 'inline') {
          e.preventDefault();
          toggleInline(item);
        } else if (m === 'sidenotes') {
          // The note is already next to the text: highlight it instead of jumping away.
          e.preventDefault();
          var target = items.filter(function (i) { return i.id === item.id && i.sidenote; })[0];
          if (target) {
            target.sidenote.classList.add('is-active');
            window.setTimeout(function () { target.sidenote.classList.remove('is-active'); }, 1200);
          }
        }
        // popover mode: follow the link to the footnote list, as on darioamodei.com
      });
    });

    listen(mqWide, applyMode);
    listen(mqPopover, applyMode);
    applyMode();
  })();
})();
