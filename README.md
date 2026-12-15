# Plataforma Digital IINICIA

Prototipo del portal institucional y Mi Campus. La web usa Next.js, la API usa NestJS y la aplicación Android usa Kotlin y Jetpack Compose.

## Ejecutar la demostración

Requisitos locales. Node.js 22, npm, Android Studio y Android SDK 36.

1. Ejecuta `npm install` desde la raíz de este proyecto.
2. Copia `api/.env.example` a `api/.env`. Configura `ADMIN_EMAIL` y una `ADMIN_PASSWORD` de al menos 12 caracteres. Deja `CAMPUS_DEMO=true` para trabajar con datos ficticios.
3. Ejecuta `npm run api` y `npm run web` en terminales distintas.
4. Abre `http://localhost:3000/#campus` y registra una cuenta ficticia. En otra ventana inicia sesión como administrador académico y pulsa **Autorizar y matricular**. Vuelve a iniciar sesión como estudiante para ver **Introducción a IINICIA**.
5. Abre la carpeta `android` en Android Studio y selecciona el SDK ya instalado. El proyecto usa Android Gradle Plugin 8.11.1 con Gradle 8.13 y JDK 17 o 21. Selecciona el Gradle Wrapper incluido en la configuración del IDE. Desde la terminal puedes compilar con `cd android && ./gradlew assembleDebug` usando JDK 17 o 21.
6. Ejecuta la variante **debug** en el emulador e inicia sesión con la cuenta del estudiante. La app usa `10.0.2.2:3001` para llegar a la API local. Abre el curso para ver el detalle.

## Conectar Moodle de pruebas

Cambia `CAMPUS_DEMO=false` y configura `MOODLE_URL` con HTTPS, `MOODLE_TOKEN`, `MOODLE_COURSE_ID` y `MOODLE_STUDENT_ROLE_ID`. En Moodle, habilita la matrícula manual del curso. El servicio REST debe permitir `core_user_get_users_by_field`, `core_user_create_users`, `enrol_manual_enrol_users` y `core_enrol_get_users_courses` con permisos limitados al entorno de prueba. Reinicia la API.

La autorización académica asigna un identificador estable de IINICIA al usuario de Moodle, guarda su ID y efectúa la matrícula. El token de servicio permanece en la API. El enlace de la web abre el curso de Moodle y depende de la sesión Moodle del navegador.

## Alcance actual

El prototipo persiste cuentas y sesiones en SQLite. Incluye aspirante, administrador académico y estudiante. El resto de roles, PostgreSQL, la identidad central OIDC/SSO, las notificaciones móviles y la preparación de producción siguen pendientes. Usa cuentas ficticias y un Moodle de pruebas para verificar el prototipo. La compilación y ejecución completa de la web y Android requieren descargar sus dependencias.

## Repetir la prueba de entrega

Ejecuta `bash qa/run-smoke.sh` desde la raíz con npm y Python 3 disponibles.
La prueba compila Next.js, arranca una API de demostración con una base temporal
y comprueba el registro, el inicio de sesión, el rechazo de una autorización sin
permisos, la matrícula repetible, la consulta de cursos y el cierre de sesión.
Usa los puertos locales 3310 y 3311 y datos ficticios.

La salida verificada de esta prueba está en `evidencias/web-api.txt`.

Para repetir la prueba del cliente Moodle con respuestas simuladas, ejecuta
`node qa/moodle-simulado.mjs`. La prueba verifica la búsqueda y creación de
cuenta, la matrícula y la consulta de cursos sin conectarse al campus real.
