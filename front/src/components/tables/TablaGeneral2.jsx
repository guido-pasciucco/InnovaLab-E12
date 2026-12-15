import Table from 'react-bootstrap/Table'
import { Link } from 'react-router-dom'
import { BsEye, BsTrash, BsPen } from 'react-icons/bs'
import { Button } from 'react-bootstrap'
import { useState, useContext } from 'react'
import MyModal from '../modals/MyModal'
import SelectedBadge from '../badges/SelectedBadge'
import { AuthContext } from '../../context/AuthContext'
import { deleteEspacioApi } from '../../services/apiRoutes'
import { toast } from 'react-toastify'

function TablaGeneral2({ items, refresh, handleEditar }) {
  const [showModal, setShowModal] = useState(false)
  const [idItem, setIdItem] = useState(null)
  const [showSpinner, setShowSpinner] = useState(false)

  const { getTokken } = useContext(AuthContext)

  const handleEliminar = async () => {
    try {
      setShowSpinner(true)
      await deleteEspacioApi(idItem, getTokken())
      toast.success('Registro eliminado con exito')
      setShowModal(false)
      refresh((prev) => !prev)
    } catch (err) {
      console.log('Error al eliminar el registro: ', err)
      toast.error('Error al eliminar el registro.')
    } finally {
      setShowSpinner(false)
    }
  }

  return (
    <>
      <Table responsive hover className="table shadow-sm">
        <thead>
          <tr>
            <th>Id</th>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Capacidad</th>
            <th>Ubicacion</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.id}</td>
              <td>{item.nombre}</td>
              <td>{item.tipo}</td>
              <td>{item.capacidad}</td>
              <td>{item.ubicacion}</td>
              <td className="text-center align-middle">
                <SelectedBadge label={item.estado} />
              </td>
              <td>
                <div className="d-flex flex-row gap-1 align-items-center">
                  <Link className="text-decoration-none" to={`${item.id}`}>
                    <Button variant="link" className="text-decoration-none">
                      <BsEye />
                      Ver
                    </Button>
                  </Link>
                  <Button
                    variant="link"
                    className="text-danger text-decoration-none"
                    onClick={() => {
                      setIdItem(item.id)
                      setShowModal(true)
                    }}
                  >
                    <BsTrash />
                    Eliminar
                  </Button>
                  <Button
                    variant="link"
                    className="text-decoration-none"
                    onClick={() => handleEditar(item)}
                  >
                    <BsPen />
                    Editar
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <MyModal
        mostrar={showModal}
        title="¿Eliminar este espacio?"
        bodyMessage="Esta acción no se puede deshacer. Las reservas futuras del espacio quedarán sin efecto."
        handleConfirm={handleEliminar}
        handleCancel={() => setShowModal(false)}
      />
    </>
  )
}

export default TablaGeneral2