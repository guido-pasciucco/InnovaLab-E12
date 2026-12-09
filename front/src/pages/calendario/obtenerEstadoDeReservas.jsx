const parsearFechaLocal = (valor) => {
  if (!valor) return null;
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;

  const str = String(valor).trim();
  // Si viene "YYYY-MM-DD HH:mm:ss" o "YYYY-MM-DDTHH:mm:ss" sin zona, lo armamos en hora local
  const match = str.match(
    /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/
  );
  if (match) {
    const [, anio, mes, dia, hora, min, seg = "0"] = match;
    return new Date(
      Number(anio),
      Number(mes) - 1,
      Number(dia),
      Number(hora),
      Number(min),
      Number(seg)
    );
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const obtenerEstadoEfectivo = (reserva, ahora = new Date()) => {
  const estadoBase = String(reserva?.estado || "programada")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_");

  // Si está cancelada o suspendida, no se cambia automáticamente
  if (estadoBase === "cancelada" || estadoBase === "suspendida") {
    return estadoBase;
  }

  const inicio = parsearFechaLocal(reserva?.fecha_hora_inicio);
  const fin = parsearFechaLocal(reserva?.fecha_hora_fin);

  if (!inicio || !fin) {
    return estadoBase;
  }

  if (ahora >= fin) {
    return "finalizada";
  }

  if (ahora >= inicio && ahora < fin) {
    return "en_curso";
  }

  return "programada";
};