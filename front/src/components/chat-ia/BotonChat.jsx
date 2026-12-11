
import { useState } from 'react'
import VentanaChat from './VentanaChat'
import './ChatFlotante.css'

export default function BotonChat() {
  const [chatAbierto, setChatAbierto] = useState(false)

  return (
    <div className="chat-flotante">

      {chatAbierto && (
        <VentanaChat
          onClose={() => setChatAbierto(false)}
        />
      )}

      <button
        className="chat-flotante-boton"
        onClick={() => setChatAbierto(!chatAbierto)}
        aria-label="Abrir chat Nova"
      >
        <img
          src="/nova-icon.png"
          alt="Nova"
        />
      </button>

    </div>
  )
}
