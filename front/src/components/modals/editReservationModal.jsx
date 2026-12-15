import { useEffect, useState, useContext } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { AuthContext } from "../../context/AuthContext.jsx";
import { actualizarReserva } from "../../services/apiRoutes.js";
import { toast } from "react-toastify";
import MyModal from "../modals/MyModal.jsx";

const separarFechaHora = (valor) => {
  if (!valor) return { fecha: "", hora: "" };
  const partes = String(valor)
    .trim()
    .split(/[T\s]+/);
  const fecha = /^\d{4}-\d{2}-\d{2}/.test(partes[0])
    ? partes[0].slice(0, 10)
    : "";
  const hora = partes[1] ? partes[1].slice(0, 5) : "";
  return { fecha, hora };
};

const armarIsoLocal = (fecha, hora) => {
  if (!fecha || !hora) return null;
  const horaFormateada = hora.length === 5 ? `${hora}:00` : hora;
  return `${fecha}T${horaFormateada}`;
};

export default function ModalEditarReserva({
  show,
  onHide,
  reserva,
  onActualizado,
  actividades = []
}) {
  const { getTokken } = useContext(AuthContext);
  const [guardando, setGuardando] = useState(false);
  const [showMyModal, setShowMyModal] = useState(false);
  const [formReserva, setFormReserva] = useState({
    actividad: "",
    fecha: "",
    hora_inicio: "",
    hora_fin: "",
    estado: "programada",
  });

  useEffect(() => {
    if (!reserva || !show) return;

    const inicio = separarFechaHora(reserva.fecha_hora_inicio);
    const fin = separarFechaHora(reserva.fecha_hora_fin);

    const nombreActividad =
      reserva.actividad?.nombre ||
      reserva.actividad_nombre ||
      (typeof reserva.actividad === "string" ? reserva.actividad : "") ||
      "";

    setFormReserva({
      actividad: nombreActividad,
      fecha:
        inicio.fecha ||
        (reserva.fecha ? String(reserva.fecha).slice(0, 10) : ""),
      hora_inicio:
        inicio.hora ||
        (reserva.hora_inicio ? String(reserva.hora_inicio).slice(0, 5) : ""),
      hora_fin:
        fin.hora ||
        (reserva.hora_fin ? String(reserva.hora_fin).slice(0, 5) : ""),
      estado: reserva.estado || "programada",
    });
  }, [reserva, show]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormReserva((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const enviarActualizacion = async (nuevoEstado) => {
    if (!reserva?.id) return;

    if (
      formReserva.hora_inicio &&
      formReserva.hora_fin &&
      formReserva.hora_fin <= formReserva.hora_inicio
    ) {
      toast.warning("La hora de fin debe ser posterior a la hora de inicio.");
      return;
    }

    const payload = {
      ...reserva,
      fecha: formReserva.fecha,
      hora_inicio: formReserva.hora_inicio,
      hora_fin: formReserva.hora_fin,
      fecha_hora_inicio: armarIsoLocal(
        formReserva.fecha,
        formReserva.hora_inicio,
      ),
      fecha_hora_fin: armarIsoLocal(formReserva.fecha, formReserva.hora_fin),
      estado: nuevoEstado,
    };

    try {
      setGuardando(true);
      const res = await actualizarReserva(getTokken(), reserva.id, payload);
      console.log("Respuesta PUT reserva:", res?.data);

      if (onActualizado) {
        await onActualizado();
      }

      toast.success("La reserva se editó exitosamente!");
      onHide();
    } catch (err) {
      console.error("Error al actualizar reserva:", err);
      if (err.response?.data) {
        console.error("Detalle backend:", err.response.data);
      }
      toast.error("Hubo un error al editar la reserva.");
    } finally {
      setGuardando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await enviarActualizacion(formReserva.estado);
  };

  const estadoActual = String(formReserva.estado || reserva?.estado || "")
    .toLowerCase()
    .trim();
  const estaCancelada =
    estadoActual === "cancelada" || estadoActual === "suspendida";

  const handleSuspender = async () => {
    setShowMyModal(false);
    await enviarActualizacion("cancelada");
  };

  const handleReactivar = async () => {
    await enviarActualizacion("programada");
  };

  const handleCerrarTodo = () => {
    setShowMyModal(false);
    onHide();
  };

  return (
    <>
      <MyModal
        mostrar={showMyModal}
        title="Cancelar reserva"
        bodyMessage="¿Seguro que desea cancelar esta reserva? Podrá volver a programarla o editarla más adelante."
        handleConfirm={handleSuspender}
        handleCancel={() => setShowMyModal(false)}
      />
      <Modal show={show} onHide={handleCerrarTodo} centered>
        <Modal.Header closeButton>
          <Modal.Title>Editar reserva</Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleSubmit}>
          <Modal.Body className="d-flex flex-column gap-3">
            {estaCancelada && (
              <div className="alert alert-warning py-2 px-3 mb-0 small">
                Esta reserva está <strong>cancelada</strong>. Podés ajustar el día y el horario y pulsar <strong>Reactivar reserva</strong> para volver a programarla.
              </div>
            )}
            <Form.Group controlId="actividad">
              <Form.Label>Actividad</Form.Label>
              <Form.Control
                type="text"
                name="actividad"
                value={formReserva.actividad}
                readOnly
                plaintext={false}
                className="bg-light"
              />
            </Form.Group>

            <Form.Group controlId="fechaReserva">
              <Form.Label>Día</Form.Label>
              <Form.Control
                type="date"
                name="fecha"
                value={formReserva.fecha}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <div className="d-flex gap-3">
              <Form.Group controlId="horaInicioReserva" className="w-50">
                <Form.Label>Hora inicio</Form.Label>
                <Form.Control
                  type="time"
                  name="hora_inicio"
                  value={formReserva.hora_inicio}
                  onChange={handleChange}
                  required
                />
              </Form.Group>

              <Form.Group controlId="horaFinReserva" className="w-50">
                <Form.Label>Hora fin</Form.Label>
                <Form.Control
                  type="time"
                  name="hora_fin"
                  value={formReserva.hora_fin}
                  onChange={handleChange}
                  required
                />
              </Form.Group>
            </div>
          </Modal.Body>

          <Modal.Footer className="d-flex justify-content-between">
            <div>
              {!estaCancelada && (
                <Button
                  variant="warning"
                  type="button"
                  disabled={guardando}
                  onClick={() => setShowMyModal(true)}
                >
                  Suspender reserva
                </Button>
              )}

              {estaCancelada && (
                <Button
                  variant="outline-primary"
                  type="button"
                  disabled={guardando}
                  onClick={handleReactivar}
                >
                  Reactivar reserva
                </Button>
              )}
            </div>

            <div className="d-flex gap-2">
              <Button
                variant="secondary"
                type="button"
                onClick={handleCerrarTodo}
                disabled={guardando}
              >
                Cerrar
              </Button>
              <Button variant="primary" type="submit" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
