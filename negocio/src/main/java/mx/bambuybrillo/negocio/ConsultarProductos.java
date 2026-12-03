package mx.bambuybrillo.negocio;

import java.util.ArrayList;
import java.util.List;

import mx.bambuybrillo.entidad.Producto;
import mx.bambuybrillo.persistencia.ProductoRepositorio;

public class ConsultarProductos {

    private final ProductoRepositorio repositorio;

    public ConsultarProductos(ProductoRepositorio repositorio) {
        this.repositorio = repositorio;
    }

    // Antes de mostrar el inventario se descuentan los productos de las citas que ya pasaron
    public List<Producto> listar() {
        repositorio.descontarCitasTerminadas();
        List<Producto> productos = repositorio.listar();
        return productos == null ? new ArrayList<>() : productos;
    }
}
