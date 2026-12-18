import { useState } from "react";
import Offcanvas from "react-bootstrap/Offcanvas";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import { BsPencil, BsCpu, BsTools } from "react-icons/bs";
import SelectedBadge from "../badges/SelectedBadge.jsx";
import { EditaEquipoOffcanvas } from "./editaEquipoOC.jsx";
import "./detalleEspacioOC.css";

function obtenerNombreEspacio(espaciosApi, espacioId) {
    if (!espacioId && espacioId !== 0) return "—";
    const encontrado = espaciosApi?.find(
        (esp) => String(esp.id) === String(espacioId)
    );
    return encontrado?.nombre ?? `Espacio #${espacioId}`;
}

function mapearEquipo(equipo, espaciosApi) {
    if (!equipo) return null;

    return {
        nombre: equipo.nombre ?? "Sin nombre",
        subtitulo:
            [equipo.categoria, equipo.tipo_movilidad].filter(Boolean).join(" · ") ||
            "Sin categoría",
        estado: equipo.estado ?? "Sin estado",
        informacionGeneral: [
            { label: "Categoría", valor: equipo.categoria ?? "—" },
            { label: "Tipo de movilidad", valor: equipo.tipo_movilidad ?? "—" },
            {
                label: "Nro. de identificación",
                valor: equipo.numero_identificacion || "—",
            },
            {
                label: "Ubicación habitual",
                valor: obtenerNombreEspacio(espaciosApi, equipo.espacio_habitual_id),
            },
            {
                label: "Ubicación actual",
                valor: obtenerNombreEspacio(espaciosApi, equipo.espacio_actual_id),
            },
        ],
    };
}

export function DetalleEquipoOffcanvas({
    show,
    onHide,
    equipo,
    espaciosApi = [],
    onActualizado,
}) {
    const [mostrarEditar, setMostrarEditar] = useState(false);
    const data = mapearEquipo(equipo, espaciosApi);

    const handleCerrarDetalle = () => {
        setMostrarEditar(false);
        onHide?.();
    };

    return (
        <>
            <Offcanvas
                show={show && Boolean(data)}
                onHide={handleCerrarDetalle}
                placement="end"
                className="espacio-offcanvas"
            >
                {data && (
                    <>
                        <Offcanvas.Header
                            closeButton
                            className="border-bottom align-items-start py-3 px-4"
                        >
                            <div>
                                <span className="text-muted small d-block mb-1">
                                    Detalle del equipo
                                </span>
                                <Offcanvas.Title className="fs-4 fw-bold mb-1">
                                    {data.nombre}
                                </Offcanvas.Title>
                                <div className="d-flex flex-column align-items-start gap-2">
                                    <span className="text-muted small d-inline-flex align-items-center gap-2">
                                        <BsTools style={{
                                            fontSize: "3em",
                                            color: "#FFCD02",
                                            flexShrink: 0,
                                        }} />
                                        {data.subtitulo}
                                    </span>
                                    <SelectedBadge label={data.estado} />
                                </div>
                            </div>
                        </Offcanvas.Header>

                        <Offcanvas.Body className="p-4 d-flex flex-column gap-4">
                            <section>
                                <div className="mb-3">
                                    <h3 className="fs-6 fw-semibold mb-0">Información general</h3>
                                    <small className="text-muted">Datos técnicos y ubicación</small>
                                </div>

                                <Card className="border-0 bg-light">
                                    <Card.Body className="p-3">
                                        <Row className="g-3">
                                            {data.informacionGeneral.map((item) => (
                                                <Col xs={12} sm={6} key={item.label}>
                                                    <div className="meta-label">{item.label}</div>
                                                    <div className="meta-value">{item.valor}</div>
                                                </Col>
                                            ))}
                                        </Row>
                                    </Card.Body>
                                </Card>
                            </section>

                            <div className="mt-auto pt-3 pb-5 pe-5 d-flex justify-content-end align-items-center gap-2 flex-wrap">
                                <Button
                                    type="button"
                                    variant="outline-secondary"
                                    className="meta-value d-inline-flex align-items-center gap-1"
                                    onClick={handleCerrarDetalle}
                                >
                                    Cerrar
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline-secondary"
                                    className="meta-value d-inline-flex align-items-center gap-1"
                                    onClick={() => setMostrarEditar(true)}
                                >
                                    <BsPencil />
                                    <span>Editar información</span>
                                </Button>
                            </div>
                        </Offcanvas.Body>
                    </>
                )}
            </Offcanvas>

            <EditaEquipoOffcanvas
                show={mostrarEditar}
                onHide={() => setMostrarEditar(false)}
                equipo={equipo}
                espaciosApi={espaciosApi}
                onActualizado={onActualizado}
            />
        </>
    );
}