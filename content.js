(function () {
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
