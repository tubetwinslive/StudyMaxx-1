(function () {
  function initCustomCursor(options) {
    if (window.__studymaxxCursorInitialized) return;

    const dot =
      document.getElementById("cursor-dot") ||
      document.querySelector(".cursor-dot");
    const outline =
      document.getElementById("cursor-outline") ||
      document.querySelector(".cursor-outline");

    if (!dot || !outline) return;

    window.__studymaxxCursorInitialized = true;

    const hoverSelectors =
      options?.hoverSelectors ||
      "a, button, .js-3d-card, .how-card";

    const setHoverOn = () => {
      outline.style.width = "60px";
      outline.style.height = "60px";
      outline.style.backgroundColor = "rgba(147, 51, 234, 0.1)";
    };

    const setHoverOff = () => {
      outline.style.width = "40px";
      outline.style.height = "40px";
      outline.style.backgroundColor = "transparent";
    };

    window.addEventListener("mousemove", function (e) {
      const x = e.clientX;
      const y = e.clientY;

      dot.style.left = x + "px";
      dot.style.top = y + "px";
      outline.style.left = x + "px";
      outline.style.top = y + "px";
    });

    // Event delegation keeps hover effect working for dynamic content too.
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(hoverSelectors)) setHoverOn();
    });

    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(hoverSelectors)) setHoverOff();
    });
  }

  window.initCustomCursor = initCustomCursor;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initCustomCursor();
    });
  } else {
    initCustomCursor();
  }
})();
