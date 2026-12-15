# IINICIA · Entrega final

Portal Next.js, API NestJS, integración Moodle y app Kotlin/Compose para una cohorte piloto. Consulta el [manual ilustrado](documentos/IINICIA-Entrega-Final.pdf), el [video narrado](documentos/IINICIA-demo.mp4) y las [evidencias](evidencias/final).

## Inicio local

Se probaron Node.js 22.22, JDK 21 y Android SDK 36. En la raíz del repositorio ejecuta:

```bash
npm ci
cp -n api/.env.example api/.env
```

Configura ADMIN_EMAIL y ADMIN_PASSWORD (12 a 128 caracteres) en api/.env antes del primer arranque. La cuenta inicial se crea una vez por base de datos. Añade PORT=3411 para el APK entregado. Con CAMPUS_DEMO=true se usa un curso ficticio. Para Moodle usa una base separada, por ejemplo CAMPUS_DB=integracion.sqlite.

Ejecuta `npm run api` y en otra terminal `IINICIA_API_URL=http://127.0.0.1:3411 npm run web`. Abre http://localhost:3000. El piloto compilado utiliza el puerto 3410.

## Moodle y administración

1. Prepara Moodle 5.0 con PostgreSQL, un curso visible y matrícula manual activa. Guarda los identificadores del curso y del rol student. La prueba utilizó Moodle 5.0.11+ y PostgreSQL 17.12.
2. Instala [auth_userkey](https://github.com/catalyst/moodle-auth_userkey/tree/afb102042eb82b8fd08f3693dad541bb6ad79d82) en auth/userkey. Completa la actualización y habilita el método de autenticación. Configura la correspondencia por username y vigencia de 60 segundos. Aplica moodle-custom/boost.scss en la configuración avanzada del tema Boost.
3. Activa los servicios web y REST. Crea un servicio restringido con core_user_get_users_by_field, core_user_create_users, enrol_manual_enrol_users, core_enrol_get_users_courses y auth_userkey_request_login_url. Autoriza una cuenta técnica con uso REST, lectura y creación de usuarios, consulta de matrículas, matrícula manual, asignación del rol estudiante y auth/userkey:generatekey. Guarda el token solo en api/.env.
4. Configura CAMPUS_DEMO=false, MOODLE_URL, MOODLE_TOKEN, MOODLE_COURSE_ID y MOODLE_STUDENT_ROLE_ID. Reinicia la API. Se admite HTTPS y HTTP en 127.0.0.1 para el laboratorio local. El enlace de un solo uso abre una sesión Moodle independiente. Cierra ambas sesiones al terminar.
5. Registra una cuenta nueva. En el panel administrativo selecciona Autorizar y matricular. Para personal institucional selecciona Asignar función antes de la matrícula. Al cambiar de rol, inicia sesión de nuevo.
6. Comprueba el recorrido con `python3 qa/moodle-real.py`. Lee PORTAL_URL, TEST_EMAIL y TEST_PASSWORD del entorno. Usa un estudiante matriculado con nombre y apellido iguales al perfil Moodle. El script verifica el destino del enlace y la identidad en el HTML del aula.

## Roles y API

POST /register crea un aspirante. POST /login devuelve una sesión Bearer. GET /me consulta el perfil y POST /logout revoca la sesión local. Next.js antepone /api a las rutas.

- Administración revisa GET /applicants, aprueba con POST /applicants/:id/approve y asigna personal mediante POST /applicants/:id/role.
- Docencia consulta nombres de estudiantes en GET /group. Coordinación y administración acceden al directorio del único grupo piloto. Soporte recibe instrucciones de atención sin acceso al directorio.
- El alumno ve GET /courses y solicita una clave temporal con POST /courses/:id/enter. El servidor verifica que el curso pertenezca a la cuenta.
- En Apariencia se guardan el tema, el brillo y el color por dispositivo.

## Android y verificación

[Descargar el APK de depuración](https://github.com/casper11244/app-inicia/raw/refs/heads/entrega-final/distribucion/IINICIA-final.apk). Requiere la API local en el puerto 3411 y el emulador Android.

Abre android en Android Studio. Desde esa carpeta ejecuta:

```bash
./gradlew assembleDebug -PcampusApi=http://10.0.2.2:3411/
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:4480 tcp:4480
```

El último comando conecta el navegador del emulador a Moodle local en http://127.0.0.1:4480. Para un servidor externo usa campusApi con HTTPS y barra final. Sin parámetro se usa el puerto 3001.

La prueba de Compose usó Robolectric API 34 con la API en 127.0.0.1:3411. Cubrió apariencia, aspirante, estudiante, cursos, detalle y cierre. Se verificaron el APK y la navegación HTTP por separado. Para pruebas aisladas ejecuta `node qa/moodle-simulado.mjs` y `bash qa/run-smoke.sh` con los puertos 3310 y 3311 libres. Los registros anteriores a evidencias/final corresponden al segundo departamental.

El alcance es un piloto local con una cohorte y SQLite en el portal. Quedan pendientes la ejecución en dispositivo, OIDC, MFA, notificaciones push, recuperación de contraseña, CMS, migración de WordPress, administración de múltiples programas, roles técnicos completos y despliegue institucional.
