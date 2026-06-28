'use strict';

// Rule IDs are offset at 100 to avoid collisions with future static rules
const AD_DOMAINS = [
  'doubleclick.net',
  'googleadservices.com',
  'googlesyndication.com',
  'adservice.google.com',
  'adnxs.com',
  'adsrvr.org',
  'outbrain.com',
  'taboola.com',
  'criteo.com',
  'rubiconproject.com',
  'pubmatic.com',
  'openx.net',
  'appnexus.com',
  'moatads.com',
  'advertising.com',
  'adroll.com',
  'amazon-adsystem.com',
  'media.net',
  'sharethrough.com',
  'spotxchange.com',
  'indexexchange.com',
  'conversantmedia.com',
  'revcontent.com',
  'sovrn.com',
  'lijit.com',
  'tremorhub.com',
  'undertone.com',
  'yieldmo.com',
  '33across.com',
  'scorecardresearch.com',
  'quantserve.com',
  'pagead2.googlesyndication.com',
  'tpc.googlesyndication.com',
  'afd.googlesyndication.com',
  'adtech.de',
  'adtechus.com',
  'casalemedia.com',
  'mathtag.com',
  'bluekai.com',
  'exelator.com',
];

const AD_BLOCK_RULES = AD_DOMAINS.map((domain, i) => ({
  id: 100 + i,
  priority: 1,
  action: { type: 'block' },
  condition: {
    urlFilter: `||${domain}^`,
    resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'media', 'object', 'font', 'stylesheet'],
  },
}));

const ALL_RULE_IDS = AD_BLOCK_RULES.map((r) => r.id);

async function enableAdBlocking() {
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: ALL_RULE_IDS,
      addRules: AD_BLOCK_RULES,
    });
  } catch (e) {
    console.error('[SimpleAdBlocker] Failed to enable ad blocking:', e);
  }
}

async function disableAdBlocking() {
  try {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: ALL_RULE_IDS,
    });
  } catch (e) {
    console.error('[SimpleAdBlocker] Failed to disable ad blocking:', e);
  }
}

// Set defaults on first install only
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.storage.sync.set({
      blockYTSuggestions: false,
      blockYTAds: false,
      blockAds: false,
      blockYTPremiumAds: false,
    });
  }

  // Restore blocking state if it was active before browser restart
  chrome.storage.sync.get(['blockAds'], ({ blockAds }) => {
    if (blockAds) enableAdBlocking();
    else disableAdBlocking();
  });
});

// Restore state on service worker startup (after browser restart)
chrome.storage.sync.get(['blockAds'], ({ blockAds }) => {
  if (blockAds) enableAdBlocking();
});

// React to toggle changes from popup
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;

  if ('blockAds' in changes) {
    if (changes.blockAds.newValue) {
      enableAdBlocking();
    } else {
      disableAdBlocking();
    }
  }
});
