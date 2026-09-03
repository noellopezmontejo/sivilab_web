# Project Scope Rules

## Acceso a Base de Datos
- **Uso de Stored Procedures (SP)**: Todo el acceso, manipulación o interacción con la base de datos (INSERT, UPDATE, DELETE, SELECT) se debe hacer a través de Stored Procedures. De aquí en adelante, para todo el proyecto, no se deben usar sentencias SQL inline dentro del código, y en su lugar se debe ejecutar y refactorizar para invocar Stored Procedures.
