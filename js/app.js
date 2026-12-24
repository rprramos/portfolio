(function () {
  'use strict';

  const categories = window.PORTFOLIO_CATEGORIES || [];
  const BATCH_SIZE = 36;

  // Elements
  const nav = document.getElementById('nav');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const jumpTriggers = Array.from(document.querySelectorAll('[data-jump]'));

  const gallerySection = document.getElementById('galeria');
  const galleryEyebrow = document.getElementById('galleryEyebrow');
  const galleryTitle = document.getElementById('galleryTitle');
  const galleryDesc = document.getElementById('galleryDesc');
  const galleryCount = document.getElementById('galleryCount');
  const photoGrid = document.getElementById('photoGrid');
  const loadMoreWrap = document.getElementById('loadMoreWrap');
  const loadMoreBtn = document.getElementById('loadMoreBtn');

  const scrollProgress = document.getElementById('scrollProgress');
  const backToTop = document.getElementById('backToTop');

  // Lightbox elements
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCategory = document.getElementById('lightboxCategory');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  let currentCategory = 'pessoas';
  let currentPhotos = [];
  let renderedCount = 0;
  let lightboxIndex = 0;

  const META_GROUPS = {
    todas: {
      eyebrow: 'Acervo Completo',
      title: 'Todas as fotografias do portfólio.',
      description: 'Selecione qualquer categoria no menu superior ou nos filtros abaixo para visualizar os ensaios.'
    },
    pessoas: {
      eyebrow: 'Pessoas · Coleção Completa',
      title: 'Retratos, estúdio, família e gestante.',
      description: 'Ensaios de pessoas reunidos: casual, estúdio, família e gestante. Para ensaios sensuais, acesse a aba exclusiva Sensual.'
    }
  };

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function interleaveCategories(catList) {
    const shuffledCats = catList.map((cat) => ({
      ...cat,
      photos: shuffleArray(cat.photos)
    }));
    const result = [];
    const maxLen = Math.max(...shuffledCats.map((c) => c.photos.length), 0);
    for (let i = 0; i < maxLen; i += 1) {
      for (const cat of shuffledCats) {
        if (i < cat.photos.length) {
          result.push({
            url: cat.photos[i],
            label: cat.eyebrow,
            categoryLabel: cat.label
          });
        }
      }
    }
    return shuffleArray(result);
  }

  function getPhotosForCategory(catId) {
    if (catId === 'todas') {
      return interleaveCategories(categories);
    }
    if (catId === 'pessoas') {
      const pessoasCats = categories.filter((c) => c.group === 'pessoas' && c.id !== 'sensual');
      return interleaveCategories(pessoasCats);
    }
    const found = categories.find((c) => c.id === catId);
    if (!found) return [];

    const mapped = found.photos.map((url) => ({
      url,
      label: found.eyebrow,
      categoryLabel: found.label
    }));

    if (catId === 'gastronomia') {
      return mapped;
    }

    return shuffleArray(mapped);
  }

  function updateHeaderInfo(catId, total) {
    const meta = META_GROUPS[catId] || categories.find((c) => c.id === catId);
    if (meta) {
      galleryEyebrow.textContent = meta.eyebrow;
      galleryTitle.textContent = meta.title;
      galleryDesc.textContent = meta.description;
    }
    galleryCount.textContent = `${total} ${total === 1 ? 'foto' : 'fotos'}`;
  }

  function syncActiveButtons(catId) {
    navLinks.forEach((btn) => {
      const target = btn.dataset.category;
      btn.classList.toggle('active', target === catId);
    });

    filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === catId);
    });
  }

  function createPhotoCard(item, index) {
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Ampliar foto ${index + 1} de ${item.categoryLabel}`);

    const img = document.createElement('img');
    img.src = item.url;
    img.alt = `${item.categoryLabel} — Fotografia ${index + 1}`;
    img.loading = 'lazy';
    img.decoding = 'async';

    img.addEventListener('load', () => img.classList.add('loaded'));
    if (img.complete) img.classList.add('loaded');

    const overlay = document.createElement('div');
    overlay.className = 'photo-overlay';
    overlay.innerHTML = `
      <span class="photo-tag">${item.categoryLabel}</span>
      <span class="photo-zoom" aria-hidden="true">↗</span>
    `;

    card.appendChild(img);
    card.appendChild(overlay);

    const open = () => openLightbox(index);
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });

    return card;
  }

  function renderNextBatch() {
    const isAggregated = currentCategory === 'todas' || currentCategory === 'pessoas';
    const nextLimit = isAggregated
      ? Math.min(renderedCount + BATCH_SIZE, currentPhotos.length)
      : currentPhotos.length;

    const fragment = document.createDocumentFragment();
    for (let i = renderedCount; i < nextLimit; i += 1) {
      fragment.appendChild(createPhotoCard(currentPhotos[i], i));
    }
    photoGrid.appendChild(fragment);
    renderedCount = nextLimit;

    if (renderedCount < currentPhotos.length) {
      loadMoreWrap.hidden = false;
      const remaining = currentPhotos.length - renderedCount;
      loadMoreBtn.textContent = `Carregar mais fotos (${remaining} restantes) +`;
    } else {
      loadMoreWrap.hidden = true;
    }
  }

  function selectCategory(catId, options = { scroll: false, updateHash: true }) {
    const validIds = ['todas', 'pessoas', ...categories.map((c) => c.id)];
    const targetId = validIds.includes(catId) ? catId : 'todas';

    currentCategory = targetId;
    currentPhotos = getPhotosForCategory(targetId);
    renderedCount = 0;
    photoGrid.innerHTML = '';

    updateHeaderInfo(targetId, currentPhotos.length);
    syncActiveButtons(targetId);
    renderNextBatch();

    if (options.updateHash) {
      const nextHash = targetId === 'todas' ? '#galeria' : `#${targetId}`;
      if (window.location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
    }

    if (options.scroll && gallerySection) {
      gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Close mobile menu if open
    if (nav && nav.classList.contains('open')) {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  }

  // Lightbox controls
  function updateLightboxView() {
    const item = currentPhotos[lightboxIndex];
    if (!item) return;
    lightboxImg.src = item.url;
    lightboxImg.alt = `${item.categoryLabel} — Fotografia ${lightboxIndex + 1}`;
    lightboxCategory.textContent = item.label;
    lightboxCounter.textContent = `${lightboxIndex + 1} / ${currentPhotos.length}`;
  }

  function openLightbox(index) {
    lightboxIndex = index;
    updateLightboxView();
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    if (!currentPhotos.length) return;
    lightboxIndex = (lightboxIndex + delta + currentPhotos.length) % currentPhotos.length;
    updateLightboxView();
  }

  // Event listeners
  navLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectCategory(btn.dataset.category, { scroll: true, updateHash: true });
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectCategory(btn.dataset.category, { scroll: false, updateHash: true });
    });
  });

  jumpTriggers.forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      selectCategory(el.dataset.jump, { scroll: true, updateHash: true });
    });
  });

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', renderNextBatch);
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Smooth anchor scroll that tracks live target position even while lazy masonry images expand above it
  let activeScrollCleanup = null;

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;

    if (activeScrollCleanup) {
      activeScrollCleanup();
      activeScrollCleanup = null;
    }

    // Ensure target reveal elements are visible right away
    target.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
    if (target.hasAttribute('data-reveal')) target.classList.add('is-visible');

    const getHeaderOffset = () => {
      const topbar = document.querySelector('.topbar');
      return (topbar ? topbar.getBoundingClientRect().height : 88) + 8;
    };

    let canceled = false;
    let rafId = null;
    let resizeObserver = null;
    let settleTimer = null;

    const cleanup = () => {
      canceled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener('wheel', cleanup);
      window.removeEventListener('touchstart', cleanup);
      window.removeEventListener('keydown', onKeyCancel);
    };

    const onKeyCancel = (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Space', ' '].includes(e.key)) {
        cleanup();
      }
    };

    activeScrollCleanup = cleanup;
    window.addEventListener('wheel', cleanup, { passive: true });
    window.addEventListener('touchstart', cleanup, { passive: true });
    window.addEventListener('keydown', onKeyCancel);

    // Jump quickly using live-tracked rAF so layout shifts in #photoGrid never leave us short
    const startY = window.scrollY;
    const duration = 480;
    const startTime = performance.now();

    function step(now) {
      if (canceled) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const liveTargetY = Math.max(0, target.getBoundingClientRect().top + window.scrollY - getHeaderOffset());
      const nextY = startY + (liveTargetY - startY) * ease;
      window.scrollTo({ top: nextY, behavior: 'instant' });

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        // Final snap + stabilize briefly while any lazy images above finish decoding
        const snap = () => {
          if (canceled) return;
          const delta = target.getBoundingClientRect().top - getHeaderOffset();
          if (Math.abs(delta) > 2) {
            window.scrollBy({ top: delta, behavior: 'instant' });
          }
        };
        snap();
        if ('ResizeObserver' in window && photoGrid) {
          resizeObserver = new ResizeObserver(() => snap());
          resizeObserver.observe(photoGrid);
        }
        settleTimer = setTimeout(cleanup, 1800);
      }
    }

    rafId = requestAnimationFrame(step);
  }

  document.querySelectorAll('a[href="#clube"], a[href="#planos-clube"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = (link.getAttribute('href') || '').replace('#', '');
      if (!targetId) return;
      e.preventDefault();
      if (nav && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
      history.replaceState(null, '', `#${targetId}`);
      scrollToSection(targetId);
    });
  });

  // Lightbox events
  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  lightboxNext.addEventListener('click', () => stepLightbox(1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox-stage')) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  // Touch swipe in lightbox
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) > 48) {
      stepLightbox(diff > 0 ? -1 : 1);
    }
  }, { passive: true });

  // Scroll progress & back-to-top
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    if (scrollProgress) scrollProgress.style.width = `${pct}%`;
    if (backToTop) backToTop.classList.toggle('visible', scrollTop > 420);
  }, { passive: true });

  // Initialize from hash if present, defaulting to 'pessoas'
  const initialHash = window.location.hash.replace('#', '').toLowerCase();
  const initialValid = ['todas', 'pessoas', ...categories.map((c) => c.id)].includes(initialHash)
    ? initialHash
    : 'pessoas';

  selectCategory(initialValid, { scroll: initialValid !== 'pessoas', updateHash: false });
  if (initialHash === 'clube' || initialHash === 'planos-clube') {
    setTimeout(() => scrollToSection(initialHash), 120);
  }

  // =========================================================
  // INTERATIVIDADE DO CLUBE DE ASSINATURA 3P'S
  // =========================================================

  // 1. Scroll-reveal choreography via IntersectionObserver
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && revealEls.length) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 2. Subtle mouse-tracked brushed-gold sheen on cards
  document.querySelectorAll('[data-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mx', `${x.toFixed(1)}%`);
      card.style.setProperty('--my', `${y.toFixed(1)}%`);
    });
  });

  // 3. Interactive location card photo switcher (click dots or click image)
  document.querySelectorAll('[data-loc-gallery]').forEach((card) => {
    const urls = (card.dataset.locGallery || '').split('|').filter(Boolean);
    const captions = (card.dataset.locCaptions || '').split('|');
    const img = card.querySelector('img');
    const captionEl = card.querySelector('.club-loc-caption');
    const dots = Array.from(card.querySelectorAll('.loc-dot'));
    let activeIdx = 0;

    function switchTo(idx) {
      if (!urls[idx] || idx === activeIdx) return;
      activeIdx = idx;
      if (img) {
        img.classList.add('is-switching');
        setTimeout(() => {
          img.src = urls[idx];
          img.onload = () => img.classList.remove('is-switching');
          setTimeout(() => img.classList.remove('is-switching'), 260);
        }, 120);
      }
      if (captionEl && captions[idx]) {
        captionEl.textContent = captions[idx];
      }
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        switchTo(Number(dot.dataset.locIdx || 0));
      });
    });

    card.addEventListener('click', () => {
      switchTo((activeIdx + 1) % urls.length);
    });
  });

  // 4. Interactive Billing Toggle (Monthly 12x vs Annual total & cost/photo)
  const billingBtns = Array.from(document.querySelectorAll('.billing-btn'));
  billingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.billing || 'monthly';
      billingBtns.forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('[data-monthly][data-annual]').forEach((el) => {
        el.innerHTML = mode === 'annual' ? el.dataset.annual : el.dataset.monthly;
      });
    });
  });

  // 5. Interactive Goal Filter Pills for the 4 Plans
  const planFilterPills = Array.from(document.querySelectorAll('.plan-filter-pill'));
  const planCards = Array.from(document.querySelectorAll('.club-plan'));
  planFilterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.planFilter || 'all';
      planFilterPills.forEach((p) => p.classList.toggle('active', p === pill));
      planCards.forEach((card) => {
        const tags = (card.dataset.planTags || '').split(/\s+/);
        if (filter === 'all') {
          card.classList.remove('is-dimmed', 'is-highlighted');
        } else if (tags.includes(filter)) {
          card.classList.remove('is-dimmed');
          card.classList.add('is-highlighted');
        } else {
          card.classList.add('is-dimmed');
          card.classList.remove('is-highlighted');
        }
      });
    });
  });

  // 6. Accordion: keep one FAQ item open at a time for clean UX
  const faqItems = Array.from(document.querySelectorAll('.club-faq-item'));
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item && other.open) other.open = false;
        });
      }
    });
  });
})();
