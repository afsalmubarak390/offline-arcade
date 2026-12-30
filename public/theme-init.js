(function () {
  var THEME_KEY = 'oa:theme';
  var DARK_COLOR = '#101114';
  var LIGHT_COLOR = '#F4F5F8';
  var theme = 'dark';
  try {
    var stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light') {
      theme = 'light';
    }
  } catch (_err) {
    theme = 'dark';
  }
  var root = document.documentElement;
  if (theme === 'light') {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  } else {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  }
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? LIGHT_COLOR : DARK_COLOR);
  }
})();
