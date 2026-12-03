package mx.bambuybrillo.persistencia;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Date;
import java.sql.Time;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import mx.bambuybrillo.entidad.Producto;

public class ProductoRepositorioPostgres implements ProductoRepositorio {

    public static final String SQL_GUARDAR =
            "INSERT INTO productos (nombre, descripcion, cantidad) VALUES (?, ?, ?)";

    // Solo cuenta productos activos: un nombre dado de baja se puede volver a usar
    public static final String SQL_EXISTE_NOMBRE =
            "SELECT 1 FROM productos WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?)) AND activo";

    // Marca como descontados los productos de citas que ya terminaron (hora de Tijuana)
    // y le resta al inventario lo que se usó. La cantidad nunca baja de 0
    public static final String SQL_DESCONTAR_CITAS_TERMINADAS =
            "WITH usados AS ("
                    + " UPDATE cita_producto cp SET descontado = TRUE FROM citas c"
                    + " WHERE c.id_cita = cp.id_cita AND NOT cp.descontado"
                    + " AND (c.fecha + c.hora_fin) <= (now() AT TIME ZONE 'America/Tijuana')"
                    + " RETURNING cp.id_producto, cp.cantidad_usada),"
                    + " totales AS (SELECT id_producto, SUM(cantidad_usada) AS total FROM usados GROUP BY id_producto)"
                    + " UPDATE productos p SET cantidad = GREATEST(p.cantidad - t.total, 0)"
                    + " FROM totales t WHERE p.id_producto = t.id_producto";

    // apartados: unidades marcadas en citas que todavía no terminan
    public static final String SQL_LISTAR =
            "SELECT p.id_producto, p.nombre, p.descripcion, p.cantidad, "
                    + "(SELECT COALESCE(SUM(cp.cantidad_usada), 0) FROM cita_producto cp "
                    + "JOIN citas c ON c.id_cita = cp.id_cita "
                    + "WHERE cp.id_producto = p.id_producto AND NOT cp.descontado "
                    + "AND (c.fecha + c.hora_fin) > (now() AT TIME ZONE 'America/Tijuana')) AS apartados "
                    + "FROM productos p WHERE p.activo ORDER BY p.nombre";

    public static final String SQL_BUSCAR_POR_ID =
            "SELECT id_producto, nombre, descripcion, cantidad FROM productos WHERE id_producto = ? AND activo";

    // fecha_modificacion la actualiza el trigger trg_productos_modificacion
    public static final String SQL_ACTUALIZAR =
            "UPDATE productos SET nombre = ?, descripcion = ?, cantidad = ? WHERE id_producto = ? AND activo";

    public static final String SQL_NOMBRE_EN_OTRO =
            "SELECT 1 FROM productos WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?)) AND id_producto <> ? AND activo";

    // Baja lógica: no se borra la fila para que la historia clínica siga mostrando el producto
    public static final String SQL_ELIMINAR =
            "UPDATE productos SET activo = FALSE WHERE id_producto = ? AND activo";

    // Citas que todavía no pasan: de un día posterior, o de hoy que aún no terminan
    public static final String SQL_EN_CITA_PENDIENTE =
            "SELECT 1 FROM cita_producto cp JOIN citas c ON c.id_cita = cp.id_cita "
          + "WHERE cp.id_producto = ? AND (c.fecha > ? OR (c.fecha = ? AND c.hora_fin > ?)) LIMIT 1";

    private final String url;
    private final String usuario;
    private final String clave;

    public ProductoRepositorioPostgres(String url, String usuario, String clave) {
        this.url = url;
        this.usuario = usuario;
        this.clave = clave;
    }

    private Connection conectar() throws SQLException {
        return DriverManager.getConnection(url, usuario, clave);
    }

    @Override
    public void guardar(Producto producto) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_GUARDAR)) {
            ps.setString(1, producto.getNombre());
            ps.setString(2, producto.getDescripcion());
            ps.setInt(3, producto.getCantidad());
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo guardar el producto.", e);
        }
    }

    @Override
    public List<Producto> listar() {
        List<Producto> productos = new ArrayList<>();
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_LISTAR);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Producto producto = new Producto(
                        rs.getInt("id_producto"),
                        rs.getString("nombre"),
                        rs.getString("descripcion"),
                        rs.getInt("cantidad"));
                producto.setApartados(rs.getInt("apartados"));
                productos.add(producto);
            }
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo consultar el inventario.", e);
        }
        return productos;
    }

    @Override
    public Optional<Producto> buscarPorId(int idProducto) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_BUSCAR_POR_ID)) {
            ps.setInt(1, idProducto);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(new Producto(
                            rs.getInt("id_producto"),
                            rs.getString("nombre"),
                            rs.getString("descripcion"),
                            rs.getInt("cantidad")));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo consultar el producto.", e);
        }
    }

    @Override
    public boolean actualizar(Producto producto) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_ACTUALIZAR)) {
            ps.setString(1, producto.getNombre());
            ps.setString(2, producto.getDescripcion());
            ps.setInt(3, producto.getCantidad());
            ps.setInt(4, producto.getIdProducto());
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo actualizar el producto.", e);
        }
    }

    @Override
    public boolean existeNombre(String nombre) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_EXISTE_NOMBRE)) {
            ps.setString(1, nombre);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo revisar el nombre del producto.", e);
        }
    }

    @Override
    public boolean existeNombreEnOtroProducto(String nombre, int idProducto) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_NOMBRE_EN_OTRO)) {
            ps.setString(1, nombre);
            ps.setInt(2, idProducto);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo revisar el nombre del producto.", e);
        }
    }

    @Override
    public boolean eliminar(int idProducto) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_ELIMINAR)) {
            ps.setInt(1, idProducto);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo dar de baja el producto.", e);
        }
    }

    @Override
    public boolean estaEnCitaPendiente(int idProducto, LocalDate hoy, LocalTime ahora) {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_EN_CITA_PENDIENTE)) {
            ps.setInt(1, idProducto);
            ps.setDate(2, Date.valueOf(hoy));
            ps.setDate(3, Date.valueOf(hoy));
            ps.setTime(4, Time.valueOf(ahora.withNano(0)));
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new IllegalStateException(
                    "No se pudo consultar las citas del producto.", e);
        }
    }

    @Override
    public int descontarCitasTerminadas() {
        try (Connection conexion = conectar();
             PreparedStatement ps = conexion.prepareStatement(SQL_DESCONTAR_CITAS_TERMINADAS)) {
            return ps.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("No se pudo actualizar el inventario.", e);
        }
    }
}
