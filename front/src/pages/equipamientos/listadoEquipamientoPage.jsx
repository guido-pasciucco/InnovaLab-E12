import Search from '../../components/others/search.jsx'
import GenericSelect from '../../components/others/select.jsx'
import { Table, Modal, Button, Form, Spinner, Pagination } from 'react-bootstrap'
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
import { BsSave, BsTrash, BsEye, BsSave2, BsPen } from 'react-icons/bs'
import PageHelmet from '../../helmet/PageHelmet.jsx'
import AlertInfo from '../../components/alerts/AlertInfo.jsx'

export default function ListadoEquipamientoPage() {
  const [showSpinner, setShowSpinner] = useState(true)
  const [cargando, setCargando] = useState(true)
  const [terminoBusqueda, setTerminoBusqueda] = useState('')
  const [terminoBusquedaEstado, setTerminoBusquedaEstado] = useState('')
  const [terminoBusquedaMovilidad, setTerminoBusquedaMovilidad] = useState('')
  const [show, setShow] = useState(false)
  const [datosAPI, setDatosAPI] = useState([])
  const [espaciosApi, setEspaciosApi] = useState([])
  const { getTokken } = useContext(AuthContext)
  const [showModal, setShowModal] = useState(false)
  const [idParaEliminar, setIdParaEliminar] = useState(null)
  const [showModalPut, setShowModalPut] = useState(false)

  const resultadosFiltrados = datosAPI.filter((item) => {
    console.log(
      'Item estado:',
      JSON.stringify(item.estado),
      ' | Seleccionado:',
      JSON.stringify(terminoBusquedaEstado),
    )
    const coincideNombre = item.nombre
      ? item.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase())
      : false

    /* Formateo de data para adaptar al formato de la bd*/
    const estadoFormateadoSelect = terminoBusquedaEstado
      .toLowerCase()
      .trim()
      .replace(/ /g, '_');

    const coincideEstado =
      terminoBusquedaEstado === ''
        ? true
        : item.estado?.toLowerCase().trim() === estadoFormateadoSelect;

    const coincideMovilidad =
      terminoBusquedaMovilidad === ''
        ? true
        : item.tipo_movilidad?.toLowerCase().trim() ===
        terminoBusquedaMovilidad.toLowerCase().trim();

    return coincideNombre && coincideEstado && coincideMovilidad;
  })

  const extraerLista = (res) => {
    const payload = res?.data?.data ?? res?.data ?? res;
    return Array.isArray(payload) ? payload : [];
  }

  const getData = async () => {
    try {
      setShowSpinner(true)
      const [resEquipamiento, espaciosRes] = await Promise.all([
        getEquipamientoApi(getTokken()),
        getEspaciosApi(getTokken()),
      ])

      const equipos = extraerLista(resEquipamiento);
      const espacios = extraerLista(espaciosRes);

      setDatosAPI(equipos);
      setEspaciosApi(espacios);
      console.log('Equipos: ', equipos);
    } catch (err) {
      console.log('Error al cargar datos:', err);
      setDatosAPI([]);
      setEspaciosApi([]);
    } finally {
      setShowSpinner(false);
    }
  }

  const [paginaActual, setPaginaActual] = useState(1);
  const registrosPorPagina = 10;
  const totalPaginas = Math.max(
    1,
    Math.ceil(resultadosFiltrados.length / registrosPorPagina)
  )
  // Si cambian los filtros o se reducen los resultados, vuelve a una página válida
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


  const { getTypeAndToken } = useContext(AuthContext);
  const { token_type, access_token } = getTypeAndToken();

  useEffect(() => {
    getData();
  }, [])

  const handleClose = () => setShow(false)

  // Al abrir el modal de crear, limpia el formulario:
  const handleShow = () => {
    setFormData(estadoInicial)
    setShow(true)
  }

  const fueraDeServicio = datosAPI.filter(
    (data) => data.estado === 'fuera_de_servicio',
  ).length

  const confirmarEliminacion = (id) => {
    console.log('Id:', id)
    setIdParaEliminar(id)
    setShowModal(true)
  }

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

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      await postEquipamientoApi(formData, getTokken())

      toast.success('Equipo guardado con exito!')
      console.log('Datos cargados correctamente')
      setShowSpinner(true)
      getData()
      setFormData(estadoInicial)
      handleClose()
    } catch (err) {
      console.log('Error detallado del servidor:', err)

      if (err.response && err.response.data) {
        console.log('Mensaje de validación:', err.response.data)
      }

      toast.error('Hubo un error al guardar. Revisa los datos.')
    }
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleEliminar = async (id) => {
    try {
      await deleteEquipamientoApi(idParaEliminar, getTokken())
      setDatosAPI((prev) => prev.filter((item) => item.id !== idParaEliminar))
      setShowModal(false)
      setIdParaEliminar(null)
      toast.success('¡Equipo eliminado correctamente!')
    } catch (error) {
      console.error('Error al eliminar:', error)
      alert('No se pudo eliminar el elemento.')
    }
  }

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
        description="pagina del listado de equipamiento"
      />

      <AlertInfo
        title={'Administracion de equipamiento'}
        description={
          'En esta sección podés consultar y administrar el equipamiento registrado, agregar nuevos elementos, visualizar sus características, actualizar su información y eliminar registros.'
        }
      />


      <div className="d-flex flex-row justify-content-between align-items-center">
        <div className="d-flex flex-column justify-content-center">
          <h1 className="text-start h1">Equipamiento</h1>
          <p>
            {datosAPI.length} Equipos - {fueraDeServicio} Fuera de servicio
          </p>
        </div>
        <div className="d-flex flex-row gap-2">
          <button className="btn btn-primary" onClick={handleShow}>
            <PlusCircle className="mb-1 me-1" />
            Agregar equipo
          </button>
        </div>
      </div>
      <div className="bg-light p-4 rounded-3 shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-5  flex-wrap">
          <div
            className="d-flex align-items-center gap-3 w-100"
            style={{ maxWidth: '100%' }}
          >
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
                onChange={(e) => setTerminoBusquedaMovilidad(e.target.value)}
              />
              <GenericSelect
                text="Estado"
                opciones={[
                  'Disponible',
                  // 'En uso',
                  // 'Confirmado',
                  // 'Borrador',
                  'Fuera de servicio',
                  'Mantenimiento',
                ]}
                onChange={(e) => setTerminoBusquedaEstado(e.target.value)}
              />
            </div>
          </div>
        </div>
        {showSpinner ? (
          /* 1. Si está cargando, mostramos SOLO el Spinner centrado (sin la tabla ni su cabecera) */
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Cargando...</span>
            </Spinner>
          </div>
        ) : (
          /* 2. Una vez finalizada la carga, se renderiza la tabla completa */
          <Table hover>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Movilidad</th>
                <th>Nro.de Identificación</th>
                <th>Espacio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {datosPaginados.length === 0 ? (
                /* Si ya cargó pero la búsqueda no arrojó resultados */
                <tr>
                  <td colSpan="8" className="text-center text-muted py-4">
                    No se encontraron equipos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                /* Si ya cargó y hay resultados, hacemos el .map() */
                datosPaginados.map((sim, i) => (
                  <tr key={sim.id ?? i}>
                    <td>{sim.id}</td>
                    <td>{sim.nombre}</td>
                    <td>{sim.categoria}</td>
                    <td>{sim.tipo_movilidad}</td>
                    <td>{sim.numero_identificacion}</td>
                    <td>{sim.espacio_habitual_id}</td>
                    <td
                      style={{
                        color: sim.estado === 'disponible' ? 'green' : 'red',
                      }}
                    >
                      <SelectedBadge label={sim.estado} />
                    </td>
                    <td>
                      <div className="d-flex flex-row gap-1 align-items-center">
                        <Link className="text-decoration-none" to={`${sim.id}`}>
                          <BsEye />
                          Ver
                        </Link>
                        <Button
                          variant="link"
                          className="text-danger text-decoration-none"
                          onClick={() => confirmarEliminacion(sim.id)}
                        >
                          <BsTrash />
                          Eliminar
                        </Button>
                        <Button
                          variant="link"
                          className="text-decoration-none"
                          onClick={() => handleEditar(sim)}
                        >
                          <BsPen />
                          Editar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        )}
        {/* <p className="text-start mt-4">
          Fijo: Permanece en su espacio. Trasladable: Se reserva con la
          actividad y puede usarse en otros espacios
        </p> */}

        {/* PAGINACIÓN */}
        {totalPaginas > 1 && (
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
            <small className="text-muted">
              Mostrando {indiceInicial + 1}-
              {Math.min(indiceInicial + registrosPorPagina, datosPaginados.length)} de{" "}
              {datosPaginados.length} registros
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
      </div>
      {/* modal del post */}
      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Completa los datos:</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="formNombre">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formCategoria">
              <Form.Label>Categoría</Form.Label>
              <Form.Control
                type="text"
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formTipoMovilidad">
              <Form.Label>Tipo</Form.Label>
              <Form.Control
                type="text"
                name="tipo_movilidad"
                value={formData.tipo_movilidad}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Nro.de Identificación</Form.Label>
              <Form.Control
                type="text"
                name="numero_identificacion"
                value={formData.numero_identificacion ?? ''}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="formEstado">
              <Form.Label>Estado</Form.Label>
              <Form.Select
                name="estado"
                value={formData.estado}
                onChange={handleChange}
              >
                <option value="">Seleccione...</option>
                <option value="disponible">Disponible</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="formEspacioHabitual">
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

            <Form.Group className="mb-3" controlId="formEspacioActual">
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

      {/* Modal delete equipos */}
      <MyModal
        mostrar={showModal}
        title="¿Eliminar este equipamiento?"
        bodyMessage="Esta acción no se puede deshacer. Las reservas futuras del equipo quedaran sin efecto."
        handleConfirm={handleEliminar}
        handleCancel={() => setShowModal(false)}
      />

      {/* modal del put */}
      <Modal show={showModalPut} onHide={() => setShowModalPut(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Modificar Equipamiento</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmitEdit}>
            <Form.Group className="mb-3" controlId="editNombre">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                type="text"
                name="nombre"
                value={formData.nombre ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="editCategoria">
              <Form.Label>Categoría</Form.Label>
              <Form.Control
                type="text"
                name="categoria"
                value={formData.categoria ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="editMovilidad">
              <Form.Label>Tipo de movilidad</Form.Label>
              <Form.Control
                type="text"
                name="tipo_movilidad"
                value={formData.tipo_movilidad ?? ''}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="editNumero_identificacion">
              <Form.Label>Nro.de Identificación</Form.Label>
              <Form.Control
                type="text"
                name="numero_identificacion"
                value={formData.numero_identificacion ?? ''}
                onChange={handleChange}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="editEstado">
              <Form.Label>Estado</Form.Label>
              <Form.Select
                name="estado"
                value={formData.estado ?? ''}
                onChange={handleChange}
              >
                <option value="">Seleccione...</option>
                <option value="disponible">Disponible</option>
                <option value="mantenimiento">Mantenimiento</option>
                <option value="fuera_de_servicio">Fuera de servicio</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="editEspacioHabitual">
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

            <Form.Group className="mb-3" controlId="editEspacioActual">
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
              <Button variant="secondary" onClick={() => setShowModalPut(false)}>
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
    </>
  )
}
