import Search from '../../components/others/search.jsx'
import GenericSelect from '../../components/others/select.jsx'
import {
  Table,
  Modal,
  Button,
  Form,
  Spinner,
  Pagination,
  Row,
  Col,
  Card,
} from 'react-bootstrap'

import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../../context/AuthContext.jsx'

import {
  getEquipamientoApi,
  getEspaciosApi,
  postEquipamientoApi,
  putEquipamientoApi,
  deleteEquipamientoApi,
} from '../../services/apiRoutes.js'

import { toast } from 'react-toastify'
import SelectedBadge from '../../components/badges/SelectedBadge.jsx'
import MyModal from '../../components/modals/MyModal.jsx'
import { Link } from 'react-router-dom'
import { PlusCircle } from 'react-bootstrap-icons'

import {
  BsSave,
  BsTrash,
  BsEye,
  BsSave2,
  BsPen,
  BsCheckCircle,
  BsWrench,
  BsExclamationTriangle,
} from 'react-icons/bs'

import PageHelmet from '../../helmet/PageHelmet.jsx'
import AlertInfo from '../../components/alerts/AlertInfo.jsx'
import { DetalleEquipoOffcanvas } from '../../components/Offcanvas/detalleEquipoOC.jsx'

export default function ListadoEquipamientoPage() {
  const [showSpinner, setShowSpinner] = useState(true)
  const [terminoBusqueda, setTerminoBusqueda] = useState('')
  const [terminoBusquedaEstado, setTerminoBusquedaEstado] = useState('')
  const [terminoBusquedaMovilidad, setTerminoBusquedaMovilidad] = useState('')
  const [equipoSeleccionadoId, setEquipoSeleccionadoId] = useState(null);


  const [show, setShow] = useState(false)
  const [datosAPI, setDatosAPI] = useState([])
  const [espaciosApi, setEspaciosApi] = useState([])

  const equipoSeleccionado =
    datosAPI.find((eq) => (eq.id ?? eq._id) === equipoSeleccionadoId) ?? null;
  const { getTokken } = useContext(AuthContext)

  const [showModal, setShowModal] = useState(false)
  const [idParaEliminar, setIdParaEliminar] = useState(null)
  const [showModalPut, setShowModalPut] = useState(false)

  // FILTROS
  const resultadosFiltrados = datosAPI.filter((item) => {
    const coincideNombre = item.nombre
      ? item.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase())
      : false

    const estadoFormateadoSelect = terminoBusquedaEstado
      .toLowerCase()
      .trim()
      .replace(/ /g, '_')

    const coincideEstado =
      terminoBusquedaEstado === ''
        ? true
        : item.estado?.toLowerCase().trim() === estadoFormateadoSelect

    const coincideMovilidad =
      terminoBusquedaMovilidad === ''
        ? true
        : item.tipo_movilidad?.toLowerCase().trim() ===
        terminoBusquedaMovilidad.toLowerCase().trim()

    return coincideNombre && coincideEstado && coincideMovilidad
  })

  // EXTRAER DATOS
  const extraerLista = (res) => {
    const payload = res?.data?.data ?? res?.data ?? res
    return Array.isArray(payload) ? payload : []
  }

  // OBTENER DATOS
  const getData = async () => {
    try {
      setShowSpinner(true)

      const [resEquipamiento, espaciosRes] = await Promise.all([
        getEquipamientoApi(getTokken()),
        getEspaciosApi(getTokken()),
      ])

      const equipos = extraerLista(resEquipamiento)
      const espacios = extraerLista(espaciosRes)

      setDatosAPI(equipos)
      setEspaciosApi(espacios)
    } catch (err) {
      console.log('Error al cargar datos:', err)
      setDatosAPI([])
      setEspaciosApi([])
    } finally {
      setShowSpinner(false)
    }
  }

  // KPI
  const totalDisponible = datosAPI.filter(
    (data) => data.estado === 'disponible'
  ).length

  const totalMantenimiento = datosAPI.filter(
    (data) => data.estado === 'mantenimiento'
  ).length

  const totalFueraDeLinea = datosAPI.filter(
    (data) => data.estado === 'fuera_de_servicio'
  ).length

  // PAGINACIÓN
  const [paginaActual, setPaginaActual] = useState(1)
  const registrosPorPagina = 10

  const totalPaginas = Math.max(
    1,
    Math.ceil(resultadosFiltrados.length / registrosPorPagina)
  )

  useEffect(() => {
    setPaginaActual(1)
  }, [terminoBusqueda, terminoBusquedaEstado, terminoBusquedaMovilidad])

  useEffect(() => {
    setPaginaActual((pagina) => Math.min(pagina, totalPaginas))
  }, [totalPaginas])

  const indiceInicial = (paginaActual - 1) * registrosPorPagina

  const datosPaginados = resultadosFiltrados.slice(
    indiceInicial,
    indiceInicial + registrosPorPagina
  )

  useEffect(() => {
    getData()
  }, [])

  // FORMULARIO
  const estadoInicial = {
    nombre: '',
    categoria: '',
    tipo_movilidad: '',
    numero_identificacion: '',
    espacio_habitual_id: '',
    espacio_actual_id: '',
    estado: '',
  }

  const [formData, setFormData] = useState(estadoInicial)

  const handleClose = () => setShow(false)

  const handleShow = () => {
    setFormData(estadoInicial)
    setShow(true)
  }

  const confirmarEliminacion = (id) => {
    setIdParaEliminar(id)
    setShowModal(true)
  }

  // CREAR EQUIPAMIENTO
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      await postEquipamientoApi(formData, getTokken())

      toast.success('Equipo guardado con éxito!')
      setFormData(estadoInicial)
      handleClose()
      await getData()
    } catch (err) {
      console.log('Error detallado del servidor:', err)
      toast.error('Hubo un error al guardar. Revisa los datos.')
    }
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  // ELIMINAR EQUIPAMIENTO
  const handleEliminar = async () => {
    try {
      await deleteEquipamientoApi(idParaEliminar, getTokken())

      setDatosAPI((prev) =>
        prev.filter((item) => item.id !== idParaEliminar)
      )

      setShowModal(false)
      setIdParaEliminar(null)

      toast.success('¡Equipo eliminado correctamente!')
    } catch (error) {
      console.error('Error al eliminar:', error)
      toast.error('No se pudo eliminar el elemento.')
    }
  }

  // EDITAR EQUIPAMIENTO
  const handleSubmitEdit = async (e) => {
    e.preventDefault()

    try {
      setShowSpinner(true)

      const payload = {
        nombre: formData.nombre,
        categoria: formData.categoria,
        tipo_movilidad: formData.tipo_movilidad,
        numero_identificacion:
          formData.numero_identificacion?.trim() === ''
            ? null
            : String(formData.numero_identificacion).trim(),
        estado: formData.estado,
        espacio_habitual_id: formData.espacio_habitual_id,
        espacio_actual_id: formData.espacio_actual_id,
      }

      await putEquipamientoApi(formData.id, getTokken(), payload)

      toast.success('Elemento modificado correctamente')
      setShowModalPut(false)

      await getData()
    } catch (err) {
      console.log(err)
      toast.error('Error al modificar el elemento')
    } finally {
      setShowSpinner(false)
    }
  }

  const handleEditar = (data) => {
    setFormData({
      id: data.id,
      nombre: data.nombre ?? '',
      categoria: data.categoria ?? '',
      tipo_movilidad: data.tipo_movilidad ?? '',
      numero_identificacion: data.numero_identificacion ?? '',
      estado: data.estado ?? '',
      espacio_habitual_id: data.espacio_habitual_id ?? '',
      espacio_actual_id: data.espacio_actual_id ?? '',
    })

    setShowModalPut(true)
  }

  return (
    <>
      <PageHelmet
        title="Equipamiento"
        description="Página del listado de equipamiento"
      />

      <AlertInfo
        title="Administración de equipamiento"
        description="En esta sección podés consultar y administrar el equipamiento registrado, agregar nuevos elementos, visualizar sus características, actualizar su información y eliminar registros."
      />

      {/* ENCABEZADO */}
      <div className="d-flex flex-row justify-content-between align-items-center mb-3">
        <div>
          <h1 className="text-start h1">Equipamiento</h1>
          <p className="text-muted mb-0">
            {datosAPI.length} equipos registrados
          </p>
        </div>

        <Button variant="primary" onClick={handleShow}>
          <PlusCircle className="mb-1 me-1" />
          Agregar equipo
        </Button>
      </div>

      {/* KPI */}
      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Text className="text-muted mb-1">
                    Disponibles
                  </Card.Text>
                  <h3 className="fw-bold mb-0 text-success">
                    {totalDisponible}
                  </h3>
                </div>
                <BsCheckCircle size={30} className="text-success" />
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
                    En mantenimiento
                  </Card.Text>
                  <h3 className="fw-bold mb-0 text-warning">
                    {totalMantenimiento}
                  </h3>
                </div>
                <BsWrench size={30} className="text-warning" />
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
                    Fuera de línea
                  </Card.Text>
                  <h3 className="fw-bold mb-0 text-danger">
                    {totalFueraDeLinea}
                  </h3>
                </div>
                <BsExclamationTriangle
                  size={30}
                  className="text-danger"
                />
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* TABLA Y FILTROS */}
      <div className="bg-light p-4 rounded-3 shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap">
          <div className="d-flex align-items-center gap-3 w-100">
            <div style={{ minWidth: '250px', width: '70%' }}>
              <Search
                text="Buscar equipos"
                terminoBusqueda={terminoBusqueda}
                setTerminoBusqueda={setTerminoBusqueda}
              />
            </div>

            <div
              className="d-flex flex-row gap-3"
              style={{ minWidth: '150px', width: '30%' }}
            >
              <GenericSelect
                text="Movilidad"
                opciones={['Fijo', 'Trasladable']}
                onChange={(e) =>
                  setTerminoBusquedaMovilidad(e.target.value)
                }
              />

              <GenericSelect
                text="Estado"
                opciones={[
                  'Disponible',
                  'Fuera de servicio',
                  'Mantenimiento',
                ]}
                onChange={(e) =>
                  setTerminoBusquedaEstado(e.target.value)
                }
              />
            </div>
          </div>
        </div>

        {showSpinner ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Cargando...</span>
            </Spinner>
          </div>
        ) : (
          <Table hover responsive>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Movilidad</th>
                <th>Nro. de Identificación</th>
                <th>Espacio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {datosPaginados.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center text-muted py-4">
                    No se encontraron equipos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                datosPaginados.map((sim, i) => (
                  <tr key={sim.id ?? i}>
                    <td>{sim.id}</td>
                    <td>{sim.nombre}</td>
                    <td>{sim.categoria}</td>
                    <td>{sim.tipo_movilidad}</td>
                    <td>{sim.numero_identificacion}</td>
                    <td>{sim.espacio_habitual_id}</td>

                    <td>
                      <SelectedBadge label={sim.estado} />
                    </td>

                    <td>
                      <div className="d-flex flex-row gap-1 align-items-center">
                        {/* <Link
                          className="text-decoration-none"
                          to={`${sim.id}`}
                        >
                          <BsEye /> Ver
                        </Link> */}

                        <Button
                          variant="link"
                          className="text-decoration-none"
                          onClick={() => setEquipoSeleccionadoId(sim.id)}
                        >
                          <BsEye /> Ver
                        </Button>

                        <Button
                          variant="link"
                          className="text-danger text-decoration-none"
                          onClick={() => confirmarEliminacion(sim.id)}
                        >
                          <BsTrash /> Eliminar
                        </Button>

                        {/* <Button
                          variant="link"
                          className="text-decoration-none"
                          onClick={() => handleEditar(sim)}
                        >
                          <BsPen /> Editar
                        </Button> */}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        )}

        {/* PAGINACIÓN */}
        {!showSpinner && totalPaginas > 1 && (
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
            <small className="text-muted">
              Mostrando {indiceInicial + 1}-
              {Math.min(
                indiceInicial + registrosPorPagina,
                resultadosFiltrados.length
              )}{' '}
              de {resultadosFiltrados.length} registros
            </small>

            <Pagination className="mb-0">
              <Pagination.Prev
                disabled={paginaActual === 1}
                onClick={() =>
                  setPaginaActual((prev) => prev - 1)
                }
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
                onClick={() =>
                  setPaginaActual((prev) => prev + 1)
                }
              />
            </Pagination>
          </div>
        )}
      </div>

      {/* MODAL CREAR */}
      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Completa los datos:</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                placeholder="simulador de grua"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Categoría</Form.Label>
              <Form.Control
                type="text"
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                placeholder="maquinaria pesada"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Tipo</Form.Label>
              <Form.Control
                type="text"
                name="tipo_movilidad"
                value={formData.tipo_movilidad}
                onChange={handleChange}
                placeholder="fijo / trasladable"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Nro. de Identificación</Form.Label>
              <Form.Control
                type="text"
                name="numero_identificacion"
                value={formData.numero_identificacion ?? ''}
                onChange={handleChange}
                placeholder="EV-DTT-255"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Estado</Form.Label>
              <Form.Select
                name="estado"
                value={formData.estado}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione...</option>
                <option value="disponible">Disponible</option>
                <option value="mantenimiento">Mantenimiento</option>
                <option value="fuera_de_servicio">Fuera de servicio</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Ubicación habitual</Form.Label>
              <Form.Select
                name="espacio_habitual_id"
                value={formData.espacio_habitual_id}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione un espacio...</option>
                {espaciosApi.map((espacio) => (
                  <option key={espacio.id} value={espacio.id}>
                    {espacio.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Ubicación actual</Form.Label>
              <Form.Select
                name="espacio_actual_id"
                value={formData.espacio_actual_id}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione un espacio...</option>
                {espaciosApi.map((espacio) => (
                  <option key={espacio.id} value={espacio.id}>
                    {espacio.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <div className="d-flex justify-content-end gap-2">
              <Button variant="secondary" onClick={handleClose}>
                Cancelar
              </Button>

              <Button variant="primary" type="submit">
                <BsSave className="me-1" />
                Guardar
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* MODAL ELIMINAR */}
      <MyModal
        mostrar={showModal}
        title="¿Eliminar este equipamiento?"
        bodyMessage="Esta acción no se puede deshacer. Las reservas futuras del equipo quedarán sin efecto."
        handleConfirm={handleEliminar}
        handleCancel={() => setShowModal(false)}
      />

      {/* MODAL EDITAR */}
      <Modal
        show={showModalPut}
        onHide={() => setShowModalPut(false)}
      >
        <Modal.Header closeButton>
          <Modal.Title>Modificar Equipamiento</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form onSubmit={handleSubmitEdit}>
            <Form.Group className="mb-3">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                type="text"
                name="nombre"
                value={formData.nombre ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Categoría</Form.Label>
              <Form.Control
                type="text"
                name="categoria"
                value={formData.categoria ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Tipo de movilidad</Form.Label>
              <Form.Control
                type="text"
                name="tipo_movilidad"
                value={formData.tipo_movilidad ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Nro. de Identificación</Form.Label>
              <Form.Control
                type="text"
                name="numero_identificacion"
                value={formData.numero_identificacion ?? ''}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Estado</Form.Label>
              <Form.Select
                name="estado"
                value={formData.estado ?? ''}
                onChange={handleChange}
              >
                <option value="">Seleccione...</option>
                <option value="disponible">Disponible</option>
                <option value="mantenimiento">Mantenimiento</option>
                <option value="fuera_de_servicio">
                  Fuera de servicio
                </option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Ubicación habitual</Form.Label>
              <Form.Select
                name="espacio_habitual_id"
                value={formData.espacio_habitual_id ?? ''}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione un espacio...</option>
                {espaciosApi.map((espacio) => (
                  <option key={espacio.id} value={espacio.id}>
                    {espacio.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Ubicación actual</Form.Label>
              <Form.Select
                name="espacio_actual_id"
                value={formData.espacio_actual_id ?? ''}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione un espacio...</option>
                {espaciosApi.map((espacio) => (
                  <option key={espacio.id} value={espacio.id}>
                    {espacio.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <div className="d-flex justify-content-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowModalPut(false)}
              >
                Cancelar
              </Button>

              <Button variant="primary" type="submit">
                <BsSave2 className="me-1" />
                Guardar
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
      <DetalleEquipoOffcanvas
        show={Boolean(equipoSeleccionado)}
        onHide={() => setEquipoSeleccionadoId(null)}
        equipo={equipoSeleccionado}
        espaciosApi={espaciosApi}
        onActualizado={getData}
      />
    </>
  )
}
