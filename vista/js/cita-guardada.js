// Muestra el resumen de la cita que se acaba de guardar en Nueva cita.
(function () {
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  var resumen = null;
  try {
    resumen = JSON.parse(window.sessionStorage.getItem('byb-cita-guardada'));
    window.sessionStorage.removeItem('byb-cita-guardada');
  } catch (e) {
    resumen = null;
  }

  // Si no hay datos (por ejemplo, se recargó la página) solo queda el aviso de éxito
  if (!resumen || !resumen.fecha) {
    return;
  }

  function texto(id, valor) {
    document.getElementById(id).textContent = valor;
  }

  // "2026-12-02" -> "miércoles 2 de diciembre de 2026"
  function fechaLarga(valor) {
    var partes = valor.split('-');
    var fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
    return DIAS[fecha.getDay()] + ' ' + fecha.getDate() + ' de ' + MESES[fecha.getMonth()]
      + ' de ' + fecha.getFullYear();
  }

  function iniciales(nombre) {
    var palabras = nombre.trim().split(/\s+/);
    var primera = palabras[0] ? palabras[0].charAt(0) : '';
    var ultima = palabras.length > 1 ? palabras[palabras.length - 1].charAt(0) : '';
    return (primera + ultima).toUpperCase();
  }

  var horario = window.FormatoHora
    ? window.FormatoHora.rango(resumen.horaInicio, resumen.horaFin)
    : resumen.horaInicio + ' – ' + resumen.horaFin;

  texto('texto-exito', 'Quedó en tu agenda del ' + fechaLarga(resumen.fecha) + '.');
  texto('resumen-iniciales', iniciales(resumen.cliente || ''));
  texto('resumen-cliente', resumen.cliente || 'Cliente');
  texto('resumen-servicio-corto', resumen.servicio || '');
  texto('resumen-fecha', fechaLarga(resumen.fecha));
  texto('resumen-horario', horario);
  texto('resumen-servicio', resumen.servicio || 'Sin servicio');
  texto('resumen-productos', resumen.productos && resumen.productos.length
    ? resumen.productos.join(', ')
    : 'Ninguno');

  document.getElementById('btn-ver-agenda').href =
    'citas.html?fecha=' + encodeURIComponent(resumen.fecha);
  document.getElementById('resumen-guardada').hidden = false;
})();
