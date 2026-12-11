
import {
  Table,
  Button,
  Spinner,
  Pagination,
  ButtonGroup,
} from 'react-bootstrap'

import { FaEdit, FaTrash, FaCheckCircle } from 'react-icons/fa'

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

  const obtenerEstado = (dato) => {
    return String(dato.estado ?? dato.estado_formateado ?? '')
      .toLowerCase()
      .trim()
  }

  const datosFiltrados = esTablaAlertas
    ? datos.filter((dato) => {
        const estado = obtenerEstado(dato)

        if (filtroEstado === 'activas') return estado === 'activa'
        if (filtroEstado === 'resueltas') return estado === 'resuelta'

        return true
      })
    : datos

  const totalPaginas = Math.ceil(datosFiltrados.length / registrosPorPagina)

  useEffect(() => {
    setPaginaActual(1)
  }, [filtroEstado])

  useEffect(() => {
    setPaginaActual((pagina) => Math.min(pagina, Math.max(1, totalPaginas)))
  }, [totalPaginas])

  const indiceInicial = (paginaActual - 1) * registrosPorPagina

  const datosPaginados = datosFiltrados.slice(
    indiceInicial,
    indiceInicial + registrosPorPagina,
  )

  if (showSpinner) {
    return (
      <div className="d-flex justify-content-center p-4">
        <Spinner animation="border" />
      </div>
    )
  }

  const columnas = datos.length > 0 ? Object.keys(datos[0]) : []

  const mostrarAcciones = Boolean(onEditar || onEliminar || onResolver)

  // Espacio reservado para la columna de acciones
  const ANCHO_ACCIONES = '110px'

  // Anchos de columnas
  const anchosColumnas = {
    id: '4%',
    mensaje: '17%',
    tipo: '7%',
    tipo_formateado: '9%',
    estado: '6%',
    estado_formateado: '8%',
    recurso_nombre: '10%',
    recurso_tipo: '6%',
    fecha: '7%',
    fecha_formateada: '8%',
    espacio: '10%',
    equipamiento: '10%',
    created_at: '8%',
    updated_at: '8%',
  }

  const columnasFecha = [
    'fecha',
    'fecha_creacion',
    'fecha_inicio',
    'created_at',
    'updated_at',
    'deleted_at',
  ]

  const formatearFecha = (valor) => {
    if (!valor) return valor

    const fecha = String(valor).match(
      /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/,
    )

    if (!fecha) return valor

    const [, anio, mes, dia, hora, minuto] = fecha

    return `${dia}/${mes}/${anio} ${hora}:${minuto}`
  }

  const handleResolver = async (dato) => {
    try {
      setResolviendoId(dato.id)
      await onResolver(dato)
    } finally {
      setResolviendoId(null)
    }
  }

  const estiloCelda = (columna) => ({
    width: anchosColumnas[columna] || 'auto',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    wordBreak: 'normal',
    verticalAlign: 'middle',
    textAlign: 'center',
    padding: '10px 6px',
  })

  return (
    <>
      {/* FILTROS DE ALERTAS */}
      {esTablaAlertas && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div className="d-flex flex-wrap gap-2">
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
          </div>

          <small className="text-muted">
            {datosFiltrados.length} registros encontrados
          </small>
        </div>
      )}

      {/* TABLA */}
      {datosFiltrados.length === 0 ? (
        <p className="text-muted text-center py-3">
          {esTablaAlertas && filtroEstado === 'activas'
            ? 'No hay alertas activas.'
            : esTablaAlertas && filtroEstado === 'resueltas'
              ? 'No hay alertas resueltas.'
              : 'No hay registros.'}
        </p>
      ) : (
        <Table
          hover
          className="table shadow-sm"
          style={{
            width: '100%',
            tableLayout: 'fixed',
            fontSize: '13px',
            marginBottom: 0,
          }}
        >
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna}
                  style={{
                    ...estiloCelda(columna),
                    fontWeight: 600,
                    backgroundColor: '#f8f9fa',
                  }}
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
                    width: ANCHO_ACCIONES,
                    minWidth: ANCHO_ACCIONES,
                    padding: '10px 4px',
                    backgroundColor: '#f8f9fa',
                    whiteSpace: 'nowrap',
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
                  <td key={columna} style={estiloCelda(columna)}>
                    {columna === 'estado' || columna === 'activo' ? (
                      <SelectedBadge label={dato[columna]} />
                    ) : typeof dato[columna] === 'object' &&
                      dato[columna] !== null ? (
                      Array.isArray(dato[columna]) ? (
                        dato[columna].join(' - ')
                      ) : (
                        Object.values(dato[columna]).join(' - ')
                      )
                    ) : columnasFecha.includes(columna) && dato[columna] ? (
                      formatearFecha(dato[columna])
                    ) : (
                      String(dato[columna] ?? '-')
                    )}
                  </td>
                ))}

                {/* ACCIONES */}
                {mostrarAcciones && (
                  <td
                    className="text-center"
                    style={{
                      width: ANCHO_ACCIONES,
                      minWidth: ANCHO_ACCIONES,
                      verticalAlign: 'middle',
                      padding: '8px 4px',
                    }}
                  >
                    <div className="d-flex justify-content-center align-items-center gap-1 flex-nowrap">
                      {onResolver && obtenerEstado(dato) !== 'resuelta' && (
                        <Button
                          variant="outline-success"
                          size="sm"
                          title="Marcar como resuelta"
                          disabled={resolviendoId === dato.id}
                          onClick={() => handleResolver(dato)}
                        >
                          {resolviendoId === dato.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <FaCheckCircle />
                          )}
                        </Button>
                      )}

                      {onEditar && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          title="Modificar"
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
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {/* PAGINACIÓN */}
      {totalPaginas > 1 && (
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
          <small className="text-muted">
            Mostrando {indiceInicial + 1}-
            {Math.min(
              indiceInicial + registrosPorPagina,
              datosFiltrados.length,
            )}{' '}
            de {datosFiltrados.length} registros
          </small>

          <Pagination className="mb-0">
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
