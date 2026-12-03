// Lista de productos con casillas para registrar y editar citas.
// Uso: ProductosCita.pintar(lista, productosInventario, idsMarcados, productosDeBaja)
window.ProductosCita = (function () {
  function casilla(lista, producto, marcada, deBaja) {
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

    var detalle = document.createElement('small');
    detalle.textContent = deBaja ? 'Ya no está en el inventario' : producto.cantidad + ' disponibles';
    etiqueta.appendChild(detalle);

    item.appendChild(etiqueta);
    lista.appendChild(item);
  }

  // productosDeBaja: productos ligados a la cita que ya se dieron de baja (solo se muestran)
  function pintar(lista, productos, idsMarcados, productosDeBaja) {
    var marcados = idsMarcados || [];
    lista.innerHTML = '';
    productos.forEach(function (producto) {
      casilla(lista, producto, marcados.indexOf(producto.id) !== -1, false);
    });
    (productosDeBaja || []).forEach(function (producto) {
      casilla(lista, producto, true, true);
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
