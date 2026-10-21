# Project Scope Rules

## Acceso a Base de Datos
- **Uso de Stored Procedures (SP)**: Todo el acceso, manipulación o interacción con la base de datos (INSERT, UPDATE, DELETE, SELECT) se debe hacer a través de Stored Procedures. De aquí en adelante, para todo el proyecto, no se deben usar sentencias SQL inline dentro del código, y en su lugar se debe ejecutar y refactorizar para invocar Stored Procedures.

## Compilación y Despliegue Frontend
- **No compilar automáticamente**: Cuando se realicen arreglos o cambios en el código, **NO compilar** (`npm run build` o DEPLOY_READY) a menos que el usuario lo solicite expresamente. En desarrollo Vite aplica Hot Reload de forma inmediata, lo cual ahorra tiempo.
