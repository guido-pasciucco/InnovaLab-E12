import Badge from "react-bootstrap/Badge";
import "./SelectedBadge.css";

const CLASE_POR_ESTADO = {
  disponible: "badge-tono-exito",
  confirmada: "badge-tono-exito",
  resuelta: "badge-tono-exito",
  en_curso: "badge-tono-exito",
  programada: "badge-tono-programada",
  fuera_de_servicio: "badge-tono-peligro",
  mantenimiento: "badge-tono-aviso",
  cancelada: "badge-tono-peligro",
  finalizada: "badge-tono-finalizada",
};

const TEXTO_POR_ESTADO = {
  disponible: "Disponible",
  confirmada: "Confirmada",
  resuelta: "Resuelta",
  fuera_de_servicio: "Fuera de servicio",
  mantenimiento: "Mantenimiento",
  cancelada: "Cancelada",
  programada: "Programada",
  en_curso: "En curso",
  finalizada: "Finalizada",
};

function normalizarEstado(valor) {
  if (typeof valor !== "string") return "";

  return valor
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function formatearTexto(valor) {
  if (typeof valor !== "string" || !valor.trim()) {
    return "Sin estado";
  }

  return valor
    .trim()
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\p{L}/gu, (letra) => letra.toUpperCase());
}

function SelectedBadge({ bg, label }) {
  let claseTono;
  let texto;

  if (label === true) {
    claseTono = "badge-tono-exito";
    texto = "Activo";
  } else if (label === false) {
    claseTono = "badge-tono-peligro";
    texto = "Inactivo";
  } else {
    const clave = normalizarEstado(label);
    claseTono = CLASE_POR_ESTADO[clave] ?? "badge-tono-aviso";
    texto = TEXTO_POR_ESTADO[clave] ?? formatearTexto(label);
  }

  return (
    <Badge
      pill
      bg=""
      className={`selected-badge-pill ${claseTono} ${bg ? `bg-${bg}` : ""}`.trim()}
    >
      {texto}
    </Badge>
  );
}

export default SelectedBadge;