# GUÍA TÉCNICA DE INTEGRACIÓN API - SIVILAB & MICROSERVICIO BUET
**Versión:** 2.0  
**Fecha:** Noviembre 2026  
**Sistema Emisor:** Microservicio BUET (`https://api.interop.seyt.gob.mx/`)  
**Sistema Receptor:** SIVILAB (Portal del Empleo y Bolsa Digital de Trabajo)

---

## 1. Introducción y Arquitectura de Interoperabilidad

Esta API permite al **Microservicio BUET** notificar en tiempo real a **SIVILAB** sobre todos los eventos generados en BUET (registro de nuevas empresas, ofertas laborales validadas y buscadores de empleo). 

### Flujo de Sincronización:
```mermaid
sequenceDiagram
    participant BUET as Microservicio BUET
    participant Webhook as SIVILAB API (Webhook Inbound)
    participant Buzon as Buzón SIVILAB (Staging)
    participant Modulo as Módulo Validación BUET
    participant SivilabDB as Base Oficial SIVILAB

    BUET->>Webhook: POST /api/buzonbuet/webhook/evento (Bearer / X-Service-Token)
    Webhook->>Buzon: Almacena registro con estatus 'Pendiente'
    Webhook-->>BUET: HTTP 200 OK { success: true, idBuzon }
    Buzon-->>Modulo: Se refleja en "📥 Entrantes BUET"
    Modulo->>SivilabDB: Consejero revisa y da clic en "Incorporar a SIVILAB"
    SivilabDB-->>Buzon: Actualiza estatus a 'Incorporado'
```

---

## 2. Parámetros de Conexión y Autenticación

### URLs Base del Servicio SIVILAB:
* **Producción:** `https://sivilab.seyt.gob.mx/api/buzonbuet` (o IP asignada en red gubernamental)
* **Desarrollo / Local:** `http://localhost:5128/api/buzonbuet`

### Cabeceras HTTP Requeridas:
Todas las peticiones enviadas por el Microservicio BUET deben incluir uno de los siguientes encabezados de seguridad:

```http
Content-Type: application/json
X-Service-Token: buet-sivilab-s2s-token-2026-secret-key
```
*O alternativamente vía Bearer Token:*
```http
Authorization: Bearer buet-sivilab-s2s-token-2026-secret-key
```

---

## 3. Endpoints de Webhook Disponibles

### 3.1. Healthcheck / Ping del Webhook
Permite verificar la disponibilidad y estado de enlace con SIVILAB.
* **Método:** `GET` o `POST`
* **Ruta:** `/webhook/ping`
* **Respuesta Exitosa (HTTP 200):**
```json
{
  "status": "OK",
  "service": "SIVILAB BUET Interoperability Inbound API",
  "timestamp": "2026-11-18T10:50:13.180Z",
  "version": "2.0",
  "message": "SIVILAB listo para recibir notificaciones y eventos desde el Microservicio BUET."
}
```

---

### 3.2. Webhook Unificado de Eventos (Recomendado)
Recibe cualquier tipo de evento generado en BUET.
* **Método:** `POST`
* **Ruta:** `/webhook/evento` (o `/webhook/eventos`)
* **Cuerpo de la Petición (Payload):**
```json
{
  "tipo": "EMPRESA", 
  "idBue": 4501,
  "accion": "CREAR",
  "referencia": "CPC881026DM0",
  "titulo": "COMEX DISTRIBUIDORA",
  "idEmpresaSivilab": null,
  "payload": {
    "nombre": "COMEX DISTRIBUIDORA NACIONAL S.A. DE C.V.",
    "rfc": "CPC881026DM0",
    "email": "contacto@comex.com.mx",
    "telefono": "9616123456",
    "codigoPostal": "29000",
    "direccion": "Av. Central Poniente 123"
  }
}
```
*Valores admitidos para `tipo`:* `EMPRESA`, `VACANTE`, `SOLICITANTE`.

* **Respuesta Exitosa (HTTP 200):**
```json
{
  "success": true,
  "message": "Evento de EMPRESA procesado y encolado en Buzón SIVILAB exitosamente.",
  "idBuzon": 12,
  "idBue": 4501,
  "tipo": "EMPRESA"
}
```

---

### 3.3. Webhooks Dedicados por Entidad

#### A) Notificación de Empresa
* **Método:** `POST`
* **Ruta:** `/webhook/empresa`
* **Ejemplo cURL:**
```bash
curl -X POST "http://localhost:5128/api/buzonbuet/webhook/empresa" \
  -H "Content-Type: application/json" \
  -H "X-Service-Token: buet-sivilab-s2s-token-2026-secret-key" \
  -d '{
    "idBue": 9812,
    "rfc": "AGS990101XYZ",
    "razonSocial": "LOGÍSTICA INTEGRAL DEL SURESTE",
    "payload": {
      "email": "rh@logistica.gob.mx",
      "telefono": "9619876543",
      "direccion": "Parque Industrial Chiapas Lote 4"
    }
  }'
```

#### B) Notificación de Vacante / Oferta de Empleo
* **Método:** `POST`
* **Ruta:** `/webhook/vacante`
* **Ejemplo cURL:**
```bash
curl -X POST "http://localhost:5128/api/buzonbuet/webhook/vacante" \
  -H "Content-Type: application/json" \
  -H "X-Service-Token: buet-sivilab-s2s-token-2026-secret-key" \
  -d '{
    "idBue": 11590,
    "titulo": "SUPERVISOR DE OPERACIONES LOGÍSTICAS",
    "idEmpresaSivilab": 5993,
    "payload": {
      "salario": 14500.00,
      "noPlazas": 3,
      "folioSIISNE": "BUE-OFE-11590",
      "escolaridadMinima": "Licenciatura",
      "prestacionesLey": true
    }
  }'
```

#### C) Notificación de Solicitante / Buscador de Empleo
* **Método:** `POST`
* **Ruta:** `/webhook/solicitante`
* **Ejemplo cURL:**
```bash
curl -X POST "http://localhost:5128/api/buzonbuet/webhook/solicitante" \
  -H "Content-Type: application/json" \
  -H "X-Service-Token: buet-sivilab-s2s-token-2026-secret-key" \
  -d '{
    "idBue": 77201,
    "curp": "ROMA900101HCSNBL01",
    "nombreCompleto": "ALEJANDRO RODRIGUEZ MARTINEZ",
    "payload": {
      "nombre": "ALEJANDRO",
      "paterno": "RODRIGUEZ",
      "materno": "MARTINEZ",
      "email": "alejandro.rodriguez@email.com",
      "telefono": "9612345678",
      "escolaridad": "Ingeniería en Sistemas"
    }
  }'
```

---

## 4. Códigos de Respuesta HTTP

| Código | Significado | Causa |
| :--- | :--- | :--- |
| **200 OK** | Procesado exitosamente | El evento fue validado y respaldado en el Buzón SIVILAB. |
| **400 Bad Request** | Datos inválidos | El payload no contiene campos mínimos obligatorios o tipo no reconocido. |
| **401 Unauthorized** | Token ausente o incorrecto | La cabecera `X-Service-Token` o `Authorization` no coincide con el token activo. |
| **500 Internal Error** | Error en base de datos | Fallo en la persistencia del buzón. Se recomienda reintentar con política de backoff. |

---

## 5. Implementación en NestJS (Microservicio BUET)

Si el microservicio de BUET está construido con NestJS / Axios, puede enviar el evento con el siguiente servicio:

```typescript
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class SivilabNotifierService {
  private readonly sivilabUrl = process.env.SIVILAB_API_URL || 'http://localhost:5128/api/buzonbuet';
  private readonly sivilabToken = process.env.SIVILAB_SERVICE_TOKEN || 'buet-sivilab-s2s-token-2026-secret-key';

  async notificarEventoBuet(tipo: 'EMPRESA' | 'VACANTE' | 'SOLICITANTE', idBue: number, data: any) {
    try {
      const response = await axios.post(
        `${this.sivilabUrl}/webhook/evento`,
        {
          tipo,
          idBue,
          accion: 'SINCRONIZAR',
          referencia: data.rfc || data.curp || data.folio,
          titulo: data.nombre || data.titulo,
          payload: data,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Service-Token': this.sivilabToken,
          },
          timeout: 5000,
        }
      );
      return response.data;
    } catch (error) {
      console.error(`Error notificando evento a SIVILAB: ${error.message}`);
      throw error;
    }
  }
}
```
