// Blog navigation: post table of contents, posts-index rail scroll tracking,
// smooth scrolling and back-to-top. Every block is guarded so this is inert on
// pages that don't carry the markup.
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToEl(el) {
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function slugify(text) {
    return text.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
  }

  // --- Post table of contents -------------------------------------------
  var toc = document.querySelector('.post-toc');
  var content = document.querySelector('.post-content');

  if (toc && content) {
    var headings = content.querySelectorAll('h2, h3');

    if (headings.length) {
      var links = [];

      // Post title on top of the ToC, shown only once the title itself
      // has scrolled out of view (mirrors the claude.dev reference).
      var postTitle = document.querySelector('.post-title');
      if (postTitle && postTitle.textContent.trim()) {
        var tocTitle = document.createElement('div');
        tocTitle.className = 'post-toc-title';
        tocTitle.textContent = postTitle.textContent.trim();
        toc.insertBefore(tocTitle, toc.firstChild);
        if ('IntersectionObserver' in window) {
          var titleSpy = new IntersectionObserver(function (entries) {
            toc.classList.toggle('is-title-visible', !entries[0].isIntersecting);
          }, { threshold: 0 });
          titleSpy.observe(postTitle);
        } else {
          toc.classList.add('is-title-visible');
        }
      }

      Array.prototype.forEach.call(headings, function (heading, i) {
        // kramdown supplies ids, but a heading written as raw HTML may not have one.
        if (!heading.id) heading.id = slugify(heading.textContent) || 'section-' + i;

        var link = document.createElement('a');
        link.href = '#' + heading.id;
        link.textContent = heading.textContent;
        link.className = 'post-toc-link lvl-' + heading.tagName.charAt(1);
        toc.appendChild(link);
        links.push(link);
      });

      toc.removeAttribute('hidden');

      toc.addEventListener('click', function (e) {
        var link = e.target.closest('.post-toc-link');
        if (!link) return;
        var target = document.getElementById(link.hash.slice(1));
        if (!target) return;
        e.preventDefault();
        scrollToEl(target);
        history.replaceState(null, '', link.hash);
      });

      // Highlight whichever heading's section the reader is currently in.
      var visible = [];
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var i = visible.indexOf(entry.target);
          if (entry.isIntersecting && i === -1) visible.push(entry.target);
          else if (!entry.isIntersecting && i !== -1) visible.splice(i, 1);
        });

        if (!visible.length) return;

        var top = visible.reduce(function (a, b) {
          return a.getBoundingClientRect().top < b.getBoundingClientRect().top ? a : b;
        });

        links.forEach(function (link) {
          link.classList.toggle('is-active', link.hash === '#' + top.id);
        });
      }, { rootMargin: '-80px 0px -70% 0px' });

      Array.prototype.forEach.call(headings, function (h) { spy.observe(h); });

      // Fade the ToC out while a wide element (bleed image, figure, table)
      // passes through its gutter, instead of letting them paint over each
      // other. 1199px matches $nav-breakpoint, where the ToC is hidden.
      var wide = content.querySelectorAll('figure, table, .bleed, [data-toc-collision]');
      if (wide.length) {
        var collisionPending = null;
        function checkCollision() {
          collisionPending = null;
          if (getComputedStyle(toc).display === 'none') {
            toc.classList.remove('is-collision-hidden');
            return;
          }
          var t = toc.getBoundingClientRect();
          var expanded = { left: t.left - 28, right: t.right + 28, top: t.top - 18, bottom: t.bottom + 18 };
          var hit = false;
          Array.prototype.forEach.call(wide, function (el) {
            var r = el.getBoundingClientRect();
            if (r.bottom < -18 || r.top > window.innerHeight + 18) return;
            if (r.left < expanded.right && r.right > expanded.left && r.top < expanded.bottom && r.bottom > expanded.top) hit = true;
          });
          toc.classList.toggle('is-collision-hidden', hit);
        }
        function scheduleCollisionCheck() {
          if (collisionPending === null) collisionPending = window.requestAnimationFrame(checkCollision);
        }
        window.addEventListener('scroll', scheduleCollisionCheck, { passive: true });
        window.addEventListener('resize', scheduleCollisionCheck);
        window.addEventListener('load', scheduleCollisionCheck);
        if ('ResizeObserver' in window) {
          var collisionObserver = new ResizeObserver(scheduleCollisionCheck);
          collisionObserver.observe(toc);
          Array.prototype.forEach.call(wide, function (el) { collisionObserver.observe(el); });
        }
        checkCollision();
      }
    }
  }

  // --- Posts index rail --------------------------------------------------
  var rail = document.querySelector('.post-rail');

  if (rail) {
    var items = document.querySelectorAll('.post-list-item');

    rail.addEventListener('click', function (e) {
      var link = e.target.closest('.post-rail-item');
      if (!link) return;
      var target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      scrollToEl(target);
      history.replaceState(null, '', link.hash);
    });

    if (items.length) {
      var inView = [];
      var railSpy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var i = inView.indexOf(entry.target);
          if (entry.isIntersecting && i === -1) inView.push(entry.target);
          else if (!entry.isIntersecting && i !== -1) inView.splice(i, 1);
        });

        if (!inView.length) return;

        var top = inView.reduce(function (a, b) {
          return a.getBoundingClientRect().top < b.getBoundingClientRect().top ? a : b;
        });

        Array.prototype.forEach.call(rail.querySelectorAll('.post-rail-item'), function (link) {
          link.classList.toggle('is-active', decodeURIComponent(link.hash.slice(1)) === top.id);
        });
      }, { rootMargin: '-90px 0px -55% 0px' });

      Array.prototype.forEach.call(items, function (item) { railSpy.observe(item); });
    }
  }

})();
