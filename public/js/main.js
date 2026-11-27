/**
 * main.js — Core UI interactions for The Cake Station
 * - Mobile hamburger menu toggle
 * - Sticky navbar scroll class
 * - Global toast notification helper: window.showToast(message, type)
 * - Gallery filter tabs + lightbox (click & ESC)
 * - Cakes page client-side search, category filter & sorting
 * - Image onerror fallback handler (pastel cake SVG placeholder)
 * - Smooth scroll & scroll-reveal animation observer
 */
(function () {
  'use strict';

  // Pastel cake SVG data URI fallback for missing images
  const CAKE_PLACEHOLDER_SVG =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="320" height="240">' +
        '<defs>' +
          '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#FFF1F2"/>' +
            '<stop offset="100%" stop-color="#FFE4E6"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="320" height="240" fill="url(#bg)"/>' +
        '<g transform="translate(110,60)">' +
          '<rect x="44" y="6" width="12" height="24" rx="4" fill="#FFF5E4" stroke="#D4A373" stroke-width="2.5"/>' +
          '<path d="M50 0C54 5 55 9 50 13C45 9 46 5 50 0Z" fill="#F59E0B"/>' +
          '<rect x="10" y="32" width="80" height="58" rx="12" fill="#FADADD" stroke="#D4869C" stroke-width="3"/>' +
          '<path d="M10 48C20 56 30 56 40 48C50 40 60 40 70 48C80 56 85 54 90 48" fill="none" stroke="#E8A0BF" stroke-width="4" stroke-linecap="round"/>' +
          '<rect x="2" y="90" width="96" height="10" rx="5" fill="#F3D5DE"/>' +
        '</g>' +
        '<text x="160" y="196" text-anchor="middle" font-family="Poppins, sans-serif" font-size="13" font-weight="600" fill="#9F1239">The Cake Station</text>' +
      '</svg>'
    );

  // ─── 1. Global Toast Notification Helper ─────────────────────────────────────
  window.showToast = function showToast(message, type = 'success') {
    if (!message) return;

    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');

    const iconClass =
      type === 'error'
        ? 'fa-circle-exclamation'
        : type === 'warning'
        ? 'fa-triangle-exclamation'
        : type === 'info'
        ? 'fa-circle-info'
        : 'fa-circle-check';

    const icon = document.createElement('i');
    icon.className = `fa-solid ${iconClass}`;
    icon.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'toast-message';
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);
    container.appendChild(toast);

    // Trigger CSS enter transition
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    const removeToast = () => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    };

    const timer = setTimeout(removeToast, 3500);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      removeToast();
    });
  };

  // ─── 2. Image Fallback Handler ───────────────────────────────────────────────
  function applyImageFallback(img) {
    if (!img || img.dataset.fallbackApplied === 'true') return;
    img.dataset.fallbackApplied = 'true';

    const nextEl = img.nextElementSibling;
    if (nextEl && nextEl.classList.contains('img-fallback')) {
      img.style.display = 'none';
      nextEl.style.display = 'flex';
    } else {
      img.src = CAKE_PLACEHOLDER_SVG;
      img.alt = img.alt || 'Cake placeholder';
      img.classList.add('img-placeholder-applied');
    }
  }

  // Capture image load errors globally
  document.addEventListener(
    'error',
    (e) => {
      if (e.target && e.target.tagName === 'IMG') {
        applyImageFallback(e.target);
      }
    },
    true
  );

  document.addEventListener('DOMContentLoaded', () => {
    // Handle images that already failed before DOMContentLoaded
    document.querySelectorAll('img').forEach((img) => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
        applyImageFallback(img);
      }
    });

    // ─── 3. Sticky Navbar Scroll Class ───────────────────────────────────────
    const siteHeader = document.getElementById('site-header');
    if (siteHeader) {
      const handleScroll = () => {
        if (window.scrollY > 20) {
          siteHeader.classList.add('scrolled');
        } else {
          siteHeader.classList.remove('scrolled');
        }
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();
    }

    // ─── 4. Mobile Hamburger Menu Toggle ─────────────────────────────────────
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const menuClose = document.getElementById('mobile-menu-close');
    const navMenu = document.getElementById('nav-menu');
    const navBackdrop = document.getElementById('nav-backdrop');

    if (menuToggle && navMenu) {
      const setMenuState = (isOpen) => {
        navMenu.classList.toggle('open', isOpen);
        navMenu.classList.toggle('active', isOpen);
        menuToggle.classList.toggle('active', isOpen);
        document.body.classList.toggle('menu-open', isOpen);
        if (navBackdrop) navBackdrop.classList.toggle('open', isOpen);
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        const icon = menuToggle.querySelector('i');
        if (icon) {
          icon.classList.toggle('fa-bars', !isOpen);
          icon.classList.toggle('fa-xmark', isOpen);
        }
      };

      const closeMenu = () => setMenuState(false);

      menuToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const willOpen = !navMenu.classList.contains('open');
        setMenuState(willOpen);
      });

      if (menuClose) {
        menuClose.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeMenu();
        });
      }

      if (navBackdrop) {
        navBackdrop.addEventListener('click', closeMenu);
      }

      // Mobile dropdown accordion toggle
      navMenu.querySelectorAll('.has-dropdown > .dropdown-toggle').forEach((toggle) => {
        toggle.addEventListener('click', (e) => {
          if (window.innerWidth <= 992) {
            e.preventDefault();
            e.stopPropagation();
            const parent = toggle.closest('.has-dropdown');
            if (parent) {
              const opened = parent.classList.toggle('open');
              toggle.setAttribute('aria-expanded', String(opened));
            }
          }
        });
      });

      // Close drawer when selecting a destination link on mobile
      navMenu.querySelectorAll('.nav-link:not(.dropdown-toggle), .dropdown-link').forEach((link) => {
        link.addEventListener('click', () => {
          if (window.innerWidth <= 992) {
            closeMenu();
          }
        });
      });

      document.addEventListener('click', (e) => {
        if (
          navMenu.classList.contains('open') &&
          !navMenu.contains(e.target) &&
          !menuToggle.contains(e.target)
        ) {
          closeMenu();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('open')) {
          closeMenu();
        }
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 992 && navMenu.classList.contains('open')) {
          closeMenu();
        }
      });
    }

    // ─── 5. Gallery Filter Tabs & Lightbox ───────────────────────────────────
    const galleryFilters = document.querySelectorAll('#gallery-filters .filter-pill');
    const galleryItems = document.querySelectorAll('#gallery-grid .gallery-item');
    const galleryEmptyFilter = document.getElementById('gallery-empty-filter');
    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');

    if (galleryFilters.length > 0 && !document.getElementById('gallery-filters')?.dataset.bound) {
      const filtersWrap = document.getElementById('gallery-filters');
      if (filtersWrap) filtersWrap.dataset.bound = 'true';

      galleryFilters.forEach((btn) => {
        btn.addEventListener('click', () => {
          galleryFilters.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const filter = (btn.dataset.filter || 'all').toLowerCase();
          let visibleCount = 0;

          galleryItems.forEach((item) => {
            const cat = (item.dataset.category || '').toLowerCase();
            const match = filter === 'all' || cat === filter;
            item.style.display = match ? '' : 'none';
            if (match) visibleCount++;
          });

          if (galleryEmptyFilter) {
            galleryEmptyFilter.style.display = visibleCount === 0 ? 'block' : 'none';
          }
        });
      });
    }

    if (lightbox && galleryItems.length > 0 && !lightbox.dataset.bound) {
      lightbox.dataset.bound = 'true';

      const closeLightbox = () => {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
        if (lightboxImg) lightboxImg.src = '';
      };

      galleryItems.forEach((item) => {
        item.addEventListener('click', () => {
          const imgEl = item.querySelector('img');
          if (!imgEl || imgEl.style.display === 'none') return;
          if (lightboxImg) {
            lightboxImg.src = item.dataset.src || imgEl.src;
            lightboxImg.alt = item.dataset.caption || imgEl.alt || '';
          }
          if (lightboxCaption) {
            lightboxCaption.textContent = item.dataset.caption || '';
          }
          lightbox.classList.add('open');
          lightbox.setAttribute('aria-hidden', 'false');
        });
      });

      if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
      }

      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox.classList.contains('open')) {
          closeLightbox();
        }
      });
    }

    // ─── 6. Cakes Page Search, Category Filter & Sorting ─────────────────────
    const productsGrid = document.getElementById('products-grid');
    const cakeSearch = document.getElementById('cake-search');
    const cakeSort = document.getElementById('cake-sort');
    const categoryFiltersWrap = document.getElementById('category-filters');

    if (productsGrid && (cakeSearch || cakeSort || categoryFiltersWrap) && !productsGrid.dataset.catalogBound) {
      productsGrid.dataset.catalogBound = 'true';

      const filterBtns = document.querySelectorAll('#category-filters .filter-pill');
      const noResults = document.getElementById('no-results-message');
      const cards = Array.from(productsGrid.querySelectorAll('.product-card'));
      const activeBtn = document.querySelector('#category-filters .filter-pill.active');
      let activeCategory = activeBtn ? activeBtn.dataset.category || 'all' : 'all';

      const updateCatalog = () => {
        const query = (cakeSearch ? cakeSearch.value : '').trim().toLowerCase();
        const sortVal = cakeSort ? cakeSort.value : 'default';

        const visibleCards = cards.filter((card) => {
          const catMatch = activeCategory === 'all' || card.dataset.category === activeCategory;
          const text = `${card.dataset.name || ''} ${card.dataset.flavours || ''}`;
          const searchMatch = !query || text.includes(query);
          return catMatch && searchMatch;
        });

        visibleCards.sort((a, b) => {
          if (sortVal === 'price-asc') return parseFloat(a.dataset.price || 0) - parseFloat(b.dataset.price || 0);
          if (sortVal === 'price-desc') return parseFloat(b.dataset.price || 0) - parseFloat(a.dataset.price || 0);
          if (sortVal === 'name-asc') return (a.dataset.name || '').localeCompare(b.dataset.name || '');
          return 0;
        });

        cards.forEach((card) => {
          card.style.display = 'none';
        });
        visibleCards.forEach((card) => {
          card.style.display = '';
          productsGrid.appendChild(card);
        });

        if (noResults) {
          noResults.style.display = visibleCards.length === 0 ? 'block' : 'none';
        }
      };

      filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          filterBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          activeCategory = btn.dataset.category || 'all';
          updateCatalog();
        });
      });

      if (cakeSearch) cakeSearch.addEventListener('input', updateCatalog);
      if (cakeSort) cakeSort.addEventListener('change', updateCatalog);
    }

    // ─── 7. Smooth Scroll for Anchor Links ───────────────────────────────────
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // ─── 8. Scroll-Reveal Animation Observer ─────────────────────────────────
    const revealTargets = document.querySelectorAll(
      '.reveal, .product-card, .category-card, .gallery-item, .review-card, .feature-card'
    );

    if (revealTargets.length > 0 && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('revealed', 'is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
      );

      revealTargets.forEach((el) => {
        el.classList.add('reveal-ready');
        observer.observe(el);
      });
    } else {
      revealTargets.forEach((el) => el.classList.add('revealed', 'is-visible'));
    }
  });
})();
