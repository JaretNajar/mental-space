// Aplica el tema, el tamaño de letra y el grupo de edad guardados ANTES de pintar la página,
// para evitar parpadeos al cargar. Se mantiene mínimo a propósito.
(function () {
  var root = document.documentElement;
  try {
    var theme = localStorage.getItem('ms_theme');
    if (theme !== 'light' && theme !== 'dark' && theme !== 'contrast') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.dataset.theme = theme;
    var scale = parseFloat(localStorage.getItem('ms_fontScale'));
    if (scale >= 0.875 && scale <= 1.5) root.style.setProperty('--font-scale', String(scale));
    var group = localStorage.getItem('ms_ageGroup');
    if (/^(child|teen|young|adult|senior|none)$/.test(group)) root.dataset.ageGroup = group;
  } catch {
    root.dataset.theme = 'light';
  }
})();
