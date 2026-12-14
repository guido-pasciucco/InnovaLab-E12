import Table from 'react-bootstrap/Table'
import { BsTrash, BsPen, BsEye } from 'react-icons/bs'
import { Button } from 'react-bootstrap'
import { useState, useContext } from 'react'
import MyModal from '../modals/MyModal'
import SelectedBadge from '../badges/SelectedBadge'
import { AuthContext } from '../../context/AuthContext'
import { deleteEspacioApi } from '../../services/apiRoutes'
import { toast } from 'react-toastify'
import { EspacioOffcanvas } from "../Offcanvas/detalleEspacioOC.jsx"

function TablaGeneral3({ items, refresh, handleEditar }) {
    const [espacioSeleccionadoId, setEspacioSeleccionadoId] = useState(null);
    const espacioSeleccionado =
        items.find((item) => (item.id ?? item._id) === espacioSeleccionadoId) ??
        null;
    const [showModal, setShowModal] = useState(false);
    const [idItem, setIdItem] = useState(null);
    const [showSpinner, setShowSpinner] = useState(false);

    const { getTokken } = useContext(AuthContext);

    const handleEliminar = async () => {
        try {
            setShowSpinner(true);
            await deleteEspacioApi(idItem, getTokken());
            toast.success('Registro eliminado con exito');
            setShowModal(false);
            refresh((prev) => !prev);
        } catch (err) {
            console.log('Error al eliminar el registro: ', err);
            toast.error('Error al eliminar el registro.');
        } finally {
            setShowSpinner(false);
        }
    };

    return (
        <>
            <Table responsive hover className="shadow-sm">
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
                                    <Button
                                        variant="link"
                                        className="text-decoration-none border-none"
                                        onClick={() => setEspacioSeleccionadoId(item.id ?? item._id)}
                                    >
                                        <BsEye />
                                        <span>Ver</span>
                                    </Button>
                                    <Button
                                        variant="link"
                                        className="text-danger text-decoration-none"
                                        onClick={() => {
                                            setIdItem(item.id);
                                            setShowModal(true);
                                        }}
                                    >
                                        <BsTrash />
                                        Eliminar
                                    </Button>
                                    {/* <Button
                                        variant="link"
                                        className="text-decoration-none"
                                        onClick={() => handleEditar(item)}
                                    >
                                        <BsPen />
                                        Editar
                                    </Button> */}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>

            <EspacioOffcanvas
                show={Boolean(espacioSeleccionado)}
                onHide={() => setEspacioSeleccionadoId(null)}
                onVerHistorial={(espacio) =>
                    console.log("Abrir historial completo de:", espacio?.id)
                }
                espacio={espacioSeleccionado}
                onActualizado={() => refresh?.((prev) => !prev)}
            />

            <MyModal
                mostrar={showModal}
                title="¿Eliminar este espacio?"
                bodyMessage="Esta acción no se puede deshacer. Las reservas futuras del espacio quedarán sin efecto."
                handleConfirm={handleEliminar}
                handleCancel={() => setShowModal(false)}
            />
        </>
    );
}

export default TablaGeneral3;