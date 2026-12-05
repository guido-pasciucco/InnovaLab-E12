# Dashboard de Gestión — InnovaLab Centro de Simulación
**Equipo:** BI, Data & IA  
**Herramienta:** Power BI Desktop  
**Archivo:** `Centro de simulación - Innovalab-dashboard-v2.pbix`
**Versión:** 2.0  
**Fuente de datos:** PostgreSQL en Supabase (`postgres`)

---

## Conexión a la base de datos

- **Host:** `aws-1-us-east-1.pooler.supabase.com`
- **Base de datos:** `postgres`
- **Puerto:** `5432`
- **Usuario:** `postgres.znxazwnuxcdaowzcvjgj`
- **SSL:** Destildar "Cifrar conexiones"
- **Modo de conectividad:** Importar

### Tablas cargadas
- `public.actividades`
- `public.alerta`
- `public.conflicto`
- `public.equipamiento`
- `public.espacio_historial`
- `public.espacios`
- `public.reserva_equipamiento`
- `public.reserva_espacio`
- `public.roles`
- `public.usuarios`

---

## Modelo de relaciones

Todas las relaciones son **Uno a Muchos (1:*)** con dirección de filtro cruzado **Único**.

| Tabla "uno" | Campo | Tabla "muchos" | Campo |
|---|---|---|---|
| `public espacios` | `id` | `public reserva_espacio` | `espacio_id` |
| `public espacios` | `id` | `public espacio_historial` | `espacio_id` |
| `public espacios` | `id` | `public equipamiento` | `espacio_habitual_id` |
| `public espacios` | `id` | `public conflicto` | `espacio_id` |
| `public actividades` | `id` | `public reserva_espacio` | `actividad_id` |
| `public actividades` | `id` | `public reserva_equipamiento` | `actividad_id` |
| `public equipamiento` | `id` | `public reserva_equipamiento` | `equipamiento_id` |
| `public usuarios` | `id` | `public actividades` | `responsable_id` |
| `public roles` | `id` | `public usuarios` | `rol_id` |

---

## Medidas DAX

### Página 1 — Resumen General

```dax
Actividades Programadas = 
CALCULATE(
    COUNTROWS('public actividades'),
    'public actividades'[estado] = "programada"
)
```

```dax
Espacios Disponibles = 
CALCULATE(
    COUNTROWS('public espacios'),
    'public espacios'[estado] = "disponible"
)
```

```dax
Equipamiento Fuera de Servicio = 
CALCULATE(
    COUNTROWS('public equipamiento'),
    'public equipamiento'[estado] = "fuera_de_servicio"
)
```

```dax
Alertas Activas = 
CALCULATE(
    COUNTROWS('public alerta'),
    'public alerta'[estado] = "activa"
)
```

### Página 2 — Espacios y Equipamiento

```dax
Horas Ocupadas = 
SUMX(
    'public reserva_espacio',
    DATEDIFF(
        'public reserva_espacio'[hora_inicio],
        'public reserva_espacio'[hora_fin],
        HOUR
    )
)
```

### Página 3 — Conflictos y Alertas

```dax
Conflictos Pendientes = 
CALCULATE(
    COUNTROWS('public conflicto'),
    'public conflicto'[resuelto] = FALSE
)
```

```dax
Actividades Sin Espacio = 
COUNTROWS(
    FILTER(
        'public actividades',
        'public actividades'[estado] = "programada" &&
        CALCULATE(COUNTROWS('public reserva_espacio')) = 0
    )
)
```

---

## Diseño — Paleta cromática InnovaLab

| Color | Hex | Uso |
|---|---|---|
| Azul oscuro | `#1D3343` | Fondo de páginas y tarjetas |
| Azul medio | `#035C80` | Barras, encabezados, títulos |
| Amarillo | `#FFCD02` | Acento — valores destacados, segundo dato |
| Blanco | `#FFFFFF` | Texto, tercer dato en gráficos |

**Tema aplicado:** colores en orden `#035C80` → `#FFCD02` → `#FFFFFF` → `#1D3343`

---

## Estructura del dashboard

### Página 1 — Resumen General
- 4 tarjetas KPI: Actividades Programadas, Espacios Disponibles, Equipamiento Fuera de Servicio, Alertas Activas
- Gráfico de anillos: actividades por estado
- Tabla: alertas activas (tipo, mensaje, fecha, estado)

### Página 2 — Espacios y Equipamiento
- Gráfico de barras horizontales: reservas por espacio
- Gráfico de barras apiladas: espacios por tipo y estado
- Gráfico de barras apiladas: equipamiento por categoría y estado
- Tabla: espacios con horas ocupadas (nombre, tipo, capacidad, estado, horas)

### Página 3 — Conflictos y Alertas
- Tarjeta: conflictos pendientes
- Tarjeta: actividades sin espacio asignado
- Gráfico de anillos: conflictos por tipo
- Tabla: detalle de conflictos pendientes
- Gráfico de barras: alertas por tipo y estado

---

## Notas de la versión 2.0
- Migración de Render (SQLite) a Supabase (PostgreSQL)
- Base de datos repoblada con espacios reales del Centro (Pisos 2, 3 y 4 — Sede 25 de Mayo 444)
- Todos los valores normalizados a minúscula en la base
- Paleta cromática oficial de InnovaLab aplicada
- Relación `conflicto → espacios` corregida (dirección invertida respecto a v1)

---

## Capturas — Dashboard v2

Las siguientes capturas corresponden a la versión 2 del dashboard, conectada a la base de datos real en Supabase con los espacios y equipamiento reales del Centro de Simulación (Sede 25 de Mayo 444, Pisos 2, 3 y 4).

**Página 1 — Resumen General**
![Resumen General](imagenes/PowerBi-pag1.png)
Vista ejecutiva con KPIs principales: actividades programadas, espacios disponibles, equipamiento fuera de servicio y alertas activas. Incluye distribución de actividades por estado y tabla de alertas activas en tiempo real.

**Página 2 — Espacios y Equipamiento**
![Espacios y Equipamiento](imagenes/PowerBi-pag2.png)
Análisis operativo de la infraestructura del Centro. Muestra el ranking de espacios más reservados, distribución por tipo y estado, equipamiento por categoría y horas ocupadas acumuladas del mes en curso.

**Página 3 — Conflictos y Alertas**
![Conflictos y Alertas](imagenes/PowerBi-pag3.png)
Monitoreo de incidencias operativas. Incluye conflictos pendientes de resolución, actividades sin espacio asignado, distribución de conflictos por tipo y detalle de alertas activas.

---

*Equipo BI, Data & IA — InnovaLab*
