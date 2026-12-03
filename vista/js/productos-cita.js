// Lista de productos con casillas para registrar y editar citas.
// Uso: ProductosCita.pintar(lista, productosInventario, idsMarcados, productosDeBaja, yaApartadosPorEstaCita)
// Si al marcar un producto ya no alcanza (todo está apartado en otras citas), avisa pero deja guardar.
window.ProductosCita = (function () {
  function textoAviso(cantidad, apartados) {
    if (cantidad <= 0) {
      return 'No alcanza: no hay existencias de este producto.';
    }
    return 'No alcanza: hay ' + cantidad + ' y ' + (apartados === 1 ? 'ya está apartado' : 'ya están apartados')
      + ' en otras citas. Puedes guardar, pero compra más antes de la cita.';
  }

  function casilla(lista, producto, marcada, deBaja, apartadosPropios) {
    var item = document.createElement('li');
    var etiqueta = document.createElement('label');
    var entrada = document.createElement('input');
    entrada.type = 'checkbox';
    entrada.name = 'productos';
    entrada.value = producto.id;
    entrada.checked = marcada;
    entrada.disabled = deBaja;
    entrada.dataset.nombre = producto.nombre;
    etiqueta.appendChild(entrada);

    var nombre = document.createElement('span');
    nombre.textContent = producto.nombre;
    etiqueta.appendChild(nombre);

    // Lo que ya tiene apartado esta misma cita no cuenta como "otras citas"
    var apartados = Math.max((producto.apartados || 0) - (apartadosPropios || 0), 0);
    var alcanza = producto.cantidad - apartados > 0;

    var detalle = document.createElement('small');
    if (deBaja) {
      detalle.textContent = 'Ya no está en el inventario';
    } else if (apartados > 0) {
      detalle.textContent = producto.cantidad + ' en inventario · ' + apartados + ' apartados';
    } else {
      detalle.textContent = producto.cantidad + ' disponibles';
    }
    if (!deBaja && !alcanza) {
      detalle.className = 'sin-existencias';
    }
    etiqueta.appendChild(detalle);
    item.appendChild(etiqueta);

    if (!deBaja) {
      var aviso = document.createElement('p');
      aviso.className = 'aviso-producto';
      aviso.setAttribute('role', 'status');
      aviso.textContent = textoAviso(producto.cantidad, apartados);
      aviso.hidden = !(marcada && !alcanza);
      entrada.addEventListener('change', function () {
        aviso.hidden = !(entrada.checked && !alcanza);
      });
      item.appendChild(aviso);
    }

    lista.appendChild(item);
  }

  // productosDeBaja: productos ligados a la cita que ya se dieron de baja (solo se muestran)
  // yaApartadosPorEstaCita: true al editar una cita que todavía no pasa; sus productos ya
  // cuentan en "apartados" y no deben sumarse como si fueran de otra cita
  function pintar(lista, productos, idsMarcados, productosDeBaja, yaApartadosPorEstaCita) {
    var marcados = idsMarcados || [];
    lista.innerHTML = '';
    productos.forEach(function (producto) {
      var marcada = marcados.indexOf(producto.id) !== -1;
      casilla(lista, producto, marcada, false, marcada && yaApartadosPorEstaCita ? 1 : 0);
    });
    (productosDeBaja || []).forEach(function (producto) {
      casilla(lista, producto, true, true, 0);
    });
    if (lista.children.length === 0) {
      var vacio = document.createElement('li');
      vacio.className = 'sin-datos';
      vacio.textContent = 'Aún no hay productos en el inventario.';
      lista.appendChild(vacio);
    }
  }

  function aviso(lista, texto) {
    lista.innerHTML = '';
    var item = document.createElement('li');
    item.className = 'sin-datos';
    item.textContent = texto;
    lista.appendChild(item);
  }

  function marcadas(lista) {
    return Array.prototype.slice.call(
      lista.querySelectorAll('input[name="productos"]:checked:not(:disabled)'));
  }

  // "3,7,12" con los productos marcados
  function ids(lista) {
    return marcadas(lista).map(function (c) { return c.value; }).join(',');
  }

  function nombres(lista) {
    return marcadas(lista).map(function (c) { return c.dataset.nombre; });
  }

  return { pintar: pintar, aviso: aviso, ids: ids, nombres: nombres };
})();
