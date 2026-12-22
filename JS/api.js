(function () {
  var API_BASE = 'http://localhost:8080';

  window.Api = {
    request: async function (ruta, opciones) {
      opciones = opciones || {};
      var token = localStorage.getItem('jwt_token');

      var headers = Object.assign(
        { 'Content-Type': 'application/json' },
        opciones.headers || {}
      );

      if (token) {
        headers['Authorization'] = 'Bearer ' + token;
      }

      var res = await fetch(API_BASE + ruta, {
        method: opciones.method || 'GET',
        headers: headers,
        body: opciones.body ? JSON.stringify(opciones.body) : undefined
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('usuario_rol');
        throw new Error('Sesión vencida o sin permisos');
      }

      if (res.status === 204) return null;

      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) {
        throw new Error(data.mensaje || data.message || data.error || ('Error ' + res.status));
      }
      return data;
    }
  };
})();