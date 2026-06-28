'use strict';

const TOGGLE_IDS = [
  'blockYTSuggestions',
  'blockYTAds',
  'blockAds',
  'blockYTPremiumAds',
];

// Load saved states and set toggle positions
chrome.storage.sync.get(TOGGLE_IDS, (result) => {
  for (const id of TOGGLE_IDS) {
    const el = document.getElementById(id);
    if (el) el.checked = !!result[id];
  }
});

// Save state when any toggle changes
for (const id of TOGGLE_IDS) {
  const el = document.getElementById(id);
  if (!el) continue;

  el.addEventListener('change', () => {
    chrome.storage.sync.set({ [id]: el.checked });
  });
}
