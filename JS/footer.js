// FOOTER: botón "volver arriba"
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('backToTop');
  if (!btn) return;

  function toggleButton() {
    btn.classList.toggle('show', window.scrollY > 300);
  }

  window.addEventListener('scroll', toggleButton, { passive: true });
  toggleButton();

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

// =========================================
// BOTÓN "INICIAR SESIÓN" / USUARIO CONECTADO (todas las páginas)
// =========================================
(function () {
  var boton = document.getElementById('openLoginBtn');
  if (!boton) return;

  var rol = sessionStorage.getItem('rol');
  if (!rol) {
    boton.onclick = function () { location.href = 'LOGIN.HTML'; };
    return;
  }

  var caja = document.createElement('div');
  caja.style.cssText = 'display:flex;align-items:center;gap:8px;font-weight:600;white-space:nowrap';
  caja.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';

  // El administrador puede volver a su panel desde su nombre
  var nombre = document.createElement(rol === 'ADMINISTRADOR' ? 'a' : 'span');
  if (rol === 'ADMINISTRADOR') nombre.href = 'dashboard.html';
  nombre.textContent = sessionStorage.getItem('nombre') || 'Mi cuenta';

  var salir = document.createElement('button');
  salir.type = 'button';
  salir.textContent = 'Salir';
  salir.style.cssText = 'font:inherit;font-size:12px;background:none;border:1px solid currentColor;padding:4px 10px;cursor:pointer';
  salir.onclick = function () {
    sessionStorage.removeItem('rol');
    sessionStorage.removeItem('nombre');
    location.href = 'Home.html';
  };

  caja.append(nombre, salir);
  boton.replaceWith(caja);
})();
