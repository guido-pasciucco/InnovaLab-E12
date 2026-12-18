import { getDashboardApi } from '../../services/apiRoutes'
import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../../context/AuthContext'

import {
  Row,
  Col,
  Card,
  ProgressBar,
  Container,
  Spinner,
} from 'react-bootstrap'

import {
  BsBuilding,
  BsCheckCircle,
  BsWrench,
  BsCalendarCheck,
  BsCalendarWeek,
  BsExclamationTriangle,
  BsExclamationCircle,
  BsTools,
  BsInbox,
} from 'react-icons/bs'

import TablaGeneral from '../../components/tables/TablaGeneral'
import PageHelmet from '../../helmet/PageHelmet'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

// Íconos para cada KPI
const iconosKpi = {
  total_espacios: BsBuilding,
  espacios_operativos: BsCheckCircle,
  espacios_mantenimiento: BsWrench,
  reservas_hoy: BsCalendarCheck,
  reservas_semana: BsCalendarWeek,
  alertas_activas: BsExclamationTriangle,
  conflictos_pendientes: BsExclamationCircle,
  equipos_fuera_de_servicio: BsTools,
}

// Rutas de navegación para cada KPI
const rutasKpi = {
  total_espacios: '/dashboard/espacios',
  espacios_operativos: '/dashboard/espacios',
  espacios_mantenimiento: '/dashboard/espacios',
  reservas_hoy: '/dashboard/calendario',
  reservas_semana: '/dashboard/calendario',
  alertas_activas: '/dashboard/alertas',
  conflictos_pendientes: '/dashboard/calendario',
  equipos_fuera_de_servicio: '/dashboard/equipamiento',
}

// Componente para mostrar listados vacíos
function EmptyState({ message, description }) {
  return (
    <div className="border rounded bg-light text-center py-4 px-3 mt-3">
      <BsInbox size={32} className="text-secondary mb-3" />

      <h6 className="fw-semibold mb-2">{message}</h6>

      <p className="text-muted small mb-0">{description}</p>
    </div>
  )
}

function GraficoEquiposMasDemandados({ equipos }) {
  const maxReservas = Math.max(
    ...equipos.map((equipo) =>
      Number(equipo.total_reservas ?? equipo.reservas_conteo ?? 0),
    ),
    1,
  )

  return (
    <Card className="h-100 shadow-sm dashboard-card">
      <Card.Body>
        <h5>Equipamiento más demandado</h5>

        <p className="text-muted small">Cantidad de reservas por equipo.</p>

        {equipos.length > 0 ? (
          <div className="mt-4">
            {equipos.map((equipo) => {
              const reservas = Number(
                equipo.total_reservas ?? equipo.reservas_conteo ?? 0,
              )

              const porcentaje = (reservas / maxReservas) * 100

              return (
                <div key={equipo.id} className="mb-4">
                  <div className="d-flex justify-content-between gap-2 mb-2">
                    <span
                      className="fw-semibold text-capitalize"
                      style={{ fontSize: '13px' }}
                    >
                      {equipo.nombre}
                    </span>

                    <strong className="text-nowrap">{reservas}</strong>
                  </div>

                  <ProgressBar
                    now={porcentaje}
                    className="progress-innovalab"
                  />

                  <small className="text-muted text-capitalize">
                    {equipo.categoria} · {equipo.estado}
                  </small>
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState
            message="No hay equipos demandados."
            description="Los equipos con reservas aparecerán en este gráfico."
          />
        )}
      </Card.Body>
    </Card>
  )
}

export default function DashboardPrincipalPage() {
  const [dataApi, setDataApi] = useState(null)
  const { getTokken } = useContext(AuthContext)
  const [showSpinner, setShowSpinner] = useState(true)

  const navigate = useNavigate()

  const getData = async () => {
    try {
      console.log('Ejecutando getData con token', getTokken())

      const res = await getDashboardApi(getTokken())
      console.log(res)

      console.log('data en dashboard cargada: ', res.data)
      setDataApi(res.data)
    } catch (error) {
      console.error('Error al cargar dashboard:', error)
    } finally {
      setShowSpinner(false)
    }
  }

  useEffect(() => {
    getData()
  }, [])

  const cargando = showSpinner

  return (
    <>
      <PageHelmet
        title="Dashboard"
        description="Página de dashboard con métricas principales"
      />

      <Container fluid className="px-3">
        {/* KPI */}
        <Row className="g-3">
          <Col xs={12}>
            <Card className="h-100 shadow-sm">
              <Card.Body>
                <h4>KPIs</h4>

                <Row className="g-3">
                  {cargando ? (
                    <Col xs={12} className="text-center">
                      <Spinner />
                    </Col>
                  ) : (
                    Object.entries(dataApi?.kpis ?? {}).map(
                      ([clave, valor]) => {
                        const Icono = iconosKpi[clave] || BsBuilding
                        const ruta = rutasKpi[clave]

                        return (
                          <Col key={clave} xs={12} md={6} lg={3}>
                            <Card
                              className="h-100 shadow-sm dashboard-card"
                              role="button"
                              tabIndex={0}
                              onClick={() => ruta && navigate(ruta)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && ruta) {
                                  navigate(ruta)
                                }
                              }}
                              style={{
                                cursor: ruta ? 'pointer' : 'default',
                              }}
                            >
                              <Card.Body>
                                <div className="d-flex justify-content-between align-items-center gap-2">
                                  <Card.Title className="text-capitalize mb-0">
                                    {clave.replaceAll('_', ' ')}
                                  </Card.Title>

                                  <Icono
                                    size={28}
                                    className="dashboard-kpi-icon"
                                  />
                                </div>

                                <Card.Text className="fs-3 fw-bold mt-3 mb-0">
                                  {valor}
                                </Card.Text>
                              </Card.Body>
                            </Card>
                          </Col>
                        )
                      },
                    )
                  )}
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* EQUIPAMIENTO MÁS DEMANDADO */}
        <Row className="mt-4 g-3"></Row>

        {/* Recursos y ocupación */}
        <Row className="mt-4 g-3">
          <Col xs={12} lg={4}>
            {cargando ? (
              <Card className="shadow-sm">
                <Card.Body className="text-center">
                  <h5>Equipamiento mas demandado</h5>
                  <div className="text-center mt-3">
                    <Spinner />
                  </div>
                </Card.Body>
              </Card>
            ) : (
              <GraficoEquiposMasDemandados
                equipos={dataApi?.equipos_mas_demandados ?? []}
              />
            )}
          </Col>

          <Col xs={12} lg={4}>
            <Card className="h-100 shadow-sm dashboard-card">
              <Card.Body>
                <h5>Recursos con mayor demanda</h5>

                {cargando ? (
                  <div className="text-center mt-3">
                    <Spinner />
                  </div>
                ) : (dataApi?.recursos_mayor_demanda ?? []).length > 0 ? (
                  <Row className="g-3 mt-1">
                    {dataApi.recursos_mayor_demanda.map((recurso) => (
                      <Col key={recurso.id} xs={12} sm={6}>
                        <div className="border rounded p-3 h-100 dashboard-item">
                          <div className="fw-semibold">{recurso.nombre}</div>

                          <div className="fs-4 fw-bold text-dark">
                            {recurso.total_reservas}
                          </div>

                          <small className="text-muted">
                            {recurso.total_reservas === 1
                              ? 'reserva'
                              : 'reservas'}
                          </small>
                        </div>
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <EmptyState
                    message="No hay recursos con demanda registrada."
                    description="Los recursos con reservas aparecerán en este listado."
                  />
                )}
              </Card.Body>
            </Card>
          </Col>

          <Col xs={12} lg={4}>
            <Card className="h-100 shadow-sm dashboard-card">
              <Card.Body>
                <h5>Ocupación por espacio</h5>

                {cargando ? (
                  <div className="text-center mt-3">
                    <Spinner />
                  </div>
                ) : (dataApi?.ocupacion_por_espacio ?? []).length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={dataApi.ocupacion_por_espacio}
                        dataKey="porcentaje"
                        nameKey="nombre"
                        cx="50%"
                        cy="45%"
                        outerRadius={100}
                        innerRadius={55}
                        paddingAngle={3}
                        label={({ porcentaje }) => `${porcentaje}%`}
                      >
                        {dataApi.ocupacion_por_espacio.map((espacio, index) => (
                          <Cell
                            key={espacio.id ?? espacio.nombre ?? `cell-${index}`}
                            fill={
                              [
                                '#1D3343',
                                '#FFC107',
                                '#547C91',
                                '#82A6B5',
                                '#AABBC5',
                                '#D5DEE3',
                              ][index % 6]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) => [`${value}%`, 'Ocupación']}
                      />

                      <Legend verticalAlign="bottom" height={45} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState
                    message="No hay datos de ocupación disponibles."
                    description="La ocupación de los espacios aparecerá cuando haya información registrada."
                  />
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Alertas recientes */}
        <Row className="mt-4 g-3">
          <Col xs={12}>
            <Card className="shadow-sm dashboard-card">
              <Card.Body>
                <h5>Alertas recientes</h5>

                {cargando ? (
                  <div className="text-center mt-3">
                    <Spinner />
                  </div>
                ) : (dataApi?.alertas_recientes ?? []).length > 0 ? (
                  <TablaGeneral
                    datos={dataApi.alertas_recientes}
                    showSpinner={false}
                    registrosPorPagina={3}
                  />
                ) : (
                  <EmptyState
                    message="No se registran alertas activas en este momento."
                    description="Los espacios y equipos no presentan alertas pendientes."
                  />
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Actividades de hoy */}
        <Row className="mt-4 g-3">
          <Col xs={12}>
            <Card className="shadow-sm dashboard-card">
              <Card.Body>
                <h5>Actividades de hoy</h5>

                {cargando ? (
                  <div className="text-center mt-3">
                    <Spinner />
                  </div>
                ) : (dataApi?.actividades_hoy ?? []).length > 0 ? (
                  <TablaGeneral
                    datos={dataApi.actividades_hoy}
                    showSpinner={false}
                    registrosPorPagina={2}
                  />
                ) : (
                  <EmptyState
                    message="No hay actividades programadas para hoy."
                    description="Las actividades que se programen para hoy aparecerán en este listado."
                  />
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  )
}
