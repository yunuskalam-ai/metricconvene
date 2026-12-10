// Runs before first paint (a blocking script, not inline, so the strict CSP holds).
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("mc-theme");
  } catch (e) {}
  var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
