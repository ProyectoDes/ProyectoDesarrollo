package mx.bambuybrillo.entidad;

// Producto del inventario de la clínica (no se vende, por eso no lleva precio)
public class Producto {
    private int idProducto;
    private String nombre;
    private String descripcion;
    private int cantidad;
    // Unidades marcadas en citas que todavía no terminan (aún no se restan del inventario)
    private int apartados;

    public Producto() {
    }

    public Producto(int idProducto, String nombre, String descripcion, int cantidad) {
        this.idProducto = idProducto;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.cantidad = cantidad;
    }

    public int getIdProducto() {
        return idProducto;
    }

    public void setIdProducto(int idProducto) {
        this.idProducto = idProducto;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public int getCantidad() {
        return cantidad;
    }

    public void setCantidad(int cantidad) {
        this.cantidad = cantidad;
    }

    public int getApartados() {
        return apartados;
    }

    public void setApartados(int apartados) {
        this.apartados = apartados;
    }
}
