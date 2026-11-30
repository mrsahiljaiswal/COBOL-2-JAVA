(function () {
  var button = document.getElementById("theme-toggle");
  if (!button) return;

  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("c2j-theme", theme);
    var dark = theme === "dark";
    button.setAttribute("aria-pressed", dark ? "true" : "false");
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  }

  apply(document.documentElement.getAttribute("data-theme") || "light");
  button.addEventListener("click", function () {
    var current = document.documentElement.getAttribute("data-theme");
    apply(current === "dark" ? "light" : "dark");
  });
})();
