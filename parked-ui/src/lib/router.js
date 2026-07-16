// Simple hash-based SPA router

const routes = {};
let currentCleanup = null;

export function route(hash, handler) {
  routes[hash] = handler;
}

export function navigate(hash) {
  window.location.hash = hash;
}

export function getCurrentRoute() {
  return window.location.hash.slice(1) || 'login';
}

export function startRouter(viewportSelector = '.viewport') {
  async function render() {
    const hash = getCurrentRoute();
    const viewport = document.querySelector(viewportSelector);
    if (!viewport) return;

    // Run cleanup for previous page
    if (currentCleanup && typeof currentCleanup === 'function') {
      currentCleanup();
      currentCleanup = null;
    }

    const handler = routes[hash];
    if (handler) {
      viewport.innerHTML = '<div class="full-loading"><div class="spinner"></div><span>Loading...</span></div>';
      try {
        currentCleanup = await handler(viewport);
      } catch (err) {
        viewport.innerHTML = `<div class="card"><h3>Error</h3><p style="color:var(--danger)">${err.message}</p></div>`;
        console.error('Router error:', err);
      }
    } else {
      viewport.innerHTML = '<div class="card"><h3>Page not found</h3><p>The requested page does not exist.</p></div>';
    }
  }

  window.addEventListener('hashchange', render);
  render();
}
