import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import { getActividades } from '../../services/apiRoutes';
import { useEffect, useState, useContext } from 'react';
import { AuthContext } from "../../context/AuthContext.jsx";
import ModalEditarReserva from '../modals/editReservationModal.jsx';
import "./calendar.css";

export default function Calendario({ eventos, onRefrescarEventos }) {
  const [actividades, setActividades] = useState([]);
  const { getTokken } = useContext(AuthContext);
  const [reservaSeleccionada, setReservaSeleccionada] = useState(null);
  const [mostrarModal, setMostrarModal] = useState(false);

  //Clave para manejar los cambios de estado de las reservas dentro de la grilla del calendario
  const calendarKey = eventos
    .map((ev) => `${ev.id}-${ev.estado}-${ev.fecha_hora_inicio}-${ev.fecha_hora_fin}`)
    .join('|');

  const getData = async () => {
    const res = await getActividades(getTokken());
    setActividades(res.data.data);
  };

  useEffect(() => {
    getData();
  }, []);

  const nombresDeEventos = eventos.map((ev) => {
    const actividad = actividades.find((act) => act.id === ev.actividad_id);
    return actividad ? actividad.nombre : 'Evento sin nombre';
  });

  const nombresDeSalas = eventos.map((ev) => ev.espacio?.nombre || 'Sala sin nombre');

  const obtenerEstilosPorEstado = (estado) => {
    const normalizado = String(estado || '').toLowerCase().trim();

    // Suspendidas o canceladas
    if (normalizado === 'suspendida' || normalizado === 'cancelada') {
      return {
        backgroundColor: '#dc3545',
        borderColor: '#dc3545',
        textColor: '#ffffff',
      };
    }

    // Finalizadas
    if (normalizado === 'finalizada') {
      return {
        backgroundColor: '#6c757d',
        borderColor: '#6c757d',
        textColor: '#ffffff',
      };
    }

    // En curso
    if (normalizado === 'en curso' || normalizado === 'en_curso') {
      return {
        backgroundColor: '#198754',
        borderColor: '#198754',
        textColor: '#ffffff',
      };
    }

    // Programadas (y estado predeterminado)
    return {
      backgroundColor: '#0d6efd',
      borderColor: '#0d6efd',
      textColor: '#ffffff',
    };
  };
  const eventosFormatados = eventos.map((ev, index) => {
    const colores = obtenerEstilosPorEstado(ev.estado);

    return {
      id: String(ev.id),
      title: nombresDeEventos[index],
      start: ev.fecha_hora_inicio,
      end: ev.fecha_hora_fin,
      backgroundColor: colores.backgroundColor,
      borderColor: colores.borderColor,
      textColor: colores.textColor,
      extendedProps: {
        reserva: ev,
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
      eventos.find((ev) => String(ev.id) === String(info.event.id));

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
      {/*
        La clave 'key={eventos.length}' recrea FullCalendar cuando cambia la cantidad de eventos.
      */}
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