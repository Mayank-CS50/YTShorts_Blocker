document.addEventListener("DOMContentLoaded", () => {
  const homeBtn = document.getElementById("homeBtn");
  const closeBtn = document.getElementById("closeBtn");
  const notionBtn = document.getElementById("notionBtn");
  const searchBtn = document.getElementById("searchBtn");
  const searchInput = document.getElementById("searchInput");

  if (homeBtn) {
    homeBtn.addEventListener("click", () => {
      // Redirect to YouTube home
      window.location.href = "https://www.youtube.com/";
    });
  }
  if (notionBtn) {
    notionBtn.addEventListener("click", () => {
      // Redirect to YouTube home
      window.location.href = "https://www.notion.so/Din-charya-d9d9027df4fa4522b1bd5e8280d2032d";
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      // Attempt to close the current tab
      window.close();
    });
  }
  if (searchBtn && searchInput) {
    searchBtn.addEventListener("click", () => {
      const query = searchInput.value.trim();
      if (query) {
        const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
        window.location.href = url;
      }
    });

    // Support pressing Enter in the input
    searchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        searchBtn.click();
      }
    });
  }
});
