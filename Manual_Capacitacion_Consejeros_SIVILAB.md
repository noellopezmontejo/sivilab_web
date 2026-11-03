# SIVILAB • Sistema Estatal de Empleo Chiapas
## Manual Operativo y Guía de Usuario por Secciones y Pantallas
### Plataforma de Información de Vinculación Laboral (Versión 3.0)

---

> **Propósito Institucional:**  
> Este manual constituye la guía oficial de capacitación y operación estandarizada para **Consejeros de Empleo**, **Concertadores**, **Coordinadores de Unidad Regional** y **Personal de Atención Ciudadana** del Servicio Nacional de Empleo en Chiapas (SNE / STPS). Su objetivo es describir a detalle cada una de las pantallas, formularios, flujos de trabajo y reglas normativas implementadas en el sistema digital **SIVILAB**.

---

## Índice General de Módulos

1. [Módulo 1: Portal Oficial de Inicio y Trámites Ciudadanos](#1-módulo-1-portal-oficial-de-inicio-y-trámites-ciudadanos)
2. [Módulo 2: Inicio de Sesión y Autenticación Segura (OTP)](#2-módulo-2-inicio-de-sesión-y-autenticación-segura-otp)
3. [Módulo 3: Panel Central de Consejería Laboral y Búsqueda Universal](#3-módulo-3-panel-central-de-consejería-laboral-y-búsqueda-universal)
4. [Módulo 4: Expediente Digital del Buscador (Perfil Integral)](#4-módulo-4-expediente-digital-del-buscador-perfil-integral)
5. [Módulo 5: Solicitud Activa de Empleo y Diccionario de Lenguaje Inclusivo](#5-módulo-5-solicitud-activa-de-empleo-y-diccionario-de-lenguaje-inclusivo)
6. [Módulo 6: Motor de Compatibilidad (Match Engine) y Mapa Interactivo](#6-módulo-6-motor-de-compatibilidad-match-engine-y-mapa-interactivo)
7. [Módulo 7: Regla de Límites de Envíos y Talón Oficial de Postulación](#7-módulo-7-regla-de-límites-de-envíos-y-talón-oficial-de-postulación)
8. [Módulo 8: Atención Ciudadana, Citas y Call Center](#8-módulo-8-atención-ciudadana-citas-y-call-center)
9. [Módulo 9: Bandejas de Seguimiento, Alertas Tempranas y Chat Interno](#9-módulo-9-bandejas-de-seguimiento-alertas-tempranas-y-chat-interno)
10. [Módulo 10: Portal de Empresas y Publicación de Ofertas Laborales](#10-módulo-10-portal-de-empresas-y-publicación-de-ofertas-laborales)
11. [Módulo 11: Eventos, Ferias de Empleo y Jornadas de Reclutamiento](#11-módulo-11-eventos-ferias-de-empleo-y-jornadas-de-reclutamiento)
12. [Módulo 12: Auditoría del Sistema, Bitácora Forense y Gobernanza](#12-módulo-12-auditoría-del-sistema-bitácora-forense-y-gobernanza)
13. [Preguntas Frecuentes (FAQ) y Resolución de Incidencias](#13-preguntas-frecuentes-faq-y-resolución-de-incidencias)

---

## 1. Módulo 1: Portal Oficial de Inicio y Trámites Ciudadanos

### 1.1 Descripción General de la Pantalla
El portal de inicio (`/sivilab/`) es la cara pública del SNE Chiapas. Integra la identidad visual del Gobierno del Estado (colores Guinda, Dorado y Verde Jade/Beige), avisos de privacidad y los accesos principales distribuidos en tres grandes áreas de atención:

![Portal Oficial de Empleo SIVILAB](manual_assets/01_portal_inicio.png)
*Figura 1.1: Portada oficial de SIVILAB con acceso a Buscador de Trabajo, Portal Empresas y Consejería Laboral.*

### 1.2 Puertas de Entrada del Sistema
* **Buscador de Trabajo:** Dirigido a ciudadanos chiapanecos que buscan registrar su currículum, consultar vacantes activas y agendar citas de orientación.
* **Portal Empresas:** Acceso para empleadores y directores de recursos humanos para publicar vacantes y calificar postulantes canalizados.
* **Consejería Laboral:** Consola de operación interna para personal facultado del Servicio Nacional de Empleo.

---

## 2. Módulo 2: Inicio de Sesión y Autenticación Segura (OTP)

### 2.1 Mecanismo de Seguridad por Código OTP
Para garantizar el cumplimiento de la Ley General de Protección de Datos Personales, el sistema no almacena contraseñas vulnerables para el acceso del personal operativo. En su lugar, utiliza un sistema de **Código de Seguridad de Un Solo Uso (OTP)** de 6 dígitos enviado por correo electrónico institucional.

![Inicio de Sesión OTP](manual_assets/02_login_otp.png)
*Figura 2.1: Captura de correo institucional para emisión de código de seguridad de 6 dígitos.*

### 2.2 Procedimiento Paso a Paso
1. En la portada principal, ingresar a **Consejería Laboral** $\rightarrow$ **Módulo de Atención**.
2. Capturar el correo electrónico asignado (ej. `nombre.apellido@sivilab.gob.mx`).
3. Hacer clic en **"ENVIAR CÓDIGO"**.
4. Consultar la bandeja de entrada institucional y copiar el código de 6 dígitos recibido.
5. Introducir el código antes de 10 minutos para iniciar la sesión de trabajo.

> [!IMPORTANT]
> **Horario Operativo:** Por directriz administrativa, los usuarios operativos (Consejeros y Personal de Apoyo) pueden iniciar sesión únicamente de **08:00 a 16:00 horas** de lunes a viernes. Los administradores y coordinadores disponen de acceso 24/7.

---

## 3. Módulo 3: Panel Central de Consejería Laboral y Búsqueda Universal

### 3.1 Funciones Principales del Tablero
Al ingresar al panel (`/consejero`), el consejero dispone de:
* **Buscador Rápido Universal:** Búsqueda en tiempo real por Folio SIISNE/SILAP (ej. `23883653`), CURP oficial a 18 dígitos o Nombre/Apellidos.
* **Botón "+ Nuevo Candidato":** Formulario rápido para dar de alta en ventanilla a un buscador de primera vez.
* **Tarjeta "Gestionar Empresa":** Búsqueda de razones sociales por RFC o nombre comercial y botón **"+ Nueva Empresa"**.
* **Agenda de Citas del Día:** Listado cronológico de buscadores con cita confirmada en la unidad.

```mermaid
graph TD
    A[Buscador Rápido: CURP / Folio] --> B{¿Existe en BD?}
    B -- Sí --> C[Cargar Expediente Activo]
    B -- No --> D[Botón '+ Nuevo Candidato']
    D --> E[Captura Inicial de Datos]
    E --> C
    C --> F[Actualizar Solicitud de Empleo]
    F --> G[Ejecutar Match Engine]
    G --> H[Imprimir Talón de Postulación]
```

---

## 4. Módulo 4: Expediente Digital del Buscador (Perfil Integral)

### 4.1 Pestañas del Expediente
El expediente digital reúne la información integral del buscador en cinco pestañas:

![Perfil del Candidato en SIVILAB](manual_assets/03_perfil_candidato.png)
*Figura 4.1: Modal Perfil del Candidato con datos personales, domicilio y pestañas de perfilamiento.*

| Pestaña | Contenido y Campos | Obligatoriedad | Finalidad Operativa |
| :--- | :--- | :--- | :--- |
| **1. Datos Personales** | Folio SIISNE, CURP, NSS, Nombre, Apellidos, Fecha Nacimiento, Edad, Sexo, Domicilio (CP, Municipio, Colonia, Calle). | **Obligatorio** | Identificación oficial y cálculo de proximidad geográfica. |
| **2. Estudios** | Nivel máximo alcanzado, Estatus (Trunco, Pasante, Titulado), Carrera técnica o profesional. | **Obligatorio** | Filtro de escolaridad para requisitos patronales. |
| **3. E. Socioeconómico y Primera Infancia** | Hijos menores de 6 años, personas dependientes, jefatura de familia, necesidades de guardería. | **Opcional** | Canalización a apoyos complementarios y horarios compatibles. |
| **4. Abriendo Espacios** | Discapacidad (Motriz, Visual, Auditiva, Intelectual, Psicosocial), Adultos mayores (60+), Migrantes. | **Especial** | Vinculación preferente con empresas con distintivo inclusivo. |
| **5. Perfilamiento** | Evaluación de aptitudes blandas, experiencia técnica y aspiraciones salariales. | **Obligatorio** | Alimenta las ponderaciones del algoritmo Match Engine. |

> [!TIP]
> **Guardar Cambios y Bitácora:** Al concluir cualquier modificación en el expediente del buscador, se debe presionar el botón verde **"GUARDAR CAMBIOS Y BITÁCORA"** para salvaguardar los datos y generar la entrada de auditoría correspondiente.

---

## 5. Módulo 5: Solicitud Activa de Empleo y Diccionario de Lenguaje Inclusivo

### 5.1 Gestión de Solicitudes y Unicidad
Para que un candidato pueda ser postulado a una vacante, el sistema requiere que tenga una **Solicitud Activa**:

![Solicitud de Empleo Activa con Lenguaje Inclusivo](manual_assets/04_solicitud_empleo.png)
*Figura 5.1: Formulario de solicitud activa con sugerencias automáticas de lenguaje inclusivo y selección de competencias.*

* **Regla de Cierre Automático:** Al generar una nueva solicitud, el sistema cierra automáticamente la solicitud anterior para evitar inconsistencias en las estadísticas del SNE.
* **Diccionario de Ocupaciones y Lenguaje Inclusivo:** Al escribir el puesto de interés, SIVILAB despliega automáticamente sugerencias con lenguaje no discriminatorio (ej. *"Personal de Clínica / Investigación"* en vez de denominaciones excluyentes). El consejero puede adoptar la sugerencia con un clic en el icono de verificación.
* **Competencias Laborales:** Permite agregar competencias clave presionando `[Enter]`, `[Tab]` o `[,]`, guardándose en tiempo real.

---

## 6. Módulo 6: Motor de Compatibilidad (Match Engine) y Mapa Interactivo

### 6.1 Algoritmo de Emparejamiento
El **SNE Match Engine** calcula la afinidad entre el perfil del candidato y las ofertas de empleo disponibles:

![Match Engine de Candidatos Compatibles](manual_assets/05_match_engine.png)
*Figura 6.1: Resultados del motor de compatibilidad con % Match, botones de desglose y acción de vinculación.*

### 6.2 Componentes de la Tarjeta de Compatibilidad
* **Indicador de % Match:** Medidor porcentual de afinidad (ej. `50.5% MATCH`).
* **Botón "PERFIL":** Despliega el currículum condensado del candidato para revisión rápida.
* **Botón "SOLICITUD":** Muestra las condiciones requeridas por el candidato (sueldo pretendido, turnos).
* **Botón "DESGLOSE":** Desglosa puntaje por puntaje:
  * Coincidencia de Ocupación: 30%
  * Coincidencia de Escolaridad: 25%
  * Experiencia Comprobada: 25%
  * Proximidad Geográfica: 20%
* **Mapa Leaflet con Pines de Color:**
  * **Pin Rojo:** Ubicación exacta de la empresa empleadora.
  * **Pin Azul:** Domicilio del candidato.
  * Permite validar que el tiempo y costo de traslado no comprometan la permanencia laboral del buscador.
* **Botón "VINCULAR CANDIDATO":** Abre el proceso formal de postulación y generación de talón.

---

## 7. Módulo 7: Regla de Límites de Envíos y Talón Oficial de Postulación

### 7.1 Regla Oficial de Límites Máximos de Envíos
Conforme a la normatividad del SNE, el sistema impone límites estrictos para evitar la saturación de las vacantes:

| Plazas en la Vacante | Límite Máximo de Canalizaciones Activas | Acción del Sistema al Alcanzar el Límite |
| :---: | :---: | :--- |
| **1 Plaza** | **2 Candidatos** | Bloquea vinculaciones adicionales hasta que la empresa reporte un rechazo. |
| **2 a 3 Plazas** | **3 Candidatos por Plaza** | Ejemplo: Para 2 plazas, admite hasta 6 candidatos postulados. |
| **4 o más Plazas** | **5 Candidatos por Plaza** | Vacantes de reclutamiento masivo autorizadas. |

### 7.2 Emisión del Formato Oficial: Talón de Postulación
El Talón de Postulación es el documento membretado que el buscador lleva impreso (o en PDF en su dispositivo móvil) para presentarse a la entrevista de trabajo:

![Talón Oficial de Postulación Membretado](manual_assets/06_talon_postulacion.png)
*Figura 7.1: Formato oficial con logotipos de Gobierno de Chiapas, STPS, SNE, datos de empresa y talón desprendible.*

### 7.3 Estructura del Talón Membretado
1. **Encabezado Institucional:** Logotipos oficiales de la Secretaría del Trabajo y Previsión Social (STPS), Servicio Nacional de Empleo (SNE) y Secretaría de Economía y del Trabajo del Gobierno de Chiapas.
2. **Datos de la Unidad y Fecha:** Unidad Central u Oficina Regional (ej. Tuxtla Gutiérrez, Chiapas a 29 de Octubre de 2026).
3. **Datos de la Empresa:** Razón social, persona de contacto de Recursos Humanos, domicilio y teléfono.
4. **Candidato y Puesto:** Nombre completo del buscador y puesto postulado.
5. **Firma Oficial y Regla de Apellidos Completos:**
   * El documento asienta el **nombre completo con apellidos** del Consejero de Empleo titular.
   * Si la postulación la realiza personal de apoyo o servicio social (`Apoyo_Consejero`), el formato estampa el nombre y cargo del Consejero Titular o Coordinador de la Unidad responsable.
6. **Talón de Control Inferior Desprendible:**
   * Casillas de resultado para la empresa: `[ACEPTADO (SI / NO)]`, `[EN PROCESO DE SELECCIÓN]`.
   * Espacio formal para sello y firma del empleador.
7. **Botones de Acción:** **"Imprimir"**, **"Descargar PDF"** y **"Cerrar"**.

---

## 8. Módulo 8: Atención Ciudadana, Citas y Call Center

### 8.1 Operación de la Línea Ciudadana
Ubicado en la ruta `/atencion-ciudadana` (y `/callcenter`), este módulo atiende llamadas de orientación y recepción presencial:
* **Agenda Diaria:** Filtrado de citas por unidad, consejero, fecha y estatus (Programada, En Atención, Atendida, Cancelada).
* **Registro de Llamada al Expediente:** Registro de llamadas ciudadanas con tipificación oficial del motivo:
  * Dudas de Bolsa de Trabajo y Programas.
  * Solicitud o Reagendamiento de Citas.
  * Quejas, Sugerencias o Información de Ferias.
* **Bandeja de Prospectos:** Directorio de ciudadanos interesados que requieren contacto telefónico para completar su registro en los módulos físicos del SNE.

---

## 9. Módulo 9: Bandejas de Seguimiento, Alertas Tempranas y Chat Interno

### 9.1 Bandeja de Buscadores
* **Citados sin postulación:** Buscadores que asistieron a su cita pero no concluyeron vinculación a una vacante.
* **Citados en eventos:** Asistentes a ferias o talleres que requieren seguimiento.
* **Postulados en proceso:** Candidatos en espera de respuesta por parte de la empresa (plazo estándar: 3 a 5 días).
* **Postulados rechazados:** Registro del motivo de rechazo en catálogo (falta de experiencia, perfil escolar, aspiración salarial, inasistencia) para reorientar al candidato.
* **Postulados colocados:** Candidatos que obtuvieron el empleo formal; se registra fecha de inicio y salario real contratado.

### 9.2 Alertas y Pruebas Psicométricas
* **Alertas Tempranas:** Notificaciones rojas de citas vencidas, vacantes por expirar sin postulantes y canalizaciones estancadas.
* **Psicometría en Línea:** Envío automático de enlaces de evaluación psicométrica al correo del buscador con seguimiento en tiempo real.
* **Chat Interno de Consejeros:** Sistema de mensajería instantánea para intercambio de perfiles y cartera compartida entre unidades regionales.

---

## 10. Módulo 10: Portal de Empresas y Publicación de Ofertas Laborales

### 10.1 Gestión Patronal
Accesible en `/empresa` y `/ofertas`:
* **Alta y Validación de Empresas:** RFC, actividad económica (INEGI), número de trabajadores y datos de contacto de recursos humanos.
* **Publicación de Vacantes:**
  * Puesto ofrecido, vacantes disponibles, sueldo neto mensual.
  * Tipo de contrato (Determinado, Indeterminado, Capacitación Inicial).
  * Horario, prestaciones (Ley, Superiores).
  * Dirección georreferenciada para el mapa.
* **Seguimiento a Candidatos:** La empresa puede acceder a los expedientes canalizados y reportar en línea la contratación o el motivo de no selección.

---

## 11. Módulo 11: Eventos, Ferias de Empleo y Jornadas de Reclutamiento

### 11.1 Coordinación Masiva (`/eventos`)
* **Calendario de Convocatorias:** Publicación de Ferias Nacionales de Empleo, Jornadas Específicas y Talleres para Buscadores.
* **Prerregistro Ciudadano:** Generación de pase digital de acceso con código QR para entrada ágil a los recintos.
* **Directorio de Empresas Participantes:** Asignación de módulos físicos y vinculación de las ofertas de la jornada.

---

## 12. Módulo 12: Auditoría del Sistema, Bitácora Forense y Gobernanza

### 12.1 Bitácora Inmutable en Tiempo Real (`/admin`)
Conforme a la normativa de la Secretaría de la Honestidad y Función Pública del Estado de Chiapas, el sistema registra cada evento operativo:

![Auditoría del Sistema SIVILAB](manual_assets/07_auditoria_sistema.png)
*Figura 12.1: Bitácora forense de auditoría con tipo de operación, justificación registrada, IP y visualizador de payload.*

| Columna en Pantalla | Datos Auditados | Finalidad Institucional |
| :--- | :--- | :--- |
| **FECHA / HORA** | Estampa inalterable del servidor (UTC y hora local Chiapas). | Certeza cronológica de las acciones ejecutadas. |
| **USUARIO RESPONSABLE** | Nombre del funcionario, identificador y rol administrativo. | Identificación precisa del servidor público operador. |
| **OPERACIÓN** | `+ ALTA / POST`, `✏️ CAMBIO / PUT`, `🗑️ BAJA / DELETE`. | Tipificación clara del tipo de modificación en base de datos. |
| **MÓDULO / ACCIÓN** | Entidad y número de folio (ej. *Vacantes ID: #115514*, *Solicitante ID: #123077*). | Trazabilidad del ciclo de vida del registro. |
| **MOTIVO / JUSTIFICACIÓN** | Texto obligatorio capturado por el usuario justificando el cambio. | Evita alteraciones discrecionales a salarios o perfiles. |
| **IP / ESTADO** | Dirección IP origen de la terminal y respuesta HTTP (`HTTP 200`). | Ubicación de la red interna o remota del acceso. |
| **DETALLE (BOTÓN)** | Visualizador del payload JSON completo antes y después del cambio. | Comparativa técnica para revisiones de control interno. |

> [!CAUTION]
> **Obligatoriedad del Motivo de Modificación:** Toda modificación a una vacante activa (cambio de salario, plazas, requisitos) o expediente ciudadano requiere capturar un motivo explícito de al menos 10 caracteres. Dicho motivo queda asentado permanentemente en la bitácora pública de auditoría.

---

## 13. Preguntas Frecuentes (FAQ) y Resolución de Incidencias

### P1: ¿Por qué en la firma del talón impreso figura el nombre de mi supervisor y no el mío?
**Respuesta:** Conforme al Manual de Procedimientos y Auditoría del SNE Chiapas, si tu rol asignado es `Apoyo_Consejero` (personal de servicio social o apoyo administrativo), las canalizaciones oficiales hacia empresas externas deben estar avaladas por la firma y cargo del Consejero Titular o Coordinador responsable de la oficina.

### P2: ¿Por qué el sistema no me permite enviar un tercer candidato a una vacante de 1 plaza?
**Respuesta:** Porque el sistema aplica la regla federal de límites máximos (máximo 2 candidatos por plaza para 1 vacante). Para postular a otro aspirante, primero debe asentarse en el sistema el resultado negativo (rechazo) de alguno de los dos candidatos previamente canalizados.

### P3: ¿Cómo reimprimo un talón de postulación extraviado por el candidato?
**Respuesta:** En el panel del consejero, busca al candidato por su CURP o Folio $\rightarrow$ pestaña *Historial de Postulaciones* $\rightarrow$ localiza la vacante postulada y haz clic en el icono de la impresora o el enlace *Ver Talón Membretado*.

### P4: ¿Qué debo hacer si una empresa no reporta el resultado tras 5 días de la entrevista?
**Respuesta:** En la pestaña *Seguimiento Buscadores* $\rightarrow$ subpestaña *Postulados en proceso*, el sistema marcará la alerta en color ámbar/rojo. El consejero debe realizar una llamada telefónica de seguimiento a la persona de Recursos Humanos indicada en el talón y capturar en el sistema si el candidato fue contratado o rechazado.

---

**Sistema de Información de Vinculación Laboral (SIVILAB v3.0)**  
*Subsecretaría del Servicio Nacional de Empleo Chiapas*  
*Secretaría de Economía y del Trabajo • Gobierno del Estado de Chiapas 2024-2030*
