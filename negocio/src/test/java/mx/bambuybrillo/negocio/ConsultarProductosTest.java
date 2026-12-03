package mx.bambuybrillo.negocio;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

import mx.bambuybrillo.entidad.Producto;

class ConsultarProductosTest {

    @Test
    void alListarSeDescuentanLasCitasTerminadas() {
        ModificarProductoTest.RepositorioFalso repositorio = new ModificarProductoTest.RepositorioFalso();
        new ConsultarProductos(repositorio).listar();
        assertEquals(1, repositorio.descuentos);
    }

    @Test
    void alBuscarParaEditarSeDescuentanLasCitasTerminadas() {
        ModificarProductoTest.RepositorioFalso repositorio = new ModificarProductoTest.RepositorioFalso();
        repositorio.productos.add(new Producto(1, "Crema", "Hidratante", 5));
        new ModificarProducto(repositorio).buscar(1);
        assertEquals(1, repositorio.descuentos);
    }
}
