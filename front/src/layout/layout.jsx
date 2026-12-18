import { Outlet } from 'react-router-dom'
import Topbar from '../components/bars/topbar'
import Sidebar from '../components/bars/sidebar'
import { useContext, useState, useEffect } from 'react'
import { List } from 'react-bootstrap-icons'
import EquipoDesarrollo from '../components/others/equipoDesarrollo'
import { getAlertas, getAlertasActivas } from '../services/apiRoutes'
import { AuthContext } from '../context/AuthContext'
import { toast } from 'react-toastify'
import BotonChat from '../components/chat-ia/BotonChat'

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cantidadAlertas, setCantidadAlertas] = useState(0)

  const { getTokken } = useContext(AuthContext)

  useEffect(() => {
    const tokkenActual = getTokken();

    if (!tokkenActual || tokkenActual === "null" || tokkenActual === "undefined") {
      setCantidadAlertas(0);
      return;
    }

    let cancelado = false;

    const getCantidadAlertas = async () => {
      try {
        const alertas = await getAlertas(tokkenActual);
        if (cancelado) return;

        const listaAlertas = Array.isArray(alertas)
          ? alertas
          : Array.isArray(alertas?.data)
            ? alertas.data
            : Array.isArray(alertas?.alertas)
              ? alertas.alertas
              : [];

        const alertasActivas = listaAlertas.filter(
          (alerta) => alerta.estado?.toLowerCase() === "activa"
        );
        setCantidadAlertas(alertasActivas.length);
      } catch (error) {
        if (cancelado || error.response?.status === 401) {
          setCantidadAlertas(0);
          return;
        }
        console.error("Error al obtener alertas:", error);
      }
    };

    getCantidadAlertas();

    return () => {
      cancelado = true;
    };
  }, [getTokken]);

  return (
    <div>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        cantidadAlertas={cantidadAlertas}
      />

      <main
        className="main-content"
        style={{
          marginLeft: collapsed ? '103px' : '240px',
          padding: '30px',
          transition: 'margin-left 0.3s ease',
        }}
      >
        {/* Menú hamburguesa */}
        <button
          className="btn btn-secondary d-lg-none mb-3 w-100"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
        >
          <List size={24} />
        </button>

        <Topbar />
        <Outlet />
      </main>
      <BotonChat />
    </div>
  )
}
