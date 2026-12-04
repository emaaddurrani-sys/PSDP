// Follow the dashboard's light/dark choice on the sign-in pages.
(function () {
  var pref = 'dark';
  try { pref = localStorage.getItem('psdp-theme') || 'dark'; } catch (e) { /* storage blocked */ }
  if (pref === 'system') pref = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.className = pref === 'light' ? 'light' : 'dark';
})();
