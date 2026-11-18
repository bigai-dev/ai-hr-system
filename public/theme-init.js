(function () {
  // Runs before the page paints to avoid a light/dark flash.
  // A saved choice wins; otherwise follow the device's setting.
  var t = null;
  try {
    t = localStorage.getItem('recruit-ai-theme');
  } catch (e) {}
  if (t !== 'dark' && t !== 'light') {
    try {
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {
      t = 'light';
    }
  }
  document.documentElement.classList.add(t);
})();
