# Primera prueba de IINICIA

| Componente | Resultado |
| --- | --- |
| Portal Next.js | Compilación de producción correcta y portada servida por HTTP. |
| API NestJS | Registro e inicio de sesión verificados a través del portal. |
| Roles básicos | Se verificó que un aspirante carece de cursos y recibe HTTP 403 al intentar autorizar una solicitud. |
| Matrícula de demostración | El administrador autorizó una cuenta ficticia. Repetir la acción conservó el mismo resultado. El estudiante recibió el curso de prueba. |
| Cierre de sesión | El token dejó de permitir consultas autenticadas. |
| Integración REST Moodle | Búsqueda, alta, matrícula y consulta verificadas con respuestas REST simuladas. La prueba HTTP de la web usa el modo demostración. Queda pendiente validar la integración con un LMS real. |
| Acceso unificado y notificaciones | Pendientes de implementación y validación con los servicios de prueba. |

Para reproducir la verificación web y API, ejecuta `bash qa/run-smoke.sh` desde la raíz del proyecto. La salida de la ejecución está en `web-api.txt`.

Android compiló con Gradle y se verificaron la firma de depuración y el
identificador del APK. Consulta `android-apk.txt`. El intento de arranque por
software desde Codex dejó el emulador desconectado de ADB, por lo que falta
verificar el inicio de sesión y el curso desde el dispositivo.
