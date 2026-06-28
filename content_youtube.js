'use strict';

(function () {
  const STYLE_ID = 'simpleadblocker-yt-styles';

  // CSS injected when "Block YouTube Suggestions" is ON
  const SUGGESTION_CSS = `
    /* End-screen cards and overlays */
    .ytp-endscreen-content,
    .ytp-ce-element,
    .ytp-ce-covering-overlay,
    .ytp-ce-covering-image,
    .ytp-endscreen-previous,
    .ytp-endscreen-next,
    ytd-endscreen-element-renderer,
    /* Pause overlay (shows suggestions when paused) */
    .ytp-pause-overlay,
    .ytp-pause-overlay-container,
    /* Cards teaser (little "i" card bubbles) */
    .ytp-cards-teaser,
    .ytp-cards-teaser-text,
    /* Branded watermarks */
    .iv-branding {
      display: none !important;
      pointer-events: none !important;
    }
  `;

  // CSS injected when "Block YT Premium Ad" is ON
  const PREMIUM_AD_CSS = `
    /* Top banner premium promo */
    ytd-statement-banner-renderer,
    /* Meal-bar / notification bar promo */
    ytd-mealbar-promo-renderer,
    /* Primetime / primetime-promo */
    ytd-primetime-promo-renderer,
    /* Generic banner promo */
    ytd-banner-promo-renderer,
    /* Masthead ad slot */
    #masthead-ad,
    /* In-feed display ads */
    ytd-display-ad-renderer,
    ytd-ad-slot-renderer,
    .ytd-ad-slot-renderer,
    /* Promoted sparkles */
    ytd-promoted-sparkles-web-renderer,
    /* Player-adjacent ad slot */
    #player-ads,
    /* In-player overlay ad container */
    .ytp-ad-overlay-container,
    .ytp-ad-text-overlay,
    .ytp-ad-overlay-slot,
    /* Rich shelf ads in feed */
    ytd-rich-item-renderer:has(.ytd-ad-slot-renderer),
    ytd-rich-section-renderer:has(ytd-statement-banner-renderer) {
      display: none !important;
    }
  `;

  let settings = {
    blockYTSuggestions: false,
    blockYTAds: false,
    blockYTPremiumAds: false,
  };

  let adCheckInterval = null;

  // ── Style injection ──────────────────────────────────────
  function updateStyles() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }
    let css = '';
    if (settings.blockYTSuggestions) css += SUGGESTION_CSS;
    if (settings.blockYTPremiumAds) css += PREMIUM_AD_CSS;
    el.textContent = css;
  }

  // Re-attach style if YouTube's SPA removes our <head> node
  const headObserver = new MutationObserver(() => {
    if (!document.getElementById(STYLE_ID)) {
      updateStyles();
    }
  });

  function observeHead() {
    if (document.head) {
      headObserver.observe(document.head, { childList: true });
    }
  }

  // ── Ad skipping logic ─────────────────────────────────────
  function checkAndSkipAd() {
    // 1. Click "Skip Ad" button if it is visible
    const skipBtn = document.querySelector(
      '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-slot .ytp-button'
    );
    if (skipBtn && skipBtn.offsetParent !== null) {
      skipBtn.click();
      return;
    }

    // 2. Dismiss overlay ad (small banner bottom-left)
    const overlayClose = document.querySelector('.ytp-ad-overlay-close-button');
    if (overlayClose && overlayClose.offsetParent !== null) {
      overlayClose.click();
    }

    // 3. If a pre-roll / mid-roll ad is playing, jump to its end
    const player = document.getElementById('movie_player');
    if (!player || !player.classList.contains('ad-showing')) return;

    const video = player.querySelector('video');
    if (!video) return;

    // Mute and speed-up while ad plays so it ends immediately
    if (!video.muted) {
      video.__sabWasMuted = false;
      video.muted = true;
    }
    if (video.playbackRate < 16) {
      video.__sabOriginalRate = video.playbackRate;
      video.playbackRate = 16;
    }

    // Jump to end of ad segment
    const dur = video.duration;
    if (dur && isFinite(dur) && !isNaN(dur) && video.currentTime < dur - 0.1) {
      video.currentTime = dur;
    }
  }

  function restoreVideoState() {
    const player = document.getElementById('movie_player');
    if (!player) return;
    const video = player.querySelector('video');
    if (!video) return;

    if (video.__sabOriginalRate !== undefined) {
      video.playbackRate = video.__sabOriginalRate;
      delete video.__sabOriginalRate;
    }
    if (video.__sabWasMuted !== undefined) {
      video.muted = video.__sabWasMuted;
      delete video.__sabWasMuted;
    }
  }

  function startAdBlocking() {
    if (adCheckInterval) return;
    adCheckInterval = setInterval(checkAndSkipAd, 250);
  }

  function stopAdBlocking() {
    if (adCheckInterval) {
      clearInterval(adCheckInterval);
      adCheckInterval = null;
    }
    restoreVideoState();
  }

  // ── Apply all current settings ────────────────────────────
  function applySettings() {
    updateStyles();
    if (settings.blockYTAds) {
      startAdBlocking();
    } else {
      stopAdBlocking();
    }
  }

  // ── Bootstrap ─────────────────────────────────────────────
  chrome.storage.sync.get(
    ['blockYTSuggestions', 'blockYTAds', 'blockYTPremiumAds'],
    (result) => {
      settings.blockYTSuggestions = !!result.blockYTSuggestions;
      settings.blockYTAds = !!result.blockYTAds;
      settings.blockYTPremiumAds = !!result.blockYTPremiumAds;
      applySettings();
      observeHead();
    }
  );

  // ── React to toggle changes in real-time ──────────────────
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;

    let changed = false;
    if ('blockYTSuggestions' in changes) {
      settings.blockYTSuggestions = !!changes.blockYTSuggestions.newValue;
      changed = true;
    }
    if ('blockYTAds' in changes) {
      settings.blockYTAds = !!changes.blockYTAds.newValue;
      changed = true;
    }
    if ('blockYTPremiumAds' in changes) {
      settings.blockYTPremiumAds = !!changes.blockYTPremiumAds.newValue;
      changed = true;
    }
    if (changed) applySettings();
  });

  // Re-inject styles after YouTube SPA navigation (video-to-video)
  document.addEventListener('yt-navigate-finish', () => {
    updateStyles();
  });
})();
