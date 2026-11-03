# SIVILAB • Sistema Estatal de Empleo Chiapas
## Manual Ejecutivo y Resumen Estratégico para Titulares y Directivos
### Plataforma Digital de Intermediación, Vinculación Laboral y Monitoreo Estratégico (Versión 3.0)

---

> **Nivel de Clasificación:** Documento Ejecutivo de Toma de Decisiones y Gobernanza.  
> **Destinatarios:** Secretarios de Despacho, Subsecretarios, Directores Generales, Coordinadores de Unidad Regional y Órganos de Control Interno del SNE Chiapas y STPS.  
> **Fecha de Emisión:** Noviembre de 2026.

---

## 1. Resumen Ejecutivo y Metas Institucionales (KPIs)

El **Sistema de Información de Vinculación Laboral (SIVILAB v3.0)** constituye la plataforma tecnológica central para la modernización de los servicios públicos de empleo en el Estado de Chiapas. Automatiza el ciclo completo de atención a buscadores de empleo, vinculación con el sector productivo privado y fiscalización operativa en tiempo real.

### Indicadores Clave de Desempeño (KPIs Estratégicos)

| Indicador Estratégico | Valor / Parámetro Meta | Impacto Operativo |
| :--- | :---: | :--- |
| **Tasa de Colocación Efectiva** | **60% Mínimo** | Ratio de buscadores contratados respecto a los postulados. |
| **Tiempo de Atención en Ventanilla** | **< 15 Minutos** | Apertura de expediente, perfilamiento y match de vacantes. |
| **Regla de Límites de Envíos** | **2:1 (Máx. 2 por Plaza)** | Evita la sobre-canalización y protege la tasa de respuesta empresarial. |
| **Seguimiento a la Postulación** | **3 a 5 Días Hábiles** | Contacto obligatorio para asentar contratación formal o motivo de rechazo. |
| **Ventana de Operación Segura** | **08:00 a 16:00 Horas** | Horario hábil restringido para personal operativo con autenticación OTP. |

---

## 2. Pilares Estratégicos del Sistema

```
                       ┌───────────────────────────────┐
                       │   SIVILAB v3.0 CHIAPAS        │
                       └──────────────┬────────────────┘
                                      │
         ┌────────────────────────────┼────────────────────────────┐
         ▼                            ▼                            ▼
┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
│  VINCULACIÓN     │         │  INCLUSIÓN Y     │         │  GOBERNANZA Y    │
│  INTELIGENTE     │         │  LENGUAJE NEUTRO │         │  CERO CORRUPCIÓN │
│                  │         │                  │         │                  │
│ • Match Engine   │         │ • Abriendo       │         │ • Bitácora con   │
│ • Geolocalización│         │   Espacios       │         │   justificación  │
│ • Límites 2:1    │         │ • Primera        │         │ • OTP 6 dígitos  │
│ • Talón oficial  │         │   Infancia       │         │ • Diff Forense   │
└──────────────────┘         └──────────────────┘         └──────────────────┘
```

1. **Vinculación Inteligente Basada en Datos:**  
   Elimina la discrecionalidad mediante el **SNE Match Engine**, evaluando afinidad formativa, trayectoria laboral, aspiraciones salariales y georreferenciación en mapa.
2. **Inclusión Laboral y Equidad Social:**  
   Módulos especializados para grupos vulnerables (*Abriendo Espacios* para personas con discapacidad y adultos mayores; *Primera Infancia* para jefas/jefes de familia) y filtro automático de lenguaje inclusivo y no discriminatorio en vacantes.
3. **Gobernanza y Cero Corrupción:**  
   Cada movimiento de personal, cambio en vacantes, modificación de sueldos o cancelación de ofertas exige un motivo formal obligatorio que queda grabado de forma inmutable con IP y usuario responsable.

---

## 3. Arquitectura Tecnológica y Resiliencia Bi-Entorno

Para garantizar máxima disponibilidad en las delegaciones regionales y adaptabilidad a la infraestructura de gobierno, SIVILAB cuenta con despliegue dual:

```
[ FRONTEND ] ────> React 18 + Vite + TailwindCSS (Navegación ultrarrápida / Single Page App)
                      │
                      ▼
[ REWRITE ]  ────> Windows Server (IIS / web.config)  ó  Ubuntu Server (Nginx / sivilab.conf)
                      │
                      ▼
[ BACKEND ]  ────> ASP.NET Core 8 Web API (Kestrel Daemon / Reverse Proxy)
                      │
                      ▼
[ BASE DATOS ] ──> SQL Server 2026 Centralizada (Acceso estricto mediante Stored Procedures)
```

* **Rama Windows (`SIVILAB_OfertasMapas_Colores_Modal`):** Optimizada para servidores IIS con `web.config` y módulo de reescritura de URLs para soportar el subdirectorio institucional `/sivilab/`.
* **Rama Linux (`SIVILAB_OfertasMapas_Colores_Modal_Linux`):** Optimizada para Ubuntu Server con Nginx como proxy inverso y Kestrel como servicio auto-recuperable (`systemd/sivilab-api.service`).

---

## 4. Motor de Compatibilidad (Match Engine)

El algoritmo pondera 100 puntos base para garantizar que el candidato sea viable técnica y geográficamente:

| Criterio Evaluado | Ponderación | Factor de Éxito |
| :--- | :---: | :--- |
| **Ocupación Específica** | **30%** | Afinidad directa en el Catálogo Nacional de Ocupaciones. |
| **Escolaridad Requerida** | **25%** | Validación del nivel mínimo (Secundaria, Preparatoria, Licenciatura). |
| **Experiencia Comprobada** | **25%** | Historial laboral previo y competencias certificadas. |
| **Proximidad Geográfica** | **20%** | Distancia física en km para evitar deserciones por costo de pasajes. |

---

## 5. Regla Normativa de Límites de Envíos y Talón Oficial

### 5.1 Regla de Cupos por Vacante
* **1 Plaza:** Máximo 2 candidatos canalizados.
* **2 a 3 Plazas:** Máximo 3 candidatos por plaza.
* **4 o más Plazas:** Máximo 5 candidatos por plaza (jornadas especiales).

### 5.2 Validez Institucional del Talón de Postulación
* **Membrete Oficial:** Gobierno del Estado de Chiapas, STPS y SNE.
* **Firma con Apellidos Completos:** Todo documento exteriorizado estampa el **nombre completo con apellidos** del Consejero Titular. En caso de atención por personal de servicio social o apoyo (`Apoyo_Consejero`), el formato se expide legalmente bajo la titularidad del Coordinador de Unidad responsable.
* **Talón Desprendible:** Formato de retorno para que la empresa selle y certifique si el candidato fue contratado o rechazado.

---

## 6. Jerarquía de Roles y Seguridad de la Información

```
       [ Administrador Estatal / Dirección General ]
                            │
               ┌────────────┴────────────┐
               ▼                         ▼
    [ Coordinador Regional ]   [ Órgano de Control Interno ]
               │                         │
      ┌────────┴────────┐                │ (Auditoría Forense)
      ▼                 ▼                ▼
[ Consejero ]     [ Consejero ]    [ Bitácora Inmutable ]
[ Perfilador]     [Concertador]
      │                 │
      └────────┬────────┘
               ▼
     [ Apoyo Operativo ]
     (Servicio Social)
```

* **Autenticación Segura (OTP):** Códigos de 6 dígitos con vigencia temporal vía correo electrónico oficial.
* **Bitácora Inmutable de Auditoría:** Historial forense con registro de operaciones `POST`, `PUT` y `DELETE`, usuario responsable, dirección IP, justificación y visualizador de payload JSON.

---

## 7. Matriz de Reportes Oficiales para Fiscalización

| Reporte Normativo | Periodicidad | Órgano Destinatario | Formatos Disponibles |
| :--- | :---: | :--- | :---: |
| **Cumplimiento de Metas PAE** | Mensual | STPS Federal / SNE Central | Excel / PDF con membrete |
| **Tasa de Colocación por Unidad** | Quincenal | Secretaría de Economía y del Trabajo | Dashboard Directivo |
| **Cédula de Inclusión "Abriendo Espacios"** | Mensual | DIF Chiapas / Inclusión | Cédula Estadística |
| **Bitácora Forense de Modificaciones** | Permanente | Función Pública / Órgano Interno | Reporte de Auditoría |

---

**Plataforma Digital SIVILAB v3.0**  
*Subsecretaría del Servicio Nacional de Empleo Chiapas*  
*Secretaría de Economía y del Trabajo • Gobierno del Estado de Chiapas 2024-2030*
