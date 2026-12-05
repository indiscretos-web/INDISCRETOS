-- Reversión de las migraciones de optimización aplicadas el 2026-12-05.
-- Ejecutar solo si se decide volver a las políticas e índices anteriores.
-- No elimina ni modifica filas de publicaciones, comentarios, likes, perfiles o mensajes.

BEGIN;

-- Restaurar políticas duplicadas que existían antes de la optimización.
CREATE POLICY "Users can insert their own chat profile"
  ON public.chat_profiles FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Leer comentarios"
  ON public.post_comments FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Publicar comentarios anonimos"
  ON public.post_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Dar like propio"
  ON public.post_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Quitar like propio"
  ON public.post_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Publicar con cuenta"
  ON public.posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Solo participantes leen mensajes recientes"
  ON public.direct_messages FOR SELECT TO authenticated
  USING (
    (sender_id = auth.uid() OR recipient_id = auth.uid())
    AND created_at > (now() - interval '1 hour')
  );

-- Quitar índices agregados en la optimización.
DROP INDEX IF EXISTS public.posts_created_at_idx;
DROP INDEX IF EXISTS public.posts_school_created_at_idx;
DROP INDEX IF EXISTS public.posts_user_created_at_idx;
DROP INDEX IF EXISTS public.comments_post_id_idx;
DROP INDEX IF EXISTS public.comments_user_id_idx;
DROP INDEX IF EXISTS public.post_comments_user_id_idx;
DROP INDEX IF EXISTS public.post_likes_user_id_idx;

-- Volver a dejar la función con el search_path que tenía originalmente.
ALTER FUNCTION public.indiscretos_bloqueado_hasta(integer) RESET search_path;

COMMIT;
