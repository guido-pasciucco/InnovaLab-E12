
import { Card, Row, Col, Badge } from 'react-bootstrap'
import './RecursoCard.css'

export default function RecursoCard({ recurso }) {
  if (!recurso) return null

  const formatearTexto = (texto = '') =>
    texto.charAt(0).toUpperCase() + texto.slice(1)

  const formatearFecha = (fecha) => {
    if (!fecha) return '-'

    return new Date(fecha).toLocaleString('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
    })
  }

  const getEstadoVariant = (estado) => {
    switch (estado?.toLowerCase()) {
      case 'disponible':
        return 'success'
      case 'fuera_de_servicio':
        return 'danger'
      case 'mantenimiento':
        return 'warning'
      default:
        return 'secondary'
    }
  }

  return (
    <Card className="recurso-card h-100">
      <Card.Body>
        {/* Encabezado */}
        <div className="recurso-header d-flex justify-content-between align-items-start mb-3">
          <div>
            <small className="recurso-categoria">
              {recurso.categoria}
            </small>

            <Card.Title className="recurso-titulo mt-1">
              {recurso.nombre}
              <span className="recurso-acento"></span>
            </Card.Title>
          </div>

          <Badge bg={getEstadoVariant(recurso.estado)}>
            {formatearTexto(recurso.estado)}
          </Badge>
        </div>

        <hr className="recurso-divider recurso-divider-principal" />

        {/* Información general */}
        <h6 className="recurso-subtitulo mb-3">
          Información general
        </h6>

        <Row className="g-3">
          <Col xs={6}>
            <div className="recurso-caracteristica">
              <small className="recurso-label">
                Nro. de identificación
              </small>
              <p className="recurso-valor">
                {recurso.numero_identificacion}
              </p>
              <span className="recurso-acento"></span>
            </div>
          </Col>

          <Col xs={6}>
            <div className="recurso-caracteristica">
              <small className="recurso-label">Movilidad</small>
              <p className="recurso-valor">
                {formatearTexto(recurso.tipo_movilidad)}
              </p>
              <span className="recurso-acento"></span>
            </div>
          </Col>

          <Col xs={12}>
            <div className="recurso-caracteristica">
              <small className="recurso-label">ID del recurso</small>
              <p className="recurso-valor">#{recurso.id}</p>
              <span className="recurso-acento"></span>
            </div>
          </Col>
        </Row>

        <hr className="recurso-divider" />

        {/* Ubicación */}
        <h6 className="recurso-subtitulo mb-3">
          Ubicación habitual
        </h6>

        <div className="recurso-caracteristica">
          <p className="recurso-valor mb-1">
            {recurso.espacio_habitual?.nombre ?? 'Sin asignar'}
          </p>
          <small className="recurso-label">
            {recurso.espacio_habitual?.ubicacion ?? '-'}
          </small>
          <span className="recurso-acento"></span>
        </div>

        <div className="mt-3">
          <div className="recurso-caracteristica">
            <small className="recurso-label">
              Ubicación actual
            </small>

            <p className="recurso-valor mb-1">
              {recurso.espacio_actual?.nombre ?? 'Sin asignar'}
            </p>

            <small className="recurso-label">
              {recurso.espacio_actual?.ubicacion ?? '-'}
            </small>

            <span className="recurso-acento"></span>
          </div>
        </div>

        <hr className="recurso-divider" />

        {/* Registro */}
        <h6 className="recurso-subtitulo mb-3">
          Registro
        </h6>

        <Row>
          <Col xs={6}>
            <div className="recurso-caracteristica">
              <small className="recurso-label">Creado</small>
              <p className="recurso-fecha">
                {formatearFecha(recurso.created_at)}
              </p>
              <span className="recurso-acento"></span>
            </div>
          </Col>

          <Col xs={6}>
            <div className="recurso-caracteristica">
              <small className="recurso-label">Actualizado</small>
              <p className="recurso-fecha">
                {formatearFecha(recurso.updated_at)}
              </p>
              <span className="recurso-acento"></span>
            </div>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}
