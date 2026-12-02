import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../../context/AuthContext'
import {
  getActividades,
  deleteActividades,
  putActividades,
} from '../../services/apiRoutes'
import TablaGeneral from '../../components/tables/TablaGeneral'
import { Container } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { PlusCircle } from 'react-bootstrap-icons'
import Helmet from '../../helmet/PageHelmet'
import AlertInfo from '../../components/alerts/AlertInfo'
import MyModal from '../../components/modals/MyModal'
import PostPutModal from '../../components/modals/PostPutModal'
import { toast } from 'react-toastify'
export default function ActividadesPage() {
  const [data, setData] = useState()
  const [idItem, setIdItem] = useState(null)
  const [refresh, setRefresh] = useState(false)
  const [showPutModal, setShowPutModal] = useState(false)
  const [itemPut, setItemPut] = useState(null)

  const { getTokken } = useContext(AuthContext)
  const token = getTokken()

  const [showSpinner, setShowSpinner] = useState(true)
  const [mostrarMyModal, setMostrarMyModal] = useState(false)

  const getDataApi = async () => {
    setShowSpinner(true)
    const res = await getActividades(token)
    console.log('res actividades: ', res)
    setData(res.data.data)
    setShowSpinner(false)
  }

  useEffect(() => {
    getDataApi()
  }, [refresh])

  const columnasForm = [
    {
      name: 'nombre',
      label: 'Nombre',
      type: 'text',
      required: true,
    },
    {
      name: 'cantidad_alumnos',
      label: 'Cantidad de alumnos',
      type: 'integer',
      required: true,
    },
    {
      name: 'tipo',
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'taller', label: 'Taller' },
        { value: 'curso', label: 'Curso' },
        { value: 'capacitacion', label: 'Capacitacion' },
        { value: 'workshop', label: 'Workshop' },
      ],
    },
    {
      name: 'estado',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'programada', label: 'Programada' },
        { value: 'cancelada', label: 'Cancelada' },
      ],
    },
    {
      name: 'fecha',
      label: 'Fecha',
      type: 'date',
      required: true,
    },
    {
      name: 'hora_inicio',
      label: 'Hora Inicio',
      type: 'time',
      required: true,
    },
    {
      name: 'hora_fin',
      label: 'Hora Fin',
      type: 'time',
      required: true,
    },
  ]

  const handleDelete = async (item) => {
    setMostrarMyModal(true)
    console.log(item)
    setIdItem(item.id)
  }

  const handleConfirmarDelete = async () => {
    try {
      await deleteActividades(getTokken(), idItem)
      setRefresh((prev) => !prev)
    } catch (err) {
      console.log(err)
    } finally {
      setMostrarMyModal(false)
    }
  }

  const handleEdit = async (item) => {
    console.log(item)
    setShowPutModal(true)
    setItemPut(item)
  }

  const handleSubmitEdit = async (item) => {
    console.log('handle submit edit: ' + JSON.stringify(item))
    console.log('boton edit modal id: ' + item.id)

    try {
      await putActividades(getTokken(), item.id, item)
      setRefresh((prev) => !prev)
      toast.success("Registro modificado exitosamente")
    } catch (err) {
      console.log('consola: ' + err)
      console.log(err.message)
      toast.error("Error al modificar el registro")
    }
  }
  return (
    <>
      <Helmet title="Actividades" description="Lista de actividades" />
      <AlertInfo
        title="Resumen de Actividades"
        description="En esta sección podés crear nuevas actividades y/o consultar un resumen de las actividades programadas, visualizar sus fechas, horarios, espacios asignados y estado, para realizar un seguimiento de la planificación."
      />
      <MyModal
        mostrar={mostrarMyModal}
        title="Eliminar actividad"
        bodyMessage={'Seguro que desea eliminar la actividad'}
        handleCancel={() => setMostrarMyModal(false)}
        handleConfirm={handleConfirmarDelete}
      />

      <PostPutModal
        show={showPutModal}
        onHide={() => setShowPutModal(false)}
        onSubmit={handleSubmitEdit}
        columnas={columnasForm}
        datosIniciales={itemPut}
      />

      <Container fluid className="px-3 px-md-4">
        <div className="d-flex flex-row justify-content-between align-items-center">
          <div className="d-flex flex-column justify-content-center">
            <h1 className="text-start h1 mb-4">Actividades</h1>
          </div>
          <div className="d-flex flex-row gap-2 ">
            <Link to="/dashboard/nueva-actividad" className="btn btn-primary">
              <PlusCircle className="mb-1 me-1" />
              Nueva actividad
            </Link>
          </div>
        </div>
        <div className="bg-light p-4 rounded-3 shadow-sm">
          <TablaGeneral
            datos={data}
            showSpinner={showSpinner}
            onEliminar={handleDelete}
            onEditar={handleEdit}
            registrosPorPagina={10}
          />
        </div>
      </Container>
    </>
  )
}
