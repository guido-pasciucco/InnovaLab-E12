import {
  Table,
  Button,
  Spinner,
  Pagination,
  ButtonGroup,
} from 'react-bootstrap'

import {
  FaEdit,
  FaTrash,
  FaCheckCircle,
} from 'react-icons/fa'

import SelectedBadge from '../badges/SelectedBadge'
import { useEffect, useState } from 'react'

function TablaGeneral({
  datos = [],
  showSpinner = false,
  onEditar = null,
  onEliminar = null,
  onResolver = null,
  registrosPorPagina = 10,
}) {
  const [resolviendoId, setResolviendoId] = useState(null)
  const [paginaActual, setPaginaActual] = useState(1)
  const [filtroEstado, setFiltroEstado] = useState('todas')

  const esTablaAlertas = Boolean(onResolver)
  const mostrarAcciones = Boolean(onEditar || onEliminar || onResolver)

  // Obtener estado normalizado
  const obtenerEstado = (dato) => {
    return String(dato.estado ?? dato.estado_formateado ?? '')
      .toLowerCase()
      .trim()
  }

  // Filtrar registros
  const datosFiltrados = esTablaAlertas
    ? datos.filter((dato) => {
      const estado = obtenerEstado(dato)

      if (filtroEstado === 'activas') return estado === 'activa'
      if (filtroEstado === 'resueltas') return estado === 'resuelta'

      return true
    })
    : datos

  // Paginación
  const totalPaginas = Math.ceil(
    datosFiltrados.length / registrosPorPagina
  )

  useEffect(() => {
    setPaginaActual(1)
  }, [filtroEstado])

  useEffect(() => {
    setPaginaActual((pagina) =>
      Math.min(pagina, Math.max(1, totalPaginas))
    )
  }, [totalPaginas])

  const indiceInicial = (paginaActual - 1) * registrosPorPagina

  const datosPaginados = datosFiltrados.slice(
    indiceInicial,
    indiceInicial + registrosPorPagina
  )

  // Obtener columnas dinámicas
  const columnas = datos.length > 0
    ? Object.keys(datos[0])
    : []

  // Columnas de fecha
  const columnasFecha = [
    'fecha',
    'fecha_creacion',
    'fecha_inicio',
    'created_at',
    'updated_at',
    'deleted_at',
  ]

  // Formatear fechas
  const formatearFecha = (valor) => {
    if (!valor) return valor

    const fecha = String(valor).match(
      /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/
    )

    if (!fecha) return valor

    const [, anio, mes, dia, hora, minuto] = fecha

    return `${dia}/${mes}/${anio} ${hora}:${minuto}`
  }

  // Renderizar valores
  const renderizarValor = (dato, columna) => {
    const valor = dato[columna]

    if (valor === null || valor === undefined || valor === '') {
      return '-'
    }

    if (columna === 'estado' || columna === 'activo') {
      return <SelectedBadge label={valor} />
    }

    if (columnasFecha.includes(columna)) {
      return formatearFecha(valor)
    }

    if (typeof valor === 'object') {
      return Array.isArray(valor)
        ? valor.join(' - ')
        : Object.values(valor).join(' - ')
    }

    return String(valor)
  }

  // Resolver alerta
  const handleResolver = async (dato) => {
    try {
      setResolviendoId(dato.id)
      await onResolver(dato)
    } finally {
      setResolviendoId(null)
    }
  }

  // Acciones
  const renderizarAcciones = (dato) => (
    <div className="d-flex justify-content-center align-items-center gap-1 flex-nowrap">
      {onResolver && obtenerEstado(dato) !== 'resuelta' && (
        <Button
          variant="outline-success"
          size="sm"
          title="Marcar como resuelta"
          disabled={resolviendoId === dato.id}
          onClick={() => handleResolver(dato)}
        >
          {resolviendoId === dato.id
            ? <Spinner size="sm" />
            : <FaCheckCircle />}
        </Button>
      )}

      {onEditar && (
        <Button
          variant="outline-primary"
          size="sm"
          title="Editar"
          onClick={() => onEditar(dato)}
        >
          <FaEdit />
        </Button>
      )}

      {onEliminar && (
        <Button
          variant="outline-danger"
          size="sm"
          title="Eliminar"
          onClick={() => onEliminar(dato)}
        >
          <FaTrash />
        </Button>
      )}
    </div>
  )

  const anchosColumnas = {
    id: '4%',
    nombre: '12%',
    mensaje: '15%',
    tipo: '7%',
    tipo_formateado: '9%',
    estado: '8%',
    estado_formateado: '10%',
    participantes_estimados: '7%',
    recurso_nombre: '10%',
    recurso_tipo: '8%',
    fecha: '9%',
    fecha_formateada: '10%',
    espacio: '10%',
    equipamiento: '10%',
    created_at: '11%',
    updated_at: '11%',
  }

  // Estilos de celdas de datos (cuerpo)
  const estiloCelda = (columna) => ({
    width: anchosColumnas[columna] || 'auto',
    minWidth:
      columna === 'participantes_estimados'
        ? '70px'
        : columnasFecha.includes(columna)
          ? '120px'
          : '70px',
    maxWidth: columna === 'participantes_estimados' ? '90px' : undefined,
    whiteSpace: 'normal',
    overflowWrap: 'break-word',
    wordBreak: 'normal',
    verticalAlign: 'middle',
    textAlign: 'center',
    padding: '10px 6px',
  })

  // Estilos de encabezados (una sola línea sin invadir columnas vecinas)
  const estiloEncabezado = (columna) => ({
    width: anchosColumnas[columna] || 'auto',
    minWidth:
      columna === 'participantes_estimados'
        ? '175px'
        : columnasFecha.includes(columna)
          ? '125px'
          : '85px',
    whiteSpace: 'nowrap',
    overflowWrap: 'normal',
    wordBreak: 'normal',
    verticalAlign: 'middle',
    textAlign: 'center',
    padding: '10px 8px',
    fontWeight: 600,
    backgroundColor: '#f8f9fa',
  })

  // Cargando
  if (showSpinner) {
    return (
      <div className="d-flex justify-content-center p-4">
        <Spinner animation="border" />
      </div>
    )
  }

  return (
    <>
      {/* FILTROS */}
      {esTablaAlertas && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <ButtonGroup size="sm">
            <Button
              variant={filtroEstado === 'todas' ? 'primary' : 'outline-secondary'}
              onClick={() => setFiltroEstado('todas')}
            >
              Todas
            </Button>

            <Button
              variant={filtroEstado === 'activas' ? 'primary' : 'outline-secondary'}
              onClick={() => setFiltroEstado('activas')}
            >
              Activas
            </Button>

            <Button
              variant={filtroEstado === 'resueltas' ? 'primary' : 'outline-secondary'}
              onClick={() => setFiltroEstado('resueltas')}
            >
              Resueltas
            </Button>
          </ButtonGroup>

          <small className="text-muted">
            {datosFiltrados.length} registros encontrados
          </small>
        </div>
      )}

      {/* CONTENIDO */}
      {datosFiltrados.length === 0 ? (
        <p className="text-muted text-center py-3">
          No hay registros para mostrar.
        </p>
      ) : (
        <>
          {/* ================================== */}
          {/* ESCRITORIO: TABLA */}
          {/* ================================== */}

          <div className="d-none d-lg-block">
            <div className="table-responsive w-100">
              <Table
                hover
                className="table shadow-sm mb-0"
                style={{
                  width: '100%',
                  tableLayout: 'auto',
                  fontSize: '13px',
                }}
              >
                <thead>
                  <tr>
                    {columnas.map((columna) => (
                      <th
                        key={columna}
                        style={estiloEncabezado(columna)}
                      >
                        {columna === 'created_at'
                          ? 'creado_el'
                          : columna === 'updated_at'
                            ? 'actualizado_el'
                            : columna}
                      </th>
                    ))}

                    {mostrarAcciones && (
                      <th
                        className="text-center"
                        style={{
                          width: '1%',
                          minWidth: '88px',
                          whiteSpace: 'nowrap',
                          verticalAlign: 'middle',
                          padding: '10px 6px',
                          fontWeight: 600,
                          backgroundColor: '#f8f9fa',
                        }}
                      >
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {datosPaginados.map((dato, index) => (
                    <tr key={dato.id ?? index}>
                      {columnas.map((columna) => (
                        <td
                          key={columna}
                          style={estiloCelda(columna)}
                        >
                          {renderizarValor(dato, columna)}
                        </td>
                      ))}

                      {mostrarAcciones && (
                        <td
                          className="text-center"
                          style={{
                            width: '1%',
                            minWidth: '88px',
                            verticalAlign: 'middle',
                            padding: '10px 4px',
                          }}
                        >
                          {renderizarAcciones(dato)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>

          {/* ================================== */}
          {/* CELULAR Y TABLET: TARJETAS */}
          {/* ================================== */}

          <div className="d-lg-none">
            <div className="d-flex flex-column gap-3">
              {datosPaginados.map((dato, index) => (
                <div
                  key={dato.id ?? index}
                  className="card shadow-sm"
                >
                  <div className="card-body p-3">
                    {columnas.map((columna) => (
                      <div
                        key={columna}
                        className="d-flex justify-content-between align-items-start gap-3 py-2 border-bottom"
                      >
                        <strong className="text-muted text-capitalize flex-shrink-0">
                          {columna
                            .replaceAll('_', ' ')
                            .replaceAll('-', ' ')}
                        </strong>

                        <span className="text-end text-break">
                          {renderizarValor(dato, columna)}
                        </span>
                      </div>
                    ))}

                    {mostrarAcciones && (
                      <div className="d-flex justify-content-end mt-3">
                        {renderizarAcciones(dato)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* PAGINACIÓN */}
      {totalPaginas > 1 && (
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
          <small className="text-muted">
            Mostrando {indiceInicial + 1}-
            {Math.min(
              indiceInicial + registrosPorPagina,
              datosFiltrados.length
            )}{' '}
            de {datosFiltrados.length} registros
          </small>

          <Pagination className="mb-0 flex-wrap">
            <Pagination.Prev
              disabled={paginaActual === 1}
              onClick={() => setPaginaActual((prev) => prev - 1)}
            />

            {Array.from({ length: totalPaginas }, (_, index) => (
              <Pagination.Item
                key={index + 1}
                active={paginaActual === index + 1}
                onClick={() => setPaginaActual(index + 1)}
              >
                {index + 1}
              </Pagination.Item>
            ))}

            <Pagination.Next
              disabled={paginaActual === totalPaginas}
              onClick={() => setPaginaActual((prev) => prev + 1)}
            />
          </Pagination>
        </div>
      )}
    </>
  )
}

export default TablaGeneral