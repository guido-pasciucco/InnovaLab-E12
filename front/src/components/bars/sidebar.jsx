import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { Row, Col } from "react-bootstrap";
import {
  House,
  DoorOpen,
  Laptop,
  Calendar,
  Bell,
  People,
  List,
  ChevronLeft,
  ChevronRight,
  X,
  Info,
} from "react-bootstrap-icons";

export default function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  cantidadAlertas = 0,
}) {
  const { getRol } = useContext(AuthContext);
  const rol = getRol();

  const links = [
    { to: "/dashboard", label: "Inicio", icon: <House /> },
    { to: "/dashboard/espacios", label: "Espacios", icon: <DoorOpen /> },
    { to: "/dashboard/equipamiento", label: "Equipamiento", icon: <Laptop /> },
    { to: "/dashboard/actividades", label: "Actividades", icon: <List /> },
    { to: "/dashboard/calendario", label: "Calendario", icon: <Calendar /> },
    {
      to: "/dashboard/alertas",
      label: "Alertas",
      icon: (
        <span className="position-relative">
          <Bell />
          {cantidadAlertas > 0 && (
            <span className="badge-notificacion">
              {cantidadAlertas > 99 ? "99+" : cantidadAlertas}
            </span>
          )}
        </span>
      ),
    },
    {
      to: "/dashboard/chatia",
      label: "Consultas IA",
      icon: (
        <img
          src="/nova-icon.png"
          alt="Nova"
          width={19}
          height={19}
          style={{ objectFit: "contain" }}
        />
      ),
    },
    { to: "/dashboard/info", label: "Informacion", icon: <Info /> },
    ...(rol === 1
      ? [
          {
            to: "/dashboard/usuarios-y-roles",
            label: "Usuarios",
            icon: <People />,
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Fondo oscuro para dispositivos móviles */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`sidebar text-white p-3 d-flex flex-column background-primary ${
          mobileOpen ? "sidebar-open" : ""
        }`}
        style={{
          width: collapsed ? "103px" : "240px",
        }}
      >
        {/* Encabezado */}
        <Row className="align-items-center">
          <Col className="d-flex align-items-center gap-2">
            <img
              src="/image.png"
              alt="InnovaLab"
              width={collapsed ? 74 : 194}
              height={collapsed ? 74 : 94}
              style={{ objectFit: "contain", transition: "all 0.2s ease" }}
            />{" "}
          </Col>

          {/* Botón cerrar móvil */}
          <Col xs="auto" className="d-lg-none">
            <button
              type="button"
              className="btn btn-outline-light btn-sm"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar menú"
            >
              <X />
            </button>
          </Col>
        </Row>

        {!collapsed && (
          <>
            <h6 className="small text-secondary">Rol: {rol}</h6>
          </>
        )}

        {/* Contraer / expandir escritorio */}
        <button
          type="button"
          className="btn btn-outline-light btn-sm mt-4 d-none d-lg-block"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </button>

        {/* Navegación */}
        <ul className="nav flex-column mt-4 gap-2">
          {links.map((link) => (
            <li className="nav-item" key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === "/dashboard"}
                onClick={() => setMobileOpen(false)}
                className="nav-link text-white d-flex align-items-center gap-3"
                title={collapsed ? link.label : ""}
              >
                {link.icon}
                {!collapsed && <span>{link.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
