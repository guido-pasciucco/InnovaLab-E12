
import { Table, Button, Spinner, Pagination } from "react-bootstrap";
import { FaEdit, FaTrash, FaCheckCircle } from "react-icons/fa";
import SelectedBadge from "../badges/SelectedBadge";
import { useEffect, useState } from "react";

function TablaGeneral({
  datos = [],
  showSpinner = false,
  onEditar = null,
  onEliminar = null,
  onResolver = null,
  registrosPorPagina = 10,
}) {
  const [resolviendoId, setResolviendoId] = useState(null);
  const [paginaActual, setPaginaActual] = useState(1);

  // const registrosPorPagina = 3;

  const totalPaginas = Math.ceil(datos.length / registrosPorPagina);

  // Evita quedar en una página vacía si se eliminan registros.
  useEffect(() => {
    setPaginaActual((pagina) =>
      Math.min(pagina, Math.max(1, totalPaginas))
    );
  }, [totalPaginas]);

  const indiceInicial = (paginaActual - 1) * registrosPorPagina;
  const datosPaginados = datos.slice(
    indiceInicial,
    indiceInicial + registrosPorPagina
  );

  if (showSpinner) {
    return (
      <div className="d-flex justify-content-center p-4">
        <Spinner animation="border" />
      </div>
    );
  }

  if (!datos.length) {
    return <p className="text-muted text-center">No hay registros.</p>;
  }

  const columnas = Object.keys(datos[0]);
  const mostrarAcciones = onEditar || onEliminar || onResolver;

  const formatearFecha = (valor) => {
    if (!valor) return valor;

    const fecha = String(valor).match(
      /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/
    );

    if (!fecha) return valor;

    const [, anio, mes, dia, hora, minuto] = fecha;

    return `${dia}/${mes}/${anio} ${hora}:${minuto}`;
  };

  const columnasFecha = [
    "fecha",
    "fecha_creacion",
    "fecha_inicio",
    "created_at",
    "updated_at",
    "deleted_at",
  ];

  const handleResolver = async (dato) => {
    try {
      setResolviendoId(dato.id);
      await onResolver(dato);
    } finally {
      setResolviendoId(null);
    }
  };

  return (
    <>
      <Table responsive hover className="table shadow-sm">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna}>
                {columna === "created_at"
                  ? "creado_el"
                  : columna === "updated_at"
                    ? "actualizado_el"
                    : columna}
              </th>
            ))}

            {mostrarAcciones && (
              <th className="text-center">Acciones</th>
            )}
          </tr>
        </thead>

        <tbody>
          {datosPaginados.map((dato, index) => (
            <tr key={dato.id ?? index}>
              {columnas.map((columna) => (
                <td key={columna}>
                  {columna === "estado" || columna === "activo" ? (
                    <SelectedBadge label={dato[columna]} />
                  ) : typeof dato[columna] === "object" &&
                    dato[columna] !== null ? (
                    Array.isArray(dato[columna]) ? (
                      dato[columna].join(" - ")
                    ) : (
                      Object.values(dato[columna]).join(" - ")
                    )
                  ) : columnasFecha.includes(columna) && dato[columna] ? (
                    formatearFecha(dato[columna])
                  ) : (
                    String(dato[columna] ?? "-")
                  )}
                </td>
              ))}

              {mostrarAcciones && (
                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    {onResolver &&
                      dato.estado?.toLowerCase() !== "resuelta" && (
                        <Button
                          variant="outline-success"
                          size="sm"
                          title="Marcar como resuelta"
                          disabled={resolviendoId === dato.id}
                          onClick={() => handleResolver(dato)}
                        >
                          {resolviendoId === dato.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <FaCheckCircle />
                          )}
                        </Button>
                      )}

                    {onEditar && (
                      <Button
                        variant="outline-primary"
                        size="sm"
                        title="Modificar"
                        onClick={() => onEditar(dato)}
                      >
                        <FaEdit />
                      </Button>
                    )}

                    {onEliminar && (
                      <Button
                        variant="outline-danger"
                        size="sm"
                        title="Eliminar"
                        onClick={() => onEliminar(dato)}
                      >
                        <FaTrash />
                      </Button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>

      {/* PAGINACIÓN */}
      {totalPaginas > 1 && (
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 mt-3">
          <small className="text-muted">
            Mostrando {indiceInicial + 1}-
            {Math.min(indiceInicial + registrosPorPagina, datos.length)} de{" "}
            {datos.length} registros
          </small>

          <Pagination className="mb-0">
            <Pagination.Prev
              disabled={paginaActual === 1}
              onClick={() => setPaginaActual((prev) => prev - 1)}
            />

            {Array.from({ length: totalPaginas }, (_, index) => (
              <Pagination.Item
                key={index + 1}
                active={paginaActual === index + 1}
                onClick={() => setPaginaActual(index + 1)}
              >
                {index + 1}
              </Pagination.Item>
            ))}

            <Pagination.Next
              disabled={paginaActual === totalPaginas}
              onClick={() => setPaginaActual((prev) => prev + 1)}
            />
          </Pagination>
        </div>
      )}
    </>
  );
}

export default TablaGeneral;
