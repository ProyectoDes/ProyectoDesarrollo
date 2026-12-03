(function () {
  var formulario = document.getElementById('form-registrar-cita');
  var selectCliente = document.getElementById('cliente');
  var listaProductos = document.getElementById('lista-productos-check');
  var botonGuardar = document.getElementById('btn-guardar');

  var aviso = document.createElement('p');
  aviso.className = 'error';
  aviso.setAttribute('role', 'alert');
  aviso.hidden = true;
  formulario.insertBefore(aviso, botonGuardar);

  var avisoHorario = document.getElementById('aviso-horario-ocupado');

  function mostrarError(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;
  }

  function cargarClientes() {
    fetch('/api/clientes')
      .then(function (respuesta) { return respuesta.json(); })
      .then(function (clientes) {
        selectCliente.innerHTML = '<option value="">Selecciona un cliente</option>';
        clientes.forEach(function (cliente) {
          var opcion = document.createElement('option');
          opcion.value = cliente.id;
          opcion.textContent = cliente.nombre;
          selectCliente.appendChild(opcion);
        });
      })
      .catch(function () {
        mostrarError('No se pudo cargar la lista de clientes.');
      });
  }

  // Una casilla por producto del inventario; se pueden marcar varios
  function cargarProductos() {
    fetch('/api/productos')
      .then(function (respuesta) {
        if (!respuesta.ok) {
          throw new Error('sin productos');
        }
        return respuesta.json();
      })
      .then(function (productos) {
        ProductosCita.pintar(listaProductos, productos, []);
      })
      .catch(function () {
        ProductosCita.aviso(listaProductos, 'No se pudo cargar el inventario.');
      });
  }

  // Guarda los datos de la cita para mostrarlos en la pantalla de cita guardada
  function guardarResumen() {
    var personalizado = document.getElementById('servicio-personalizado').value.trim();
    var resumen = {
      cliente: selectCliente.selectedIndex > 0
        ? selectCliente.options[selectCliente.selectedIndex].textContent : '',
      fecha: document.getElementById('fecha').value,
      horaInicio: document.getElementById('hora-inicio').value,
      horaFin: document.getElementById('hora-fin').value,
      servicio: personalizado || document.getElementById('servicio').value,
      productos: ProductosCita.nombres(listaProductos)
    };
    try {
      window.sessionStorage.setItem('byb-cita-guardada', JSON.stringify(resumen));
    } catch (e) {
      // Si no se puede guardar, la pantalla siguiente muestra solo el aviso de éxito
    }
  }

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    aviso.hidden = true;
    avisoHorario.hidden = true;

    var datos = new URLSearchParams();
    datos.set('id_cliente', selectCliente.value);
    datos.set('fecha', document.getElementById('fecha').value);
    datos.set('hora_inicio', document.getElementById('hora-inicio').value);
    datos.set('hora_fin', document.getElementById('hora-fin').value);
    datos.set('servicio', document.getElementById('servicio').value);
    datos.set('servicio_personalizado',
      document.getElementById('servicio-personalizado').value);
    datos.set('productos', ProductosCita.ids(listaProductos));

    fetch('/api/citas', {
      method: 'POST',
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
          guardarResumen();
          window.location.href = 'cita-guardada.html';
        } else {
          if (resultado.cuerpo.campo === 'horario') {
            avisoHorario.hidden = false;
          } else {
            mostrarError(resultado.cuerpo.error || 'No se pudo guardar la cita.');
          }
        }
      })
      .catch(function () {
        mostrarError('No se pudo conectar con el servidor.');
      });
  });

  cargarClientes();
  cargarProductos();
})();
