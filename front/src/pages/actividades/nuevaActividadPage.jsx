import ActivityForm from '../../components/forms/activityForm';
import AlertInfo from '../../components/alerts/AlertInfo.jsx'
import PageHelmet from '../../helmet/PageHelmet';

function NuevaActividadPage() {
    return (
        <>
            {/* espacio para helmet */}
            <PageHelmet
                title="Nueva actividad"
                description="página para registrar nuevas actividades"
            />
            <AlertInfo
                title="Registro de nuevas actividades"
                description="En esta sección podés agregar actividades nuevas, para luego poder visualizar las mismas desde la sección de reservas."
            />
            <div className="d-flex flex-column justify-content-center align-items-start">
                <div className="d-flex flex-column justify-content-center align-items-start">
                    <h1 className="h1">Nueva Actividad</h1>
                    <p>
                        Reservas / Actividades / Nueva
                    </p>
                </div>
                <div className="d-flex flex-column w-100 gap-4 ">
                    <ActivityForm />
                </div>
            </div>
        </>
    )
}

export default NuevaActividadPage;
