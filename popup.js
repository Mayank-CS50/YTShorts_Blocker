document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("hideFeedToggle");
  const statusText = document.getElementById("statusText");

  function updateStatus(enabled) {
    statusText.textContent = enabled ? "Feed is hidden (Focus mode)" : "Feed is visible";
  }

  chrome.storage.local.get({ hideFeed: false }, ({ hideFeed }) => {
    const enabled = Boolean(hideFeed);
    toggle.checked = enabled;
    updateStatus(enabled);
  });

  toggle.addEventListener("change", () => {
    const enabled = toggle.checked;
    chrome.storage.local.set({ hideFeed: enabled }, () => {
      updateStatus(enabled);
    });
  });
});
