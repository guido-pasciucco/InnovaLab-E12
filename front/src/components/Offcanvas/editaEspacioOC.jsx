import Offcanvas from "react-bootstrap/Offcanvas";
import Spinner from "react-bootstrap/Spinner";
import { BsSave2 } from "react-icons/bs";
import { useState, useEffect, useContext } from "react";
import { putEspacioApi } from "../../services/apiRoutes";
import { AuthContext } from "../../context/AuthContext";
import { toast } from "react-toastify";
import Form from "react-bootstrap/Form";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import { BsBuilding } from "react-icons/bs";
import "./detalleEspacioOC.css";
import SelectedBadge from "../badges/SelectedBadge";

function mapearEspacio(espacio) {
    if (!espacio) return null;

    return {
        nombre: espacio.nombre ?? "Sin nombre",
        subtitulo:
            espacio.subtitulo ??
            [espacio.tipo, espacio.ubicacion].filter(Boolean).join(" · "),
        estado: espacio.estado ?? "Sin estado",
        informacionGeneral: [
            { label: "Tipo de espacio", valor: espacio.tipo ?? "—" },
            { label: "Ubicación", valor: espacio.ubicacion ?? "—" },
            {
                label: "Capacidad",
                valor: espacio.capacidad != null ? `${espacio.capacidad} personas` : "—",
            },
            {
                label: "Equipos asignados",
                valor:
                    espacio.equiposAsignados != null
                        ? `${espacio.equiposAsignados} equipos`
                        : "—",
            },
            { label: "Próxima reserva", valor: espacio.proximaReserva ?? "—" },
            { label: "Responsable", valor: espacio.responsable ?? "—" },
        ],
        actividadReciente: Array.isArray(espacio.actividadReciente)
            ? espacio.actividadReciente
            : [],
        analisisNova:
            espacio.analisisNova ??
            "No detecté bloqueos críticos. El recurso puede continuar con su programación actual.",
    };
}

export function EditaEspacioOffcanvas({
    show,
    onHide,
    espacio,
    onActualizado,
}) {
    const data = mapearEspacio(espacio);
    const [showSpinner, setShowSpinner] = useState(false);
    const { getTokken } = useContext(AuthContext)
    const [formData, setFormData] = useState({
        id: "",
        nombre: "",
        descripcion: "",
        tipo: "",
        capacidad: "",
        estado: "",
        ubicacion: "",
    });

    useEffect(() => {
        if (espacio) {
            setFormData({
                id: espacio.id ?? espacio._id ?? "",
                nombre: espacio.nombre ?? "",
                descripcion: espacio.descripcion ?? "",
                tipo: espacio.tipo ?? "",
                capacidad: espacio.capacidad ?? "",
                estado: espacio.estado ?? "",
                ubicacion: espacio.ubicacion ?? "",
            });
        }
    }, [espacio]);



    const handleClose = () => {
        onHide?.();
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        })
    };

    const handleSubmitEdit = async (e) => {
        e.preventDefault()

        const idEspacio = formData.id || espacio?.id || espacio?._id;
        if (!idEspacio) {
            toast.error("No se encontró el ID del espacio para actualizar");
            return;
        }

        setShowSpinner(true);

        try {
            const payload = {
                ...formData,
                capacidad:
                    formData.capacidad === "" ? null : Number(formData.capacidad),
            };
            await putEspacioApi(idEspacio, getTokken(), payload)
            console.log('Elemento modificado correctamente')
            toast.success('Elemento modicado correctamente')
            await onActualizado?.();
            onHide?.();
        } catch (err) {
            console.log(err)
            toast.error('error al modificar el elemento')
        } finally {
            setShowSpinner(false)
        }
    };
    console.log("Espacio: ", espacio);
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
                                Modificar Espacio
                            </span>
                            <Offcanvas.Title className="fs-4 fw-bold mb-1">
                                {data.nombre}
                            </Offcanvas.Title>
                            <div className="d-flex flex-column align-items-start gap-2 flex-wrap">
                                <span className="text-muted small">
                                    <BsBuilding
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
                                <small className="text-muted">Edita los datos del espacio..</small>
                            </div>

                            <Card className="border-0 bg-light">
                                <Card.Body className="p-3">
                                    {/* <Row className="g-3">
                    {data.informacionGeneral.map((item) => (
                      <Col xs={12} sm={6} key={item.label}>
                        <div className="meta-label">{item.label}</div>
                        <div className="meta-value">{item.valor}</div>
                      </Col>
                    ))}
                  </Row> */}
                                    <Form onSubmit={handleSubmitEdit}>
                                        <Form.Group className="mb-3" controlId="formNombre">
                                            <Form.Label>Nombre</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="nombre"
                                                value={formData.nombre}
                                                onChange={handleChange}
                                                placeholder="Ej: Laboratorio De Simulacion A "
                                                required
                                            />
                                        </Form.Group>

                                        <Form.Group className="mb-3" controlId="formTipo">
                                            <Form.Label>Tipo</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="tipo"
                                                value={formData.tipo}
                                                onChange={handleChange}
                                                required
                                                placeholder="Ej: Laboratorio, Aula, Taller"
                                            />
                                        </Form.Group>
                                        <Form.Group className="mb-3" controlId="formUbicacion">
                                            <Form.Label>Ubicación</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="ubicacion"
                                                value={formData.ubicacion}
                                                onChange={handleChange}
                                                required
                                                placeholder="Ej: Piso 01 - ala sur, Planta baja, "
                                            />
                                        </Form.Group>
                                        <Form.Group className="mb-3" controlId="formCapacidad">
                                            <Form.Label>Capacidad</Form.Label>
                                            <Form.Control
                                                type="number"
                                                name="capacidad"
                                                value={formData.capacidad}
                                                onChange={handleChange}
                                                placeholder="Cantidad maxima de asistentes"
                                            />
                                        </Form.Group>

                                        <Form.Group className="mb-3" controlId="formEstado">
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

                                        <div className="d-flex justify-content-end gap-2">
                                            <Button variant="secondary" type="button" onClick={handleClose}>
                                                Cancelar
                                            </Button>

                                            <Button
                                                variant="primary"
                                                type="submit"
                                            >
                                                <BsSave2 className="me-1" />
                                                Guardar
                                                {showSpinner && <Spinner size={'sm'} />}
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