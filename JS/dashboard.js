// PANEL DEL ADMINISTRADOR (conectado a Api y Guardar)
(function () {
  // La seguridad real debe hacerla Spring Boot
  if (!Guardar.exigirRol('ADMINISTRADOR')) return;

  var HORARIOS = ['08:00 am - 10:00 am', '10:00 am - 12:00 pm', '02:00 pm - 04:00 pm', '04:00 pm - 06:00 pm'];
  var SERVICIOS = ['Mantenimiento preventivo', 'Frenos y suspensión', 'Cambio de aceite y filtro', 'Motor y diagnóstico electrónico', 'Servicio de baterías', 'Otro'];
  var COLORES = {
    PENDIENTE: 'amarillo', ABIERTA: 'amarillo', CONFIRMADA: 'azul', EN_PROCESO: 'azul',
    ATENDIDA: 'verde', LISTA: 'verde', ENTREGADA: 'verde', PAGADO: 'verde', CANCELADA: 'rojo', ANULADO: 'rojo'
  };

  var RUTAS_API = {
    ordenes: '/api/admin/ordenes',
    citas: '/api/admin/citas',
    clientes: '/api/admin/clientes',
    vehiculos: '/api/admin/vehiculos',
    empleados: '/api/admin/empleados',
    items: '/api/admin/items',
    pagos: '/api/admin/pagos'
  };

  var db = {}; // copia de los datos que se muestran

  function nombreDe(p) { return p ? p.nombres + ' ' + p.apellidos : '—'; }
  function buscarId(recurso, id) { return (db[recurso] || []).find(function (x) { return x.id === id; }); }
  function hoyISO() {
    if (Guardar.hoy) return Guardar.hoy();
    return new Date().toISOString().slice(0, 10);
  }

  // ---------- CONFIGURACIÓN DE CADA SECCIÓN ----------
  function c(k, t, extra) { return Object.assign({ k: k, t: t, tipo: 'text' }, extra); }
  var activo = c('activo', 'Activo', { tipo: 'checkbox' });
  var cliente = c('clienteId', 'Cliente', { tipo: 'select', ref: 'clientes', texto: nombreDe });
  var vehiculo = c('vehiculoId', 'Vehículo', { tipo: 'select', ref: 'vehiculos', texto: function (v) { return v ? v.placa + ' - ' + v.marca + ' ' + v.modelo : '—'; } });
  function lista(k, t, opciones) { return c(k, t, { tipo: 'select', opciones: opciones }); }

  var SECCIONES = {
    ordenes: {
      titulo: 'Órdenes de servicio', agregar: true, editar: true, anular: { estado: 'CANCELADA', texto: 'Anular' },
      campos: [c('codigoOrden', 'Código', { soloTabla: true }), cliente, vehiculo,
        c('mecanicoId', 'Mecánico', { tipo: 'select', ref: 'empleados', texto: nombreDe, filtro: function (e) { return e.cargo === 'MECANICO' && e.activo; } }),
        c('fechaIngreso', 'Ingreso', { tipo: 'date' }), c('diagnostico', 'Diagnóstico'),
        lista('estado', 'Estado', ['ABIERTA', 'EN_PROCESO', 'LISTA', 'ENTREGADA', 'CANCELADA'])]
    },
    citas: {
      titulo: 'Citas', agregar: true, editar: true, anular: { estado: 'CANCELADA', texto: 'Cancelar' },
      campos: [cliente, vehiculo, lista('servicio', 'Servicio', SERVICIOS), c('fecha', 'Fecha', { tipo: 'date' }),
        lista('horario', 'Horario', HORARIOS), lista('estado', 'Estado', ['PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA'])]
    },
    clientes: {
      titulo: 'Clientes', desactivar: true, clave: function () { return true; },
      campos: [c('numeroDocumento', 'Documento'), c('nombres', 'Nombres'), c('apellidos', 'Apellidos'), c('telefono', 'Teléfono'), c('correo', 'Correo'), c('ultimoAcceso', 'Último ingreso'), activo]
    },
    vehiculos: {
      titulo: 'Vehículos', agregar: true, editar: true, desactivar: true, historial: true, unico: 'placa',
      campos: [c('placa', 'Placa'), cliente, c('marca', 'Marca'), c('modelo', 'Modelo'),
        c('anio', 'Año', { tipo: 'number', min: 1950, max: 2100 }), c('kilometrajeActual', 'Kilometraje', { tipo: 'number', min: 0 }), activo]
    },
    empleados: {
      titulo: 'Empleados', agregar: true, editar: true, desactivar: true,
      clave: function (x) { return x.cargo === 'RECEPCIONISTA' && x.correo; },
      campos: [c('nombres', 'Nombres'), c('apellidos', 'Apellidos'), c('telefono', 'Teléfono'), c('correo', 'Correo', { opcional: true }),
        lista('cargo', 'Cargo', ['MECANICO', 'RECEPCIONISTA', 'ADMINISTRADOR']), c('especialidad', 'Especialidad', { opcional: true }), activo]
    },
    items: {
      titulo: 'Servicios e inventario', agregar: true, editar: true, eliminar: true, unico: 'codigo',
      campos: [lista('tipo', 'Tipo', ['SERVICIO', 'REPUESTO', 'PRODUCTO']), c('codigo', 'Código'), c('nombre', 'Nombre'),
        c('precioUnitario', 'Precio (S/)', { tipo: 'number', min: 0, paso: '0.01' }), c('stockActual', 'Stock', { tipo: 'number', min: 0 }),
        c('stockMinimo', 'Stock mínimo', { tipo: 'number', min: 0 }), activo]
    },
    pagos: {
      titulo: 'Pagos e ingresos', agregar: true, anular: { estado: 'ANULADO', texto: 'Anular' },
      campos: [c('ordenId', 'Orden', { tipo: 'select', ref: 'ordenes', texto: function (o) { return o ? o.codigoOrden : '—'; }, filtro: function (o) { return o.estado !== 'CANCELADA'; } }),
        c('monto', 'Monto (S/)', { tipo: 'number', min: 0.01, paso: '0.01' }),
        lista('metodoPago', 'Método', ['EFECTIVO', 'YAPE_PLIN', 'TARJETA', 'TRANSFERENCIA']),
        c('comprobante', 'Comprobante', { opcional: true }), c('fechaPago', 'Fecha', { tipo: 'date' }),
        c('estado', 'Estado', { soloTabla: true })]
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var form = $('formulario'), ventana = $('ventana');
  var actual = 'resumen', editando = null;

  function nuevo(etiqueta, texto, clase) {
    var el = document.createElement(etiqueta);
    if (texto !== undefined) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }
  function boton(texto, clase, accion) {
    var b = nuevo('button', texto, clase);
    b.type = 'button'; b.onclick = accion;
    return b;
  }
  function textoDe(campo, x) {
    var v = x[campo.k];
    if (campo.ref) return campo.texto(buscarId(campo.ref, v));
    if (campo.tipo === 'checkbox') return v ? 'Sí' : 'No';
    return v === '' || v === undefined ? '—' : String(v);
  }
  function stockBajo(x) { return x.tipo !== 'SERVICIO' && x.stockActual <= x.stockMinimo; }
  function soles(n) { return 'S/ ' + Number(n || 0).toFixed(2); }

  async function cargar() {
    var claves = Object.keys(SECCIONES);
    for (var i = 0; i < claves.length; i++) {
      var r = claves[i];
      try {
        var res = await Api.request(RUTAS_API[r]);
        db[r] = Array.isArray(res) ? res : (res.content || res.data || []);
      } catch (e) {
        db[r] = [];
      }
    }
  }

  async function guardarRegistro(recurso, item) {
    var base = RUTAS_API[recurso];
    if (item.id) {
      return Api.request(base + '/' + item.id, { method: 'PUT', body: item });
    }
    return Api.request(base, { method: 'POST', body: item });
  }

  async function eliminarRegistro(recurso, id) {
    return Api.request(RUTAS_API[recurso] + '/' + id, { method: 'DELETE' });
  }

  // ---------- RESUMEN ----------
  function pintarResumen() {
    var hoy = hoyISO();
    var pagos = db.pagos || [];
    var ordenes = db.ordenes || [];
    var clientes = db.clientes || [];
    var citas = db.citas || [];
    var items = db.items || [];

    var pagados = pagos.filter(function (p) { return p.estado === 'PAGADO'; });
    function suma(inicio) {
      return pagados.filter(function (p) { return String(p.fechaPago || '').startsWith(inicio); })
        .reduce(function (t, p) { return t + Number(p.monto || 0); }, 0);
    }
    var activas = ordenes.filter(function (o) { return ['ABIERTA', 'EN_PROCESO', 'LISTA'].includes(o.estado); });

    $('tarjetas').textContent = '';
    [['Órdenes activas', activas.length], ['Ingresos de hoy', soles(suma(hoy))], ['Ingresos del mes', soles(suma(hoy.slice(0, 7)))], ['Clientes', clientes.length]]
      .forEach(function (d) {
        var div = nuevo('div');
        div.append(nuevo('span', d[0]), nuevo('strong', d[1]));
        $('tarjetas').append(div);
      });

    $('paneles').textContent = '';
    function panel(titulo, lineas) {
      var div = nuevo('div', undefined, 'panel');
      div.append(nuevo('h2', titulo));
      (lineas.length ? lineas : ['Sin registros.']).forEach(function (l) { div.append(nuevo('p', l)); });
      $('paneles').append(div);
    }
    panel('Citas de hoy', citas.filter(function (x) { return x.fecha === hoy && x.estado !== 'CANCELADA'; })
      .map(function (x) { return x.horario + ' · ' + nombreDe(buscarId('clientes', x.clienteId)) + ' · ' + x.servicio; }));
    panel('Productos por agotarse', items.filter(function (x) { return x.activo && stockBajo(x); })
      .map(function (x) { return x.nombre + ': quedan ' + x.stockActual + ' (mínimo ' + x.stockMinimo + ')'; }));
  }

  // ---------- TABLAS ----------
  async function pintar() {
    await cargar();
    var s = SECCIONES[actual];
    $('titulo').textContent = s ? s.titulo : 'Resumen';
    $('tarjetas').hidden = $('paneles').hidden = !!s;
    $('contenido').hidden = !s;
    $('btnNuevo').hidden = !s || !s.agregar;
    if (!s) return pintarResumen();

    var buscado = $('buscar').value.trim().toLowerCase();
    var registros = (db[actual] || []).filter(function (x) {
      return s.campos.map(function (k) { return textoDe(k, x); }).join(' ').toLowerCase().includes(buscado);
    });

    $('cabecera').textContent = '';
    s.campos.forEach(function (k) { $('cabecera').append(nuevo('th', k.t)); });
    $('cabecera').append(nuevo('th', 'Acciones'));
    $('filas').textContent = '';
    if (!registros.length) {
      var vacio = $('filas').insertRow().insertCell();
      vacio.textContent = 'No hay registros.';
      vacio.colSpan = s.campos.length + 1;
    }
    registros.forEach(function (x) { pintarFila(s, x); });
  }

  function pintarFila(s, x) {
    var tr = $('filas').insertRow();
    s.campos.forEach(function (k) {
      var td = tr.insertCell();
      if (k.k === 'estado') td.append(nuevo('span', x.estado, 'estado ' + (COLORES[x.estado] || '')));
      else td.textContent = textoDe(k, x);
      if (k.k === 'stockActual' && stockBajo(x)) td.className = 'bajo';
    });
    var acciones = tr.insertCell();
    if (s.editar) acciones.append(boton('Editar', 'btn', function () { abrir(x); }));
    if (s.historial) acciones.append(boton('Historial', 'btn', function () { historial(x); }));
    if (s.clave && s.clave(x)) acciones.append(boton('Restablecer clave', 'btn', function () { restablecer(x); }));
    if (s.desactivar) acciones.append(boton(x.activo ? 'Desactivar' : 'Activar', 'btn', async function () {
      try {
        await guardarRegistro(actual, Object.assign({}, x, { activo: !x.activo }));
        pintar();
      } catch (e) {
        alert(e.message || 'No se pudo actualizar el estado.');
      }
    }));
    if (s.anular && x.estado !== s.anular.estado) acciones.append(boton(s.anular.texto, 'btn peligro', async function () {
      if (!confirm('¿Seguro que deseas continuar?')) return;
      try {
        await guardarRegistro(actual, Object.assign({}, x, { estado: s.anular.estado }));
        pintar();
      } catch (e) {
        alert(e.message || 'No se pudo anular el registro.');
      }
    }));
    if (s.eliminar) acciones.append(boton('Eliminar', 'btn peligro', async function () {
      if (!confirm('¿Seguro que deseas eliminar este registro?')) return;
      try {
        await eliminarRegistro(actual, x.id);
        pintar();
      } catch (e) {
        alert(e.message || 'No se pudo eliminar el registro.');
      }
    }));
  }

  function historial(v) {
    var lineas = (db.ordenes || []).filter(function (o) { return o.vehiculoId === v.id; })
      .map(function (o) { return o.fechaIngreso + ' | ' + o.codigoOrden + ' | ' + o.diagnostico + ' | ' + o.estado; });
    alert('Historial de ' + v.placa + '\n\n' + (lineas.join('\n') || 'Sin órdenes registradas.'));
  }

  async function restablecer(x) {
    if (!confirm('¿Generar una contraseña temporal para ' + nombreDe(x) + '?')) return;
    try {
      var res = await Api.request('/api/admin/usuarios/restablecer-password', {
        method: 'POST',
        body: { correo: x.correo }
      });
      var clave = res.claveTemporal || res.passwordTemporal || res.clave || '';
      var enlace = nuevo('a', 'Enviar por WhatsApp');
      enlace.href = 'https://wa.me/51' + x.telefono + '?text=' + encodeURIComponent('Tu contraseña temporal de AutoServicio Pérez es: ' + clave);
      enlace.target = '_blank';
      enlace.rel = 'noopener';
      $('aviso').textContent = 'Contraseña temporal: ' + clave + '  ';
      $('aviso').append(enlace);
    } catch (e) {
      alert(e.message || 'No se pudo restablecer la contraseña.');
    }
  }

  // ---------- FORMULARIO ----------
  function llenarSelect(input, campo, valor) {
    var clienteId = form.elements.clienteId && Number(form.elements.clienteId.value);
    input.textContent = '';
    input.append(new Option('Selecciona', ''));
    if (campo.opciones) campo.opciones.forEach(function (o) { input.append(new Option(o, o)); });
    else (db[campo.ref] || []).filter(function (r) {
      if (campo.ref === 'vehiculos' && r.clienteId !== clienteId) return false;
      if (r.id === valor) return true;
      return campo.filtro ? campo.filtro(r) : r.activo !== false;
    }).forEach(function (r) { input.append(new Option(campo.texto(r), r.id)); });
    input.value = valor === undefined ? '' : valor;
  }

  function abrir(registro) {
    editando = registro || null;
    var s = SECCIONES[actual];
    $('tituloForm').textContent = (registro ? 'Editar' : 'Agregar') + ' - ' + s.titulo;
    $('errorForm').textContent = '';
    $('campos').textContent = '';
    s.campos.filter(function (k) { return !k.soloTabla; }).forEach(function (k) {
      var label = nuevo('label', k.t, k.tipo === 'checkbox' ? 'check' : '');
      var input = nuevo(k.tipo === 'select' ? 'select' : 'input');
      input.name = k.k;
      label.append(input);
      $('campos').append(label);
      if (k.tipo === 'select') llenarSelect(input, k, registro ? registro[k.k] : undefined);
      else {
        input.type = k.tipo;
        if (k.min !== undefined) input.min = k.min;
        if (k.max !== undefined) input.max = k.max;
        if (k.paso) input.step = k.paso;
        if (k.tipo === 'checkbox') input.checked = registro ? registro[k.k] : true;
        else if (registro) input.value = registro[k.k] === undefined ? '' : registro[k.k];
        else if (k.tipo === 'date') input.value = hoyISO();
      }
      input.required = k.tipo !== 'checkbox' && !k.opcional;
    });
    var elegirCliente = form.elements.clienteId, elegirVehiculo = form.elements.vehiculoId;
    if (elegirCliente && elegirVehiculo) elegirCliente.onchange = function () { llenarSelect(elegirVehiculo, vehiculo); };
    ventana.showModal();
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var s = SECCIONES[actual];
    var registro = Object.assign({}, editando || { id: null });
    var error = '';
    s.campos.filter(function (k) { return !k.soloTabla; }).forEach(function (k) {
      var input = form.elements[k.k];
      var v = input.value.trim();
      if (!input.checkValidity() || (input.required && !v)) error = error || 'Revisa el campo "' + k.t + '".';
      if (k.tipo === 'checkbox') registro[k.k] = input.checked;
      else if (k.tipo === 'number' || k.ref) registro[k.k] = Number(v);
      else registro[k.k] = k.k === 'placa' ? v.toUpperCase() : v;
    });
    if (!error && s.unico && (db[actual] || []).some(function (x) {
      return x.id !== registro.id && String(x[s.unico] || '').toUpperCase() === String(registro[s.unico] || '').toUpperCase();
    })) error = 'Ya existe un registro con ese valor de ' + s.unico + '.';
    if (error) { $('errorForm').textContent = error; return; }

    if (actual === 'ordenes' && !registro.codigoOrden) {
      registro.codigoOrden = 'OS-' + String((db.ordenes || []).length + 1).padStart(4, '0');
    }
    if (actual === 'pagos') registro.estado = 'PAGADO';

    try {
      await guardarRegistro(actual, registro);
      ventana.close();
      pintar();
    } catch (err) {
      $('errorForm').textContent = err.message || 'No se pudo guardar.';
    }
  });

  $('btnNuevo').onclick = function () { abrir(); };
  $('btnCancelar').onclick = function () { ventana.close(); };
  $('btnSalir').onclick = function () { Guardar.limpiar(); location.href = 'Home.html'; };
  $('buscar').addEventListener('input', pintar);
  document.querySelectorAll('.opcion').forEach(function (b) {
    b.onclick = function () {
      document.querySelector('.opcion.activa').classList.remove('activa');
      b.classList.add('activa');
      actual = b.dataset.vista;
      $('buscar').value = '';
      $('aviso').textContent = '';
      pintar();
    };
  });
  pintar();
})();