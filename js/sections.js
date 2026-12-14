/**
 * Anselmo's Restaurante — Navegação e comportamento das seções institucionais.
 * Mantém o Hero e a Introdução (js/main.js) completamente intactos.
 */
(function () {
  'use strict';

  /**
   * Configuração dos destinos de contato via WhatsApp oficial do restaurante.
   */
  const WHATSAPP_NUMBER = '5591984774224';
  const WHATSAPP_MESSAGES = {
    cardapio: "Olá! Gostaria de conhecer o cardápio do Anselmo's Restaurante.",
    comoChegar: "Olá! Gostaria de saber como chegar ao Anselmo's Restaurante na Praia do Atalaia.",
    visitar: "Olá! Gostaria de visitar o Anselmo's Restaurante na Praia do Atalaia."
  };

  function buildWhatsappUrl(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  const ANSELMOS_SITE_CONFIG = {
    visitLink: buildWhatsappUrl(WHATSAPP_MESSAGES.visitar)
  };

  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav__link'));
  const mobileLinks = Array.prototype.slice.call(document.querySelectorAll('.mobile-nav__link'));
  const visitCta = document.getElementById('cta-visitar');

  /* ========================================================================
     1. ESTADO DO CABEÇALHO AO ROLAR A PÁGINA
     ======================================================================== */

  function updateHeaderState() {
    if (!header) return;
    const threshold = Math.min(window.innerHeight * 0.72, 620);
    header.classList.toggle('is-scrolled', window.scrollY > threshold);
  }

  updateHeaderState();
  window.addEventListener('scroll', updateHeaderState, { passive: true });
  window.addEventListener('resize', updateHeaderState, { passive: true });

  /* ========================================================================
     2. MENU MÓVEL ACESSÍVEL (TECLADO + ARIA)
     ======================================================================== */

  function setMenuOpen(isOpen) {
    if (!header || !navToggle || !mobileNav) return;
    header.classList.toggle('is-menu-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute(
      'aria-label',
      isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'
    );
    mobileNav.hidden = !isOpen;
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      const nextState = !expanded;
      setMenuOpen(nextState);
      if (nextState && mobileLinks.length > 0) {
        mobileLinks[0].focus();
      }
    });

    mobileLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('click', function (event) {
      if (
        navToggle.getAttribute('aria-expanded') === 'true' &&
        header &&
        !header.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (navToggle.getAttribute('aria-expanded') !== 'true') return;

      if (event.key === 'Escape') {
        setMenuOpen(false);
        navToggle.focus();
        return;
      }

      if (event.key === 'Tab' && mobileLinks.length > 0) {
        const firstFocusable = navToggle;
        const lastFocusable = mobileLinks[mobileLinks.length - 1];

        if (event.shiftKey && document.activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        } else if (!event.shiftKey && document.activeElement === lastFocusable) {
          event.preventDefault();
          firstFocusable.focus();
        }
      }
    });

    window.addEventListener(
      'resize',
      function () {
        if (window.innerWidth >= 768 && !mobileNav.hidden) {
          setMenuOpen(false);
        }
      },
      { passive: true }
    );
  }

  /* ========================================================================
     3. INDICAÇÃO DA SEÇÃO ATIVA NA NAVEGAÇÃO
     ======================================================================== */

  function setCurrentNav(hash) {
    navLinks.forEach(function (link) {
      const isMatch = link.getAttribute('href') === hash;
      link.classList.toggle('is-current', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && navLinks.length > 0) {
    const trackedIds = ['o-anselmos', 'cardapio', 'ambiente', 'localizacao'];
    const trackedSections = trackedIds
      .map(function (id) {
        return document.getElementById(id);
      })
      .filter(Boolean);

    const sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            setCurrentNav('#' + entry.target.id);
          }
        });
      },
      {
        rootMargin: '-35% 0px -50% 0px',
        threshold: 0
      }
    );

    trackedSections.forEach(function (sec) {
      sectionObserver.observe(sec);
    });

    window.addEventListener(
      'scroll',
      function () {
        if (window.scrollY < window.innerHeight * 0.45) {
          setCurrentNav('#inicio');
        }
      },
      { passive: true }
    );

    setCurrentNav('#inicio');
  }

  /* ========================================================================
     4. DESTINO WHATSAPP DOS BOTÕES CTA
     ======================================================================== */

  if (visitCta && ANSELMOS_SITE_CONFIG.visitLink) {
    visitCta.setAttribute('href', ANSELMOS_SITE_CONFIG.visitLink);
  }

  // Escuta o evento disparado pelos botões do Hero sem modificar js/main.js
  document.addEventListener('anselmos:cta-click', function (event) {
    const key = event && event.detail ? event.detail.target : '';
    const message = WHATSAPP_MESSAGES[key] || WHATSAPP_MESSAGES.visitar;
    window.open(buildWhatsappUrl(message), '_blank', 'noopener,noreferrer');
  });

  // Garante reprodução automática e respeito a prefers-reduced-motion no vídeo da seção #ambiente
  const ambienteVideo = document.getElementById('ambiente-video');
  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (ambienteVideo) {
    if (reducedMotion) {
      ambienteVideo.removeAttribute('autoplay');
      ambienteVideo.pause();
    } else {
      const ensureAmbientePlaying = function () {
        ambienteVideo.muted = true;
        ambienteVideo.defaultMuted = true;
        ambienteVideo.playsInline = true;
        ambienteVideo.setAttribute('muted', '');
        ambienteVideo.setAttribute('playsinline', '');
        ambienteVideo.setAttribute('webkit-playsinline', '');

        if (!ambienteVideo.paused) return;

        const playPromise = ambienteVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {});
        }
      };

      ensureAmbientePlaying();
      ambienteVideo.addEventListener('loadeddata', ensureAmbientePlaying);
      ambienteVideo.addEventListener('canplay', ensureAmbientePlaying);
      window.addEventListener('pageshow', ensureAmbientePlaying);
      window.addEventListener('touchstart', ensureAmbientePlaying, { once: true, passive: true });
      window.addEventListener('pointerdown', ensureAmbientePlaying, { once: true, passive: true });

      if ('IntersectionObserver' in window) {
        const ambienteObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                ensureAmbientePlaying();
              }
            });
          },
          { threshold: 0.15 }
        );
        ambienteObserver.observe(ambienteVideo);
      }
    }
  }
})();

