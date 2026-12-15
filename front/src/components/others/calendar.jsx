import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import { getActividades } from '../../services/apiRoutes';
import { useEffect, useState, useContext } from 'react';
import { AuthContext } from "../../context/AuthContext.jsx";
import ModalEditarReserva from '../modals/editReservationModal.jsx';
import "./calendar.css";
import { obtenerEstadoEfectivo } from "../../pages/calendario/obtenerEstadoDeReservas.jsx";

export default function Calendario({ eventos, onRefrescarEventos }) {
  const [actividades, setActividades] = useState([]);
  const [ahora, setAhora] = useState(() => new Date());
  const { getTokken } = useContext(AuthContext);
  const [reservaSeleccionada, setReservaSeleccionada] = useState(null);
  const [mostrarModal, setMostrarModal] = useState(false);

  const getData = async () => {
    const res = await getActividades(getTokken());
    setActividades(res.data.data);
  };

  useEffect(() => {
    getData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setAhora(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const eventosConEstado = eventos.map((ev) => ({
    ...ev,
    estadoEfectivo: obtenerEstadoEfectivo(ev, ahora),
  }));

  // Clave para reflejar cambios de estado efectivo, horario o cantidad de eventos
  const calendarKey = eventosConEstado
    .map(
      (ev) =>
        `${ev.id}-${ev.estadoEfectivo}-${ev.fecha_hora_inicio}-${ev.fecha_hora_fin}`
    )
    .join('|');

  const nombresDeEventos = eventosConEstado.map((ev) => {
    const actividad = actividades.find((act) => act.id === ev.actividad_id);
    return actividad ? actividad.nombre : 'Evento sin nombre';
  });

  const nombresDeSalas = eventosConEstado.map(
    (ev) => ev.espacio?.nombre || 'Sala sin nombre'
  );

  const obtenerEstilosPorEstado = (estado) => {
    const normalizado = String(estado || '').toLowerCase().trim();

    // Suspendidas o canceladas (Rojo pastel)
    if (normalizado === 'suspendida' || normalizado === 'cancelada') {
      return {
        backgroundColor: '#fde2e4',
        borderColor: '#f9c2c6',
        textColor: '#9b1c24',
      };
    }

    // Finalizadas (Gris pastel)
    if (normalizado === 'finalizada') {
      return {
        backgroundColor: '#e9ecef',
        borderColor: '#ced4da',
        textColor: '#495057',
      };
    }

    // En curso (Verde pastel)
    if (normalizado === 'en curso' || normalizado === 'en_curso') {
      return {
        backgroundColor: '#dcfce7',
        borderColor: '#b7f0c8',
        textColor: '#146c2e',
      };
    }

    // Programadas (Azul pastel - predeterminado)
    return {
      backgroundColor: '#dcebff',
      borderColor: '#b6d2ff',
      textColor: '#1446a0',
    };
  };

  const eventosFormatados = eventosConEstado.map((ev, index) => {
    const colores = obtenerEstilosPorEstado(ev.estadoEfectivo);

    return {
      id: String(ev.id),
      title: nombresDeEventos[index],
      start: ev.fecha_hora_inicio,
      end: ev.fecha_hora_fin,
      backgroundColor: colores.backgroundColor,
      borderColor: colores.borderColor,
      textColor: colores.textColor,
      extendedProps: {
        reserva: {
          ...ev,
          estado: ev.estadoEfectivo,
        },
        sala: nombresDeSalas[index],
      },
    };
  });

  const renderEventContent = (eventInfo) => {
    const { sala } = eventInfo.event.extendedProps;
    const tituloCompleto = `${eventInfo.timeText} | ${eventInfo.event.title} (${sala})`;

    return (
      <div className="fc-custom-card" title={tituloCompleto}>
        <div className="fc-custom-time">{eventInfo.timeText}</div>
        <div className="fc-custom-title">{eventInfo.event.title}</div>
        <div className="fc-custom-sala">{sala}</div>
      </div>
    );
  };

  const handleEventClick = (info) => {
    const reserva =
      info.event.extendedProps.reserva ||
      eventosConEstado.find((ev) => String(ev.id) === String(info.event.id));

    if (reserva) {
      setReservaSeleccionada(reserva);
      setMostrarModal(true);
    }
  };

  const handleCerrarModal = () => {
    setMostrarModal(false);
    setReservaSeleccionada(null);
  };

  return (
    <div className="container-fluid p-3 calendario-wrapper">
      <FullCalendar
        key={calendarKey}
        plugins={[timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'timeGridDay,timeGridWeek',
        }}
        locale={esLocale}
        firstDay={1}
        allDaySlot={false}
        slotMinTime="09:00:00"
        slotMaxTime="21:00:00"
        slotDuration="00:30:00"
        slotEventOverlap={false}
        height="auto"
        events={eventosFormatados}
        eventContent={renderEventContent}
        selectable={true}
        eventClick={handleEventClick}
        dateClick={(info) => {
          console.log('Fecha seleccionada:', info.dateStr);
        }}
      />

      <ModalEditarReserva
        show={mostrarModal}
        onHide={handleCerrarModal}
        reserva={reservaSeleccionada}
        onActualizado={onRefrescarEventos}
      />
    </div>
  );
}