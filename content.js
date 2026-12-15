/**
 * Grouple – link-click content script.
 *
 * The browser handles Cmd/Ctrl+click itself and extensions cannot hook that,
 * so the only way to route a link into the manual group is to watch clicks in
 * the page. On Cmd+Alt+click (Ctrl+Alt+click on Windows/Linux) we cancel the
 * navigation and hand the URL to the service worker, which opens it directly
 * inside the manual group. No other modifier combination is touched, so every
 * native click shortcut keeps working.
 *
 * It also turns a double tap of Shift into "open the popup's search" (below).
 */

/** True for the modifier combo that means "send this link to the manual group". */
function isManualGroupClick(event) {
  return event.button === 0
    && event.altKey
    && (event.metaKey || event.ctrlKey)
    && !event.shiftKey;
}

/**
 * Walks the composed event path (so links inside shadow roots are found too)
 * and returns the first anchor's resolved http/https href.
 */
function findLinkUrl(event) {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
  for (const node of path) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) continue;
    const name = node.nodeName.toLowerCase();
    if (name !== 'a' && name !== 'area') continue;
    const href = node.href;
    if (typeof href !== 'string' || !href) continue;
    return /^https?:\/\//i.test(href) ? href : null;
  }
  return null;
}

// Capture phase so the page's own click handlers don't get to navigate first.
document.addEventListener('click', (event) => {
  if (!isManualGroupClick(event)) return;

  const url = findLinkUrl(event);
  if (!url) return;

  event.preventDefault();
  event.stopPropagation();

  // The service worker may be gone or the extension reloaded mid-session;
  // a failed send should never leave a page error behind.
  try {
    chrome.runtime.sendMessage({ action: 'openInWorkGroup', url }).catch(() => {});
  } catch {
    /* extension context invalidated – ignore */
  }
}, true);

// ── Double-Shift → search popup ──────────────────────────────────────────────
// Like "Search Everywhere" in JetBrains IDEs: tap Shift twice quickly to open
// the popup, whose search box is focused on open. A tap only counts if Shift
// was pressed and released on its own — typing a capital letter, Shift+click
// or Ctrl+Shift+… chords break the sequence, so normal typing never fires it.

const DOUBLE_SHIFT_WINDOW_MS = 350;
let shiftDownClean = false; // Shift is down and nothing else has happened yet
let lastShiftTapAt = 0;

function resetShiftSequence() {
  shiftDownClean = false;
  lastShiftTapAt = 0;
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Shift') {
    if (!event.repeat) {
      shiftDownClean = !(event.ctrlKey || event.altKey || event.metaKey);
    }
    if (!shiftDownClean) lastShiftTapAt = 0;
    return;
  }
  resetShiftSequence();
}, true);

window.addEventListener('keyup', (event) => {
  if (event.key !== 'Shift') return;
  if (!shiftDownClean) return;
  shiftDownClean = false;

  const now = performance.now();
  if (lastShiftTapAt && now - lastShiftTapAt <= DOUBLE_SHIFT_WINDOW_MS) {
    lastShiftTapAt = 0;
    try {
      chrome.runtime.sendMessage({ action: 'openSearchPopup' }).catch(() => {});
    } catch {
      /* extension context invalidated – ignore */
    }
  } else {
    lastShiftTapAt = now;
  }
}, true);

window.addEventListener('mousedown', resetShiftSequence, true);
window.addEventListener('blur', resetShiftSequence);

// ── Modifier state for the recent-tab switcher ───────────────────────────────
// When a recent-tab shortcut fires, the service worker asks whether Ctrl/Alt/Cmd
// is still held: a quick tap switches tabs straight away, a held key opens the
// switcher popup (see onRecentTabCommand in background.js). Only the modifier
// flags of key events are looked at; no key is recorded or sent anywhere.

let modifiersHeld = false;
let modifiersKnown = false; // false until a key event has been seen since focus
let watchingRelease = false;

function trackModifiers(event) {
  modifiersHeld = event.ctrlKey || event.altKey || event.metaKey;
  modifiersKnown = true;
  if (watchingRelease && !modifiersHeld) {
    watchingRelease = false;
    try {
      chrome.runtime.sendMessage({ action: 'switcherModifiersReleased' }).catch(() => {});
    } catch {
      /* extension context invalidated – ignore */
    }
  }
}

window.addEventListener('keydown', trackModifiers, true);
window.addEventListener('keyup', trackModifiers, true);
window.addEventListener('blur', () => {
  modifiersKnown = false;
  watchingRelease = false;
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action !== 'queryModifiers') return false;
  // Every frame gets the question; only the one with keyboard focus answers.
  // A parent of a focused iframe also "has focus", but its keys go to the iframe.
  if (!document.hasFocus()) return false;
  const focused = document.activeElement;
  if (focused && (focused.tagName === 'IFRAME' || focused.tagName === 'FRAME')) return false;
  if (!modifiersKnown) {
    sendResponse({ held: null });
    return false;
  }
  // Still held: report the release too, in case it happens before the popup
  // has loaded and can see it for itself.
  watchingRelease = modifiersHeld;
  sendResponse({ held: modifiersHeld });
  return false;
});
