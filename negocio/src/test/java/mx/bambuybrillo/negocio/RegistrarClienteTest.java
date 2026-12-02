package mx.bambuybrillo.negocio;

import java.util.ArrayList;
import java.util.List;

import mx.bambuybrillo.entidad.Cliente;
import mx.bambuybrillo.persistencia.ClienteRepositorio;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RegistrarClienteTest {

    // Repositorio falso: cuenta los guardados en vez de usar la base de datos
    static class RepositorioFalso implements ClienteRepositorio {
        int guardados = 0;
        int eliminado = 0;
        String telefonoRegistrado = "";

        @Override
        public void guardar(Cliente cliente) {
            guardados++;
        }

        @Override
        public void actualizar(Cliente cliente) {
        }

        @Override
        public List<Cliente> listar() {
            return new ArrayList<>();
        }

        @Override
        public void eliminar(int idCliente) {
            eliminado = idCliente;
        }

        @Override
        public boolean existeTelefono(String telefono, int idClienteExcluir) {
            return telefonoRegistrado.equals(telefono);
        }
    }

    @Test
    void nombreVacioLanzaExcepcionYNoGuarda() {
        RepositorioFalso repositorio = new RepositorioFalso();
        RegistrarCliente registrar = new RegistrarCliente(repositorio);
        Cliente cliente = new Cliente(0, "", 30, "5512345678");

        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> registrar.registrar(cliente));

        assertEquals("Ingresa el nombre del cliente.", e.getMessage());
        assertEquals(0, repositorio.guardados);
    }

    @Test
    void cadaErrorIndicaSuCampo() {
        RegistrarCliente registrar = new RegistrarCliente(new RepositorioFalso());

        ValidacionException nombre = assertThrows(ValidacionException.class,
                () -> registrar.registrar(new Cliente(0, "", 30, "5512345678")));
        ValidacionException edad = assertThrows(ValidacionException.class,
                () -> registrar.registrar(new Cliente(0, "Elena Ruiz", 250, "5512345678")));
        ValidacionException telefono = assertThrows(ValidacionException.class,
                () -> registrar.registrar(new Cliente(0, "Elena Ruiz", 30, "123")));

        assertEquals("nombre", nombre.getCampo());
        assertEquals("edad", edad.getCampo());
        assertEquals("telefono", telefono.getCampo());
    }

    @Test
    void telefonoRepetidoNoSeGuarda() {
        RepositorioFalso repositorio = new RepositorioFalso();
        repositorio.telefonoRegistrado = "5512345678";
        RegistrarCliente registrar = new RegistrarCliente(repositorio);

        ValidacionException e = assertThrows(ValidacionException.class,
                () -> registrar.registrar(new Cliente(0, "Elena Ruiz", 30, "5512345678")));

        assertEquals("telefono", e.getCampo());
        assertEquals("Ya existe un cliente con ese teléfono.", e.getMessage());
        assertEquals(0, repositorio.guardados);
    }

    @Test
    void telefonoNuevoSeGuarda() {
        RepositorioFalso repositorio = new RepositorioFalso();
        repositorio.telefonoRegistrado = "5512345678";
        RegistrarCliente registrar = new RegistrarCliente(repositorio);

        assertEquals("Cliente registrado correctamente.",
                registrar.registrar(new Cliente(0, "Elena Ruiz", 30, "6861234567")));
        assertEquals(1, repositorio.guardados);
    }
}
