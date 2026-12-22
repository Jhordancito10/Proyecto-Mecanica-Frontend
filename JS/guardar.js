(function () {
  window.Guardar = {
    sesion: function (data) {
      localStorage.setItem('jwt_token', data.token || '');
      localStorage.setItem('usuario_rol', (data.rol || '').toUpperCase());
      if (data.correo) localStorage.setItem('usuario_correo', data.correo);
    },
    rol: function () {
      return (localStorage.getItem('usuario_rol') || '').toUpperCase();
    },
    token: function () {
      return localStorage.getItem('jwt_token') || '';
    },
    limpiar: function () {
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('usuario_rol');
      localStorage.removeItem('usuario_correo');
    },
    exigirRol: function (rolEsperado) {
      if (!this.token() || this.rol() !== rolEsperado.toUpperCase()) {
        location.replace('LOGIN.HTML');
        return false;
      }
      return true;
    }
  };
})();