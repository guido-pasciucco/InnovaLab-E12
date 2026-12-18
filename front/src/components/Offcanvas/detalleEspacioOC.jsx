import Offcanvas from "react-bootstrap/Offcanvas";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import Card from "react-bootstrap/Card";
import ListGroup from "react-bootstrap/ListGroup";
import Button from "react-bootstrap/Button";
import { BsPencil, BsJournalText, BsBuilding } from "react-icons/bs";
import "./detalleEspacioOC.css";
import { EditaEspacioOffcanvas } from "./editaEspacioOC.jsx";
import SelectedBadge from "../badges/SelectedBadge.jsx";
import { useState } from "react";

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
    // actividadReciente: Array.isArray(espacio.actividadReciente)
    //   ? espacio.actividadReciente
    //   : [],
    // analisisNova:
    //   espacio.analisisNova ??
    //   "No detecté bloqueos críticos. El recurso puede continuar con su programación actual.",
  };
}

export function EspacioOffcanvas({
  show,
  onHide,
  espacio,
  onVerHistorial,
  onGestionarReservas,
  onActualizado,
}) {
  const [mostrarEditar, setMostrarEditar] = useState(false);
  const data = mapearEspacio(espacio);

  const handleCerrarDetalle = () => {
    setMostrarEditar(false);
    onHide();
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
            {/* Encabezado principal */}
            <Offcanvas.Header
              closeButton
              className="border-bottom align-items-start py-3 px-4"
            >
              <div>
                <span className="meta-label d-block mb-1">
                  Detalle del espacio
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
                  <SelectedBadge label={data.estado} />
                </div>
              </div>
            </Offcanvas.Header>

            <Offcanvas.Body className="p-4 d-flex flex-column gap-4">
              {/* Bloque 1: Información general */}
              <section>
                <div className="mb-3">
                  <h3 className="fs-6 fw-semibold mb-0">Información general</h3>
                  <small className="text-muted">Datos operativos actualizados</small>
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

              {/* Bloque 2: Actividad reciente */}
              {/* <section>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h3 className="fs-6 fw-semibold mb-0">Actividad reciente</h3>
                    <small className="text-muted">Últimos cambios registrados</small>
                  </div>
                  <Button
                    variant="link"
                    size="sm"
                    className="text-decoration-none p-0"
                    onClick={() => onVerHistorial?.(espacio)}
                  >
                    Ver historial
                  </Button>
                </div>

                <ListGroup variant="flush" className="border rounded">
                  {data.actividadReciente.map((act, index) => (
                    <ListGroup.Item key={act.id ?? index} className="py-2.5 px-3">
                      <div className="fw-medium small">{act.titulo}</div>
                      <div className="text-muted small">{act.detalle}</div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </section> */}

              {/* Bloque 3: Análisis de NOVA
              <section className="mt-auto">
                <Card className="d-flex flex-row border-info-subtle bg-info-subtle">
                  <img
                    src="/nova_grande.png"
                    alt="Nova"
                    style={{
                      width: "65px",
                      height: "65px",
                      objectFit: "contain",
                    }}
                  />
                  <Card.Body className="p-3">
                    <div className="fw-semibold small text-info-emphasis mb-1">
                      Análisis de NOVA
                    </div>
                    <p className="small text-body mb-0">{data.analisisNova}</p>
                  </Card.Body>
                </Card>
              </section> */}

              {/* Barra inferior: los 3 botones */}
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
                {/* <Button
                  variant="outline-secondary"
                  className="meta-value d-inline-flex align-items-center gap-1"
                  onClick={() => onGestionarReservas?.(espacio)}
                >
                  <BsJournalText />
                  <span>Gestionar reserva</span>
                </Button> */}
              </div>
            </Offcanvas.Body>
          </>
        )}
      </Offcanvas>

      <EditaEspacioOffcanvas
        show={mostrarEditar}
        onHide={() => setMostrarEditar(false)}
        espacio={espacio}
        onActualizado={onActualizado}
      />
    </>
  );
}