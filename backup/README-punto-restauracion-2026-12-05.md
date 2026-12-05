# Punto de restauración de Indiscretos — 2026-12-05

## Estado del código
- Repositorio: indiscretos-web/INDISCRETOS
- Rama de restauración: `respaldo-2026-12-05-pre-optimizacion`
- Commit base: `4aacdcdbd88f312bd65d3e91db8abc6e830bdce6`
- Rama original: `main`
- Archivos del sitio y scripts SQL originales preservados en esta rama.
- Incluye `index.html`, `script.js`, `style.css`, `img/encabezado.png`, `img/splash-indiscretos.jpg` y scripts SQL de configuración.

## Estado de Supabase observado
- Proyecto: INDISCRETOS
- Project ref: `akrwawkfazuopkxxitzs`
- Región: `us-west-2`
- PostgreSQL: 17.11
- Estado al crear el punto: activo.
- Tablas públicas observadas: posts, post_likes, comments, indiscretos_intentos, indiscretos_perfiles, post_comments, post_comment_likes, chat_profiles, direct_messages y notifications.
- RLS habilitado en todas esas tablas.
- Triggers de notificaciones observados: likes a publicaciones, comentarios/respuestas y likes a comentarios.
- Función de bloqueo `indiscretos_bloqueado_hasta(integer)`.
- Bucket `avatars` público, límite 1 MiB.

## Cambios de optimización aplicados después del punto
Se aplicó en Supabase la migración `indiscretos_performance_and_policy_cleanup` y luego `indiscretos_remove_redundant_dm_policy`.
Incluyen índices, optimización de expresiones RLS, eliminación de políticas duplicadas y ajuste del search_path de una función.
El SQL de reversión está en `backup/rollback-optimizacion-supabase.sql`.

## Límite importante del respaldo
Este punto conserva el código completo y una referencia del estado/estructura de Supabase, pero **no es un backup físico completo de los datos de la base**. La integración disponible permite inspeccionar y modificar la base, pero no exportar un backup descargable completo con filas, usuarios de Auth, mensajes privados y objetos de Storage.
No se incluyeron mensajes privados, credenciales, tokens, datos personales ni filas de usuarios en GitHub.
Para un backup integral de datos debe generarse un backup desde Supabase Dashboard/CLI y guardarse en un destino privado y seguro.

## Restauración del código
Desde GitHub, comparar o cambiar la rama de trabajo a `respaldo-2026-12-05-pre-optimizacion`. Para volver a publicar ese código, desplegar esa rama/commit desde el proveedor de hosting.
No se debe hacer force-push sobre `main`.

## Restauración de la configuración SQL
Revisar primero el SQL de reversión. Aplicarlo en Supabase solo si realmente se quiere volver al estado de políticas e índices previo a la optimización.
