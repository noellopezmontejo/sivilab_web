# Prompt de Especificación Técnica: Sistema Premium de Bolsa de Trabajo y Consejería de Empleo (SIVILAB Web)

Este prompt está diseñado para ser utilizado con un asistente de codificación de Inteligencia Artificial (o por un desarrollador senior) para generar, estructurar y programar el sistema web completo. Está adaptado para conectarse a una **Base de Datos SQL Server existente** con datos limpios y estructurados.

---

## 1. Contexto y Objetivos del Sistema

Desarrollar un sistema web premium para la **atención personalizada y gestión de bolsa de trabajo**. El sistema debe interactuar con una base de datos SQL Server existente (`dbempleos`) que ya contiene tablas y datos estructurados para solicitantes, empresas, vacantes, citas, atenciones, envíos (seguimiento) y catálogos.

El sistema debe soportar cinco roles principales:
1. **Buscador de Trabajo (Candidato)**: Consulta su solicitud, agenda citas, ve ofertas compatibles, se postula y ve su estatus.
2. **Empresa**: Registra su perfil, publica ofertas de empleo, recibe y gestiona postulaciones, y registra la colocación o rechazo de candidatos.
3. **Consejero de Empleo (Consejería)**: Gestiona citas, registra la atención física/virtual, realiza vinculaciones manuales de solicitantes a vacantes y da seguimiento.
4. **Estadística (Reportería)**: Consulta indicadores clave de rendimiento (KPIs), comparativas de metas contra colocaciones reales, agrupado por género, mes y unidad operativa.
5. **Administrador**: Gestión total del sistema, control de accesos, roles de usuarios internos, auditoría y mantenimiento de catálogos.

---

## 2. Estructura de la Base de Datos Existente (SQL Server)

El sistema debe conectarse a las siguientes tablas clave de SQL Server y respetar sus tipos de datos y relaciones:

*   **Usuarios del Sistema (Web e Internos):**
    *   `dbo.Usuarios_Web`: Administra el acceso web público. Campos clave: `Id`, `Nombre`, `Email`, `Contrasena` (hash), `Validado`, `Rol` (e.g., 'Candidato', 'Empresa').
    *   `dbo.Users`: Administra el personal de la institución (Administradores, Consejeros, Analistas de Estadística). Campos clave: `CveUser`, `user_name`, `password`, `Rol`, `Email`, `CveUnOperativa` (Unidad de enlace), `Activo`.
*   **Buscadores de Trabajo (Candidatos):**
    *   `dbo.Solicitante`: Almacena el perfil del candidato. Campos clave: `CveSolicitante`, `Folio`, `Nombre`, `Paterno`, `Materno`, `Curp`, `Rfc`, `Telefono`, `Fechanac`, `CveSexo`, `CveEdoCivil`, `CveOcupacion` (Código de ocupación perfilada), `Direccion`, `CveNacionalidad`, `CveSituacionMigratoria`.
    *   `dbo.DocumentoSolicitante`: Documentos cargados por el candidato (identificaciones, comprobantes, CV).
*   **Empresas y Vacantes:**
    *   `dbo.CatEmpresa`: Almacena los datos de la empresa. Campos clave: `CveEmpresa`, `Nombre` (Nombre comercial/Razón Social), `RFC`, `Email`, `Telefono`, `Password`, `FechaRegistro`.
    *   `dbo.Vacantes`: Ofertas de empleo publicadas por las empresas. Campos clave: `CveVacante`, `NoVacante`, `CveEmpresa`, `PuestoOfrecido`, `CveOcupacion` (Categoría de ocupación), `Salario`, `NoPlazas`, `HorarioDe`, `HorarioA`, `Estatus` (Activa/Inactiva), `CveEscolaridadMin`, `Edad1` (Edad Mínima), `Edad2` (Edad Máxima), `CveSexo`.
*   **Citas y Atenciones:**
    *   `dbo.CitaSolicitante`: Citas agendadas por los buscadores. Campos clave: `CveCita`, `CveSolicitante`, `CveUnOperativa`, `CveHorario`, `Fecha`, `CveEstatus` (1 = Pendiente, 2 = Completada, 3 = Cancelada).
    *   `dbo.AtencionSolicitante`: Registro detallado de la atención/consejería brindada al solicitante. Campos clave: `CveAtencion`, `CveSolicitante`, `CveUser` (Consejero que atiende), `Fecha`, `CveUnOperativa`, `CveEstatusCita` (2 = Atendido), `TiempoAtencion`, `CveExpediente`.
*   **Postulaciones y Colocación (Seguimiento):**
    *   `dbo.EnvioSeguimiento`: Registra la vinculación del solicitante con una vacante y el seguimiento del proceso. Campos clave: `CveEnvio`, `CveSolicitante`, `CveAtencion`, `CveVacante`, `FechaEnvio`, `Colocado` ('Y'/'N' o char), `FechaCol`, `Rechazado` ('Y'/'N'), `FechaRechazo`, `Observacion`, `Status` (4 = Colocado, 5 = Rechazado/No seleccionado).

---

## 3. Requerimientos Funcionales por Módulo

### A. Registro, Solicitud y Autenticación
*   **Acceso Unificado**: Login seguro para usuarios externos (Candidato/Empresa en `dbo.Usuarios_Web`) e internos (Admin/Consejero/Estadística en `dbo.Users`).
*   **Registro de Candidato**: Formulario dinámico por pasos para guardar información en `dbo.Solicitante`. Carga de currículum y documentos con registro en `dbo.DocumentoSolicitante`.
*   **Registro de Empresa**: Formulario de alta en `dbo.CatEmpresa` que incluye RFC, Razón Social, datos de contacto e industrias.

### B. Motor de Búsqueda y Emparejamiento (Match) Activo
*   **Dashboard del Candidato**: Al iniciar sesión con una solicitud activa, el sistema debe mostrar automáticamente ofertas de empleo (`dbo.Vacantes`) filtradas por:
    1.  **Código de Ocupación**: Coincidencia exacta o por grupo de `Solicitante.CveOcupacion` con `Vacantes.CveOcupacion`.
    2.  **Palabras Clave**: Match semántico del puesto deseado frente a `Vacantes.PuestoOfrecido`.
    3.  **Perfilamiento Adicional**: Rango de edad (`Edad1` y `Edad2`), escolaridad y género si la vacante los requiere.
*   **Filtros de Búsqueda Avanzados**: Búsqueda manual por ubicación, salario, escolaridad y palabras clave.

### C. Citas y Atenciones (Módulo de Consejería)
*   **Reserva de Citas**: El solicitante elige fecha y horario de cita (`dbo.CitaSolicitante`) asociándola a su Unidad Operativa (`CveUnOperativa`) más cercana.
*   **Bandeja del Consejero**:
    *   Visualizar las citas del día ordenadas por horario.
    *   Iniciar atención: Registra tiempos de atención (`TiempoInicial`, `TiempoFinal` en `dbo.AtencionSolicitante`) y abre el expediente del solicitante.
    *   **Canalización/Vinculación**: Durante la sesión de consejería, el consejero visualiza el Match de vacantes para el solicitante y genera un envío (`dbo.EnvioSeguimiento`), imprimiendo una carta de presentación en PDF si es requerido.

### D. Postulaciones y Proceso de Colocación
*   **Postulaciones Web**: El buscador puede postularse directamente a ofertas sugeridas. Esto genera un registro en `dbo.EnvioSeguimiento` con estatus inicial de "Postulado".
*   **Bandeja de la Empresa**:
    *   La empresa ve quiénes se han postulado a sus vacantes activas.
    *   Permite cambiar el estatus a "Entrevista", "Rechazado" (especificando motivo usando la lógica del catálogo de causas de rechazo) o "Colocado" (marcando `Colocado = Y`, `Status = 4` y registrando la fecha de colocación `FechaCol`).
*   **Cierre de Vacante**: Cuando se cubren las plazas disponibles (`Vacantes.NoPlazas`), la vacante cambia automáticamente su estatus a inactiva.

### E. Estadísticas y Reportes (Módulo de Estadística)
*   **Dashboard Analítico**:
    *   **Metas vs Real**: Indicadores interactivos que comparan las metas programadas (`dbo.AsignacionGlobalMetas`) con las colocaciones reales registradas en `dbo.EnvioSeguimiento` (donde `Status = 4`).
    *   **Indicadores Clave**: Total de Atendidos, Vinculados (Enviados) y Colocados (por mes, año, género, grupo de edad y Unidad Operativa).
    *   **Gráficos Interactivos**: Comparativas visuales mensuales y anuales (barras, líneas, donas) para exportación en formatos PDF y Excel.

---

## 4. Requerimientos No Funcionales y UI/UX (Aesthetics Premium)

*   **Arquitectura del Sistema**: Separación clara de backend (API REST en Node.js/C#) y frontend (Next.js/React).
*   **Conexión a Base de Datos**: Uso de un ORM (Prisma/Drizzle con soporte para SQL Server) o queries parametrizadas seguras para evitar inyección SQL. Manejar transacciones al registrar citas y atenciones concurrentes.
*   **Diseño Visual de Alto Impacto (WOW Factor)**:
    *   **Aparición Visual Premium**: Modo oscuro/claro con una paleta de colores sofisticada (azul cobalto, gris grafito, acentos esmeralda y oro suave en HSL).
    *   **Tipografía Moderna**: Uso de fuentes legibles como *Inter* u *Outfit*.
    *   **Micro-animaciones**: Transiciones suaves al cambiar de pestaña, efectos de hover interactivos en tarjetas de vacantes y animaciones sutiles al cargar estadísticas.
    *   **Glassmorphism**: Uso de fondos translúcidos y bordes finos con degradados para dar un aspecto moderno de panel SaaS (Software as a Service).
*   **SEO y Accesibilidad**:
    *   Títulos descriptivos y etiquetas semánticas HTML5 (`<header>`, `<main>`, `<section>`, `<article>`, `<footer>`).
    *   IDs únicos en los elementos interactivos para pruebas automatizadas.
    *   Diseño 100% responsivo para móviles y tabletas.

---

## 5. Ejemplo de Prompt de Ejecución para Generación de Código

> "Genera una aplicación web en Next.js con soporte de TypeScript y TailwindCSS que se conecte a una base de datos SQL Server existente. Diseña la interfaz con una estética premium tipo SaaS oscuro (glassmorphic, colores sofisticados, micro-transiciones). Implementa la autenticación leyendo de la tabla `dbo.Usuarios_Web` para usuarios externos y de `dbo.Users` para personal.
> 
> Desarrolla los dashboards específicos para:
> 1. **Buscador de Trabajo**: con buscador, recomendaciones automáticas basadas en `Solicitante.CveOcupacion` contra `Vacantes.CveOcupacion`, agenda de citas en `dbo.CitaSolicitante` y estatus de postulaciones en `dbo.EnvioSeguimiento`.
> 2. **Empresa**: para dar de alta ofertas de trabajo (`dbo.Vacantes`), ver candidatos y registrar la colocación de personas (cambiando el estado en `dbo.EnvioSeguimiento` a `Colocado = Y`, `Status = 4`).
> 3. **Consejero de Empleo**: con vista de citas diarias, registro de atención en `dbo.AtencionSolicitante` y vinculación rápida del solicitante con vacantes recomendadas.
> 4. **Estadística**: con gráficos interactivos (Recharts) que consulten las colocaciones mensuales, comparativas de metas contra reales, y segmentación por género y Unidad Operativa.
> 
> Todo el código debe estar modularizado, bien documentado, con manejo de errores y transacciones en SQL Server."
