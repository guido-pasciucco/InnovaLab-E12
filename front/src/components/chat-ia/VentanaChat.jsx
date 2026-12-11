
import { useState, useEffect, useRef, useContext } from 'react'
import { Form, Button, Spinner } from 'react-bootstrap'
import { BsX, BsSendFill } from 'react-icons/bs'
import { postChatIa } from '../../services/apiRoutes'
import { AuthContext } from '../../context/AuthContext'

const preguntasFrecuentes = [
//   '¿Qué salas están libres hoy?',
//   '¿Qué equipamiento está en mantenimiento?',
  'Resumen del estado operativo',
]

export default function VentanaChat({ onClose }) {
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  const [mensajes, setMensajes] = useState([
    {
      tipo: 'ia',
      texto: '¡Hola! ¿En qué puedo ayudarte?',
    },
  ])

  const { getTokken } = useContext(AuthContext)
  const token = getTokken()

  const mensajesEndRef = useRef(null)

  // Scroll automático
  useEffect(() => {
    mensajesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [mensajes, cargando])

  // Formatear respuesta
  const formatearMensaje = (texto) => {
    if (!texto) return ''

    return texto
      .replace(/:\s*/g, ':\n\n')
      .replace(/\s*•\s*/g, '\n\n• ')
      .replace(/\s+(\d+\.)\s+/g, '\n\n$1 ')
  }

  // Consultar API
  const recibirMensajeApi = async (texto) => {
    try {
      const res = await postChatIa(token, texto)

      return res.data?.respuesta

    } catch (err) {
      const mensajeError =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Error al consultar el asistente IA'

      throw new Error(mensajeError)
    }
  }

  // Enviar mensaje
  const enviarMensaje = async (texto) => {
    const nuevoMensaje = texto.trim()

    if (!nuevoMensaje || cargando) return

    setMensajes((prev) => [
      ...prev,
      {
        tipo: 'usuario',
        texto: nuevoMensaje,
      },
    ])

    setMensaje('')
    setCargando(true)

    try {
      const mensajeIa = await recibirMensajeApi(nuevoMensaje)

      setMensajes((prev) => [
        ...prev,
        {
          tipo: 'ia',
          texto: mensajeIa || 'No se recibió una respuesta.',
        },
      ])

    } catch (err) {
      setMensajes((prev) => [
        ...prev,
        {
          tipo: 'ia',
          texto: 'Intente nuevamente: ' + err.message,
        },
      ])

    } finally {
      setCargando(false)
    }
  }

  // Enviar desde formulario
  const handleSubmit = (e) => {
    e.preventDefault()
    enviarMensaje(mensaje)
  }

  return (
    <div className="ventana-chat">

      {/* ENCABEZADO */}
      <div className="chat-header">

        <div className="d-flex align-items-center gap-2">
          <img
            src="/nova-icon.png"
            alt="Nova"
            width={32}
            height={32}
            style={{ objectFit: 'contain' }}
          />

          <div>
            <h6 className="mb-0">Nova</h6>
            <small>Asistente virtual</small>
          </div>
        </div>

        <button
          className="chat-cerrar"
          onClick={onClose}
          aria-label="Cerrar chat"
        >
          <BsX size={24} />
        </button>

      </div>

      {/* MENSAJES */}
      <div className="chat-mensajes">

        {mensajes.map((item, index) => (
          <div
            key={index}
            className={`chat-mensaje ${item.tipo}`}
          >
            {item.tipo === 'ia'
              ? formatearMensaje(item.texto)
              : item.texto}
          </div>
        ))}

        {/* INDICADOR DE CARGA */}
        {cargando && (
          <div className="chat-mensaje bot">
            <Spinner
              animation="border"
              size="sm"
              className="me-2"
            />
            Nova está escribiendo...
          </div>
        )}

        <div ref={mensajesEndRef} />

      </div>

      {/* PREGUNTAS FRECUENTES */}
      <div className="chat-preguntas">

        <small className="text-muted fw-semibold">
          Preguntas frecuentes
        </small>

        <div className="d-flex flex-wrap gap-2 mt-2">

          {preguntasFrecuentes.map((pregunta) => (
            <Button
              key={pregunta}
              variant="outline-secondary"
              size="sm"
              className="rounded-pill btn-pregunta-frecuente"
              disabled={cargando}
              onClick={() => enviarMensaje(pregunta)}
            >
              {pregunta}
            </Button>
          ))}

        </div>

      </div>

      {/* FORMULARIO */}
      <Form
        className="chat-footer"
        onSubmit={handleSubmit}
      >

        <Form.Control
          type="text"
          placeholder="Escribí tu consulta..."
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          disabled={cargando}
        />

        <Button
          type="submit"
          disabled={cargando || !mensaje.trim()}
          aria-label="Enviar mensaje"
        >
          <BsSendFill />
        </Button>

      </Form>

    </div>
  )
}
