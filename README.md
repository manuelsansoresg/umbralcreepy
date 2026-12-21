# Umbral Creepy

Sitio Next.js con una portada pública, un juego individual por invitación y un modo LIVE para el conductor. Requiere Node.js 22.12 o superior y MySQL 8 o superior.

## Instalación

1. Ejecuta `npm ci` y copia `.env.example` a `.env.local`. Configura las credenciales de una base MySQL existente. Utiliza un usuario exclusivo en el servidor.
2. Configura `APP_URL` con el origen exacto de la aplicación. En local utiliza `http://127.0.0.1:3088`. Para compartir invitaciones por internet usa un dominio público con HTTPS y vuelve a generar las invitaciones desde ese entorno.
3. Define temporalmente `ADMIN_EMAIL`, `ADMIN_NICK` y `ADMIN_PASSWORD` en el entorno privado de instalación. Usa una contraseña única de 10 a 128 caracteres. Ejecuta `npm run setup`. El script crea las tablas y la primera cuenta administradora. No modifica contraseñas existentes. Retira estas tres variables al terminar.
4. Ejecuta `npm run build` y `npm start -- -p 3088`. Para desarrollo usa `npm run dev -- -p 3088`. La aplicación necesita un servidor Node.js y acceso a MySQL.

## Acceso

- En `/acceso` entra con correo o nick y contraseña. Cada sesión dura 30 días o hasta cerrar sesión. Las cuentas siguen activas después de caducar el enlace.
- En `/admin` genera una invitación por persona. Copia el enlace completo, incluido el fragmento posterior a #. Solo se muestra al crearla. Caduca a los siete días y puedes revocarla antes del registro.
- En `/juego` los jugadores tienen tres pistas por película y ganan 300, 200 o 100 puntos. Una respuesta incorrecta consume una pista. El servidor guarda la partida, verifica las respuestas y conserva el mejor resultado por película. El ranking final compara los mejores puntajes acumulados por nick de hasta 20 jugadores.
- En `/live` el administrador dirige el concurso manual del chat. Su primera visita recupera la partida anterior del mismo navegador si existe. El ranking de los espectadores es independiente de los logros de las cuentas. Usa V para la vista vertical, espacio para el reloj, → para avanzar, R para revelar, G para asignar y F para finalizar.
