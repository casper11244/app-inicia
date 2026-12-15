# Plataforma Digital IINICIA

Base inicial del portal público en Next.js y de la API en NestJS. El cliente de Moodle se ejecuta en el servidor y requiere una URL HTTPS y un token de servicio. Las credenciales se gestionarán mediante variables de entorno.

## Desarrollo local

Desde esta carpeta, ejecuta `npm install`. Ejecuta `npm run web` y `npm run api` en terminales distintas. El portal usa `http://localhost:3000` y la API expone `http://127.0.0.1:3001/health`.

## Primera entrega

El flujo esperado empieza con el registro de un aspirante. Un administrador académico autoriza la matrícula. La API crea o vincula su cuenta Moodle y lo inscribe. El estudiante ve el mismo curso en Mi IINICIA y Android, y accede a Moodle con inicio de sesión unificado.

Para completar el flujo faltan persistencia y autenticación con roles, conexión con un Moodle de pruebas, matrícula, inicio de sesión unificado y la app Android nativa. Las páginas y recursos del portal actual pueden inventariarse desde https://iinicia.org/.
# app-inicia
