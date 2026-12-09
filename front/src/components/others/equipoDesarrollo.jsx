import { useState } from 'react'
import { Button, Modal } from 'react-bootstrap'
import {
  BsPeople,
  BsCodeSlash,
  BsPalette,
  BsDatabase,
  BsPieChart,
  BsShieldLock,
  BsStars,
  BsLinkedin,
  BsWhatsapp,
  BsEnvelope,
  BsArrowLeft,
} from 'react-icons/bs'
import './EquipoDesarrollo.css'
const areas = [
  {
    titulo: 'Arquitectura Frontend',
    etiqueta: 'Lógica e interfaz',
    descripcion:
      'Desarrollo de interfaces, arquitectura y estructura de la aplicación.',
    icono: BsCodeSlash,
    integrantes: ['Franco Perrone Rey', 'Guido Nicolás Roces'],
    destacado: null,
  },
  {
    titulo: 'Diseño UX/UI',
    etiqueta: 'Experiencia visual',
    descripcion:
      'Diseño de interfaces intuitivas y experiencias centradas en el usuario.',
    icono: BsPalette,
    integrantes: ['Andrea Barrera'],
    destacado: null,
  },
  {
    titulo: 'Infraestructura Backend',
    etiqueta: 'Datos y núcleo',
    descripcion:
      'Desarrollo de servicios, endpoints, seguridad y conexiones del sistema.',
    icono: BsDatabase,
    integrantes: ['Gabriel Fiasche'],
    destacado: null,
  },
  {
    titulo: 'Analítica & Data',
    etiqueta: 'Inteligencia de datos',
    descripcion: 'Análisis de información, procesamiento de métricas y datos.',
    icono: BsPieChart,
    integrantes: ['Rebeca Ronco', 'Paula Di Gregorio'],
    destacado: null,
  },
  {
    titulo: 'Control de Calidad (QA)',
    etiqueta: 'Calidad del sistema',
    descripcion:
      'Pruebas y validaciones para garantizar el correcto funcionamiento.',
    icono: BsShieldLock,
    integrantes: ['María Chiribao'],
    destacado: null,
  },
]

const datosIntegrantes = {
  'Franco Perrone Rey': {
    rol: 'Desarrollador Frontend',
    descripcion:
      'Responsable de la arquitectura y desarrollo de interfaces de usuario.',
    linkedin: 'francoperronerey1991',
    whatsapp: '9541165297111',
    email: 'fperronerey@gmail.com',
  },
  'Andrea Barrera': {
    rol: 'Diseñadora UX/UI',
    descripcion:
      'Especialista en investigación de usuarios, arquitectura de información, design systems y accesibilidad (Figma, Suite Adobe, Agile/Scrum).',
    linkedin: 'andrea-barrera-29838288',
    whatsapp: null,
    email: null,
  },
  'Gabriel Fiasche': {
    rol: 'Desarrollador Backend',
    descripcion: 'Responsable de la infraestructura y lógica del servidor.',
    linkedin: 'gabriel-fiasche',
    whatsapp: '5491134264951',
    email: 'gibarel@gmail.com',
  },
  'Guido Nicolás Roces': {
    rol: 'Desarrollador Frontend',
    descripcion: 'Responsable del desarrollo frontend.',
    whatsapp: '5491153131233',
    email: 'gnroces@gmail.com',
  },
  'María Chiribao': {
    rol: 'Control de Calidad (QA)',
    descripcion:
      'Responsable de verificar la calidad y funcionamiento del sistema.',
    linkedin: '',
    whatsapp: '',
    email: '',
  },
  'Paula Di Gregorio': {
    rol: 'BI, Data & IA',
    descripcion:
      'Responsable del análisis de datos, diseño de indicadores, dashboard en Power BI e integración del módulo de inteligencia artificial.',
    linkedin: 'paula-di-gregorio',
    whatsapp: '5491144400610',
    email: 'digregoriops@gmail.com',
  },
}

export default function EquipoDesarrollo() {
  const [mostrarModal, setMostrarModal] = useState(false)
  const [integranteSeleccionado, setIntegranteSeleccionado] = useState(null)

  const seleccionarIntegrante = (nombre, area) => {
    const datos = datosIntegrantes[nombre] || {}

    setIntegranteSeleccionado({
      nombre,
      area,
      rol: datos.rol || 'Integrante del equipo',
      descripcion: datos.descripcion || 'Información próximamente disponible.',
      linkedin: datos.linkedin || '',
      whatsapp: datos.whatsapp || '',
      email: datos.email || '',
    })
  }

  const volverAlEquipo = () => {
    setIntegranteSeleccionado(null)
  }

  const cerrarModal = () => {
    setMostrarModal(false)
    setIntegranteSeleccionado(null)
  }

  return (
    <>
      <Button
        className="btn-equipo-desarrollo"
        onClick={() => setMostrarModal(true)}
      >
        <BsPeople size={17} />
        <span>Equipo de desarrollo</span>
      </Button>

      <Modal
        show={mostrarModal}
        onHide={cerrarModal}
        centered
        size="xl"
        dialogClassName={`equipo-modal ${
          integranteSeleccionado ? 'perfil-activo' : ''
        }`}
        backdropClassName="equipo-backdrop"
      >
        <Modal.Header closeButton>
          <div className="equipo-modal-heading">
            {integranteSeleccionado && (
              <button
                type="button"
                className="btn-volver-equipo"
                onClick={volverAlEquipo}
                aria-label="Volver al equipo"
              >
                <BsArrowLeft />
              </button>
            )}

            <Modal.Title>
              <BsStars className="me-2" />
              {integranteSeleccionado
                ? 'Perfil del integrante'
                : 'Nuestro equipo de desarrollo'}
            </Modal.Title>
          </div>
        </Modal.Header>

        <Modal.Body>
          {/* VISTA PRINCIPAL */}
          <div
            className={`equipo-vista ${
              integranteSeleccionado ? 'equipo-vista-difuminada' : ''
            }`}
          >
            <p className="equipo-subtitulo">
              Las personas y áreas que hacen posible InnovaLab. Seleccioná un
              integrante para conocer más sobre él.
            </p>

            <div className="equipo-grid">
              {areas.map((area) => {
                const Icono = area.icono

                return (
                  <div key={area.titulo} className="equipo-card">
                    <div className="equipo-card-header">
                      <div className="equipo-icono">
                        <Icono size={21} />
                      </div>

                      <span className="equipo-etiqueta">{area.etiqueta}</span>
                    </div>

                    <h6 className="equipo-titulo">{area.titulo}</h6>

                    <p className="equipo-descripcion">{area.descripcion}</p>

                    <div className="equipo-integrantes">
                      {area.integrantes.map((nombre) => (
                        <button
                          key={nombre}
                          type="button"
                          className={`equipo-integrante ${
                            nombre === area.destacado
                              ? 'integrante-destacado'
                              : ''
                          }`}
                          onClick={() =>
                            seleccionarIntegrante(nombre, area.titulo)
                          }
                        >
                          <span className="integrante-punto">●</span>
                          <span>{nombre}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* PERFIL DEL INTEGRANTE */}
          {integranteSeleccionado && (
            <div className="perfil-overlay">
              <div className="perfil-tarjeta">
                {/* BOTÓN VOLVER */}
                <button
                  type="button"
                  className="btn-volver-equipo"
                  onClick={volverAlEquipo}
                >
                  <BsArrowLeft />
                </button>

                <div className="perfil-avatar">
                  <BsPeople size={36} />
                </div>

                <h4>{integranteSeleccionado.nombre}</h4>

                <span className="perfil-rol">{integranteSeleccionado.rol}</span>

                <div className="perfil-datos">
                  <div>
                    <span>Área de trabajo</span>
                    <strong>{integranteSeleccionado.area}</strong>
                  </div>

                  <div>
                    <span>Descripción</span>
                    <p>{integranteSeleccionado.descripcion}</p>
                  </div>
                </div>

                <div className="perfil-contacto">
                  <h6>Datos de contacto</h6>

                  {integranteSeleccionado.linkedin && (
                    <a
                      href={`https://www.linkedin.com/in/${integranteSeleccionado.linkedin}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <BsLinkedin />
                      LinkedIn
                    </a>
                  )}

                  {integranteSeleccionado.whatsapp && (
                    <a
                      href={`https://wa.me/${integranteSeleccionado.whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <BsWhatsapp />
                      WhatsApp
                    </a>
                  )}

                  {integranteSeleccionado.email && (
                    <a href={`mailto:${integranteSeleccionado.email}`}>
                      <BsEnvelope />
                      Email
                    </a>
                  )}

                  {!integranteSeleccionado.linkedin &&
                    !integranteSeleccionado.whatsapp &&
                    !integranteSeleccionado.email && (
                      <p className="perfil-sin-contacto">
                        Información de contacto próximamente disponible.
                      </p>
                    )}
                </div>
              </div>
            </div>
          )}
        </Modal.Body>
      </Modal>
    </>
  )
}
