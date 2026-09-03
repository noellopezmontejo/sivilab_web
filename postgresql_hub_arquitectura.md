# Diseño Exhaustivo de Base de Datos (PostgreSQL) - Hub SIVILAB & BUET

Este documento detalla la estructura exhaustiva propuesta para la base de datos de integración en **PostgreSQL**, garantizando que **todos los datos recopilados por los formularios y procedimientos almacenados de SIVILAB** (y BUET) viajen y se almacenen sin pérdida de información.

Mantenemos el uso de `JSONB` para campos dinámicos o catálogos anidados, y establecemos una simetría estricta en los Semáforos.

---

## 1. Perfil de Empresa (`empresas`)
Basado en los campos reales capturados por SIVILAB (`CatEmpresa`).

| Campo PostgreSQL | Tipo | Equivalente SIVILAB | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID PK` | `CveEmpresa` | Identificador único universal. |
| `origen_sistema` | `VARCHAR(50)` | - | 'SIVILAB' o 'BUET'. |
| `rfc` | `VARCHAR(20)` | `RFC` | Registro Federal de Contribuyentes. |
| `nombre` | `VARCHAR(255)` | `Nombre` | Nombre o Razón Social oficial. |
| `actividad_economica_id`| `INTEGER` | `CveActividad` | Giro o actividad económica. |
| `tamano_empresa_id` | `INTEGER` | `CveNoTrab` | Rango de número de trabajadores. |
| `direccion_calle` | `VARCHAR(150)` | `Direccion` | Calle principal. |
| `direccion_num_ext` | `VARCHAR(20)` | `NumExterior` | Número exterior (e interior si aplica). |
| `codigo_postal` | `VARCHAR(30)` | `CodigoPostal` | CP. |
| `estado_id` | `INTEGER` | `CveEstados` | Catálogo de Entidades Federativas. |
| `municipio_id` | `INTEGER` | `CveMunicipios` | Catálogo de Municipios. |
| `telefono` | `VARCHAR(50)` | `Telefono` | Teléfono de contacto. |
| `email` | `VARCHAR(150)` | `Email` | Correo electrónico principal. |
| `rep_prestador_servicio`| `VARCHAR(150)` | `PSServicio` | Nombre del Prestador de Servicio. |
| `rep_puesto_prestador` | `VARCHAR(150)` | `PuestoPSS` | Puesto del Prestador. |
| `entrevistador_nombre` | `VARCHAR(150)` | `Entrevistador` | Nombre de quien entrevista. |
| `entrevistador_puesto` | `VARCHAR(150)` | `PuestoEntr` | Puesto del entrevistador. |
| `entrevistador_horario` | `VARCHAR(150)` | `HorarioEntr` | Horario de atención para entrevistas. |
| `entrevistador_dias` | `VARCHAR(150)` | `DiaEntr` | Días de entrevistas. |
| `folio_siisne` | `VARCHAR(50)` | `FolioSIISNE` | Folio oficial de integración federal. |
| **`estatus_semaforo`** | `VARCHAR(50)` | `(Lógica interna)` | **Simetría:** `ACTIVA`, `INACTIVA`, `EN_REVISION`, `VETADA`. |

---

## 2. Ofertas Laborales (`vacantes`)
Basado en los requerimientos exhaustivos de `Vacantes` en SIVILAB.

| Campo PostgreSQL | Tipo | Equivalente SIVILAB | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID PK` | `CveVacante` | Identificador único universal. |
| `empresa_id` | `UUID FK` | `CveEmpresa` | Llave foránea a `empresas`. |
| `no_vacante` | `VARCHAR(20)` | `NoVacante` | Folio visible de la vacante. |
| `ocupacion_id` | `INTEGER` | `CveOcupacion` | Catálogo del Puesto/Ocupación (SINCO). |
| `puesto_ofrecido` | `VARCHAR(150)` | `PuestoOfrecido` | Título descriptivo de la vacante. |
| `plazas_disponibles` | `INTEGER` | `NoPlazas` | Cantidad de puestos abiertos. |
| `salario_mensual` | `NUMERIC(10,2)`| `Salario` | Salario neto o bruto mensual. |
| `tipo_empleo_id` | `INTEGER` | `CveTipoEmp` | Temporal, Permanente, etc. |
| `turno_id` | `INTEGER` | `CveTurno` | Matutino, Vespertino, Nocturno, Mixto. |
| `horario_de` | `VARCHAR(100)` | `HorarioDe` | Hora de inicio (Ej. 09:00 AM). |
| `horario_a` | `VARCHAR(100)` | `HorarioA` | Hora de fin (Ej. 06:00 PM). |
| `escolaridad_min_id` | `INTEGER` | `CveEscolaridadMin`| Escolaridad mínima requerida. |
| `escolaridad_max_id` | `INTEGER` | `CveEscolaridadMax`| Escolaridad máxima esperada. |
| `edad_minima` | `INTEGER` | `Edad1` | Rango de edad inferior. |
| `edad_maxima` | `INTEGER` | `Edad2` | Rango de edad superior. |
| `sexo_id` | `INTEGER` | `CveSexo` | Indistinto, Femenino, Masculino. |
| `estado_civil_id` | `INTEGER` | `CveEdoCivil` | Soltero, Casado, Indistinto. |
| `experiencia_id` | `INTEGER` | `CveExperiencia` | Rango de meses/años de experiencia. |
| `estatura_req` | `VARCHAR(10)` | `Estatura` | Requerimiento físico si aplica. |
| `disp_viajar` | `BOOLEAN` | `Viajar` | ¿Requiere disponibilidad para viajar? |
| `disp_radicar` | `BOOLEAN` | `Radicar` | ¿Requiere cambiar de residencia? |
| `licencia_manejo_id` | `INTEGER` | `CveLicenciaManejo`| Tipo de licencia (Chofer, Automovilista). |
| `req_pasaporte` | `BOOLEAN` | `Pasaporte` | ¿Requiere pasaporte vigente? |
| `req_cartilla_militar` | `INTEGER` | `CveCartilla` | ¿Requiere cartilla liberada? |
| `actividades` | `TEXT` | `Actividades` | Funciones a desempeñar (Descripción larga). |
| `otros_requisitos` | `TEXT` | `OtrosReq` | Requisitos adicionales. |
| `prestaciones_ley` | `BOOLEAN` | `PrestacionesLey` | ¿Ofrece prestaciones de ley? |
| `otras_prestaciones` | `TEXT` | `OtrasPrest` | Vales, fondo de ahorro, bonos. |
| `fecha_registro` | `DATE` | `Fecha` | Fecha de creación. |
| `fecha_vigencia` | `DATE` | `Vigencia` | Fecha límite para aplicar. |
| **`estatus_semaforo`** | `VARCHAR(50)` | `Estatus` | **Simetría:** `VIGENTE`, `URGENTE`, `CUBIERTA`, `CADUCADA`, `CANCELADA`. |

---

## 3. Buscador de Empleo / Candidato (`candidatos`)
Recopila a profundidad el perfil sociodemográfico y profesional (`Solicitante`).

| Campo PostgreSQL | Tipo | Equivalente SIVILAB | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID PK` | `CveSolicitante` | Identificador único universal. |
| `curp` | `VARCHAR(18)` | `Curp` | Clave Única de Registro de Población. |
| `rfc` | `VARCHAR(15)` | `Rfc` | Registro Federal de Contribuyentes. |
| `nombre` | `VARCHAR(100)` | `Nombre` | Nombre(s). |
| `apellido_paterno` | `VARCHAR(100)` | `Paterno` | Apellido paterno. |
| `apellido_materno` | `VARCHAR(100)` | `Materno` | Apellido materno. |
| `fecha_nacimiento` | `DATE` | `Fechanac` | Para cálculo preciso de edad. |
| `sexo_id` | `INTEGER` | `CveSexo` | Femenino, Masculino, Otro. |
| `estado_civil_id` | `INTEGER` | `CveEdoCivil` | Estado civil actual. |
| `nacionalidad_id` | `INTEGER` | `CveNacionalidad` | Nacionalidad del buscador. |
| `direccion_calle` | `VARCHAR(150)` | `Direccion` | Domicilio actual. |
| `colonia` | `VARCHAR(100)` | `COLONIA` | Asentamiento / Colonia. |
| `codigo_postal` | `VARCHAR(10)` | `Cp` | Código postal. |
| `estado_id` | `INTEGER` | `CveEstado` | Entidad federativa de residencia. |
| `municipio_id` | `INTEGER` | `CveMunicipio` | Municipio de residencia. |
| `telefono` | `VARCHAR(50)` | `Telefono` | Teléfono principal o celular. |
| `email` | `VARCHAR(150)` | `Email` | Correo electrónico de contacto. |
| `escolaridad_id` | `INTEGER` | `CveEscolaridad` | Último grado de estudios. |
| `carrera_id` | `INTEGER` | `CveCarreras` | Profesión o carrera estudiada. |
| `estatus_estudio_id` | `INTEGER` | `Estactual` | Titulado, Trunco, Pasante. |
| `ocupacion_deseada_id`| `INTEGER` | `CveOcupacion` | Puesto principal que busca (SINCO). |
| `experiencia_anos` | `INTEGER` | `(Múltiples campos)`| Años de experiencia laboral. |
| `habilidades_json` | `JSONB` | `Habilidades` | Habilidades técnicas y blandas. |
| `idiomas_json` | `JSONB` | `(Tabla IdiomaSol)` | Arreglo de idiomas y porcentaje de dominio. |
| `licencia_manejo_id` | `INTEGER` | `CveLicenciaManejo`| Posee licencia y tipo. |
| `tiene_vehiculo` | `BOOLEAN` | `Motocicleta / Auto`| Disponibilidad de vehículo propio. |
| `disp_viajar_radicar` | `JSONB` | `(Disponibilidad)` | Puede viajar o cambiar de residencia. |
| `dependientes_econom` | `INTEGER` | `Dependientes` | Número de dependientes. |
| `expectativa_salarial`| `NUMERIC(10,2)`| `Ingresomensual` | Sueldo mínimo aceptado. |
| `fecha_registro` | `DATE` | `Fecha_Alta` | Cuándo se inscribió. |
| **`estatus_semaforo`**| `VARCHAR(50)` | `Estatus / EstatusAlta`| **Simetría:** `ACTIVO_BUSCANDO`, `EN_ENTREVISTAS`, `COLOCADO`, `SUSPENDIDO`. |

---

## 4. Postulaciones / Envíos (`postulaciones`)
La tabla transaccional donde los Candidatos aplican a las Vacantes.

| Campo PostgreSQL | Tipo | Equivalente SIVILAB | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID PK` | `CveAtencion` | ID del movimiento. |
| `vacante_id` | `UUID FK` | `CveVacante` | Oferta a la que se postula. |
| `candidato_id` | `UUID FK` | `CveSolicitante` | Buscador de empleo postulado. |
| `fecha_envio` | `TIMESTAMP` | `FechaEnvio` | Cuándo se generó la postulación. |
| `origen_postulacion` | `VARCHAR(50)` | `(Auto/Consejero)` | Si lo hizo SIVILAB (Consejero) o BUET (Autopostulación). |
| `motivo_rechazo_id` | `INTEGER` | `CveCausa` | Si la empresa rechaza, indica por qué. |
| **`estatus_semaforo`**| `VARCHAR(50)` | `Estatus` | **Simetría Crítica:** `ENVIADO`, `VISTO`, `ENTREVISTA`, `RECHAZADO`, `COLOCADO`. |

---

## 5. Buzón Transaccional (`buzon_sincronizacion`)
El motor de la integración. Aquí se registrarán en JSON los cambios de cualquier tabla anterior para ser absorbidos por el otro sistema.

| Campo PostgreSQL | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | `BIGSERIAL` | Identificador autoincremental de la cola de mensajes. |
| `sistema_origen` | `VARCHAR(50)` | `SIVILAB` o `BUET`. |
| `sistema_destino`| `VARCHAR(50)` | `SIVILAB` o `BUET`. |
| `entidad_tipo` | `VARCHAR(50)` | `EMPRESA`, `CANDIDATO`, `VACANTE`, `POSTULACION`. |
| `entidad_uuid` | `UUID` | ID universal del registro que cambió. |
| `evento_accion` | `VARCHAR(100)` | `CREAR`, `ACTUALIZAR`, `CAMBIO_SEMAFORO`. |
| **`payload`** | `JSONB` | El objeto completo (Ej. todos los campos de Vacante) en formato JSON. |
| `fecha_evento` | `TIMESTAMP` | Cuándo ocurrió el cambio. |
| `estatus_sync` | `VARCHAR(50)` | `PENDIENTE`, `EXITO`, `ERROR`. |
