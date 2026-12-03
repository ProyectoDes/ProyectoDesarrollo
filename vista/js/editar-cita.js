(function () {
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
               'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  var formulario = document.getElementById('form-editar-cita');
  var campoId = document.getElementById('id-cita');
  var selectCliente = document.getElementById('cliente');
  var campoFecha = document.getElementById('fecha');
  var campoInicio = document.getElementById('hora-inicio');
  var campoFin = document.getElementById('hora-fin');
  var selectServicio = document.getElementById('servicio');
  var campoPersonalizado = document.getElementById('servicio-personalizado');
  var botonGuardar = document.getElementById('btn-guardar');
  var listaProductos = document.getElementById('lista-productos-check');
  var textoCliente = document.querySelector('main > p strong');
  var textoDetalle = document.querySelector('main > p small');
  var avisoHorario = document.getElementById('aviso-horario-ocupado');

  // Si se llegó desde el perfil de un cliente, al guardar se regresa ahí
  var volver = new URLSearchParams(window.location.search).get('volver');
  var destino = volver && /^[a-z-]+\.html(\?[a-z]+=\d+)?$/.test(volver) ? volver : null;
  if (destino) {
    document.querySelector('header > a').href = destino;
  }

  // Espacio para mostrar errores encima del boton Guardar
  var aviso = document.createElement('p');
  aviso.className = 'error';
  aviso.setAttribute('role', 'alert');
  aviso.hidden = true;
  formulario.insertBefore(aviso, botonGuardar);

  function mostrarError(mensaje) {
    aviso.textContent = mensaje;
    aviso.hidden = false;
  }

  // El id de la cita llega en la direccion: editar-cita.html?id=5
  var idCita = new URLSearchParams(window.location.search).get('id');
  campoId.value = idCita || '';

  function minutos(hora) {
    var partes = hora.split(':');
    return Number(partes[0]) * 60 + Number(partes[1]);
  }

  function describirDuracion(inicio, fin) {
    var total = minutos(fin) - minutos(inicio);
    var horas = Math.floor(total / 60);
    var resto = total % 60;
    var texto = [];
    if (horas > 0) texto.push(horas + (horas === 1 ? ' hora' : ' horas'));
    if (resto > 0) texto.push(resto + ' min');
    return texto.join(' ');
  }

  function describirFecha(iso) {
    var partes = iso.split('-');
    var fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
    return DIAS[fecha.getDay()] + ' ' + fecha.getDate() + ' de ' + MESES[fecha.getMonth()];
  }

  function llenarClientes(clientes, idSeleccionado) {
    selectCliente.innerHTML = '<option value="">Selecciona un cliente</option>';
    clientes.forEach(function (cliente) {
      var opcion = document.createElement('option');
      opcion.value = cliente.id;
      opcion.textContent = cliente.nombre;
      if (cliente.id === idSeleccionado) {
        opcion.selected = true;
      }
      selectCliente.appendChild(opcion);
    });
  }

  function llenarServicio(servicio) {
    var existe = Array.prototype.some.call(selectServicio.options, function (opcion) {
      return opcion.value !== '' && opcion.value === servicio;
    });
    if (existe) {
      selectServicio.value = servicio;
      campoPersonalizado.value = '';
    } else {
      selectServicio.value = '';
      campoPersonalizado.value = servicio;
    }
  }

  // Selecciona la hora guardada en la lista de media hora.
  // Si es una cita vieja con otra hora (por ejemplo 10:15), se agrega para que se vea.
  function elegirHora(select, valor) {
    var existe = Array.prototype.some.call(select.options, function (opcion) {
      return opcion.value === valor;
    });
    if (!existe && valor) {
      var opcion = document.createElement('option');
      opcion.value = valor;
      opcion.textContent = window.FormatoHora ? window.FormatoHora.hora(valor) : valor;
      select.appendChild(opcion);
    }
    select.value = valor;
  }

  function llenarFormulario(cita, clientes) {
    llenarClientes(clientes, cita.idCliente);
    campoFecha.value = cita.fecha;
    elegirHora(campoInicio, cita.horaInicio);
    elegirHora(campoFin, cita.horaFin);
    llenarServicio(cita.servicio);

    textoCliente.textContent = cita.cliente;
    var duracion = describirDuracion(cita.horaInicio, cita.horaFin);
    textoDetalle.textContent = (duracion ? 'Duración: ' + duracion + ' · ' : '')
      + describirFecha(cita.fecha);
  }

  function leerJson(url) {
    return fetch(url).then(function (respuesta) { return respuesta.json(); });
  }

  function cargarCita() {
    if (!idCita) {
      mostrarError('No se indicó qué cita editar.');
      botonGuardar.disabled = true;
      return;
    }
    Promise.all([leerJson('/api/citas'), leerJson('/api/clientes')])
      .then(function (respuestas) {
        var citas = respuestas[0];
        var clientes = respuestas[1];
        var cita = citas.find(function (c) { return String(c.id) === idCita; });
        if (!cita) {
          mostrarError('La cita ya no existe.');
          botonGuardar.disabled = true;
          ProductosCita.aviso(listaProductos, 'La cita ya no existe.');
          return;
        }
        llenarFormulario(cita, clientes);
        // Si la cita todavía no termina, sus productos ya están contados como apartados
        cargarProductos(new Date(cita.fecha + 'T' + cita.horaFin) > new Date());
      })
      .catch(function () {
        mostrarError('No se pudo cargar la cita.');
        botonGuardar.disabled = true;
        ProductosCita.aviso(listaProductos, 'No se pudo cargar la cita.');
      });
  }

  // Marca los productos que ya tiene la cita; se pueden desmarcar o marcar otros.
  // Si no se pueden cargar, no se deja guardar para no borrar los productos de la cita.
  function cargarProductos(citaPendiente) {
    Promise.all([
      leerJson('/api/productos'),
      leerJson('/api/historia/cita?id=' + encodeURIComponent(idCita))
    ])
      .then(function (respuestas) {
        var inventario = respuestas[0];
        var usados = respuestas[1].productos || [];
        var idsInventario = inventario.map(function (p) { return p.id; });
        var deBaja = usados.filter(function (p) { return idsInventario.indexOf(p.id) === -1; });
        ProductosCita.pintar(listaProductos, inventario,
          usados.map(function (p) { return p.id; }), deBaja, citaPendiente);
      })
      .catch(function () {
        ProductosCita.aviso(listaProductos, 'No se pudieron cargar los productos.');
        mostrarError('No se pudieron cargar los productos de la cita. Recarga la página.');
        botonGuardar.disabled = true;
      });
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    aviso.hidden = true;
    avisoHorario.hidden = true;
    botonGuardar.disabled = true;

    var datos = new URLSearchParams();
    datos.set('id_cliente', selectCliente.value);
    datos.set('fecha', campoFecha.value);
    datos.set('hora_inicio', campoInicio.value);
    datos.set('hora_fin', campoFin.value);
    datos.set('servicio', selectServicio.value);
    datos.set('servicio_personalizado', campoPersonalizado.value);
    datos.set('productos', ProductosCita.ids(listaProductos));

    fetch('/api/citas/' + encodeURIComponent(campoId.value), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: datos.toString()
    })
      .then(function (respuesta) {
        return respuesta.json().then(function (cuerpo) {
          return { ok: respuesta.ok, cuerpo: cuerpo };
        });
      })
      .then(function (resultado) {
        if (resultado.ok) {
          window.location.href = destino || 'citas.html?fecha=' + encodeURIComponent(campoFecha.value);
        } else {
          if (resultado.cuerpo.campo === 'horario') {
            avisoHorario.hidden = false;
          } else {
            mostrarError(resultado.cuerpo.error || 'No se pudo guardar la cita.');
          }
          botonGuardar.disabled = false;
        }
      })
      .catch(function () {
        mostrarError('No se pudo conectar con el servidor.');
        botonGuardar.disabled = false;
      });
  });

  cargarCita();
})();
