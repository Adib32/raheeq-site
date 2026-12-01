// Applies the saved light/dark choice before the page paints. Kept out of index.html so the
// Content-Security-Policy in _headers can forbid inline scripts.
try { const t = localStorage.getItem("rh-theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
