import { Container } from 'react-bootstrap'
import { useState, useEffect, useContext } from 'react'
import { getAlertas, resolverAlerta } from '../../services/apiRoutes'
import { AuthContext } from '../../context/AuthContext'
import { BsInbox } from 'react-icons/bs'
import { toast } from 'react-toastify'
import TablaGeneral from '../../components/tables/TablaGeneral'
import PageHelmet from '../../helmet/PageHelmet'
import AlertInfo from '../../components/alerts/AlertInfo'

function EmptyState({ message, description }) {
  return (
    <div className="border rounded bg-light text-center py-4 px-3 mt-3">
      <BsInbox size={32} className="text-secondary mb-3" />

      <h6 className="fw-semibold mb-2">{message}</h6>

      <p className="text-muted small mb-0">{description}</p>
    </div>
  )
}

export default function AlertasPage() {
  const [data, setData] = useState([])
  const [showSpinner, setShowSpinner] = useState(true)

  const { getTokken } = useContext(AuthContext)

  const getDataApi = async () => {
    try {
      setShowSpinner(true)
      const res = await getAlertas(getTokken())
      const lista = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setData(lista)
      console.log('Data alertas: ' + JSON.stringify(res.data))
      
    } catch (error) {
      console.error('Error al cargar las alertas:', error)
      setData([])
    } finally {
      setShowSpinner(false)
    }
  }

  useEffect(() => {
    getDataApi()
  }, [])

  const handleResolver = async (alerta) => {
    try {
      await resolverAlerta(alerta.id, getTokken())

      toast.success('Alerta marcada como resuelta')
      getDataApi()
    } catch (error) {
      console.error('Error al resolver la alerta:', error)
      toast.error('No se pudo resolver la alerta')
    }
  }

  return (
    <>
      <PageHelmet
        title="Alertas"
        description="Alertas del centro de simulación"
      />

      <AlertInfo
        title="Alertas Activas"
        description="En esta sección podés consultar las alertas activas relacionadas con los espacios y el equipamiento, identificar inconvenientes y realizar un seguimiento de las situaciones que requieren atención."
      />

      <Container fluid className="px-3 px-md-4">

        <div className="d-flex flex-column justify-content-center">
          <h1 className="text-start h1 mb-4">Alertas</h1>
        </div>

        <div className="bg-light p-4 rounded-3 shadow-sm">

          {showSpinner ? (
            <TablaGeneral
              datos={data}
              showSpinner={showSpinner}
              onResolver={handleResolver}
              registrosPorPagina={3}
            />
          ) : data.length > 0 ? (
            <TablaGeneral
              datos={data}
              showSpinner={showSpinner}
              onResolver={handleResolver}
              registrosPorPagina={3}
            />
          ) : (
            <EmptyState
              message="No se registran alertas activas en este momento."
              description="Los espacios y equipos no presentan alertas pendientes."
            />
          )}
        </div>

      </Container>
    </>
  )
}
