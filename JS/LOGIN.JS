// =========================================
// AUTOSERVICIO PÉREZ - INICIAR SESIÓN
// =========================================
(function () {
  var form = document.getElementById('formLogin');
  if (!form) return;

  var correo = document.getElementById('correo');
  var clave = document.getElementById('clave');
  var errorCorreo = document.getElementById('errorCorreo');
  var errorClave = document.getElementById('errorClave');
  var mensaje = document.getElementById('mensajeLogin');
  var botonVer = document.getElementById('verClave');

  var formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function marcarError(input, small, texto) {
    var campo = input.closest('.campo');
    if (texto) {
      small.textContent = texto;
      campo.classList.add('con-error');
      input.setAttribute('aria-invalid', 'true');
    } else {
      small.textContent = '';
      campo.classList.remove('con-error');
      input.removeAttribute('aria-invalid');
    }
  }

  function validarCorreo() {
    var valor = correo.value.trim();
    if (valor === '') {
      marcarError(correo, errorCorreo, 'Escribe tu correo electrónico.');
      return false;
    }
    if (!formatoCorreo.test(valor)) {
      marcarError(correo, errorCorreo, 'Escribe un correo válido, por ejemplo carlos@gmail.com.');
      return false;
    }
    marcarError(correo, errorCorreo, '');
    return true;
  }

  function validarClave() {
    var valor = clave.value;
    if (valor === '') {
      marcarError(clave, errorClave, 'Escribe tu contraseña.');
      return false;
    }
    if (valor.length < 6) {
      marcarError(clave, errorClave, 'La contraseña debe tener al menos 6 caracteres.');
      return false;
    }
    marcarError(clave, errorClave, '');
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    mensaje.hidden = true;

    var correoOk = validarCorreo();
    var claveOk = validarClave();

    if (!correoOk) {
      correo.focus();
    } else if (!claveOk) {
      clave.focus();
    }

    if (correoOk && claveOk) {
      Api.request('/api/auth/login', {
        method: 'POST',
        body: {
          correo: correo.value.trim(),
          password: clave.value
        }
      })
        .then(function (data) {
          Guardar.sesion(data);
          if (data && data.usuarioId !== undefined) {
            localStorage.setItem('usuario_id', String(data.usuarioId));
          }

          var rol = Guardar.rol();
          if (rol === 'ADMINISTRADOR') {
            location.href = 'dashboard.html';
            return;
          }

          mensaje.textContent = '✔ ' + (data.mensaje || 'Bienvenido.');
          mensaje.hidden = false;
          setTimeout(function () { location.href = 'home.html'; }, 1000);
        })
        .catch(function (err) {
          mensaje.textContent = err.message || 'Correo o contraseña incorrectos.';
          mensaje.hidden = false;
        });
    }
  }); // <-- ESTE CIERRE FALTABA

  correo.addEventListener('input', function () {
    if (correo.closest('.campo').classList.contains('con-error')) validarCorreo();
  });
  clave.addEventListener('input', function () {
    if (clave.closest('.campo').classList.contains('con-error')) validarClave();
  });

  botonVer.addEventListener('click', function () {
    var visible = clave.type === 'text';
    clave.type = visible ? 'password' : 'text';
    botonVer.textContent = visible ? 'Mostrar' : 'Ocultar';
    botonVer.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });
})();