import Offcanvas from "react-bootstrap/Offcanvas";
import Spinner from "react-bootstrap/Spinner";
import { BsSave2, BsGear } from "react-icons/bs";
import { useState, useEffect, useContext } from "react";
import { putEquipamientoApi } from "../../services/apiRoutes";
import { AuthContext } from "../../context/AuthContext";
import { toast } from "react-toastify";
import Form from "react-bootstrap/Form";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import "./detalleEspacioOC.css";
import SelectedBadge from "../badges/SelectedBadge";

function mapearEquipo(equipo) {
  if (!equipo) return null;

  return {
    nombre: equipo.nombre ?? "Sin nombre",
    subtitulo:
      equipo.subtitulo ??
      [equipo.categoria, equipo.tipo_movilidad].filter(Boolean).join(" · "),
    estado: equipo.estado ?? "Sin estado",
  };
}

export function EditaEquipoOffcanvas({
  show,
  onHide,
  equipo,
  espaciosApi = [],
  onActualizado,
}) {
  const data = mapearEquipo(equipo);
  const [showSpinner, setShowSpinner] = useState(false);
  const { getTokken } = useContext(AuthContext);

  const [formData, setFormData] = useState({
    id: "",
    nombre: "",
    categoria: "",
    tipo_movilidad: "",
    numero_identificacion: "",
    estado: "",
    espacio_habitual_id: "",
    espacio_actual_id: "",
  });

  useEffect(() => {
    if (equipo) {
      setFormData({
        id: equipo.id ?? equipo._id ?? "",
        nombre: equipo.nombre ?? "",
        categoria: equipo.categoria ?? "",
        tipo_movilidad: equipo.tipo_movilidad ?? "",
        numero_identificacion: equipo.numero_identificacion ?? "",
        estado: equipo.estado ?? "",
        espacio_habitual_id: equipo.espacio_habitual_id ?? "",
        espacio_actual_id: equipo.espacio_actual_id ?? "",
      });
    }
  }, [equipo]);

  const handleClose = () => {
    onHide?.();
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();

    const idEquipo = formData.id || equipo?.id || equipo?._id;
    if (!idEquipo) {
      toast.error("No se encontró el ID del equipo para actualizar");
      return;
    }

    setShowSpinner(true);

    try {
      const payload = {
        nombre: formData.nombre,
        categoria: formData.categoria,
        tipo_movilidad: formData.tipo_movilidad,
        numero_identificacion:
          formData.numero_identificacion?.trim() === ""
            ? null
            : String(formData.numero_identificacion).trim(),
        estado: formData.estado,
        espacio_habitual_id: formData.espacio_habitual_id,
        espacio_actual_id: formData.espacio_actual_id,
      };

      await putEquipamientoApi(idEquipo, getTokken(), payload);
      console.log("Elemento modificado correctamente");
      toast.success("Elemento modificado correctamente");
      await onActualizado?.();
      onHide?.();
    } catch (err) {
      console.log(err);
      toast.error("Error al modificar el elemento");
    } finally {
      setShowSpinner(false);
    }
  };

  return (
    <Offcanvas
      show={show && Boolean(data)}
      onHide={onHide}
      placement="end"
      className="espacio-offcanvas"
    >
      {data && (
        <>
          {/* Encabezado principal */}
          <Offcanvas.Header
            closeButton
            className="border-bottom align-items-start py-3 px-4"
          >
            <div>
              <span className="meta-label d-block mb-1">
                Modificar Equipo
              </span>
              <Offcanvas.Title className="fs-4 fw-bold mb-1">
                {data.nombre}
              </Offcanvas.Title>
              <div className="d-flex flex-column align-items-start gap-2 flex-wrap">
                <span className="text-muted small">
                  <BsGear
                    style={{
                      fontSize: "3em",
                      color: "#FFCD02",
                      flexShrink: 0,
                    }}
                  />
                  {data.subtitulo}
                </span>
                <SelectedBadge label={formData.estado || data.estado} />
              </div>
            </div>
          </Offcanvas.Header>

          <Offcanvas.Body className="p-4 d-flex flex-column gap-4">
            {/* Bloque 1: Información general */}
            <section>
              <div className="mb-3">
                <h3 className="fs-6 fw-semibold mb-0">Información general</h3>
                <small className="text-muted">Edita los datos del equipo..</small>
              </div>

              <Card className="border-0 bg-light">
                <Card.Body className="p-3">
                  <Form onSubmit={handleSubmitEdit}>
                    <Form.Group className="mb-3" controlId="formEquipoNombre">
                      <Form.Label>Nombre</Form.Label>
                      <Form.Control
                        type="text"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        placeholder="Ej: Simulador de manejo, Osciloscopio"
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoCategoria">
                      <Form.Label>Categoría</Form.Label>
                      <Form.Control
                        type="text"
                        name="categoria"
                        value={formData.categoria}
                        onChange={handleChange}
                        placeholder="Ej: Electrónica, Maquinaria, Médico"
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoMovilidad">
                      <Form.Label>Tipo de movilidad</Form.Label>
                      <Form.Control
                        type="text"
                        name="tipo_movilidad"
                        value={formData.tipo_movilidad}
                        onChange={handleChange}
                        placeholder="Ej: Fijo, Trasladable"
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoNroId">
                      <Form.Label>Nro. de Identificación</Form.Label>
                      <Form.Control
                        type="text"
                        name="numero_identificacion"
                        value={formData.numero_identificacion}
                        onChange={handleChange}
                        placeholder="Ej: EQ-001"
                      />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoEstado">
                      <Form.Label>Estado</Form.Label>
                      <Form.Select
                        name="estado"
                        value={formData.estado}
                        onChange={handleChange}
                      >
                        <option value="">Seleccione...</option>
                        <option value="disponible">Disponible</option>
                        <option value="mantenimiento">Mantenimiento</option>
                        <option value="fuera_de_servicio">Fuera de servicio</option>
                      </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoHabitual">
                      <Form.Label>Ubicación habitual</Form.Label>
                      <Form.Select
                        name="espacio_habitual_id"
                        value={formData.espacio_habitual_id}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Seleccione un espacio...</option>
                        {espaciosApi.map((espacio) => (
                          <option key={espacio.id} value={espacio.id}>
                            {espacio.nombre}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="formEquipoActual">
                      <Form.Label>Ubicación actual</Form.Label>
                      <Form.Select
                        name="espacio_actual_id"
                        value={formData.espacio_actual_id}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Seleccione un espacio...</option>
                        {espaciosApi.map((espacio) => (
                          <option key={espacio.id} value={espacio.id}>
                            {espacio.nombre}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>

                    <div className="d-flex justify-content-end gap-2">
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={handleClose}
                      >
                        Cancelar
                      </Button>

                      <Button
                        variant="primary"
                        type="submit"
                        disabled={showSpinner}
                      >
                        <BsSave2 className="me-1" />
                        Guardar
                        {showSpinner && <Spinner size="sm" className="ms-1" />}
                      </Button>
                    </div>
                  </Form>
                </Card.Body>
              </Card>
            </section>
          </Offcanvas.Body>
        </>
      )}
    </Offcanvas>
  );
}