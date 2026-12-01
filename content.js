(function () {
  const FEED_STYLE_ID = "yt-feed-blocker-style";

  function applyFeedBlocking(enabled) {
    const existing = document.getElementById(FEED_STYLE_ID);
    if (!enabled) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;

    const style = document.createElement("style");
    style.id = FEED_STYLE_ID;
    style.textContent = `
      ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
      ytd-browse[page-subtype="home"] ytd-feed-filter-chip-bar-renderer,
      ytd-watch-next-secondary-results-renderer,
      #related {
        display: none !important;
      }
      ytd-browse[page-subtype="home"] #primary::after {
        content: "YouTube feed is hidden. Use search or subscriptions to stay focused.";
        display: block;
        margin: 80px auto;
        padding: 20px 28px;
        max-width: 460px;
        text-align: center;
        font-family: system-ui, sans-serif;
        font-size: 15px;
        color: #aaa;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  chrome.storage.local.get({ hideFeed: false }, ({ hideFeed }) => {
    applyFeedBlocking(Boolean(hideFeed));
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.hideFeed) {
      applyFeedBlocking(Boolean(changes.hideFeed.newValue));
    }
  });

  let timerStartTime = null;
  let popupEl = null;
  let popupInterval = null;
  function showPopup() {
    if (popupEl) return;

    popupEl = document.createElement("div");
    popupEl.id = "shorts-timer-popup";

    popupEl.innerHTML = `
    <div style="font-weight:600;">⏳ Shorts Timer</div>
    <div id="shorts-timer-text" style="margin-top:4px;">
      Time left: 60s
    </div>
  `;

    Object.assign(popupEl.style, {
      position: "fixed",
      bottom: "20px",
      right: "20px",
      background: "#111",
      color: "#fff",
      padding: "10px 14px",
      borderRadius: "10px",
      fontSize: "13px",
      fontFamily: "system-ui, sans-serif",
      zIndex: "999999",
      boxShadow: "0 4px 12px rgba(0,0,0,0.4)"
    });

    document.body.appendChild(popupEl);
  }
  function startPopupTimer() {
    updatePopupTime();
    popupInterval = setInterval(updatePopupTime, 1000);
  }

  function updatePopupTime() {
    if (!popupEl || timerStartTime === null) return;

    const elapsed = Date.now() - timerStartTime;
    const remainingMs = Math.max(0, FOCUS_TIMEOUT_MS - elapsed);
    const remainingSec = Math.ceil(remainingMs / 1000);

    const textEl = popupEl.querySelector("#shorts-timer-text");
    if (textEl) {
      textEl.textContent = `Time left: ${remainingSec}s`;
    }
  }
  function removePopup() {
    if (popupInterval) {
      clearInterval(popupInterval);
      popupInterval = null;
    }

    if (popupEl) {
      popupEl.remove();
      popupEl = null;
    }
  }

  const FOCUS_TIMEOUT_MS = 60 * 1000; // 1 minute
  let timerId = null;
  let currentlyOnShorts = false;
  let lastPathname = location.pathname;

  function isOnShorts() {
    return location.pathname.startsWith("/shorts");
  }

  function startTimerIfNeeded() {
    if (timerId !== null) return;

    timerStartTime = Date.now();   // 🔑 NEW (does not affect logic)

    showPopup();                   // UI only
    startPopupTimer();             // UI only

    timerId = setTimeout(() => {
      removePopup();               // clean UI
      const target = chrome.runtime.getURL("block.html");
      window.location.href = target;
    }, FOCUS_TIMEOUT_MS);
  }


  function clearTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }

    timerStartTime = null;
    removePopup();
  }


  function handleRoute() {
    const onShorts = isOnShorts();
    if (onShorts && !currentlyOnShorts) {
      currentlyOnShorts = true;
      startTimerIfNeeded();
    } else if (!onShorts && currentlyOnShorts) {
      currentlyOnShorts = false;
      clearTimer();
    }
  }

  // Initial check
  currentlyOnShorts = isOnShorts();
  if (currentlyOnShorts) startTimerIfNeeded();

  // Patch history API to catch SPA navigation
  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;
  function stateWrapper(fn) {
    return function () {
      const ret = fn.apply(this, arguments);
      setTimeout(() => {
        if (location.pathname !== lastPathname) {
          lastPathname = location.pathname;
          handleRoute();
        } else {
          handleRoute();
        }
      }, 0);
      return ret;
    };
  }
  history.pushState = stateWrapper(origPushState);
  history.replaceState = stateWrapper(origReplaceState);

  // Handle browser back/forward navigation
  window.addEventListener("popstate", () => {
    if (location.pathname !== lastPathname) {
      lastPathname = location.pathname;
      handleRoute();
    } else {
      handleRoute();
    }
  });

  // Watch for DOM mutations (for YouTube’s dynamic routing)
  const observer = new MutationObserver(() => {
    handleRoute();
  });
  observer.observe(document.documentElement, { subtree: true, childList: true });

  // Handle tab visibility (pause timer when leaving)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimer();
    } else if (isOnShorts()) {
      startTimerIfNeeded();
    }
  });
})();
