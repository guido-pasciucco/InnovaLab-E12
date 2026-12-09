
import { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import {
  getUsuarios,
  postUsuarios,
  editUsuario,
} from '../../services/apiRoutes'

import TablaGeneral from '../../components/tables/TablaGeneral'
import PostPutModal from '../../components/modals/PostPutModal'
import GenericAlertModal from '../../components/modals/GenericAlertModal'
import DeleteConfirmModal from '../../components/modals/DeleteConfirmModal'

import { PlusCircle } from 'react-bootstrap-icons'
import {
  BsPeople,
  BsShieldCheck,
  BsPersonBadge,
} from 'react-icons/bs'

import { Row, Col, Card } from 'react-bootstrap'

import PageHelmet from '../../helmet/PageHelmet'
import AlertInfo from '../../components/alerts/AlertInfo'

export default function UsuariosYRolesPage() {
  const [data, setData] = useState([])
  const [modalData, setModalData] = useState({})

  const { getTokken } = useContext(AuthContext)

  const [showSpinner, setShowSpinner] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const [showDeleteConfirmModal, setShowDeleteConfirmModal] =
    useState(false)

  const [dataEliminar, setDataEliminar] = useState(null)
  const [refresh, setRefresh] = useState(false)

  const [showEditModal, setShowEditModal] = useState(false)
  const [usuarioEditar, setUsuarioEditar] = useState(null)

  const [show, setShow] = useState(false)

  // OBTENER USUARIOS
  const getUsuariosData = async () => {
    try {
      setShowSpinner(true)

      const res = await getUsuarios(getTokken())

      const usuarios = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? []

      setData(usuarios)
      console.log("Usuarios: " + JSON.stringify(usuarios))
    } catch (err) {
      console.error('Error al obtener usuarios:', err)
      setData([])
    } finally {
      setShowSpinner(false)
    }
  }

  useEffect(() => {
    getUsuariosData()
  }, [refresh])

  // KPI
  const totalUsuarios = data.length

  const totalAdministradores = data.filter(
    (usuario) => Number(usuario.rol.id) === 1
  ).length

  const totalCoordinadores = data.filter(
    (usuario) => Number(usuario.rol.id) === 2
  ).length

  // MODALES
  const handleShow = () => setShow(true)

  const onHide = () => setShow(false)

  // CREAR USUARIO
  const onSubmit = async (formData) => {
    try {
      const res = await postUsuarios(getTokken(), formData)

      console.log('Usuario creado:', res)

      setModalData({
        titulo: 'Operación exitosa',
        tipo: 'success',
        mensaje: 'El usuario se cargó correctamente',
      })

      setRefresh((prev) => !prev)
    } catch (err) {
      console.log('Error:', err)

      setModalData({
        titulo: 'Error al agregar usuario',
        tipo: 'error',
        mensaje: err.message || 'Error inesperado',
      })
    } finally {
      setShow(false)
      setShowModal(true)
    }
  }

  // EDITAR USUARIO
  const onSubmitEdit = async (formData) => {
    try {
      await editUsuario(getTokken(), formData.id, formData)

      setModalData({
        titulo: 'Operación exitosa',
        tipo: 'success',
        mensaje: 'El usuario se editó correctamente',
      })

      setRefresh((prev) => !prev)
    } catch (err) {
      setModalData({
        titulo: 'Error al editar usuario',
        tipo: 'error',
        mensaje: err.message || 'Error inesperado',
      })
    } finally {
      setShowEditModal(false)
      setShowModal(true)
    }
  }

  // COLUMNAS DEL FORMULARIO
  const columnas = [
    {
      name: 'nombre',
      label: 'Nombre',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      label: 'Email',
      type: 'email',
      required: true,
    },
    {
      name: 'rol_id',
      label: 'Rol',
      type: 'select',
      options: [
        { value: '1', label: 'Administrador' },
        { value: '2', label: 'Coordinador' },
      ],
      required: true,
    },
    {
      name: 'password',
      label: 'Password',
      type: 'password',
      required: true,
    },
  ]

  return (
    <>
      <PageHelmet
        title="Usuarios"
        description="Página de administración de usuarios y roles"
      />

      <AlertInfo
        title="Administración de Usuarios y Roles"
        description="En esta sección podés consultar y administrar los usuarios registrados en la plataforma, crear nuevas cuentas, modificar sus datos y gestionar los roles y permisos de acceso."
      />

      {/* ENCABEZADO */}
      <div className="d-flex justify-content-between align-items-center mb-3 mt-5">
        <div>
          <h1 className="h1">Usuarios y roles</h1>
          <p className="text-muted mb-0">
            Administración de cuentas y permisos
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleShow}>
          <PlusCircle className="mb-1 me-1" />
          Agregar usuario
        </button>
      </div>

      {/* KPI */}
      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Text className="text-muted mb-1">
                    Total de usuarios
                  </Card.Text>
                  <h3 className="fw-bold mb-0">
                    {totalUsuarios}
                  </h3>
                </div>

                <BsPeople size={32} className="text-primary" />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Text className="text-muted mb-1">
                    Administradores
                  </Card.Text>
                  <h3 className="fw-bold mb-0 text-success">
                    {totalAdministradores}
                  </h3>
                </div>

                <BsShieldCheck size={32} className="text-success" />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Text className="text-muted mb-1">
                    Coordinadores
                  </Card.Text>
                  <h3 className="fw-bold mb-0 text-warning">
                    {totalCoordinadores}
                  </h3>
                </div>

                <BsPersonBadge size={32} className="text-warning" />
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* TABLA */}
      <TablaGeneral
        datos={data}
        showSpinner={showSpinner}
        onEditar={(usuario) => {
          setUsuarioEditar(usuario)
          setShowEditModal(true)
        }}
        onEliminar={(dato) => {
          setShowDeleteConfirmModal(true)
          setDataEliminar(dato)
        }}
      />

      {/* MODAL AGREGAR */}
      <PostPutModal
        show={show}
        onHide={onHide}
        onSubmit={onSubmit}
        titulo="Agregar Usuario"
        columnas={columnas}
        datosIniciales={null}
      />

      {/* MODAL EDITAR */}
      <PostPutModal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        titulo="Modificar usuario"
        columnas={columnas}
        datosIniciales={usuarioEditar}
        onSubmit={onSubmitEdit}
      />

      {/* ALERTA */}
      {showModal && (
        <GenericAlertModal
          show={showModal}
          onHide={() => setShowModal(false)}
          tipo={modalData.tipo}
          titulo={modalData.titulo}
          mensaje={modalData.mensaje}
        />
      )}

      {/* ELIMINAR */}
      <DeleteConfirmModal
        show={showDeleteConfirmModal}
        onHide={() => setShowDeleteConfirmModal(false)}
        id={dataEliminar?.id}
        onSuccess={() => setRefresh((prev) => !prev)}
      />
    </>
  )
}
