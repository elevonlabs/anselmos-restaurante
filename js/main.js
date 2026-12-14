/**
 * Anselmo's Restaurante — Praia do Atalaia, Salinópolis (PA)
 * Controlador exclusivo da Introdução Animada e da Hero Dinâmica.
 */
(function () {
  'use strict';

  /**
   * Configuração centralizada.
   * Preencha `links.cardapio` e `links.comoChegar` quando os destinos estiverem definidos.
   */
  const ANSELMOS_CONFIG = {
    sessionKey: 'anselmos_intro_seen',
    introHoldMs: 2100,       // Tempo da mensagem visível antes da onda revelar a Hero (~3.2s total)
    introExitMs: 1150,       // Duração da transição orgânica de saída da onda
    videoDurationMs: 8000,   // Mídia 01 (vídeo): ~8 segundos
    photoDurationMs: 5000,   // Mídia 02 (fotografia): ~5 segundos
    links: {
      cardapio: '',          // Destino futuro do CTA principal ("Conheça nosso cardápio")
      comoChegar: ''         // Destino futuro do CTA secundário ("Como chegar")
    }
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.documentElement;
  const introEl = document.getElementById('intro-overlay');
  const videoSlide = document.getElementById('hero-slide-video');
  const photoSlide = document.getElementById('hero-slide-photo');
  const heroVideo = document.getElementById('hero-video');
  const heroPhoto = document.getElementById('hero-photo');

  /* ========================================================================
     1. GERENCIAMENTO DA INTRODUÇÃO (UMA VEZ POR SESSÃO)
     ======================================================================== */

  function markIntroSeen() {
    try {
      sessionStorage.setItem(ANSELMOS_CONFIG.sessionKey, '1');
    } catch (e) {
      // Ignora falhas de storage em navegação privada restrita
    }
  }

  function hasSeenIntro() {
    try {
      return sessionStorage.getItem(ANSELMOS_CONFIG.sessionKey) === '1';
    } catch (e) {
      return false;
    }
  }

  function initIntro(onHeroVisible) {
    if (!introEl || prefersReducedMotion || hasSeenIntro()) {
      root.classList.add('intro-skipped', 'hero-ready');
      if (introEl) {
        introEl.classList.add('is-done');
        introEl.setAttribute('aria-hidden', 'true');
      }
      if (typeof onHeroVisible === 'function') {
        onHeroVisible();
      }
      return;
    }

    let isExiting = false;
    let autoExitTimer = null;

    function finishIntro() {
      if (isExiting) return;
      isExiting = true;

      if (autoExitTimer) {
        clearTimeout(autoExitTimer);
        autoExitTimer = null;
      }

      markIntroSeen();
      introEl.classList.add('is-exiting');

      // Revela o conteúdo da Hero em harmonia com a passagem da onda
      window.setTimeout(function () {
        root.classList.add('hero-ready');
        if (typeof onHeroVisible === 'function') {
          onHeroVisible();
        }
      }, 360);

      // Remove a camada da introdução após concluir a transição
      window.setTimeout(function () {
        introEl.classList.add('is-done');
        introEl.setAttribute('aria-hidden', 'true');
      }, ANSELMOS_CONFIG.introExitMs + 80);
    }

    autoExitTimer = window.setTimeout(finishIntro, ANSELMOS_CONFIG.introHoldMs);
  }

  /* ========================================================================
     2. HERO — ALTERNÂNCIA AUTOMÁTICA ENTRE VÍDEO (8s) E FOTOGRAFIA (5s)
     ======================================================================== */

  function ensureVideoPlaying() {
    if (!heroVideo || prefersReducedMotion) return;
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    heroVideo.playsInline = true;
    heroVideo.setAttribute('muted', '');
    heroVideo.setAttribute('playsinline', '');
    heroVideo.setAttribute('webkit-playsinline', '');

    if (!heroVideo.paused) return;

    const playPromise = heroVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        // Caso o navegador móvel exija interação prévia, tenta novamente no primeiro toque
      });
    }
  }

  if (heroVideo && !prefersReducedMotion) {
    heroVideo.addEventListener('loadeddata', ensureVideoPlaying);
    heroVideo.addEventListener('canplay', ensureVideoPlaying);
    window.addEventListener('pageshow', ensureVideoPlaying);
    window.addEventListener('touchstart', ensureVideoPlaying, { once: true, passive: true });
    window.addEventListener('pointerdown', ensureVideoPlaying, { once: true, passive: true });
  }

  function preloadPhoto() {
    if (!heroPhoto) return Promise.resolve();
    if (heroPhoto.complete && heroPhoto.naturalWidth > 0) {
      return typeof heroPhoto.decode === 'function'
        ? heroPhoto.decode().catch(function () {})
        : Promise.resolve();
    }
    return new Promise(function (resolve) {
      heroPhoto.addEventListener('load', resolve, { once: true });
      heroPhoto.addEventListener('error', resolve, { once: true });
    });
  }

  function initHeroMediaCycle() {
    if (!videoSlide || !photoSlide) return;

    // Respeita prefers-reduced-motion: mantém a fotografia estática sem alternância contínua
    if (prefersReducedMotion) {
      if (heroVideo) {
        heroVideo.pause();
      }
      videoSlide.classList.add('is-active');
      photoSlide.classList.add('is-active');
      return;
    }

    // Mantém o vídeo sempre visível como camada base para crossfade puro (sem queda de luminosidade)
    videoSlide.classList.add('is-active');
    photoSlide.classList.remove('is-active');
    ensureVideoPlaying();

    let currentMedia = 'video'; // 'video' | 'photo'
    let cycleTimer = null;
    let photoReady = false;

    preloadPhoto().then(function () {
      photoReady = true;
    });

    function scheduleNext(delayMs) {
      clearTimeout(cycleTimer);
      cycleTimer = window.setTimeout(toggleMedia, delayMs);
    }

    function toggleMedia() {
      if (document.hidden) {
        return;
      }

      if (currentMedia === 'video') {
        if (!photoReady) {
          // Aguarda mais um breve instante se a imagem ainda estiver decodificando
          scheduleNext(500);
          return;
        }
        photoSlide.classList.add('is-active');
        currentMedia = 'photo';
        scheduleNext(ANSELMOS_CONFIG.photoDurationMs);
      } else {
        ensureVideoPlaying();
        photoSlide.classList.remove('is-active');
        currentMedia = 'video';
        scheduleNext(ANSELMOS_CONFIG.videoDurationMs);
      }
    }

    // Pausa o temporizador se a aba ficar oculta e retoma suavemente ao voltar
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearTimeout(cycleTimer);
      } else {
        ensureVideoPlaying();
        const nextDelay =
          currentMedia === 'video'
            ? ANSELMOS_CONFIG.videoDurationMs
            : ANSELMOS_CONFIG.photoDurationMs;
        scheduleNext(nextDelay);
      }
    });

    // Inicia exibindo o vídeo por ~8 segundos
    scheduleNext(ANSELMOS_CONFIG.videoDurationMs);
  }

  /* ========================================================================
     3. PREPARAÇÃO DOS DESTINOS DOS CTAS (SEM INVENTAR URLS)
     ======================================================================== */

  function initCtaLinks() {
    const ctaMap = [
      { id: 'cta-cardapio', key: 'cardapio' },
      { id: 'cta-como-chegar', key: 'comoChegar' }
    ];

    ctaMap.forEach(function (item) {
      const el = document.getElementById(item.id);
      if (!el) return;

      const targetUrl = ANSELMOS_CONFIG.links[item.key];
      if (targetUrl) {
        el.setAttribute('href', targetUrl);
      } else {
        el.addEventListener('click', function (event) {
          event.preventDefault();
          el.dispatchEvent(
            new CustomEvent('anselmos:cta-click', {
              bubbles: true,
              detail: { target: item.key }
            })
          );
        });
      }
    });
  }

  /* ========================================================================
     INICIALIZAÇÃO
     ======================================================================== */

  initCtaLinks();

  let heroCycleStarted = false;
  function startHeroOnce() {
    if (heroCycleStarted) return;
    heroCycleStarted = true;
    initHeroMediaCycle();
  }

  // Inicia o vídeo imediatamente em segundo plano para já estar pronto quando a onda revelar a Hero
  ensureVideoPlaying();
  initIntro(startHeroOnce);
})();

