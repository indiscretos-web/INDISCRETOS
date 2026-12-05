// INDISCRETOS — versión conectada a Supabase
(() => {
  "use strict";

  const $ = s => document.querySelector(s);
  const STORAGE_KEY = "indiscretos_v2_data";
  const PROFILE_NAME_KEY = "indiscretos_local_profile_name";
  const PROFILE_PHOTO_KEY = "indiscretos_local_profile_photo";
  const POSTS_PER_BATCH = 12;
  let feedVisibleCount = POSTS_PER_BATCH;
  let feedObserver = null;
  let notificationRefreshTimer = null;
  let notificationItems = [];
  let publicandoEnCurso = false;
  const imagenesPublicacionesCache = new Map();
  let observadorImagenes = null;
  const SUPABASE_URL = "https://akrwawkfazuopkxxitzs.supabase.co";
  const SUPABASE_KEY = "sb_publishable_q3E2D87zvkwBiLVygIwdtA_RpK3q1Fd";

  let db = null;
  let usuario = null;
  let conexionEnCurso = null;
  let datos = { grupoId: null, posts: [], reportes: [] };
  let fotosSeleccionadas = [];
  let indicePreviewFoto = 0;
  let toastTimer;
  const comentariosAbiertos = new Set();
  let idsPublicacionesConocidas = null;
  const publicacionesTruenoEscuchadas = new Set();

  const escuelas = [
    { id:"rivadavia", nombre:'Colegio N° 1 D.E. 3 "Bernardino Rivadavia"', direccion:"Av. San Juan 1545, Constitución, CABA", mapa:"Av. San Juan 1545, Constitución, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"sarmiento", nombre:'Colegio N° 2 D.E. 1 "Domingo Faustino Sarmiento"', direccion:"Libertad 1257, Retiro", mapa:"Libertad 1257, Retiro, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"moreno", nombre:'Colegio N° 3 D.E. 2 "Mariano Moreno"', direccion:"Av. Rivadavia 3577, Almagro", mapa:"Av. Rivadavia 3577, Almagro, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"avellaneda", nombre:'Colegio N° 4 D.E. 9 "Nicolás Avellaneda"', direccion:"El Salvador 5528, Palermo", mapa:"El Salvador 5528, Palermo, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"pueyrredon", nombre:'Colegio N° 7 D.E. 3 "Juan Martín de Pueyrredón"', direccion:"Chacabuco 922, San Telmo", mapa:"Chacabuco 922, San Telmo, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"roca", nombre:'Colegio N° 8 D.E. 10 "Julio A. Roca"', direccion:"Conesa 3142, Belgrano", mapa:"Conesa 3142, Belgrano, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"san-martin", nombre:'Colegio N° 10 D.E. 8 "José de San Martín"', direccion:"Av. Chiclana 4043, Balvanera", mapa:"Av. Chiclana 4043, Balvanera, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"espora", nombre:'Colegio N° 13 D.E. 18 "Cnel. de Marina Tomás Espora"', direccion:"Av. Álvarez Jonte 5075, Monte Castro", mapa:"Av. Álvarez Jonte 5075, Monte Castro, Ciudad Autónoma de Buenos Aires, Argentina", provincia:"Ciudad Autónoma de Buenos Aires", localidad:"Ciudad Autónoma de Buenos Aires" },
    { id:"escuela-del-sol", nombre:"Escuela del Sol", direccion:"Calle 125 659, entre calles 6 y 7, Berazategui, Buenos Aires", mapa:"Escuela del Sol, Calle 125 659, entre calles 6 y 7, Berazategui, Buenos Aires, Argentina", provincia:"Buenos Aires", localidad:"Berazategui" },
    {
      id:"georef-060761800",
      nombre:"Escuela de Educación Secundaria N.º 20 Almirante Guillermo Brown (ex Normal de Quilmes)",
      direccion:"Calle Mitre, Quilmes Centro, Quilmes, Buenos Aires (número a confirmar)", provincia:"Buenos Aires", localidad:"Quilmes",
      mapa:"Escuela de Educación Secundaria N.º 20 Almirante Guillermo Brown, ex Normal de Quilmes, calle Mitre, Quilmes Centro, Buenos Aires, Argentina",
      aliases:["Normal de Quilmes","Escuela Normal de Quilmes","Colegio Normal de Quilmes","Escuela Secundaria N.º 20 Normal de Quilmes"],
      referenciaManual:true
    },
    {
      id:"ees-41",cue:"61900500",nombre:"ESCUELA DE EDUCACIÓN SECUNDARIA Nº41",
      direccion:"24 E/ 131 A y 132 3147, Berazategui, Buenos Aires",
      mapa:"Escuela de Educación Secundaria N° 41, 24 entre 131 A y 132 3147, Berazategui, Buenos Aires, Argentina",
      provincia:"Buenos Aires",departamento:"Berazategui",localidad:"Berazategui"
    },
    {
      id:"secundaria-38",cue:"61900700",nombre:"ESCUELA DE EDUCACIÓN SECUNDARIA Nº38",
      direccion:"9 E/ 131 y 132 3155, Berazategui, Buenos Aires",
      mapa:"Escuela de Educación Secundaria N° 38, 9 entre 131 y 132 3155, Berazategui, Buenos Aires, Argentina",
      provincia:"Buenos Aires",departamento:"Berazategui",localidad:"Berazategui"
    }
  ];

  function sonido(tipo = "click") {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notas = {
        click:[[520,.055,"square"]],
        nav:[[659,.055,"square"],[880,.06,"square"],[1175,.08,"triangle"],[784,.07,"square"]],
        publicar:[[440,.08,"triangle"],[660,.09,"triangle"],[880,.12,"triangle"]],
        like:[[660,.06,"sine"],[880,.09,"sine"]],
        grupo:[[392,.08,"square"],[587,.08,"square"],[784,.13,"square"]],
        logro:[[523,.08,"triangle"],[659,.08,"triangle"],[784,.08,"triangle"],[1046,.16,"triangle"]],
        foto:[[740,.045,"square"],[988,.07,"square"]],
        reporte:[[330,.1,"sawtooth"],[220,.14,"sawtooth"]],
        error:[[260,.1,"square"],[190,.12,"square"]],
        salir:[[660,.07,"square"],[440,.1,"square"]],
        trueno:[[95,.24,"sawtooth"],[62,.3,"triangle"],[130,.22,"sawtooth"],[48,.38,"triangle"]]
      }[tipo] || [[520,.055,"square"]];

      let t = ctx.currentTime;
      notas.forEach(([f,d,w]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = w;
        osc.frequency.setValueAtTime(f,t);
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(.07,t+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,t+d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t+d+.015);
        t += d*.82;
      });
      setTimeout(() => ctx.close().catch(()=>{}),900);
    } catch (_) {}
  }

  function avisar(mensaje) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"),2800);
  }

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g,c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
  }

  function normalizar(texto) {
    return String(texto || "").normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  }

  function normalizarFotos(valor) {
    if (!valor) return [];
    if (Array.isArray(valor)) return valor.filter(foto=>typeof foto==="string"&&foto.length);
    const texto=String(valor);
    if (texto.startsWith("[")) {
      try { const lista=JSON.parse(texto); if(Array.isArray(lista)) return lista.filter(foto=>typeof foto==="string"&&foto.length); } catch (_) {}
    }
    return [texto]; // Compatibilidad con publicaciones antiguas con una foto.
  }

  function agregarDeslizamiento(elemento,alMover) {
    let inicioX=null;
    elemento.addEventListener("pointerdown",ev=>{inicioX=ev.clientX;},{passive:true});
    elemento.addEventListener("pointerup",ev=>{
      if(inicioX===null)return;
      const diferencia=ev.clientX-inicioX; inicioX=null;
      if(Math.abs(diferencia)>=45)alMover(diferencia<0?1:-1);
    },{passive:true});
    elemento.addEventListener("pointercancel",()=>{inicioX=null;},{passive:true});
  }

  async function comprimirImagen(archivo) {
    let bitmap;
    try {
      bitmap=await createImageBitmap(archivo);
      const escala=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(bitmap.width*escala));
      canvas.height=Math.max(1,Math.round(bitmap.height*escala));
      const contexto=canvas.getContext("2d");
      if(!contexto)throw new Error("No se pudo preparar la foto.");
      contexto.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const convertir=(tipo,calidad)=>new Promise(resolve=>canvas.toBlob(resolve,tipo,calidad));
      let blob=await convertir("image/webp",0.80);
      if(!blob||blob.type!=="image/webp")blob=await convertir("image/jpeg",0.80);
      if(!blob)throw new Error("El navegador no pudo comprimir esta foto.");
      for(const calidad of [0.72,0.64,0.56]){
        if(blob.size<=480*1024)break;
        const reducido=await convertir(blob.type||"image/jpeg",calidad);
        if(reducido)blob=reducido;
      }
      return await new Promise((resolve,reject)=>{
        const lector=new FileReader();
        lector.onload=()=>resolve({src:String(lector.result||""),size:archivo.size});
        lector.onerror=()=>reject(new Error("No se pudo leer la foto comprimida."));
        lector.readAsDataURL(blob);
      });
    } finally {if(bitmap&&bitmap.close)bitmap.close();}
  }

  function escuelaPorId(id) {
    return escuelas.find(e=>String(e.id)===String(id));
  }

  function tieneGrupo() {
    return Boolean(escuelaPorId(datos.grupoId));
  }

  function guardarLocal() {
    try {
      localStorage.setItem(STORAGE_KEY,JSON.stringify({
        grupoId:datos.grupoId,
        escuelaSeleccionada: escuelaPorId(datos.grupoId) || null,
        posts:datos.posts,
        reportes:datos.reportes
      }));
      return true;
    } catch (_) {
      avisar("No se pudo guardar en este navegador.");
      return false;
    }
  }

  function cargarLocal() {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (d) {
        datos.grupoId = d.grupoId || null;
        if (d.escuelaSeleccionada && d.escuelaSeleccionada.id && !escuelaPorId(d.escuelaSeleccionada.id)) {
          escuelas.push(d.escuelaSeleccionada);
        }
        datos.posts = Array.isArray(d.posts) ? d.posts : [];
        datos.reportes = Array.isArray(d.reportes) ? d.reportes : [];
      }
    } catch (_) {}
  }

  async function conectar() {
    // Compartir una sola conexión si varias partes de la página arrancan a la vez.
    if (usuario && db) return;
    if (conexionEnCurso) return conexionEnCurso;

    conexionEnCurso = (async () => {
      if (!window.supabase?.createClient) {
        await new Promise((resolve,reject)=>{
          const s=document.createElement("script");
          s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
          s.onload=resolve;
          s.onerror=()=>reject(new Error("No se pudo cargar Supabase."));
          document.head.appendChild(s);
        });
      }

      // Reutilizar el cliente de Indiscretos en vez de crear instancias concurrentes.
      db = window.__indiscretosSupabaseClient ||
        window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
          auth:{
            persistSession:true,
            autoRefreshToken:true,
            detectSessionInUrl:false,
            storageKey:"sb-akrwawkfazuopkxxitzs-auth-token"
          }
        });
      window.__indiscretosSupabaseClient = db;

      const sesion = await db.auth.getSession();
      if (sesion.error) throw sesion.error;

      if (sesion.data.session) {
        usuario = sesion.data.session.user;
        // Recordar que este navegador ya tuvo una identidad. Si la sesión desaparece,
        // no crear otra automáticamente y separar al usuario de sus mensajes anteriores.
        try { localStorage.setItem("indiscretos_auth_identity_seen", "1"); } catch (_) {}
      } else {
        // Sin sesión guardada en este navegador: iniciar una identidad propia.
        // Para recuperar una cuenta permanente de otro dispositivo, el usuario
        // debe iniciar sesión con su alias y contraseña desde el panel.
        const resultado = await db.auth.signInAnonymously();
        if (resultado.error) throw resultado.error;
        usuario = resultado.data.user;
        try { localStorage.setItem("indiscretos_auth_identity_seen", "1"); } catch (_) {}
      }
      if (!usuario?.id) {
        // La página puede abrir sin sesión para que el usuario pueda iniciar sesión
        // con su alias y contraseña; no crear identidades nuevas como alternativa.
        return;
      }
    })();

    try {
      await conexionEnCurso;
    } finally {
      conexionEnCurso = null;
    }
  }

  async function cargarRemoto(mostrarError = false) {
    try {
      await conectar();

      const respuesta = await db.from("posts")
        .select("id,user_id,title,content,school_id,created_at").order("created_at",{ascending:false}).limit(200);
      if (respuesta.error) throw respuesta.error;

      const remotos = respuesta.data || [];
      const ids = remotos.map(p=>p.id);
      let likes = [];
      let comentarios = [];
      let idsConFoto = new Set();
      let fotosPrecargadas = new Map();

      if (ids.length) {
        // Solo se buscan IDs de publicaciones con imágenes. El archivo se solicita cerca de la pantalla.
        const [lr, crInicial, fr] = await Promise.all([
          db.from("post_likes").select("post_id,user_id").in("post_id",ids),
          db.from("post_comments")
            .select("id,post_id,user_id,content,created_at,parent_comment_id,school_id")
            .in("post_id",ids).order("created_at",{ascending:true}),
          db.from("posts").select("id").in("id",ids).not("image_url","is",null)
        ]);
        if (lr.error) {
          console.warn("No se pudieron cargar los likes; las publicaciones seguirán visibles.",lr.error);
        } else {
          likes = lr.data || [];
        }
        if (fr.error) {
          console.warn("No se pudo consultar la lista de imágenes; se usará una carga alternativa.",fr.error);
          const respaldoFotos=await db.from("posts").select("id,image_url").in("id",ids);
          if (!respaldoFotos.error) (respaldoFotos.data||[]).forEach(p=>{
            if(p.image_url){idsConFoto.add(String(p.id));fotosPrecargadas.set(String(p.id),p.image_url);}
          });
        } else idsConFoto=new Set((fr.data||[]).map(p=>String(p.id)));

        let cr = crInicial;
        // Compatibilidad con instalaciones que aún no tienen respuestas anidadas.
        if (cr.error) {
          cr = await db.from("post_comments")
            .select("id,post_id,user_id,content,created_at")
            .in("post_id",ids).order("created_at",{ascending:true});
        }
        if (cr.error) {
          console.warn("Comentarios no disponibles; el muro seguirá cargando.", cr.error);
        } else {
          comentarios = (cr.data || []).map(c=>({...c,parent_comment_id:c.parent_comment_id || null}));
        }
      }

      // Buscar los alias configurados para autores de publicaciones, comentarios y respuestas.
      const idsAutores = [...new Set([
        ...remotos.map(p=>p.user_id),
        ...comentarios.map(c=>c.user_id),
        usuario?.id
      ].filter(Boolean))];
      const perfilPorUsuario = Object.create(null);
      if (idsAutores.length) {
        try {
          const perfiles = await db.from("chat_profiles").select("user_id,alias,display_name").in("user_id", idsAutores);
          if (perfiles.error) throw perfiles.error;
          (perfiles.data || []).forEach(perfil => { perfilPorUsuario[perfil.user_id] = perfil; });
          const perfilPropio = perfilPorUsuario[usuario?.id];
          if (perfilPropio?.display_name) {
            try { localStorage.setItem(PROFILE_NAME_KEY,perfilPropio.display_name); } catch (_) {}
            actualizarPerfilLocal();
          } else if (nombrePerfilLocal()) {
            // Migrar el apodo local existente al perfil remoto de esta misma identidad.
            await guardarNombrePerfilRemoto(nombrePerfilLocal());
          }
        } catch (errorAlias) {
          console.warn("No se pudieron cargar los alias; se mostrarán autores anónimos.", errorAlias);
        }
      }

      let likesComentarios = [];
      const idsComentarios = comentarios.map(c=>c.id);
      if (idsComentarios.length) {
        try {
          const lcr = await db.from("post_comment_likes")
            .select("comment_id,user_id").in("comment_id",idsComentarios);
          if (lcr.error) throw lcr.error;
          likesComentarios = lcr.data || [];
        } catch (errorLikesComentarios) {
          console.warn("Likes de comentarios no disponibles; ejecutá supabase-comment-replies-likes.sql.", errorLikesComentarios);
        }
      }

      const likesPorPost=new Map();
      likes.forEach(l=>{const id=String(l.post_id);if(!likesPorPost.has(id))likesPorPost.set(id,[]);likesPorPost.get(id).push(l);});
      const comentariosPorPost=new Map();
      comentarios.forEach(c=>{const id=String(c.post_id);if(!comentariosPorPost.has(id))comentariosPorPost.set(id,[]);comentariosPorPost.get(id).push(c);});
      const likesPorComentario=new Map();
      likesComentarios.forEach(l=>{const id=String(l.comment_id);if(!likesPorComentario.has(id))likesPorComentario.set(id,[]);likesPorComentario.get(id).push(l);});

      datos.posts=remotos.map(p=>{
        let contenido={};
        try{contenido=JSON.parse(p.content||"{}");}catch(_){contenido={texto:p.content||""};}
        const id=String(p.id);
        const likesPost=likesPorPost.get(id)||[];
        const imagenCache=imagenesPublicacionesCache.get(id);
        const fotoPrecargada=fotosPrecargadas.get(id);
        const fotosCargadas=Array.isArray(imagenCache)?imagenCache:(fotoPrecargada?normalizarFotos(fotoPrecargada):[]);
        const tieneFoto=Array.isArray(imagenCache)?imagenCache.length>0:(fotoPrecargada?normalizarFotos(fotoPrecargada).length>0:idsConFoto.has(id));
        return {
          id:p.id,autorId:p.user_id||null,autorAlias:perfilPorUsuario[p.user_id]?.display_name||perfilPorUsuario[p.user_id]?.alias||null,
          grupoId:p.school_id||null,tipo:p.school_id?"grupo":"publico",
          nombreColegio: contenido.nombreColegio || escuelaPorId(p.school_id)?.nombre || "",
          titulo:p.title||contenido.titulo||"",texto:contenido.texto??p.content??"",
          poderTrueno:Boolean(contenido.poderTrueno),
          foto:fotoPrecargada||"",fotos:fotosCargadas,
          fotosCargadas:Array.isArray(imagenCache)||Boolean(fotoPrecargada),
          tieneFoto,
          nombreVisible:perfilPorUsuario[p.user_id]?.display_name|| (typeof contenido.nombreVisible==="string"?contenido.nombreVisible.trim().slice(0,24):""),
          fotoPerfil:typeof contenido.fotoPerfil==="string"?contenido.fotoPerfil:"",
          likes:likesPost.length,liked:likesPost.some(l=>l.user_id===usuario.id),
          comentarios:(comentariosPorPost.get(id)||[]).map(c=>{
            const likesComentario=likesPorComentario.get(String(c.id))||[];
            return {...c,autorAlias:perfilPorUsuario[c.user_id]?.display_name||((String(c.user_id)===String(usuario?.id)&&nombrePerfilLocal())||perfilPorUsuario[c.user_id]?.alias||null),likes:likesComentario.length,liked:likesComentario.some(l=>l.user_id===usuario.id)};
          }),
          creado:p.created_at
        };
      });

      const idsActuales = new Set(datos.posts.map(p=>String(p.id)));
      if (idsPublicacionesConocidas !== null) {
        datos.posts.forEach(p=>{
          if (!idsPublicacionesConocidas.has(String(p.id)) && p.poderTrueno) reproducirTruenoUnaVez(p.id);
        });
      }
      idsPublicacionesConocidas = idsActuales;

      dibujarTodo();
      return true;
    } catch (error) {
      console.error("Supabase:",error);
      if (mostrarError) avisar("No se pudo actualizar el muro. Revisá tu conexión e intentá de nuevo.");
      return false;
    }
  }

  async function publicarRemoto({titulo,texto,fotos=[],grupoId=null}) {
    await conectar();
    if (!usuario?.id) throw new Error("No hay una sesión activa para publicar. Recargá Indiscretos e intentá de nuevo.");
    const listaFotos=Array.isArray(fotos)?fotos.filter(foto=>typeof foto==="string"&&foto.length):[];
    const imagenesGuardadas=listaFotos.length===1?listaFotos[0]:(listaFotos.length?JSON.stringify(listaFotos):null);
    const recientes=await db.from("posts").select("title,content,image_url,created_at").eq("user_id",usuario.id).gte("created_at",new Date(Date.now()-2*60*1000).toISOString()).order("created_at",{ascending:false}).limit(30);
    if(recientes.error)throw recientes.error;
    const duplicada=(recientes.data||[]).some(p=>{let v={};try{v=JSON.parse(p.content||"{}");}catch(_){v={texto:p.content||""};}return normalizar(v.texto??"")===normalizar(texto)&&normalizar(p.title||"")===normalizar(titulo)&&(p.image_url||null)===imagenesGuardadas;});
    if(duplicada)throw new Error("DUPLICATE_POST");
    const estadoLogros=estadosLogros();
    const colegio=escuelaPorId(grupoId);
    const contenido=JSON.stringify({
      texto,poderTrueno:Boolean(estadoLogros.trueno),
      nombreVisible:nombrePerfilLocal(),fotoPerfil:fotoPerfilLocal(),nombreColegio:colegio?.nombre||"",
      direccionColegio:colegio?.direccion||""
    });
    const r = await db.from("posts").insert({
      user_id:usuario.id,
      author_name:"Anónimo",
      title:titulo,
      content:contenido,
      image_url:imagenesGuardadas,
      school_id:grupoId || null
    }).select("id,user_id,title,content,school_id,created_at").single();
    if (r.error) throw r.error;
    if (!r.data?.id) throw new Error("Supabase no confirmó la publicación. No se limpió el formulario para que puedas reintentar.");

    const fila=r.data;
    const publicacionLocal={
      id:fila.id,autorId:fila.user_id||usuario.id,autorAlias:null,
      grupoId:fila.school_id||null,tipo:fila.school_id?"grupo":"publico",
      nombreColegio:colegio?.nombre||"",
      titulo:fila.title||titulo||"",texto,
      poderTrueno:Boolean(estadoLogros.trueno),
      foto:"",fotos:listaFotos,fotosCargadas:true,tieneFoto:listaFotos.length>0,
      nombreVisible:nombrePerfilLocal(),
      likes:0,liked:false,comentarios:[],
      creado:fila.created_at||new Date().toISOString()
    };
    if(!datos.posts.some(p=>String(p.id)===String(fila.id))) datos.posts.unshift(publicacionLocal);
    dibujarTodo();

    const sincronizado=await cargarRemoto();
    const sigueVisible=datos.posts.some(p=>String(p.id)===String(fila.id));
    if(!sigueVisible){
      datos.posts.unshift(publicacionLocal);
      dibujarTodo();
    }
    return sincronizado&&sigueVisible;
  }

  async function agregarComentario(postId, texto, parentCommentId = null) {
    const posicionScroll = window.scrollY;
    comentariosAbiertos.add(String(postId));
    await conectar();
    const contenido = String(texto || "").trim();
    if (!contenido) throw new Error("El comentario está vacío.");
    if (contenido.length > 500) throw new Error("El comentario supera los 500 caracteres.");

    const nuevoComentario = {
      post_id:postId,
      user_id:usuario.id,
      content:contenido,
      school_id:datos.grupoId || null
    };
    if (parentCommentId !== null) nuevoComentario.parent_comment_id = parentCommentId;

    const r = await db.from("post_comments").insert(nuevoComentario);
    if (r.error) throw r.error;
    await cargarRemoto();
    requestAnimationFrame(() => window.scrollTo({top:posicionScroll, behavior:"auto"}));
  }

  async function cambiarLikeComentario(comentario) {
    await conectar();
    const encontrado = await db.from("post_comment_likes")
      .select("comment_id")
      .eq("comment_id",comentario.id)
      .eq("user_id",usuario.id)
      .maybeSingle();
    if (encontrado.error) throw encontrado.error;

    if (encontrado.data) {
      const r = await db.from("post_comment_likes").delete()
        .eq("comment_id",comentario.id)
        .eq("user_id",usuario.id);
      if (r.error) throw r.error;
    } else {
      const r = await db.from("post_comment_likes").insert({
        comment_id:comentario.id,
        user_id:usuario.id
      });
      if (r.error) throw r.error;
    }
    await cargarRemoto();
  }

  async function cambiarLike(post) {
    await conectar();
    const encontrado = await db.from("post_likes")
      .select("post_id").eq("post_id",post.id)
      .eq("user_id",usuario.id).maybeSingle();
    if (encontrado.error) throw encontrado.error;

    if (encontrado.data) {
      const r = await db.from("post_likes").delete()
        .eq("post_id",post.id).eq("user_id",usuario.id);
      if (r.error) throw r.error;
    } else {
      // Consultar el total real antes de insertar para no depender de un contador visual desactualizado.
      const conteo = await db.from("post_likes")
        .select("*",{count:"exact",head:true})
        .eq("post_id",post.id);
      if (conteo.error) throw conteo.error;
      if ((conteo.count ?? Number(post.likes)) >= 40) {
        const error = new Error("MAX_LIKES");
        throw error;
      }
      const r = await db.from("post_likes").insert({
        post_id:post.id,user_id:usuario.id
      });
      if (r.error) throw r.error;
    }
    await cargarRemoto();
  }

  async function cargarNotificaciones(mostrarAviso=false) {
    if(!usuario?.id||!db)return;
    try{
      const r=await db.from("notifications").select("id,actor_id,type,post_id,comment_id,created_at,read_at").eq("recipient_id",usuario.id).order("created_at",{ascending:false}).limit(60);
      if(r.error)throw r.error;notificationItems=r.data||[];
      const actores=[...new Set(notificationItems.map(n=>n.actor_id).filter(Boolean))],alias=Object.create(null);
      if(actores.length){const a=await db.from("chat_profiles").select("user_id,alias").in("user_id",actores);if(!a.error)(a.data||[]).forEach(x=>alias[x.user_id]=x.alias);}
      const noLeidas=notificationItems.filter(n=>!n.read_at).length,badge=$("#notificationBadge");if(badge){badge.textContent=noLeidas>99?"99+":String(noLeidas);badge.classList.toggle("hidden",noLeidas===0);}
      const lista=$("#notificationsList");if(lista&&!$("#view-notificaciones")?.classList.contains("hidden")){lista.replaceChildren();if(!notificationItems.length){lista.innerHTML='<div class="empty-state">🔔 Todavía no tenés notificaciones.</div>';return;}
        notificationItems.forEach(n=>{const item=document.createElement("button");item.type="button";item.className="notification-item"+(n.read_at?"":" unread");const actor=alias[n.actor_id]?"@"+alias[n.actor_id]:"Alguien";const mensajes={like:actor+" le dio like a tu publicación.",comment:actor+" comentó tu publicación.",reply:actor+" respondió tu comentario.",comment_like:actor+" le dio like a tu comentario."};const texto=document.createElement("span");texto.className="notification-text";texto.textContent=mensajes[n.type]||"Tenés una nueva interacción.";const fecha=document.createElement("small");fecha.textContent=fechaBonita(n.created_at);item.append(texto,fecha);item.addEventListener("click",async()=>{try{if(!n.read_at){const u=await db.from("notifications").update({read_at:new Date().toISOString()}).eq("id",n.id).eq("recipient_id",usuario.id);if(u.error)throw u.error;n.read_at=new Date().toISOString();}}catch(e){console.warn(e);}cambiarVista("inicio");const idx=datos.posts.findIndex(p=>String(p.id)===String(n.post_id));if(idx>=0){feedVisibleCount=Math.max(feedVisibleCount,idx+1);dibujarFeed();requestAnimationFrame(()=>document.querySelector('[data-post-id="'+String(n.post_id)+'"]')?.scrollIntoView({behavior:"smooth",block:"center"}));}cargarNotificaciones();});lista.append(item);});}
    }catch(error){console.warn("No se pudieron cargar las notificaciones:",error);if(mostrarAviso)avisar("No se pudieron cargar las notificaciones.");}
  }
  $("#markNotificationsRead")?.addEventListener("click",async()=>{if(!usuario?.id)return;try{const r=await db.from("notifications").update({read_at:new Date().toISOString()}).eq("recipient_id",usuario.id).is("read_at",null);if(r.error)throw r.error;await cargarNotificaciones();avisar("Notificaciones marcadas como leídas.");}catch(e){console.error(e);avisar("No se pudieron marcar como leídas.");}});
  function iniciarNotificaciones(){if(notificationRefreshTimer)clearInterval(notificationRefreshTimer);cargarNotificaciones();notificationRefreshTimer=setInterval(()=>{if(!document.hidden)cargarNotificaciones();},30000);window.addEventListener("focus",()=>cargarNotificaciones());document.addEventListener("visibilitychange",()=>{if(!document.hidden)cargarNotificaciones();});}

  function fotoPerfilLocal(){try{return String(localStorage.getItem(PROFILE_PHOTO_KEY)||"");}catch(_){return "";}}

  function nombrePerfilLocal() {
    try {
      return String(localStorage.getItem(PROFILE_NAME_KEY) || "").trim().slice(0,24);
    } catch (_) {
      return "";
    }
  }

  async function guardarNombrePerfilRemoto(nombre) {
    await conectar();
    if (!usuario?.id) throw new Error("No se pudo identificar tu sesión. Recargá la página e intentá de nuevo.");
    const actual = await db.from("chat_profiles")
      .select("user_id,alias,display_name").eq("user_id",usuario.id).maybeSingle();
    if (actual.error) throw actual.error;
    if (actual.data) {
      const cambio = await db.from("chat_profiles")
        .update({display_name:nombre}).eq("user_id",usuario.id);
      if (cambio.error) throw cambio.error;
      return;
    }
    const caracteres = "abcdefghjkmnpqrstuvwxyz23456789";
    let ultimoError = null;
    for (let intento=0; intento<8; intento++) {
      let alias = "chat";
      for (let i=0;i<4;i++) alias += caracteres[Math.floor(Math.random()*caracteres.length)];
      const alta = await db.from("chat_profiles")
        .insert({user_id:usuario.id,alias,display_name:nombre});
      if (!alta.error) return;
      ultimoError = alta.error;
      if (alta.error.code !== "23505") break;
    }
    throw ultimoError || new Error("No se pudo crear el perfil sincronizado.");
  }

  function actualizarPerfilLocal() {
    const nombre = nombrePerfilLocal();
    const avatar = $("#localProfileAvatar");
    const saludo = $("#localProfileGreeting");
    const estado = $("#localProfileStatus");
    const campo = $("#localProfileName");
    if (avatar) {const foto=fotoPerfilLocal();if(foto){avatar.textContent="";const img=document.createElement("img");img.src=foto;img.alt="Tu foto de perfil";avatar.append(img);}else avatar.textContent=nombre?nombre.charAt(0).toLocaleUpperCase("es-AR"):"🎭";}
    if (saludo) saludo.textContent = nombre ? "¡Hola, " + nombre + "!" : "Tu perfil local";
    if (estado) estado.textContent = nombre ? "Tu apodo está guardado en tu perfil de Indiscretos." : "Todavía no elegiste un apodo.";
    if (campo && campo.value !== nombre) campo.value = nombre;
  }

  $("#localProfileForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const campo = $("#localProfileName");
    const nombre = String(campo?.value || "").trim().slice(0,24);
    if (!nombre) {
      sonido("error");
      avisar("Escribí un apodo o usá «Borrar apodo» para volver al anonimato.");
      campo?.focus();
      return;
    }
    const boton = $("#localProfileForm button[type=submit]");
    if (boton) boton.disabled = true;
    try {
      await guardarNombrePerfilRemoto(nombre);
      localStorage.setItem(PROFILE_NAME_KEY,nombre);
      actualizarPerfilLocal();
      sonido("publicar");
      avisar("¡Apodo guardado en tu perfil de Indiscretos!");
      await cargarRemoto();
    } catch (error) {
      console.error("No se pudo sincronizar el apodo:",error);
      sonido("error");
      avisar("No se pudo sincronizar el apodo: " + (error?.message || "revisá tu conexión."));
    } finally {
      if (boton) boton.disabled = false;
    }
  });

  $("#clearLocalProfileName")?.addEventListener("click", async () => {
    try {
      await conectar();
      const cambio = await db.from("chat_profiles").update({display_name:null}).eq("user_id",usuario.id);
      if (cambio.error) throw cambio.error;
      localStorage.removeItem(PROFILE_NAME_KEY);
      if ($("#localProfileName")) $("#localProfileName").value = "";
      actualizarPerfilLocal();
      await cargarRemoto();
      sonido("click");
      avisar("Apodo quitado de tu perfil sincronizado.");
    } catch (error) {
      console.error("No se pudo quitar el apodo:",error);
      sonido("error");
      avisar("No se pudo quitar el apodo: " + (error?.message || "revisá tu conexión."));
    }
  });

  $("#localProfilePhoto")?.addEventListener("change",async ev=>{const archivo=ev.target.files?.[0];if(!archivo)return;if(!/^image\/(jpeg|png|webp)$/.test(archivo.type)){avisar("Elegí una imagen JPG, PNG o WebP.");ev.target.value="";return;}if(archivo.size>8*1024*1024){avisar("La foto debe pesar menos de 8 MB.");ev.target.value="";return;}try{const foto=await comprimirImagen(archivo);if(foto.src.length>180000){avisar("No se pudo reducir la foto lo suficiente. Elegí otra imagen.");return;}localStorage.setItem(PROFILE_PHOTO_KEY,foto.src);actualizarPerfilLocal();avisar("¡Foto de perfil guardada en este dispositivo!");sonido("foto");}catch(e){console.error(e);avisar("No se pudo guardar la foto.");}finally{ev.target.value="";}});
  $("#clearLocalProfilePhoto")?.addEventListener("click",()=>{try{localStorage.removeItem(PROFILE_PHOTO_KEY);actualizarPerfilLocal();avisar("Foto de perfil quitada. Las publicaciones anteriores no cambian.");}catch(_){avisar("No se pudo quitar la foto.");}});

  function crearMapa(e) {
    const a=document.createElement("a");
    a.href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(e.mapa);
    a.target="_blank";
    a.rel="noopener noreferrer";
    a.className="map-link";
    a.textContent="📍 Ver ubicación en Google Maps";
    a.addEventListener("click",()=>sonido("click"));
    return a;
  }

  function cerrarPanelPublicacion() {
    const panel = $("#postComposerCard");
    const boton = $("#toggleComposerBtn");
    if (!panel || !boton) return;
    panel.classList.add("hidden");
    boton.textContent = "✍️ Subir una publicación";
    boton.setAttribute("aria-expanded", "false");
  }

  $("#toggleComposerBtn")?.addEventListener("click", () => {
    const panel = $("#postComposerCard");
    const boton = $("#toggleComposerBtn");
    if (!panel || !boton) return;
    const abrir = panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !abrir);
    boton.textContent = abrir ? "✕ Cerrar sección" : "✍️ Subir una publicación";
    boton.setAttribute("aria-expanded", String(abrir));
    sonido("click");
    if (abrir) $("#postText")?.focus();
  });

  function cambiarVista(vista) {
    if (vista !== "inicio") cerrarPanelPublicacion();
    document.querySelectorAll(".view").forEach(e=>e.classList.add("hidden"));
    const seleccionada=$("#view-"+vista);
    if (seleccionada) seleccionada.classList.remove("hidden");
    document.querySelectorAll(".nav-btn").forEach(b=>{
      b.classList.toggle("active",b.dataset.view===vista);
    });
    $("#sidebar")?.classList.remove("open");
    if (vista==="colegios") dibujarEscuelas();
    if (vista==="inicio") localStorage.setItem("indiscretos_feed_visitado","1");
    if (vista==="mensajes") {
      iniciarMensajesPrivados().then(() => refrescarBandejaCompleta());
    }
    if(vista==="notificaciones")cargarNotificaciones(true);
  }

  document.querySelectorAll("[data-view]").forEach(b=>{
    b.addEventListener("click",ev=>{
      ev.preventDefault();
      sonido("nav");
      cambiarVista(b.dataset.view);
    });
  });

  function actualizarGrupo() {
    const e=escuelaPorId(datos.grupoId);
    const etiquetaGrupo=$("#myGroup");
    if (etiquetaGrupo) etiquetaGrupo.textContent=e ? `🏫 ${e.nombre}` : "Todavía no elegiste un grupo.";
    const navColegio=$("#joinedSchoolNav");
    const navNombre=$("#joinedSchoolNavButton");
    if (navColegio) navColegio.classList.toggle("hidden",!e);
    if (navNombre && e) navNombre.textContent="🏫 "+e.nombre;
    $("#groupNotice")?.classList.add("hidden");
    // El formulario permanece visible, pero cualquier intento sin colegio lleva a la selección.
    $("#postText").readOnly=!e;
    $("#postImage").disabled=!e;
    $("#publishBtn").disabled=false;
    if ($("#postText")) {
      $("#postText").placeholder=e
        ? "Escribí algo para compartir con toda la comunidad..."
        : "Unite a un colegio para interactuar en Indiscretos.";
    }
    $("#postForm")?.classList.toggle("needs-school",!e);
    dibujarFeed();
  }

  function salirGrupo(pedirConfirmacion = true) {
    if (!tieneGrupo()) {
      datos.grupoId=null;
      guardarLocal();
      actualizarGrupo();
      dibujarEscuelas();
      return;
    }
    if (pedirConfirmacion && !confirm("¿Querés salir de tu colegio actual?")) return;
    datos.grupoId=null;
    guardarLocal();
    actualizarGrupo();
    dibujarGrupo();
    dibujarEscuelas();
    cambiarVista("colegios");
    avisar("Saliste del colegio. Ahora podés elegir otro.");
  }

  function entrarGrupo(id) {
    const e=escuelaPorId(id);
    if (!e) {
      datos.grupoId=null;
      guardarLocal();
      dibujarEscuelas();
      avisar("Ese colegio ya no está disponible. Elegí uno de la lista.");
      return;
    }
    if (tieneGrupo()) {
      sonido("error");
      avisar("Primero salí de tu colegio actual usando el botón «Salir del colegio».");
      return;
    }
    // Guardar primero la selección y actualizar la navegación sin depender de elementos antiguos.
    datos.grupoId=e.id;
    guardarLocal();
    actualizarGrupo();
    dibujarEscuelas();
    dibujarGrupo();
    cambiarVista("inicio");
    // Reforzar la visibilidad y el nombre del colegio tras cambiar de vista.
    const navColegio=$("#joinedSchoolNav");
    const navNombre=$("#joinedSchoolNavButton");
    if (navColegio) navColegio.classList.remove("hidden");
    if (navNombre) navNombre.textContent="🏫 "+e.nombre;
    const mensaje=$("#schoolJoinNotice");
    if (mensaje) mensaje.classList.add("hidden");
    sonido("grupo");
    avisar(`¡Te uniste a ${e.nombre}!`);
  }

  $("#changeGroupBtn")?.addEventListener("click",()=>salirGrupo(true));
  $("#navLeaveGroupBtn")?.addEventListener("click",()=>{
    sonido("salir");
    salirGrupo(true);
  });

  const GEOREF_BASE = "https://apis.datos.gob.ar/georef/api/v2.0";
  const GEOREF_SCHOOLS_API = GEOREF_BASE + "/establecimientos-educativos";
  const GEOREF_ADDRESSES_API = GEOREF_BASE + "/direcciones";
  const GEOREF_PROVINCES_API = GEOREF_BASE + "/provincias";
  const MAX_ESCUELAS_POR_PAGINA = 5000;
  const MAX_DIRECCIONES_POR_LOTE = 500;
  const cacheEscuelasPorProvincia = new Map();
  const cargasEscuelasPorProvincia = new Map();
  let cargaDirectorioProvincias = null;
  let revisionDirectorioEscuelas = 0;

  const IDS_LOCALES_POR_CUE = {
    "61900500":"ees-41",
    "61900700":"secundaria-38"
  };

  const ALIASES_ESCUELAS_POR_CUE = {
    "060761800":[
      "Normal de Quilmes",
      "Escuela Normal de Quilmes",
      "Colegio Normal de Quilmes",
      "Escuela Secundaria N.º 20 Normal de Quilmes"
    ]
  };

  function normalizarEscuelaGeoref(registro) {
    if (!registro || !registro.id || !registro.nombre) return null;
    const codigo=String(registro.id);
    const cue=codigo.slice(-8);
    const provincia=registro.provincia?.nombre||"";
    const departamento=registro.departamento?.nombre||"";
    const domicilio=String(registro.domicilio||"").trim();
    const coordenadas=registro.centroide&&
      Number.isFinite(Number(registro.centroide.lat))&&
      Number.isFinite(Number(registro.centroide.lon))
      ? Number(registro.centroide.lat)+","+Number(registro.centroide.lon)
      : "";
    const aliases=ALIASES_ESCUELAS_POR_CUE[codigo]||[];
    const nombre=codigo==="060761800"
      ?"Escuela de Educación Secundaria N.º 20 Almirante Guillermo Brown (ex Normal de Quilmes)"
      :String(registro.nombre).trim();
    const mapa=[nombre,domicilio,departamento,provincia,"Argentina"]
      .filter(Boolean).join(", ");
    return {
      id:IDS_LOCALES_POR_CUE[cue]||"georef-"+codigo,
      cue,
      nombre,
      direccion:domicilio||"Dirección no informada en el padrón oficial",
      mapa,
      coordenadas,
      provincia,
      departamento,
      localidad:"",
      aliases,
      fuente:"Padrón Oficial / Georef"
    };
  }

  async function pedirGeoref(url,opciones) {
    const respuesta=await fetch(url,opciones);
    if(!respuesta.ok) throw new Error("El padrón oficial no respondió correctamente ("+respuesta.status+").");
    return respuesta.json();
  }

  async function normalizarLocalidadesEscuelas(escuelasProvincia,estado,alRecibirLote) {
    const conDireccion=escuelasProvincia.filter(e=>e.direccion&&e.provincia&&e.departamento);
    let siguienteLote=0;
    let procesadas=0;
    const cantidadLotes=Math.ceil(conDireccion.length/MAX_DIRECCIONES_POR_LOTE);

    async function procesarLotes() {
      while(siguienteLote<cantidadLotes) {
        const numeroLote=siguienteLote++;
        const inicio=numeroLote*MAX_DIRECCIONES_POR_LOTE;
        const lote=conDireccion.slice(inicio,inicio+MAX_DIRECCIONES_POR_LOTE);
        const cuerpo={
          direcciones:lote.map(e=>({
            direccion:e.direccion,
            provincia:e.provincia,
            departamento:e.departamento,
            max:1,
            campos:"completo"
          }))
        };
        const datos=await pedirGeoref(GEOREF_ADDRESSES_API,{
          method:"POST",
          headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(cuerpo)
        });
        const resultados=Array.isArray(datos.resultados)?datos.resultados:[];
        resultados.forEach((grupo,indice)=>{
          const posibles=Array.isArray(grupo?.direcciones)?grupo.direcciones:
            (Array.isArray(grupo?.resultado?.direcciones)?grupo.resultado.direcciones:[]);
          const direccion=posibles[0]||grupo?.resultado||grupo;
          const localidad=direccion?.localidad_censal?.nombre||
            direccion?.localidad?.nombre||"";
          if(localidad) {
            lote[indice].localidad=String(localidad).trim();
            lote[indice].mapa=[
              lote[indice].nombre,lote[indice].direccion,lote[indice].localidad,
              lote[indice].departamento,lote[indice].provincia,"Argentina"
            ].filter(Boolean).join(", ");
          }
        });
        procesadas+=lote.length;
        if(estado) estado.textContent="Ubicando escuelas por localidad… "+procesadas+" / "+conDireccion.length;
        const escuelasUbicadas=lote.filter(e=>e.localidad);
        if(escuelasUbicadas.length&&typeof alRecibirLote==="function") alRecibirLote(escuelasUbicadas);
      }
    }
    await Promise.all(Array.from({length:Math.min(3,cantidadLotes)},()=>procesarLotes()));
    return escuelasProvincia.filter(e=>e.localidad);
  }

  async function obtenerTodasLasEscuelasDeProvincia(provincia,estado,alRecibirLote) {
    const emitirEscuelas=new Set();
    const emitirLote=lote=>{
      const nuevas=lote.filter(e=>{
        const id=String(e.id);
        if(emitirEscuelas.has(id)) return false;
        emitirEscuelas.add(id);
        return true;
      });
      if(nuevas.length&&typeof alRecibirLote==="function") alRecibirLote(nuevas);
    };

    if(cacheEscuelasPorProvincia.has(provincia.nombre)) {
      const guardadas=cacheEscuelasPorProvincia.get(provincia.nombre);
      emitirLote(guardadas);
      return guardadas;
    }
    if(cargasEscuelasPorProvincia.has(provincia.nombre)) {
      const existentes=await cargasEscuelasPorProvincia.get(provincia.nombre);
      emitirLote(existentes);
      return existentes;
    }

    const promesa=(async()=>{
      const todas=[];
      let inicio=0;
      let total=0;
      do {
        if(estado) estado.textContent="Cargando escuelas registradas…";
        const url=GEOREF_SCHOOLS_API+
          "?provincia="+encodeURIComponent(provincia.nombre)+
          "&max="+MAX_ESCUELAS_POR_PAGINA+
          "&inicio="+inicio+
          "&orden=nombre&campos=estandar";
        const datos=await pedirGeoref(url);
        const registros=Array.isArray(datos.establecimientos_educativos)?datos.establecimientos_educativos:[];
        total=Number(datos.total)||inicio+registros.length;
        const pagina=registros.map(normalizarEscuelaGeoref).filter(Boolean);
        const ubicadasPagina=await normalizarLocalidadesEscuelas(
          pagina,estado,lote=>emitirLote(lote)
        );
        todas.push(...ubicadasPagina);
        inicio+=registros.length;
        if(!registros.length||inicio>=total) break;
      } while(inicio<total);

      const combinadas=new Map();
      const clave=e=>e.cue
        ?"cue:"+normalizar(e.cue)
        :[
          normalizar(e.nombre),
          normalizar(e.provincia),
          normalizar(e.localidad)
        ].join("|");
      todas.forEach(e=>combinadas.set(clave(e),e));

      // Se incorporan solamente escuelas ya registradas localmente con ubicación explícita.
      escuelas.forEach(e=>{
        if(!e.provincia||!e.localidad) return;
        if(normalizar(e.provincia)!==normalizar(provincia.nombre)) return;
        const k=clave(e);
        if(!combinadas.has(k)) combinadas.set(k,e);
      });

      const resultado=[...combinadas.values()].sort((a,b)=>
        a.nombre.localeCompare(b.nombre,"es",{sensitivity:"base"})
      );
      resultado.forEach(e=>{
        const indice=escuelas.findIndex(local=>String(local.id)===String(e.id));
        if(indice<0) escuelas.push(e);
        else if(escuelas[indice].referenciaManual&&!e.referenciaManual) escuelas[indice]=e;
      });
      cacheEscuelasPorProvincia.set(provincia.nombre,resultado);
      emitirLote(resultado);
      return resultado;
    })();

    cargasEscuelasPorProvincia.set(provincia.nombre,promesa);
    try { return await promesa; }
    finally { cargasEscuelasPorProvincia.delete(provincia.nombre); }
  }

  function crearTarjetaEscuela(e) {
    const indiceLocal=escuelas.findIndex(local=>String(local.id)===String(e.id));
    if(indiceLocal<0) escuelas.push(e);
    else if(escuelas[indiceLocal].referenciaManual&&!e.referenciaManual) escuelas[indiceLocal]=e;
    const actual=String(datos.grupoId||"")===String(e.id);
    const ocupado=tieneGrupo()&&!actual;
    const tarjeta=document.createElement("article");
    tarjeta.className="school-card";
    tarjeta.dataset.schoolId=String(e.id);
    tarjeta.dataset.schoolName=String(e.nombre||"");
    const emoji=document.createElement("div");
    emoji.className="school-emoji";
    emoji.textContent="🏫";
    const info=document.createElement("div");
    info.className="school-info";
    const nombre=document.createElement("h3");
    nombre.textContent=e.nombre;
    const direccion=document.createElement("p");
    direccion.textContent="📍 "+e.direccion;
    const estado=document.createElement("p");
    estado.textContent=actual?"✓ Estás unido a este colegio":ocupado?"Salí de tu colegio actual para cambiar.":"Unite para participar en este colegio.";
    info.append(nombre,direccion,crearMapa(e),estado);
    if(e.fuente){
      const fuente=document.createElement("small");
      fuente.className="tiny-note";
      fuente.textContent="Datos del padrón educativo oficial.";
      info.append(fuente);
    }
    const boton=document.createElement("button");
    boton.className=actual?"secondary-btn":"primary-btn";
    boton.textContent=actual?"Salir del colegio":"Entrar";
    boton.disabled=ocupado;
    if(actual) boton.addEventListener("click",()=>salirGrupo(true));
    else if(!ocupado) boton.addEventListener("click",()=>entrarGrupo(e.id));
    tarjeta.append(emoji,info,boton);
    return tarjeta;
  }

  function agregarEscuelasPorCiudad(contenido,listaEscuelas) {
    listaEscuelas.forEach(escuela=>{
      const ciudad=String(escuela.localidad||"").trim();
      if(!ciudad) return;
      const claveCiudad=normalizar(ciudad);
      let bloque=[...contenido.children].find(e=>
        e.classList.contains("school-city-block")&&e.dataset.cityKey===claveCiudad
      );
      if(!bloque){
        bloque=document.createElement("details");
        bloque.className="school-city-block";
        bloque.dataset.cityKey=claveCiudad;
        bloque.dataset.cityName=ciudad;
        const titulo=document.createElement("summary");
        titulo.textContent=ciudad;
        const escuelasCiudad=document.createElement("div");
        escuelasCiudad.className="school-city-schools";
        bloque.append(titulo,escuelasCiudad);
        const siguiente=[...contenido.children].find(e=>
          e.classList.contains("school-city-block")&&
          ciudad.localeCompare(e.dataset.cityName||"","es",{sensitivity:"base"})<0
        );
        contenido.insertBefore(bloque,siguiente||null);
      }
      const escuelasCiudad=bloque.querySelector(".school-city-schools");
      const idEscuela=String(escuela.id);
      if([...escuelasCiudad.children].some(e=>e.dataset.schoolId===idEscuela)) return;
      const tarjeta=crearTarjetaEscuela(escuela);
      const siguiente=[...escuelasCiudad.children].find(e=>
        String(escuela.nombre||"").localeCompare(e.dataset.schoolName||"","es",{sensitivity:"base"})<0
      );
      escuelasCiudad.insertBefore(tarjeta,siguiente||null);
    });
  }

  async function cargarContenidoProvincia(bloque,provincia) {
    const contenido=bloque.querySelector(".school-province-content");
    const estado=bloque.querySelector(".school-province-status");
    if(bloque.dataset.loaded==="1"||bloque.dataset.loading==="1") return;
    bloque.dataset.loading="1";
    if(estado) estado.textContent="Cargando escuelas registradas…";
    try {
      const escuelasLocales=escuelas.filter(e=>
        e.provincia&&e.localidad&&normalizar(e.provincia)===normalizar(provincia.nombre)
      );
      agregarEscuelasPorCiudad(contenido,escuelasLocales);
      const escuelasProvincia=await obtenerTodasLasEscuelasDeProvincia(
        provincia,estado,lote=>{
          agregarEscuelasPorCiudad(contenido,lote);
          if(estado&&contenido.querySelector(".school-city-block")) estado.remove();
        }
      );
      agregarEscuelasPorCiudad(contenido,escuelasProvincia);
      const tieneCiudades=Boolean(contenido.querySelector(".school-city-block"));
      if(!tieneCiudades){
        if(estado){
          estado.textContent="No hay escuelas con localidad confirmada en el padrón para esta provincia.";
          if(!estado.isConnected) contenido.append(estado);
        }
      }else{
        if(estado) estado.remove();
        bloque.dataset.loaded="1";
      }
    } catch(error) {
      console.error("No se pudo cargar el directorio de "+provincia.nombre+":",error);
      if(estado){
        estado.textContent="No se pudieron cargar todas las escuelas. Las ciudades ya disponibles siguen habilitadas; cerrá y volvé a abrir la provincia para reintentar.";
        if(!estado.isConnected) contenido.append(estado);
      }
    } finally {
      bloque.dataset.loading="0";
    }
  }

  async function consultarCantidadEscuelasProvincia(provincia) {
    const url=GEOREF_SCHOOLS_API+
      "?provincia="+encodeURIComponent(provincia.nombre)+
      "&max=1&campos=id";
    const datos=await pedirGeoref(url);
    const delDirectorio=escuelas.some(e=>
      e.provincia&&e.localidad&&normalizar(e.provincia)===normalizar(provincia.nombre)
    );
    return Number(datos.cantidad)>0||delDirectorio;
  }

  async function cargarResumenProvincias() {
    if(cargaDirectorioProvincias) return cargaDirectorioProvincias;
    cargaDirectorioProvincias=(async()=>{
      const datos=await pedirGeoref(GEOREF_PROVINCES_API+"?max=100&orden=nombre&campos=nombre");
      const provincias=Array.isArray(datos.provincias)?datos.provincias:[];
      const activas=[];
      let siguiente=0;
      const resultados=new Array(provincias.length);
      async function revisar() {
        while(siguiente<provincias.length) {
          const indice=siguiente++;
          const provincia=provincias[indice];
          try {
            resultados[indice]=await consultarCantidadEscuelasProvincia(provincia)?provincia:null;
          } catch(error) {
            console.warn("No se pudo comprobar la provincia "+provincia.nombre,error);
            resultados[indice]=null;
          }
        }
      }
      await Promise.all(Array.from({length:Math.min(4,provincias.length)},()=>revisar()));
      resultados.forEach(p=>{if(p)activas.push(p);});
      escuelas.forEach(e=>{
        if(!e.provincia||!e.localidad) return;
        if(!activas.some(p=>normalizar(p.nombre)===normalizar(e.provincia))){
          activas.push({nombre:e.provincia});
        }
      });
      return activas.sort((a,b)=>a.nombre.localeCompare(b.nombre,"es",{sensitivity:"base"}));
    })();
    try { return await cargaDirectorioProvincias; }
    finally { cargaDirectorioProvincias=null; }
  }

  function dibujarEscuelas() {
    const lista=$("#schoolList");
    if(!lista) return;
    const revision=++revisionDirectorioEscuelas;
    lista.replaceChildren();
    const carga=document.createElement("div");
    carga.className="empty-state";
    carga.textContent="Cargando provincias…";
    lista.append(carga);

    cargarResumenProvincias().then(provincias=>{
      if(revision!==revisionDirectorioEscuelas) return;
      lista.replaceChildren();
      provincias.forEach(provincia=>{
        const bloque=document.createElement("details");
        bloque.className="school-province-block";
        const titulo=document.createElement("summary");
        titulo.textContent=provincia.nombre;
        const contenido=document.createElement("div");
        contenido.className="school-province-content";
        const estado=document.createElement("p");
        estado.className="school-province-status tiny-note";
        estado.textContent="Abrí la provincia para ver sus ciudades y escuelas.";
        contenido.append(estado);
        bloque.append(titulo,contenido);
        bloque.addEventListener("toggle",()=>{
          if(bloque.open) cargarContenidoProvincia(bloque,provincia);
        });
        lista.append(bloque);
      });
      if(!lista.childElementCount){
        const vacio=document.createElement("div");
        vacio.className="empty-state";
        vacio.textContent="No hay provincias con escuelas registradas.";
        lista.append(vacio);
      }
    }).catch(error=>{
      if(revision!==revisionDirectorioEscuelas) return;
      console.error("No se pudo cargar el directorio de provincias:",error);
      lista.replaceChildren();
      const aviso=document.createElement("div");
      aviso.className="empty-state";
      aviso.textContent="No se pudo consultar el padrón oficial. Revisá tu conexión e intentá de nuevo.";
      lista.append(aviso);
    });
  }

if ($("#postForm") && $("#postText") && !$("#postTitle")) {
  const tituloInput = document.createElement("input");
  tituloInput.id = "postTitle";
  tituloInput.type = "text";
  tituloInput.maxLength = 90;
  tituloInput.placeholder = "Título (opcional) para tu publicación...";
  tituloInput.setAttribute("aria-label", "Título de la publicación");
  tituloInput.className = "post-title-input";

    $("#postForm").insertBefore(tituloInput, $("#postText"));
}

  $("#postText")?.addEventListener("input",()=>{
    $("#charCount").textContent=`${$("#postText").value.length}/1000`;
  });

  function actualizarVistaPreviaFotos(){
    const contenedor=$("#imagePreview"),imagen=$("#previewImage");if(!contenedor||!imagen)return;
    if(!fotosSeleccionadas.length){contenedor.classList.add("hidden");imagen.removeAttribute("src");$("#uploadLabel").textContent="📷 Agregar fotos";return;}
    indicePreviewFoto=Math.max(0,Math.min(indicePreviewFoto,fotosSeleccionadas.length-1));
    imagen.src=fotosSeleccionadas[indicePreviewFoto].src;
    $("#previewPosition").textContent=(indicePreviewFoto+1)+" / "+fotosSeleccionadas.length;
    const varias=fotosSeleccionadas.length>1;$("#previewPrev").classList.toggle("hidden",!varias);$("#previewNext").classList.toggle("hidden",!varias);
    $("#uploadLabel").textContent="📷 Agregar fotos ("+fotosSeleccionadas.length+"/5)";contenedor.classList.remove("hidden");
  }
  function moverFotoPrevia(direccion){if(fotosSeleccionadas.length<2)return;indicePreviewFoto=(indicePreviewFoto+direccion+fotosSeleccionadas.length)%fotosSeleccionadas.length;actualizarVistaPreviaFotos();}
  async function cargarFotosSeleccionadas(ev){
    const input=ev.target,archivos=Array.from(input.files||[]);input.value="";if(!archivos.length)return;
    if(fotosSeleccionadas.length+archivos.length>5){sonido("error");avisar("Podés agregar hasta 5 fotos.");return;}
    if(archivos.some(a=>!a.type.startsWith("image/"))){sonido("error");avisar("Elegí solamente imágenes.");return;}
    if(archivos.some(a=>a.size>3*1024*1024)){sonido("error");avisar("Cada foto debe pesar menos de 3 MB antes de comprimirla.");return;}
    try{const nuevas=[];for(const archivo of archivos)nuevas.push(await comprimirImagen(archivo));const primero=fotosSeleccionadas.length;fotosSeleccionadas.push(...nuevas);indicePreviewFoto=primero;actualizarVistaPreviaFotos();sonido("foto");}
    catch(error){console.error(error);sonido("error");avisar(error.message||"No se pudieron cargar las fotos.");}
  }
  function quitarFotoActual(){if(!fotosSeleccionadas.length)return;fotosSeleccionadas.splice(indicePreviewFoto,1);indicePreviewFoto=Math.min(indicePreviewFoto,Math.max(0,fotosSeleccionadas.length-1));actualizarVistaPreviaFotos();sonido("click");}
  function limpiarFotosSeleccionadas(){fotosSeleccionadas=[];indicePreviewFoto=0;$("#postImage").value="";actualizarVistaPreviaFotos();}
  $("#postImage")?.addEventListener("change",cargarFotosSeleccionadas);
  $("#previewPrev")?.addEventListener("click",()=>moverFotoPrevia(-1));
  $("#previewNext")?.addEventListener("click",()=>moverFotoPrevia(1));
  if($("#previewImage"))agregarDeslizamiento($("#previewImage"),moverFotoPrevia);
  $("#removeImage")?.addEventListener("click",quitarFotoActual);

  function pedirColegio() {
    cambiarVista("colegios");
    const mensaje=$("#schoolJoinNotice");
    if (mensaje) {
      mensaje.textContent="Unite a un colegio para interactuar en Indiscretos.";
      mensaje.classList.remove("hidden");
    }
  }

  $("#postForm")?.addEventListener("click",ev=>{
    if (!tieneGrupo() && (ev.target.closest("#postText, #postImage, .upload-btn, #publishBtn, #postTitle"))) {
      pedirColegio();
    }
  });

  $("#postForm")?.addEventListener("submit",async ev=>{
    ev.preventDefault();
    if (!tieneGrupo()) {
      pedirColegio();
      return;
    }
    const tituloInput=$("#postTitle");
    const titulo=tituloInput?.value?.trim() || "";
    const texto=$("#postText").value.trim();
    if(publicandoEnCurso)return;
    if (!texto&&!fotosSeleccionadas.length) {
      sonido("error"); avisar("Escribí algo o agregá una foto."); return;
    }

    publicandoEnCurso=true;
    $("#publishBtn").disabled=true;
    try {
      const sincronizado=await publicarRemoto({titulo,texto,fotos:fotosSeleccionadas.map(foto=>foto.src),grupoId:datos.grupoId});
      if (tituloInput) tituloInput.value="";
      $("#postText").value="";
      $("#charCount").textContent="0/1000";
      limpiarFotosSeleccionadas();
      sonido("publicar");
      avisar(sincronizado?"¡Publicación compartida con todos! 💬":"¡La publicación se guardó! El muro no pudo actualizarse del todo; se actualizará al recuperar la conexión.");
    } catch (error) {
      console.error("Error al publicar:",error);
      sonido("error");
      if(error?.message==="DUPLICATE_POST"){avisar("Ya publicaste exactamente lo mismo hace un momento. No se volvió a enviar.");return;}
      const detalle=[error?.code,error?.message,error?.details,error?.hint].filter(Boolean).join(" — ");
      avisar(detalle ? "No se pudo publicar: "+detalle.slice(0,150) : "No se pudo publicar. Revisá tu conexión e intentá de nuevo.");
    } finally {
      publicandoEnCurso=false;
      $("#publishBtn").disabled=false;
    }
  });

  function fechaBonita(fecha) {
    const d=new Date(fecha);
    if (Number.isNaN(d.getTime())) return "Hace un rato";
    return d.toLocaleString("es-AR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
  }

  function fechaPublicacion(fecha) {
    const d=new Date(fecha);
    if(Number.isNaN(d.getTime()))return "Fecha no disponible";
    const dia=d.toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"America/Argentina/Buenos_Aires"});
    const hora=d.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"America/Argentina/Buenos_Aires"});
    return `📅 Publicado el ${dia} · ${hora} hs`;
  }

  function misPublicaciones() {
    return datos.posts.filter(p=>p.autorId && usuario && p.autorId===usuario.id);
  }

  function estadosLogros() {
    const mias=misPublicaciones();
    const comentariosMios=datos.posts.flatMap(p=>p.comentarios||[]).filter(c=>c.user_id && usuario && c.user_id===usuario.id);
    const totalLikes=mias.reduce((total,p)=>total+(Number(p.likes)||0),0);
    const estado={
      feed:localStorage.getItem("indiscretos_feed_visitado")==="1",
      primera:mias.length>=1,
      comentario:comentariosMios.length>=1,
      tres:mias.length>=3,
      cincoLikes:mias.some(p=>Number(p.likes)>=5),
      cincoComentarios:comentariosMios.length>=5,
      cincoPosts:mias.length>=5,
      diezLikes:totalLikes>=10,
      diezPosts:mias.length>=10,
      trueno:mias.length>=10 && totalLikes>=20
    };
    return estado;
  }

  function actualizarTemaTrueno() {
    document.body.classList.toggle("thunder-theme",Boolean(estadosLogros().trueno));
  }

  function construirArbolComentarios(comentarios) {
    const porId = new Map();
    comentarios.forEach(c=>porId.set(String(c.id),{...c,respuestas:[]}));
    const raices = [];
    porId.forEach(c=>{
      const padre = c.parent_comment_id !== null && c.parent_comment_id !== undefined
        ? porId.get(String(c.parent_comment_id))
        : null;
      if (padre) padre.respuestas.push(c);
      else raices.push(c);
    });
    return raices;
  }

  function crearFormularioComentario(postId, parentCommentId) {
    const formulario=document.createElement("form");
    formulario.className="comment-form";
    const entrada=document.createElement("textarea");
    entrada.name="comentario";
    entrada.maxLength=500;
    entrada.rows=2;
    entrada.placeholder=parentCommentId===null
      ? "Escribí un comentario (máx. 500 caracteres)..."
      : "Escribí tu respuesta (máx. 500 caracteres)...";
    entrada.setAttribute("aria-label",parentCommentId===null?"Escribir comentario":"Escribir respuesta");
    entrada.required=true;
    entrada.addEventListener("focus",()=>{
      if (!tieneGrupo()) pedirColegio();
    });
    entrada.addEventListener("click",()=>{
      if (!tieneGrupo()) pedirColegio();
    });
    const boton=document.createElement("button");
    boton.type="submit";
    boton.className="secondary-btn comment-submit";
    boton.textContent=parentCommentId===null?"Enviar comentario":"Enviar respuesta";
    formulario.append(entrada,boton);
    formulario.addEventListener("submit",async ev=>{
      ev.preventDefault();
      if (!tieneGrupo()) {
        pedirColegio();
        return;
      }
      const texto=entrada.value.trim();
      if (!texto) return;
      boton.disabled=true;
      try {
        await agregarComentario(postId,texto,parentCommentId);
        sonido("publicar");
        avisar(parentCommentId===null?"¡Comentario publicado de forma anónima! 💬":"¡Respuesta publicada de forma anónima! 💬");
      } catch(error) {
        console.error(error);
        sonido("error");
        avisar("No se pudo guardar. Ejecutá la actualización SQL de comentarios y revisá las políticas.");
      } finally {
        boton.disabled=false;
      }
    });
    return formulario;
  }

  function dibujarComentario(comentario, postId) {
    const item=document.createElement("article");
    item.className="comment-item";
    const autor=document.createElement("strong");
    autor.className="comment-author";
    autor.textContent=comentario.autorAlias ? "@"+comentario.autorAlias : "🎭 Anónimo";
    item.append(autor);
    const escuelaComentario=escuelaPorId(comentario.school_id);
    if (escuelaComentario) {
      const etiquetaEscuela=document.createElement("div");
      etiquetaEscuela.className="school-tag";
      etiquetaEscuela.textContent="🏫 "+escuelaComentario.nombre;
      item.append(etiquetaEscuela);
    }
    const texto=document.createElement("p");
    texto.textContent=comentario.content || "";
    const fecha=document.createElement("small");
    fecha.textContent=fechaBonita(comentario.created_at);
    item.append(texto,fecha);

    const acciones=document.createElement("div");
    acciones.className="comment-actions";
    const like=document.createElement("button");
    like.type="button";
    like.className=`comment-like-btn${comentario.liked?" liked":""}`;
    like.textContent=`${comentario.liked?"❤️":"🤍"} ${Number(comentario.likes)||0}`;
    like.setAttribute("aria-label",comentario.liked?"Quitar like al comentario":"Dar like al comentario");
    like.addEventListener("click",async()=>{
      like.disabled=true;
      try {
        await cambiarLikeComentario(comentario);
        sonido("like");
      } catch(error) {
        console.error(error);
        sonido("error");
        avisar("No se pudo dar like al comentario. Ejecutá la actualización SQL y probá de nuevo.");
      } finally {
        like.disabled=false;
      }
    });

    const responder=document.createElement("button");
    responder.type="button";
    responder.className="comment-reply-btn";
    responder.textContent="↩ Responder";
    responder.addEventListener("click",()=>{
      if (!tieneGrupo()) {
        pedirColegio();
        return;
      }
      let formulario=item.querySelector(":scope > .comment-form");
      if (formulario) {
        formulario.remove();
        responder.textContent="↩ Responder";
      } else {
        formulario=crearFormularioComentario(postId,comentario.id);
        item.append(formulario);
        responder.textContent="Cancelar respuesta";
        formulario.querySelector("textarea")?.focus();
      }
    });
    acciones.append(like,responder);
    item.append(acciones);

    if (comentario.respuestas?.length) {
      const respuestas=document.createElement("div");
      respuestas.className="comment-replies";
      comentario.respuestas.forEach(r=>respuestas.append(dibujarComentario(r,postId)));
      item.append(respuestas);
    }
    return item;
  }

  async function cargarImagenPublicacion(post,contenedor) {
    if(post.fotosCargando||post.fotosCargadas)return;
    post.fotosCargando=true;
    try{
      const r=await db.from("posts").select("image_url").eq("id",post.id).maybeSingle();
      if(r.error)throw r.error;
      const fotos=normalizarFotos(r.data&&r.data.image_url);
      post.fotos=fotos;post.fotosCargadas=true;post.foto=(r.data&&r.data.image_url)||"";
      post.tieneFoto=fotos.length>0;
      imagenesPublicacionesCache.set(String(post.id),fotos);
      if(contenedor.isConnected){if(fotos.length)contenedor.replaceWith(crearGaleriaPost(fotos));else contenedor.remove();}
    }catch(error){
      console.warn("No se pudo cargar una imagen del Feed.",error);
      if(contenedor.isConnected){
        contenedor.textContent="No se pudo cargar la foto. ";
        const boton=document.createElement("button");boton.type="button";boton.className="secondary-btn";boton.textContent="Reintentar";
        boton.addEventListener("click",()=>{post.fotosCargando=false;boton.disabled=true;boton.textContent="Cargando…";cargarImagenPublicacion(post,contenedor);});
        contenedor.append(boton);
      }
    }finally{post.fotosCargando=false;}
  }

  function crearImagenDiferida(post) {
    const placeholder=document.createElement("div");placeholder.className="post-image-placeholder";placeholder.textContent="Preparando foto…";
    if(!("IntersectionObserver" in window)){cargarImagenPublicacion(post,placeholder);return placeholder;}
    if(!observadorImagenes){
      observadorImagenes=new IntersectionObserver(entradas=>{
        entradas.forEach(entrada=>{
          if(entrada.isIntersecting){observadorImagenes.unobserve(entrada.target);const cargar=entrada.target.__indiscretosLoad;if(cargar)cargar();}
        });
      },{rootMargin:"600px 0px",threshold:0.01});
    }
    placeholder.__indiscretosLoad=()=>cargarImagenPublicacion(post,placeholder);
    observadorImagenes.observe(placeholder);return placeholder;
  }

  function crearGaleriaPost(fotos){
    const galeria=document.createElement("div");galeria.className="post-gallery";
    const imagen=document.createElement("img");imagen.className="post-image";imagen.alt="Fotos de la publicación";imagen.loading="lazy";imagen.decoding="async";imagen.fetchPriority="low";
    const anterior=document.createElement("button");anterior.type="button";anterior.className="gallery-arrow gallery-prev";anterior.textContent="‹";anterior.setAttribute("aria-label","Foto anterior");
    const siguiente=document.createElement("button");siguiente.type="button";siguiente.className="gallery-arrow gallery-next";siguiente.textContent="›";siguiente.setAttribute("aria-label","Foto siguiente");
    const contador=document.createElement("span");contador.className="gallery-counter";let indice=0;
    function mostrar(){imagen.src=fotos[indice];contador.textContent=(indice+1)+" / "+fotos.length;anterior.classList.toggle("hidden",fotos.length<2);siguiente.classList.toggle("hidden",fotos.length<2);contador.classList.toggle("hidden",fotos.length<2);}
    function mover(direccion){if(fotos.length<2)return;indice=(indice+direccion+fotos.length)%fotos.length;mostrar();}
    anterior.addEventListener("click",()=>mover(-1));siguiente.addEventListener("click",()=>mover(1));agregarDeslizamiento(imagen,mover);
    galeria.append(imagen,anterior,siguiente,contador);mostrar();return galeria;
  }

  function crearPost(post) {
    const e=escuelaPorId(post.grupoId);
    const articulo=document.createElement("article");
    articulo.dataset.postId=String(post.id);
    const autorTieneTrueno=Boolean(post.autorId && datos.posts.some(p=>p.autorId===post.autorId && p.poderTrueno));
    articulo.className="post-card"+(autorTieneTrueno?" thunder-post":"");
    if (autorTieneTrueno) articulo.setAttribute("data-power","PODER DEL TRUENO");
    const cabecera=document.createElement("div");
    cabecera.className="post-header";
    const avatar=document.createElement("div");
    avatar.className="anonymous-avatar";
    if(post.fotoPerfil){const foto=document.createElement("img");foto.src=post.fotoPerfil;foto.alt="Foto de perfil";foto.loading="lazy";avatar.replaceChildren(foto);}else avatar.textContent="🎭";
    const identidad=document.createElement("div");
    const autor=document.createElement("div");
    autor.className="post-author";
    const nombreVisible=String(post.nombreVisible||"").trim().slice(0,24);
    if(nombreVisible){
      autor.append("Publicado por ");
      const placaNombre=document.createElement("span");
      placaNombre.className="post-author-name";
      placaNombre.textContent=nombreVisible;
      autor.append(placaNombre);
    }else{
      autor.textContent=post.autorAlias ? "Publicado por @"+post.autorAlias : "Publicado por Anónimo";
    }
    const fecha=document.createElement("div");
    fecha.className="post-meta";
    fecha.textContent=fechaPublicacion(post.creado);
    const etiqueta=document.createElement("div");
    etiqueta.className="school-tag";
    const nombreColegio=post.nombreColegio||e?.nombre||"";
    etiqueta.textContent=post.tipo==="grupo"&&nombreColegio?`🌎 Feed · 🏫 ${nombreColegio}`:"🌎 Publicación pública";
    identidad.append(autor,fecha,etiqueta);
    cabecera.append(avatar,identidad);
    articulo.append(cabecera);

    if (post.titulo) {
      const h=document.createElement("h3");
      h.className="post-title";
      h.textContent=post.titulo;
      articulo.append(h);
    }

    if (post.texto) {
      const burbuja=document.createElement("div");
      burbuja.className="post-bubble";
      if (autorTieneTrueno) {
        burbuja.classList.add("thunder-bubble");
        burbuja.textContent=post.texto;
      } else if (Number(post.likes)>=20) {
        burbuja.classList.add("premium-bubble");
        burbuja.innerHTML=escapar(post.texto).split(/(\s+)/)
          .map(w=>/^\s+$/.test(w)?w:`<span class="premium-word">${w}</span>`).join("");
      } else burbuja.textContent=post.texto;
      articulo.append(burbuja);
    }

    if(post.fotosCargadas && post.fotos && post.fotos.length){
      articulo.append(crearGaleriaPost(post.fotos));
    } else if(post.tieneFoto){
      articulo.append(crearImagenDiferida(post));
    }

    const acciones=document.createElement("div");
    acciones.className="post-actions";
    const like=document.createElement("button");
    like.className=`like-btn${post.liked?" liked":""}`;
    like.textContent=`${post.liked?"❤️":"🤍"} ${Number(post.likes)||0} likes`;
    like.disabled = Number(post.likes) >= 40 && !post.liked;
    if (like.disabled) like.title = "Esta publicación llegó al máximo de 40 likes";
    like.addEventListener("click",async()=>{
      like.disabled=true;
      try {
        await cambiarLike(post);
        sonido("like");
      } catch (error) {
        if (error?.message === "MAX_LIKES") {
          avisar("Esta publicación ya llegó al máximo de 40 likes.");
        } else {
          console.error(error);
          sonido("error");
          avisar("No se pudo guardar el like. Probá de nuevo.");
        }
      } finally {
        like.disabled = Number(post.likes) >= 40 && !post.liked;
      }
    });

    const reportar=document.createElement("button");
    reportar.className="report-btn";
    reportar.textContent="⚑ Reportar";
    reportar.addEventListener("click",()=>{
      sonido("reporte");
      if (!confirm("¿Querés reportar esta publicación?")) return;
      if (!datos.reportes.includes(post.id)) datos.reportes.push(post.id);
      guardarLocal();
      avisar("Reporte guardado en este navegador; todavía no se envía a un administrador.");
    });
    acciones.append(like,reportar);
    articulo.append(acciones);

    const zonaComentarios=document.createElement("section");
    zonaComentarios.className="comments-area";
    const comentariosPost=post.comentarios || [];
    const arbolComentarios=construirArbolComentarios(comentariosPost);
    const contarComentarios = lista => lista.reduce((n,c)=>n+1+contarComentarios(c.respuestas || []),0);
    const totalComentarios=contarComentarios(arbolComentarios);
    const tituloComentarios=document.createElement("button");
    tituloComentarios.type="button";
    tituloComentarios.className="comments-toggle";
    const comentariosAbiertosAhora = comentariosAbiertos.has(String(post.id));
    tituloComentarios.textContent=`${comentariosAbiertosAhora?"💬 Ocultar comentarios":"💬 Ver comentarios"} (${totalComentarios})`;
    tituloComentarios.setAttribute("aria-expanded",String(comentariosAbiertosAhora));

    const contenidoComentarios=document.createElement("div");
    contenidoComentarios.className=`comments-content${comentariosAbiertosAhora?"":" hidden"}`;
    tituloComentarios.addEventListener("click",()=>{
      const abierto=!contenidoComentarios.classList.contains("hidden");
      contenidoComentarios.classList.toggle("hidden",abierto);
      tituloComentarios.setAttribute("aria-expanded",String(!abierto));
      if (abierto) comentariosAbiertos.delete(String(post.id));
      else comentariosAbiertos.add(String(post.id));
      tituloComentarios.textContent=`${abierto?"💬 Ver comentarios":"💬 Ocultar comentarios"} (${totalComentarios})`;
      if (!abierto) sonido("click");
    });

    const listaComentarios=document.createElement("div");
    listaComentarios.className="comments-list";
    if (!arbolComentarios.length) {
      const vacio=document.createElement("p");
      vacio.className="comments-empty";
      vacio.textContent="Todavía no hay comentarios. ¡Sé el primero!";
      listaComentarios.append(vacio);
    } else {
      arbolComentarios.forEach(c=>listaComentarios.append(dibujarComentario(c,post.id)));
    }
    contenidoComentarios.append(listaComentarios);
    contenidoComentarios.append(crearFormularioComentario(post.id,null));
    zonaComentarios.append(tituloComentarios,contenidoComentarios);
    articulo.append(zonaComentarios);
    return articulo;
  }

  function dibujarFeed() {
    const feed=$("#feed");
    if (!feed) return;
    if(feedObserver){feedObserver.disconnect();feedObserver=null;}
    feed.replaceChildren();
    if (!datos.posts.length) {feed.innerHTML='<div class="empty-state"><div class="empty-emoji">💬</div><strong>El muro está tranquilo...</strong><p>¡Podés empezar la conversación!</p></div>';return;}
    const cantidad=Math.min(feedVisibleCount,datos.posts.length);
    datos.posts.slice(0,cantidad).forEach(p=>feed.append(crearPost(p)));
    if(cantidad<datos.posts.length){
      const sentinel=document.createElement("div");sentinel.className="feed-load-sentinel";sentinel.textContent="Cargando más publicaciones…";feed.append(sentinel);
      const cargarMas=()=>{if(!sentinel.isConnected)return;const inicio=feed.querySelectorAll(".post-card").length;const siguiente=datos.posts.slice(inicio,inicio+POSTS_PER_BATCH);siguiente.forEach(p=>feed.insertBefore(crearPost(p),sentinel));feedVisibleCount=Math.min(datos.posts.length,inicio+siguiente.length);if(inicio+siguiente.length>=datos.posts.length){sentinel.remove();if(feedObserver)feedObserver.disconnect();}else sentinel.textContent="Deslizá para ver más publicaciones";};
      if("IntersectionObserver" in window){feedObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))cargarMas();},{rootMargin:"500px 0px"});feedObserver.observe(sentinel);}else{const boton=document.createElement("button");boton.type="button";boton.className="secondary-btn";boton.textContent="Ver más publicaciones";boton.addEventListener("click",cargarMas);sentinel.append(boton);}
    }
  }

  function dibujarGrupo() {
    const e=escuelaPorId(datos.grupoId);
    const detalles=$("#groupDetails");
    const feed=$("#groupFeed");
    const boton=$("#changeGroupBtn");
    if (!detalles||!feed||!boton) return;
    detalles.replaceChildren();
    feed.replaceChildren();
    boton.classList.toggle("hidden",!e);

    if (!e) {
      detalles.innerHTML="<h3>👀 Todavía no tenés grupo</h3><p>Elegí tu colegio para participar en su muro.</p>";
      feed.innerHTML='<div class="empty-state"><div class="empty-emoji">🏫</div>Tu comunidad te espera.</div>';
      return;
    }

    const etiqueta=document.createElement("span");
    etiqueta.className="eyebrow";
    etiqueta.textContent="TU GRUPO ACTUAL";
    const titulo=document.createElement("h3");
    titulo.textContent="🏫 "+e.nombre;
    const direccion=document.createElement("p");
    direccion.textContent="📍 "+e.direccion;
    detalles.append(etiqueta,titulo,direccion,crearMapa(e));

    const form=document.createElement("form");
    form.className="group-composer";
    form.innerHTML=`
      <h3>🔒 Mensaje de mi grupo</h3>
      <p>El mensaje aparece en el muro de tu colegio y también en el Feed general.</p>
      <input class="post-title-input" name="titulo" maxlength="90" placeholder="Título del mensaje" required>
      <textarea name="texto" maxlength="1000" placeholder="¿Qué querés contarle a tu grupo?" rows="3" required></textarea>
      <button class="primary-btn" type="submit">Publicar en mi grupo</button>`;

    form.addEventListener("submit",async ev=>{
      ev.preventDefault();
      const titulo=form.elements.titulo.value.trim();
      const texto=form.elements.texto.value.trim();
      if (!titulo||!texto) {
        sonido("error"); avisar("Completá el título y el mensaje."); return;
      }
      const b=form.querySelector("button");
      b.disabled=true;
      try {
        const sincronizado=await publicarRemoto({titulo,texto,grupoId:e.id});
        sonido("publicar");
        avisar(sincronizado?"¡Mensaje publicado en tu grupo y en el Feed! 🔒":"¡El mensaje se guardó! El muro se actualizará al recuperar la conexión.");
      } catch (error) {
        console.error("Error al publicar en el grupo:",error);
        sonido("error");
        if(error?.message==="DUPLICATE_POST"){avisar("Ya publicaste exactamente lo mismo hace un momento. No se volvió a enviar.");return;}
        const detalle=[error?.code,error?.message,error?.details,error?.hint].filter(Boolean).join(" — ");
        avisar(detalle?"No se pudo publicar: "+detalle.slice(0,150):"No se pudo publicar. Revisá la conexión con Supabase.");
      } finally {
        b.disabled=false;
      }
    });
    detalles.append(form);

    const publicaciones=datos.posts.filter(p=>p.grupoId===e.id&&p.tipo==="grupo");
    if (!publicaciones.length) {
      feed.innerHTML='<div class="empty-state"><div class="empty-emoji">💬</div><strong>Todavía no hay publicaciones</strong><p>¡Animate a empezar la conversación!</p></div>';
      return;
    }
    publicaciones.forEach(p=>feed.append(crearPost(p)));
  }

  // Mensajería privada: los mensajes se sincronizan por Supabase y el historial visible se conserva localmente.
  let chatAliasActual = "";
  let chatActivoId = "";
  let chatRefreshTimer = null;
  const CHAT_TTL_MS = 60 * 60 * 1000;
  const chatsGuardados = [];
  const mensajesSinLeerPorChat = Object.create(null);
  let chatInboxTimer = null;
  let chatInboxRealtime = null;
  const chatLocalKey = () => "indiscretos_chats_v1_" + (usuario?.id || "sin-cuenta");
  const chatReadKey = id => "indiscretos_chat_leido_v1_" + (usuario?.id || "sin-cuenta") + "_" + id;
  function ultimaLecturaChat(id) {
    try { return Number(localStorage.getItem(chatReadKey(id))) || 0; } catch (_) { return 0; }
  }
  function marcarChatLeido(id, fecha = Date.now()) {
    if (!id) return;
    const marca = typeof fecha === "number" ? fecha : Date.parse(fecha);
    if (Number.isFinite(marca)) {
      // La conversación visible manda: reemplazar también marcas antiguas del reloj local
      // por la fecha real del último mensaje guardada por Supabase.
      try { localStorage.setItem(chatReadKey(id), String(marca)); } catch (_) {}
    }
    delete mensajesSinLeerPorChat[id];
    actualizarContadorMensajes();
  }
  function actualizarContadorMensajes() {
    const badge = $("#messagesNavBadge");
    if (!badge) return;
    const total = Object.values(mensajesSinLeerPorChat).reduce((s,n) => s + (Number(n) || 0), 0);
    badge.textContent = total > 99 ? "99+" : String(total);
    badge.classList.toggle("hidden", total < 1);
    badge.setAttribute("aria-label", total + (total === 1 ? " mensaje sin leer" : " mensajes sin leer"));
  }
  const mensajesLocalKey = id => "indiscretos_mensajes_v1_" + (usuario?.id || "sin-cuenta") + "_" + id;

  function leerChatsGuardados() {
    try {
      const lista = JSON.parse(localStorage.getItem(chatLocalKey()) || "[]");
      chatsGuardados.splice(0, chatsGuardados.length, ...(Array.isArray(lista) ? lista : []));
    } catch (_) { chatsGuardados.splice(0, chatsGuardados.length); }
  }
  function guardarChatsGuardados() {
    try { localStorage.setItem(chatLocalKey(), JSON.stringify(chatsGuardados)); }
    catch (_) { avisar("No se pudieron guardar los chats en este navegador."); }
  }
  const MENSAJES_VIDA_MS = 30 * 60 * 1000;
  function limpiarMensajesVencidos(chatId) {
    try {
      const clave = mensajesLocalKey(chatId);
      const lista = JSON.parse(localStorage.getItem(clave) || "[]");
      if (!Array.isArray(lista)) {
        localStorage.removeItem(clave);
        return;
      }
      const limite = Date.now() - MENSAJES_VIDA_MS;
      const vigentes = lista.filter(m => {
        const creado = Date.parse(m.created_at || "");
        return Number.isFinite(creado) && creado >= limite;
      });
      localStorage.setItem(clave, JSON.stringify(vigentes));
    } catch (_) {}
  }
  function leerMensajesLocales(chatId) {
    limpiarMensajesVencidos(chatId);
    try { return JSON.parse(localStorage.getItem(mensajesLocalKey(chatId)) || "[]"); } catch (_) { return []; }
  }
  function guardarMensajesLocales(chatId, lista) {
    const limite = Date.now() - MENSAJES_VIDA_MS;
    const vigentes = (Array.isArray(lista) ? lista : []).filter(m => {
      const creado = Date.parse(m.created_at || "");
      return Number.isFinite(creado) && creado >= limite;
    });
    try { localStorage.setItem(mensajesLocalKey(chatId), JSON.stringify(vigentes)); } catch (_) {}
  }
  function buscarChatGuardado(userId) {
    return chatsGuardados.find(c => c.userId === userId);
  }
  function mostrarAliasSetup(mostrar) {
    $("#chatAliasSetup")?.classList.toggle("hidden", !mostrar);
    $("#chatWorkspace")?.classList.toggle("hidden", mostrar);
  }
  function dibujarChatsGuardados() {
    const cont = $("#savedChatList");
    if (!cont) return;
    cont.replaceChildren();
    if (!chatsGuardados.length) {
      cont.innerHTML = '<p class="tiny-note">Todavía no guardaste ningún chat. Buscá un alias para empezar.</p>';
      return;
    }
    chatsGuardados.forEach(chat => {
      const fila = document.createElement("button");
      fila.type = "button";
      fila.className = "saved-chat-row" + (chatActivoId === chat.userId ? " active" : "");
      const info = document.createElement("span");
      info.className = "saved-chat-info";
      const nombre = document.createElement("span");
      nombre.className = "saved-chat-name";
      nombre.textContent = chat.title || chat.alias;
      const alias = document.createElement("small");
      alias.textContent = "@" + chat.alias;
      info.append(nombre, alias);
      fila.append(info);
      const sinLeer = Number(mensajesSinLeerPorChat[chat.userId]) || 0;
      if (sinLeer > 0) {
        const burbuja = document.createElement("span");
        burbuja.className = "chat-unread-badge";
        burbuja.textContent = sinLeer > 99 ? "99+" : String(sinLeer);
        burbuja.setAttribute("aria-label", sinLeer + (sinLeer === 1 ? " mensaje sin leer" : " mensajes sin leer"));
        fila.append(burbuja);
      }
      fila.addEventListener("click", () => abrirChatGuardado(chat.userId));
      cont.append(fila);
    });
  }
  async function sincronizarChatsEntrantes() {
    if (!usuario || !db) return;
    try {
      // Consultas separadas: evitan que el filtro .or() anidado de PostgREST
      // deje la bandeja vacía en ciertos navegadores/sesiones.
      const [recibidos, enviados] = await Promise.all([
        db.from("direct_messages")
          .select("sender_id,recipient_id,created_at")
          .eq("recipient_id", usuario.id)
          .order("created_at", {ascending:false})
          .limit(1000),
        db.from("direct_messages")
          .select("sender_id,recipient_id,created_at")
          .eq("sender_id", usuario.id)
          .order("created_at", {ascending:false})
          .limit(1000)
      ]);
      if (recibidos.error) throw recibidos.error;
      if (enviados.error) throw enviados.error;

      const porClave = new Map();
      [...(recibidos.data || []), ...(enviados.data || [])].forEach(m =>
        porClave.set(String(m.sender_id) + "|" + String(m.recipient_id) + "|" + String(m.created_at), m)
      );
      const mensajes = [...porClave.values()].sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      const estadoSync = $("#chatSyncStatus");
      if (estadoSync && usuario?.is_anonymous === false) {
        const recibidosAhora = mensajes.filter(m => m.recipient_id === usuario.id && m.sender_id !== usuario.id).length;
        estadoSync.textContent = "Cuenta @" + (chatAliasActual || "activa") + " · " + mensajes.length + " mensajes recientes detectados (" + recibidosAhora + " recibidos).";
        estadoSync.classList.remove("hidden");
      }
      // Recalcular el contador desde los mensajes reales en cada sincronización.
      // Normalizar UUID y fechas evita que diferencias de formato oculten el aviso en PC.
      Object.keys(mensajesSinLeerPorChat).forEach(id => delete mensajesSinLeerPorChat[id]);
      const miId = String(usuario.id);
      mensajes.forEach(m => {
        const remitenteId = String(m.sender_id || "");
        const destinatarioId = String(m.recipient_id || "");
        if (destinatarioId !== miId || !remitenteId || remitenteId === miId) return;
        const salaAbierta = remitenteId === String(chatActivoId || "") &&
          $("#view-mensajes") && !$("#view-mensajes").classList.contains("hidden") &&
          $("#chatRoom") && !$("#chatRoom").classList.contains("hidden") &&
          !document.hidden;
        if (salaAbierta) return;
        const fechaMensaje = Date.parse(m.created_at);
        if (Number.isFinite(fechaMensaje) && fechaMensaje > ultimaLecturaChat(remitenteId)) {
          mensajesSinLeerPorChat[remitenteId] = (mensajesSinLeerPorChat[remitenteId] || 0) + 1;
        }
      });
      actualizarContadorMensajes();
      dibujarChatsGuardados();

      const otrosIds = [...new Set(mensajes.map(m =>
        String(m.sender_id) === String(usuario.id) ? m.recipient_id : m.sender_id
      ).filter(Boolean).map(String).filter(id => id !== String(usuario.id)))];
      if (!otrosIds.length) return;

      // Crear primero una entrada visible por cada participante detectado en los mensajes.
      // Así la bandeja no queda vacía si el perfil no se puede consultar desde este navegador.
      let cambio = false;
      otrosIds.forEach(id => {
        if (!buscarChatGuardado(id)) {
          const chat = { userId:id, alias:"usuario-" + id.slice(0, 6), title:"Conversación" };
          chatsGuardados.unshift(chat);
          cambio = true;
        }
      });

      const perfiles = await db.from("chat_profiles").select("user_id,alias").in("user_id", otrosIds);
      if (!perfiles.error) {
        (perfiles.data || []).forEach(perfil => {
          let chat = buscarChatGuardado(String(perfil.user_id));
          if (!chat) {
            chat = { userId:String(perfil.user_id), alias:perfil.alias, title:perfil.alias };
            chatsGuardados.unshift(chat);
            cambio = true;
          } else if (chat.alias !== perfil.alias) {
            const aliasAnterior = chat.alias;
            chat.alias = perfil.alias;
            if (!chat.title || chat.title === aliasAnterior || chat.title === "Conversación") chat.title = perfil.alias;
            cambio = true;
          }
        });
      } else {
        console.warn("No se pudieron consultar los alias de los chats; se muestran conversaciones provisionales.", perfiles.error);
      }
      if (cambio) {
        guardarChatsGuardados();
        dibujarChatsGuardados();
      }
    } catch (error) {
      console.warn("No se pudieron revisar los mensajes recibidos:", error);
      const estado = $("#chatSyncStatus");
      if (estado) {
        const detalle = [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(" — ");
        estado.textContent = "No se pudo sincronizar la bandeja" + (chatAliasActual ? " de @" + chatAliasActual : "") + ": " + (detalle || "error de conexión con Supabase");
        estado.classList.remove("hidden");
      }
    }
  }

  function dibujarResultadosAlias(perfiles) {
    const cont = $("#chatSearchResults");
    if (!cont) return;
    cont.replaceChildren();
    if (!perfiles.length) {
      cont.innerHTML = '<p class="tiny-note">No encontramos ese alias.</p>';
      return;
    }
    perfiles.forEach(perfil => {
      const fila = document.createElement("div");
      fila.className = "chat-result-row";
      const etiqueta = document.createElement("span");
      etiqueta.textContent = "@" + perfil.alias;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "secondary-btn";
      boton.textContent = buscarChatGuardado(perfil.user_id) ? "Abrir chat" : "Escribir";
      boton.addEventListener("click", () => {
        let chat = buscarChatGuardado(perfil.user_id);
        if (!chat) {
          chat = { userId: perfil.user_id, alias: perfil.alias, title: perfil.alias };
          chatsGuardados.push(chat);
          guardarChatsGuardados();
        } else {
          chat.alias = perfil.alias;
        }
        abrirChatGuardado(perfil.user_id);
      });
      fila.append(etiqueta, boton);
      cont.append(fila);
    });
  }
  // Sincroniza la bandeja y, si hay una conversación abierta en pantalla, vuelve a cargarla.
  // Esto mantiene la vista de la PC actualizada aunque el chat se haya abierto antes de recibir mensajes.
  let refrescoBandejaEnCurso = false;
  async function refrescarBandejaCompleta() {
    if (document.hidden || !db || refrescoBandejaEnCurso) return;
    refrescoBandejaEnCurso = true;
    try {
      // Leer la sesión vigente en cada actualización evita depender de una variable vieja.
      const sesion = await db.auth.getSession();
      if (sesion.error) throw sesion.error;
      const usuarioActual = sesion.data?.session?.user;
      if (!usuarioActual?.id) return;
      usuario = usuarioActual;
      // Las sesiones anónimas también pueden refrescar su propia bandeja.
      await sincronizarChatsEntrantes();
      const mensajesVisible = $("#view-mensajes") && !$("#view-mensajes").classList.contains("hidden");
      const salaVisible = $("#chatRoom") && !$("#chatRoom").classList.contains("hidden");
      if (chatActivoId && mensajesVisible && salaVisible) {
        await actualizarMensajesChat();
      }
    } catch (error) {
      console.warn("No se pudo actualizar la bandeja de mensajes:", error);
    } finally {
      refrescoBandejaEnCurso = false;
    }
  }

  // Actualizar el contador al volver a la ventana o pestaña en escritorio.
  let ultimaRefrescadaBandeja = 0;
  async function refrescarContadorAlVolver() {
    if (document.hidden || !usuario || !db) return;
    const ahora = Date.now();
    if (ahora - ultimaRefrescadaBandeja < 1500) return;
    ultimaRefrescadaBandeja = ahora;
    await sincronizarChatsEntrantes();
  }
  window.addEventListener("focus", refrescarContadorAlVolver);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refrescarContadorAlVolver();
  });

  async function iniciarMensajesPrivados() {
    try {
      await conectar();
      // Recuperar la sesión real cada vez que se entra a Mensajes. No cambiar a una
      // identidad anónima por una variable local que haya quedado desactualizada.
      const sesionActual = await db.auth.getSession();
      if (sesionActual.error) throw sesionActual.error;
      let usuarioActual = sesionActual.data?.session?.user || null;

      // Si Supabase está terminando de restaurar el token, intentar una lectura directa
      // antes de mostrar el formulario de inicio de sesión.
      if (!usuarioActual?.id) {
        const verificacion = await db.auth.getUser();
        if (!verificacion.error && verificacion.data?.user?.id) usuarioActual = verificacion.data.user;
      }
      if (usuarioActual?.id) usuario = usuarioActual;
      if (!usuario?.id) throw new Error("No se pudo recuperar la sesión. Volvé a iniciar sesión.");

      const r = await db.from("chat_profiles").select("user_id,alias").eq("user_id", usuario.id).maybeSingle();
      if (r.error) throw r.error;
      leerChatsGuardados();
      const panel = $("#chatAccountPanel");
      const permanente = usuario.is_anonymous === false;
      if (r.data) {
        chatAliasActual = r.data.alias;
        $("#chatOwnAlias").textContent = chatAliasActual;
        if ($("#chatAccountAlias")) $("#chatAccountAlias").value = chatAliasActual;
      }

      if (r.data) {
        // Una sesión anónima con alias también puede usar el chat.
        // Conservamos visible el panel de cuenta para que pueda vincular contraseña
        // y usar la misma identidad en el celular y la computadora.
        panel?.classList.toggle("hidden", permanente);
        mostrarAliasSetup(false);
        $("#chatWorkspace")?.classList.remove("hidden");
        await sincronizarChatsEntrantes();
        dibujarChatsGuardados();
        iniciarAvisosNuevosMensajes();
      } else {
        // Si el panel de la cuenta ya estaba abierto con una cuenta permanente,
        // no desmontarlo por una lectura transitoria de sesión al volver desde otra vista.
        const workspaceActivo = Boolean(
          chatAliasActual &&
          $("#chatWorkspace") &&
          !$("#chatWorkspace").classList.contains("hidden")
        );
        if (workspaceActivo) {
          panel?.classList.add("hidden");
          $("#chatAliasSetup")?.classList.add("hidden");
          await sincronizarChatsEntrantes();
          dibujarChatsGuardados();
          iniciarAvisosNuevosMensajes();
        } else {
          panel?.classList.remove("hidden");
          $("#chatWorkspace")?.classList.add("hidden");
          $("#chatAliasSetup")?.classList.add("hidden");
          if (chatInboxTimer) clearInterval(chatInboxTimer);
          if (chatInboxRealtime) {
            try { db.removeChannel(chatInboxRealtime); } catch (_) {}
            chatInboxRealtime = null;
          }
        }
      }
    } catch (error) {
      console.error("Mensajes privados:", error);
      // Si no se pudo restaurar la sesión, dejar visible el formulario de acceso.
      // No borrar los chats guardados ni alterar la identidad que tenga el usuario.
      $("#chatAccountPanel")?.classList.remove("hidden");
      $("#chatWorkspace")?.classList.add("hidden");
      if ($("#chatAccountStatus")) $("#chatAccountStatus").textContent =
        "No se pudo restaurar la sesión de esta computadora. Iniciá sesión con el mismo alias y contraseña de tu cuenta existente. Detalle: " +
        (error?.message || "revisá la configuración de Supabase.");
    }
  }
  // Cuentas multiplataforma: alias como identificador y correo sintético reservado.
  // Requiere desactivar la confirmación de email en Supabase porque no se pide un email real.
  const correoDeAlias = alias => normalizar(alias) + "@indiscretos.invalid";

  function validarAliasCuenta(alias) {
    return /^[A-Za-z0-9_]{3,8}$/.test(alias);
  }

  function iniciarAvisosNuevosMensajes() {
    if (!db || !usuario?.id) return;
    if (chatInboxRealtime) {
      try { db.removeChannel(chatInboxRealtime); } catch (_) {}
      chatInboxRealtime = null;
    }
    try {
      chatInboxRealtime = db.channel("indiscretos-inbox-" + usuario.id)
        .on("postgres_changes", {
          event: "INSERT", schema: "public", table: "direct_messages",
          filter: "recipient_id=eq." + usuario.id
        }, () => {
          if (!document.hidden) refrescarBandejaCompleta();
        })
        .subscribe();
    } catch (error) {
      console.warn("Avisos inmediatos no disponibles; se usará la actualización periódica.", error);
    }
    if (chatInboxTimer) clearInterval(chatInboxTimer);
    chatInboxTimer = setInterval(() => {
      if (!document.hidden) refrescarBandejaCompleta();
    }, 30000);
  }

  async function refrescarChatTrasLogin(perfil) {
    const verificacion = await db.auth.getUser();
    if (verificacion.error) throw verificacion.error;
    usuario = verificacion.data.user;
    if (!usuario?.id) throw new Error("Supabase no devolvió una identidad válida.");
    chatAliasActual = perfil.alias;
    $("#chatOwnAlias").textContent = chatAliasActual;
    $("#chatAccountAlias").value = chatAliasActual;
    actualizarBotonCambiarAlias();
    $("#chatAccountPassword").value = "";
    $("#chatAccountStatus").textContent = "Sesión iniciada como @" + chatAliasActual + ". Tus mensajes se sincronizan con esta cuenta.";
    $("#chatAccountPanel")?.classList.add("hidden");
    mostrarAliasSetup(false);
    $("#chatWorkspace").classList.remove("hidden");
    leerChatsGuardados();
    dibujarChatsGuardados();
    await sincronizarChatsEntrantes();
    iniciarAvisosNuevosMensajes();
  }

  $("#chatAccountLinkBtn")?.addEventListener("click", async () => {
    const alias = $("#chatAccountAlias").value.trim();
    const password = $("#chatAccountPassword").value;
    const status = $("#chatAccountStatus");
    const boton = $("#chatAccountLinkBtn");
    if (!validarAliasCuenta(alias)) {
      status.textContent = "El alias debe tener entre 3 y 8 caracteres: letras, números o guion bajo.";
      return;
    }
    if (password.length < 8 || password.length > 72) {
      status.textContent = "La contraseña debe tener entre 8 y 72 caracteres.";
      return;
    }
    boton.disabled = true;
    try {
      await conectar();
      const verificada = await db.auth.getUser();
      if (verificada.error) throw verificada.error;
      const user = verificada.data.user;
      if (!user?.id) throw new Error("No hay una sesión válida. Recargá la página e intentá de nuevo.");

      const perfilActual = await db.from("chat_profiles")
        .select("user_id,alias").eq("user_id", user.id).maybeSingle();
      if (perfilActual.error) throw perfilActual.error;
      const aliasOcupado = await db.from("chat_profiles")
        .select("user_id,alias").ilike("alias", alias).maybeSingle();
      if (aliasOcupado.error) throw aliasOcupado.error;
      if (aliasOcupado.data && aliasOcupado.data.user_id !== user.id) {
        throw new Error("Ese alias ya pertenece a otra cuenta. Elegí tu alias actual.");
      }

      let perfil = perfilActual.data;
      if (perfil && perfil.alias.toLowerCase() !== alias.toLowerCase()) {
        throw new Error("Para conservar tus mensajes, escribí exactamente tu alias actual: @" + perfil.alias + ".");
      }

      // Primero convertir la sesión anónima en una cuenta permanente y renovar
      // la identidad verificada antes de intentar insertar el perfil.
      const vinculacion = await db.auth.updateUser({
        email: correoDeAlias(alias),
        password
      });
      if (vinculacion.error) throw vinculacion.error;

      const verificacionFinal = await db.auth.getUser();
      if (verificacionFinal.error) throw verificacionFinal.error;
      const usuarioFinal = verificacionFinal.data?.user;
      if (!usuarioFinal?.id || usuarioFinal.id !== user.id) {
        throw new Error("La sesión cambió durante la vinculación. Recargá Indiscretos con Ctrl+F5 e intentá de nuevo.");
      }
      usuario = usuarioFinal;

      if (!perfil) {
        const alta = await db.from("chat_profiles")
          .insert({user_id:usuarioFinal.id, alias})
          .select("user_id,alias").single();
        if (alta.error) {
          if (alta.error.code === "42501") {
            throw new Error("Supabase rechazó crear el perfil incluso después de validar la cuenta. La sesión es correcta, pero hay que corregir la política INSERT de chat_profiles en Supabase.");
          }
          throw alta.error;
        }
        perfil = alta.data;
      }
      chatAliasActual = perfil.alias;
      $("#chatOwnAlias").textContent = chatAliasActual;
      $("#chatAccountAlias").value = chatAliasActual;
      $("#chatAccountPassword").value = "";
      status.textContent = "¡Listo! @" + chatAliasActual + " ya tiene contraseña. Usá ese alias y esa contraseña en el otro dispositivo.";
      await refrescarChatTrasLogin(perfil);
      $("#chatAccountPanel")?.classList.add("hidden");
      avisar("Cuenta vinculada. Tus mensajes conservan la misma identidad.");
    } catch (error) {
      console.error("No se pudo vincular la cuenta:", error);
      status.textContent = error?.message || "No se pudo crear la cuenta. Revisá la configuración de Email en Supabase.";
    } finally {
      boton.disabled = false;
    }
  });

  $("#chatAccountForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const alias = $("#chatAccountAlias").value.trim();
    const password = $("#chatAccountPassword").value;
    const status = $("#chatAccountStatus");
    const boton = $("#chatAccountLoginBtn");
    if (!validarAliasCuenta(alias)) {
      status.textContent = "El alias debe tener entre 3 y 8 caracteres: letras, números o guion bajo.";
      return;
    }
    if (password.length < 8 || password.length > 72) {
      status.textContent = "La contraseña debe tener entre 8 y 72 caracteres.";
      return;
    }
    boton.disabled = true;
    try {
      await conectar();
      const ingreso = await db.auth.signInWithPassword({
        email: correoDeAlias(alias),
        password
      });
      if (ingreso.error) {
        console.error("Supabase rechazó el inicio de sesión:", ingreso.error);
        const mensaje = ingreso.error.message || "";
        if (/email not confirmed/i.test(mensaje)) throw new Error("La cuenta existe, pero Supabase todavía no confirmó el email interno. En Auth → Providers → Email, desactivá Confirm email y volvé a vincular la cuenta desde el dispositivo donde la creaste.");
        if (/invalid login credentials/i.test(mensaje)) throw new Error("Supabase no encuentra una cuenta válida con ese alias y contraseña. Puede que solo se haya creado el perfil en chat_profiles y no la cuenta de acceso. Volvé al dispositivo donde la creaste y tocá Crear / vincular contraseña; después probá otra vez.");
        throw new Error("Supabase: " + mensaje);
      }
      usuario = ingreso.data.user;

      const resultadoPerfil = await db.from("chat_profiles")
        .select("user_id,alias").eq("user_id", usuario.id).maybeSingle();
      if (resultadoPerfil.error) throw resultadoPerfil.error;
      let perfil = resultadoPerfil.data;
      if (!perfil) {
        const alta = await db.from("chat_profiles")
          .insert({user_id:usuario.id, alias})
          .select("user_id,alias").single();
        if (alta.error) throw alta.error;
        perfil = alta.data;
      }
      await refrescarChatTrasLogin(perfil);
      avisar("Sesión iniciada. Ya estás conectado a tu cuenta.");
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      status.textContent = error?.message || "No se pudo iniciar sesión.";
    } finally {
      boton.disabled = false;
    }
  });

  $("#chatAliasForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const aliasNuevo = $("#chatAliasInput").value.trim();
    const status = $("#chatAliasStatus");
    const boton = $("#chatAliasForm button[type=submit]");
    if (!validarAliasCuenta(aliasNuevo)) {
      status.textContent = "Usá entre 3 y 8 caracteres: letras, números o guion bajo.";
      return;
    }
    if (usuario?.is_anonymous !== false) {
      status.textContent = "Iniciá sesión con tu cuenta para cambiar el alias.";
      return;
    }
    const restante = aliasDisponibleDesde() - Date.now();
    if (restante > 0) {
      const minutos = Math.ceil(restante / 60000);
      status.textContent = "Por seguridad, solo podés cambiarlo cada 3 horas. Esperá " + Math.floor(minutos / 60) + " h " + (minutos % 60) + " min.";
      return;
    }
    if (aliasNuevo.toLowerCase() === String(chatAliasActual).toLowerCase()) {
      mostrarAliasSetup(false);
      return;
    }
    boton.disabled = true;
    try {
      await conectar();
      const ocupado = await db.from("chat_profiles").select("user_id,alias").ilike("alias",aliasNuevo).maybeSingle();
      if (ocupado.error) throw ocupado.error;
      if (ocupado.data && ocupado.data.user_id !== usuario.id) throw new Error("Ese alias ya está ocupado. Elegí otro.");
      const cambioAuth = await db.auth.updateUser({
        email:correoDeAlias(aliasNuevo),
        data:{...(usuario.user_metadata || {}), alias:aliasNuevo, alias_changed_at:Date.now()}
      });
      if (cambioAuth.error) throw cambioAuth.error;
      const cambioPerfil = await db.from("chat_profiles").update({alias:aliasNuevo}).eq("user_id",usuario.id);
      if (cambioPerfil.error) {
        status.textContent = "Se actualizó la cuenta, pero no el perfil del alias. No cierres sesión; contactá al administrador.";
        throw cambioPerfil.error;
      }
      usuario = cambioAuth.data.user || usuario;
      chatAliasActual = aliasNuevo;
      $("#chatOwnAlias").textContent = aliasNuevo;
      $("#chatAccountAlias").value = aliasNuevo;
      $("#chatAccountStatus").textContent = "Tu cuenta es @" + aliasNuevo + ".";
      mostrarAliasSetup(false);
      leerChatsGuardados();
      dibujarChatsGuardados();
      actualizarBotonCambiarAlias();
      avisar("Alias actualizado. Podrás cambiarlo de nuevo en 3 horas.");
    } catch (error) {
      console.error("Error al cambiar alias:",error);
      status.textContent = error?.message || "No se pudo cambiar el alias.";
    } finally {
      boton.disabled = false;
    }
  });
    const TRES_HORAS_MS = 3 * 60 * 60 * 1000;
  const aliasDisponibleDesde = () => Number(usuario?.user_metadata?.alias_changed_at || 0) + TRES_HORAS_MS;
  function actualizarBotonCambiarAlias() {
    const boton = $("#chatChangeAlias");
    if (!boton) return;
    const restante = aliasDisponibleDesde() - Date.now();
    boton.disabled = restante > 0;
    if (restante > 0) {
      const minutos = Math.ceil(restante / 60000);
      boton.title = "Podés cambiarlo de nuevo en aproximadamente " + Math.floor(minutos / 60) + " h " + (minutos % 60) + " min.";
    } else {
      boton.title = "Podés cambiar tu alias.";
    }
  }
  document.querySelectorAll("[data-toggle-password]").forEach(boton => {
    boton.addEventListener("click", () => {
      const campo = $("#" + boton.dataset.togglePassword);
      if (!campo) return;
      const visible = campo.type === "password";
      campo.type = visible ? "text" : "password";
      boton.textContent = visible ? "Ocultar" : "Ver";
      boton.setAttribute("aria-pressed", String(visible));
    });
  });
  $("#chatChangeAlias")?.addEventListener("click", async () => {
    if (!usuario || usuario.is_anonymous !== false) {
      avisar("Primero iniciá sesión con tu cuenta.");
      return;
    }
    const restante = aliasDisponibleDesde() - Date.now();
    if (restante > 0) {
      const minutos = Math.ceil(restante / 60000);
      avisar("Podés cambiar tu alias en " + Math.floor(minutos / 60) + " h " + (minutos % 60) + " min.");
      actualizarBotonCambiarAlias();
      return;
    }
    $("#chatAliasInput").value = chatAliasActual;
    mostrarAliasSetup(true);
    $("#chatAliasStatus").textContent = "El cambio de alias estará disponible una vez cada 3 horas.";
  });
  $("#chatTogglePasswordPanel")?.addEventListener("click", () => {
    $("#chatPasswordPanel")?.classList.toggle("hidden");
    if (!$("#chatPasswordPanel")?.classList.contains("hidden")) $("#chatCurrentPassword")?.focus();
  });
  $("#chatPasswordForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const actual = $("#chatCurrentPassword").value;
    const nueva = $("#chatNewPassword").value;
    const confirmar = $("#chatNewPasswordConfirm").value;
    const status = $("#chatPasswordStatus");
    const boton = $("#chatPasswordSaveBtn");
    if (nueva.length < 8 || nueva.length > 72) {
      status.textContent = "La nueva contraseña debe tener entre 8 y 72 caracteres.";
      return;
    }
    if (nueva !== confirmar) {
      status.textContent = "Las nuevas contraseñas no coinciden.";
      return;
    }
    if (actual === nueva) {
      status.textContent = "La nueva contraseña debe ser distinta de la actual.";
      return;
    }
    boton.disabled = true;
    status.textContent = "Verificando la contraseña actual…";
    try {
      await conectar();
      const emailActual = usuario?.email || correoDeAlias(chatAliasActual);
      const verificacion = await db.auth.signInWithPassword({email:emailActual,password:actual});
      if (verificacion.error) throw new Error("La contraseña actual no es correcta.");
      const cambio = await db.auth.updateUser({password:nueva});
      if (cambio.error) throw cambio.error;
      usuario = cambio.data.user || usuario;
      $("#chatCurrentPassword").value = "";
      $("#chatNewPassword").value = "";
      $("#chatNewPasswordConfirm").value = "";
      document.querySelectorAll("#chatPasswordForm [data-toggle-password]").forEach(b => {
        const campo = $("#" + b.dataset.togglePassword);
        if (campo) campo.type = "password";
        b.textContent = "Ver";
        b.setAttribute("aria-pressed","false");
      });
      status.textContent = "Contraseña actualizada correctamente.";
    } catch (error) {
      console.error("No se pudo cambiar la contraseña:",error);
      status.textContent = error?.message || "No se pudo cambiar la contraseña.";
    } finally {
      boton.disabled = false;
    }
  });
  $("#chatSearchForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const q = $("#chatSearchInput").value.trim();
    const cont = $("#chatSearchResults");
    if (q.length < 2) {
      cont.innerHTML = '<p class="tiny-note">Escribí al menos dos caracteres.</p>';
      return;
    }
    try {
      await conectar();
      const r = await db.from("chat_profiles").select("user_id,alias")
        .ilike("alias", "%" + q.replace(/[%_]/g, "\\  function dibujarTodo() {") + "%")
        .neq("user_id", usuario.id).order("alias").limit(20);
      if (r.error) throw r.error;
      dibujarResultadosAlias(r.data || []);
    } catch (error) {
      console.error(error);
      cont.innerHTML = '<p class="tiny-note">No se pudo buscar. Revisá la configuración de Supabase.</p>';
    }
  });
  async function abrirChatGuardado(userId) {
    const chat = buscarChatGuardado(userId);
    if (!chat) return;
    chatActivoId = userId;
    $("#chatRoom").classList.remove("hidden");
    $("#chatRoomTitle").textContent = chat.title || chat.alias;
    $("#chatRoomAlias").textContent = "Conversación con @" + chat.alias;
    dibujarChatsGuardados();
    await actualizarMensajesChat();
    if (chatRefreshTimer) clearInterval(chatRefreshTimer);
    chatRefreshTimer = setInterval(() => {
      const mensajesVisible = $("#view-mensajes") && !$("#view-mensajes").classList.contains("hidden");
      const salaVisible = $("#chatRoom") && !$("#chatRoom").classList.contains("hidden");
      // Refrescar aunque el usuario esté escribiendo; actualizarMensajesChat no modifica el borrador.
      if (chatActivoId === userId && mensajesVisible && salaVisible && !document.hidden) actualizarMensajesChat();
    }, 20000);
  }
  async function actualizarMensajesChat() {
    const chat = buscarChatGuardado(chatActivoId);
    if (!chat || !usuario) return;
    const cont = $("#chatMessages");
    try {
      const local = leerMensajesLocales(chat.userId);
      const limiteMensajes = new Date(Date.now() - MENSAJES_VIDA_MS).toISOString();
      // Leer cada dirección por separado en lugar de depender de un .or() compuesto.
      // Así se recuperan tanto los mensajes enviados desde esta PC como los recibidos.
      const columnas = "id,sender_id,recipient_id,content,created_at";
      const [enviados, recibidos] = await Promise.all([
        db.from("direct_messages").select(columnas)
          .eq("sender_id", usuario.id).eq("recipient_id", chat.userId)
          .gte("created_at", limiteMensajes)
          .order("created_at", {ascending:true}).limit(1000),
        db.from("direct_messages").select(columnas)
          .eq("sender_id", chat.userId).eq("recipient_id", usuario.id)
          .gte("created_at", limiteMensajes)
          .order("created_at", {ascending:true}).limit(1000)
      ]);
      if (enviados.error) throw enviados.error;
      if (recibidos.error) throw recibidos.error;
      const unicos = new Map();
      [...local, ...(enviados.data || []), ...(recibidos.data || [])].forEach(m => {
        if (m?.id) unicos.set(String(m.id), m);
      });
      const mensajes = [...unicos.values()].sort((a,b) => Date.parse(a.created_at)-Date.parse(b.created_at));
      guardarMensajesLocales(chat.userId, mensajes);
      const ultimoRecibido = mensajes
        .filter(m => m.sender_id === chat.userId && m.recipient_id === usuario.id)
        .reduce((ultimo, m) => Math.max(ultimo, Date.parse(m.created_at) || 0), 0);
      // Solo marcar como leído si la conversación realmente está a la vista.
      const mensajesVisible = $("#view-mensajes") && !$("#view-mensajes").classList.contains("hidden");
      const salaVisible = $("#chatRoom") && !$("#chatRoom").classList.contains("hidden");
      if (ultimoRecibido > 0 && mensajesVisible && salaVisible && !document.hidden) {
        marcarChatLeido(chat.userId, ultimoRecibido);
      }
      cont.replaceChildren();
      if (!mensajes.length) {
        cont.innerHTML = '<p class="tiny-note">Todavía no hay mensajes. ¡Mandá el primero!</p>';
      } else {
        mensajes.forEach(m => {
          const burbuja = document.createElement("div");
          burbuja.className = "private-message" + (m.sender_id === usuario.id ? " mine" : "");
          const texto = document.createElement("p");
          texto.textContent = m.content;
          const hora = document.createElement("small");
          hora.textContent = new Date(m.created_at).toLocaleTimeString("es-AR", {hour:"2-digit", minute:"2-digit"});
          burbuja.append(texto, hora);
          cont.append(burbuja);
        });
        cont.scrollTop = cont.scrollHeight;
      }
    } catch (error) {
      console.error("Mensajes:", error);
      const detalle = [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(" — ");
      cont.textContent = "No se pudieron cargar los mensajes: " + (detalle || "error de conexión con Supabase");
    }
  }
  $("#chatSendForm")?.addEventListener("submit", async ev => {
    ev.preventDefault();
    const texto = $("#chatMessageInput").value.trim();
    const chat = buscarChatGuardado(chatActivoId);
    if (!chat || !texto) return;
    const boton = $("#chatSendForm button[type=submit]");
    boton.disabled = true;
    try {
      await conectar();

      // Validar la identidad contra Auth, no confiar solo en la sesión guardada localmente.
      // La política RLS exige que sender_id sea exactamente auth.uid().
      let sesionActual = await db.auth.getSession();
      if (sesionActual.error) throw sesionActual.error;

      if (!sesionActual.data?.session?.access_token) {
        // Si el token venció mientras la página seguía abierta, intentar renovarlo
        // antes de dar por perdida la sesión.
        const refrescoInicial = await db.auth.refreshSession();
        if (!refrescoInicial.error) {
          sesionActual = await db.auth.getSession();
          if (sesionActual.error) throw sesionActual.error;
        }
      }

      if (!sesionActual.data?.session?.access_token) {
        // Mostrar el acceso en pantalla en vez de dejar al usuario atrapado en el chat.
        $("#chatAccountPanel")?.classList.remove("hidden");
        $("#chatWorkspace")?.classList.add("hidden");
        $("#chatAccountStatus").textContent =
          "La sesión de esta computadora no está activa. Iniciá sesión con el mismo alias y contraseña de tu cuenta existente. No se creó ni se borró ninguna cuenta.";
        $("#chatAccountAlias")?.focus();
        throw new Error("No hay una sesión activa. Se abrió el acceso para iniciar sesión con tu cuenta existente.");
      }

      // getUser valida el token contra el servidor de Supabase.
      let identidadVerificada = await db.auth.getUser();
      if (identidadVerificada.error) {
        const refresco = await db.auth.refreshSession();
        if (refresco.error) throw identidadVerificada.error;
        identidadVerificada = await db.auth.getUser();
        if (identidadVerificada.error) throw identidadVerificada.error;
      }

      const remitente = identidadVerificada.data?.user;
      const idSesion = sesionActual.data?.session?.user?.id;
      if (!remitente?.id) {
        throw new Error("Supabase no pudo validar tu sesión. Recargá la página e intentá de nuevo.");
      }
      if (idSesion && idSesion !== remitente.id) {
        throw new Error("La sesión guardada y la identidad validada no coinciden. Recargá Indiscretos con Ctrl+F5 e intentá de nuevo.");
      }
      usuario = remitente;

      // Asegurar que el perfil de alias pertenece a esta identidad autenticada.
      let perfilRemitente = await db.from("chat_profiles")
        .select("user_id,alias").eq("user_id", remitente.id).maybeSingle();
      if (perfilRemitente.error) throw perfilRemitente.error;
      if (!perfilRemitente.data && remitente.is_anonymous === false) {
        // Una cuenta permanente nunca debe recibir un alias aleatorio si falta su perfil:
        // eso puede ocultar una sesión/cuenta desincronizada y confundir al usuario.
        throw new Error("La cuenta @" + (chatAliasActual || remitente.user_metadata?.alias || "actual") + " inició sesión, pero Supabase no encuentra su perfil de alias. No se creó ni cambió ningún alias. Cerrá sesión e ingresá otra vez con tu alias y contraseña.");
      }
      if (!perfilRemitente.data) {
        // Crear un alias aleatorio únicamente para una sesión anónima nueva.
        const caracteres = "abcdefghjkmnpqrstuvwxyz23456789";
        let creado = null;
        let errorPerfil = null;
        for (let intento = 0; intento < 8 && !creado; intento++) {
          let aliasNuevo = "chat";
          for (let i = 0; i < 4; i++) aliasNuevo += caracteres[Math.floor(Math.random() * caracteres.length)];
          const alta = await db.from("chat_profiles")
            .insert({user_id:remitente.id, alias:aliasNuevo})
            .select("user_id,alias").single();
          if (!alta.error) creado = alta.data;
          else {
            errorPerfil = alta.error;
            if (alta.error.code !== "23505") break;
          }
        }
        if (!creado) throw errorPerfil || new Error("No se pudo crear el perfil para esta sesión.");
        perfilRemitente = {data:creado,error:null};
      }
      chatAliasActual = perfilRemitente.data.alias;
      if ($("#chatOwnAlias")) $("#chatOwnAlias").textContent = chatAliasActual;

      const r = await db.from("direct_messages")
        .insert({sender_id:remitente.id, recipient_id:chat.userId, content:texto})
        .select("id,sender_id,recipient_id,content,created_at").single();
      if (r.error) throw r.error;
      const lista = leerMensajesLocales(chat.userId);
      lista.push(r.data);
      guardarMensajesLocales(chat.userId, lista);
      $("#chatMessageInput").value = "";
      await actualizarMensajesChat();
    } catch (error) {
      console.error("Error al enviar mensaje privado:", error);
      const detalle = [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(" — ");
      avisar(detalle ? "Error de Supabase: " + detalle.slice(0, 180) : "No se pudo enviar. Abrí la consola (F12) para ver el error.");
    } finally { boton.disabled = false; }
  });
  $("#chatRenameBtn")?.addEventListener("click", () => {
    const chat = buscarChatGuardado(chatActivoId);
    if (!chat) return;
    const nombre = prompt("¿Qué nombre querés ponerle a este chat?", chat.title || chat.alias);
    if (nombre === null) return;
    const limpio = nombre.trim().slice(0, 40);
    if (!limpio) { avisar("El nombre no puede quedar vacío."); return; }
    chat.title = limpio;
    guardarChatsGuardados();
    $("#chatRoomTitle").textContent = limpio;
    dibujarChatsGuardados();
  });
  $("#chatDeleteBtn")?.addEventListener("click", () => {
    const chat = buscarChatGuardado(chatActivoId);
    if (!chat || !confirm("¿Seguro que querés borrar este chat guardado? Se eliminará de este navegador, pero no del chat de la otra persona.")) return;
    try { localStorage.removeItem(mensajesLocalKey(chat.userId)); } catch (_) {}
    const idx = chatsGuardados.findIndex(c => c.userId === chat.userId);
    if (idx >= 0) chatsGuardados.splice(idx, 1);
    guardarChatsGuardados();
    chatActivoId = "";
    $("#chatRoom").classList.add("hidden");
    if (chatRefreshTimer) clearInterval(chatRefreshTimer);
    dibujarChatsGuardados();
    avisar("Chat eliminado de este navegador.");
  });

  function dibujarTodo() {
    dibujarFeed();
    dibujarGrupo();
    actualizarGrupo();
  }

  // Pantalla inicial
  function iniciarSplash() {
    const splash=$("#splashScreen");
    if (!splash) return;
    setTimeout(()=>{
      splash.classList.add("splash-hidden");
      setTimeout(()=>splash.remove(),650);
    },650);
  }

  // Contador visual de actividad; es simulado, no representa usuarios reales.
  function iniciarContador() {
    const contador=$("#onlineCount");
    if (!contador) return;
    const opciones=[23,20,30,12,10,24,32,33,11,26,19,17,18,2,5,7,8,15,4,21,13];
    function actualizar() {
      const ahora=new Date();
      const clave=ahora.getFullYear()*1000000+(ahora.getMonth()+1)*10000+ahora.getDate()*100+ahora.getHours();
      contador.textContent=opciones[Math.abs(Math.floor(clave*9301+49297)%opciones.length)];
    }
    actualizar();
    setInterval(actualizar,30000);
  }

  function reproducirTruenoUnaVez(id) {
    const clave=String(id);
    if (publicacionesTruenoEscuchadas.has(clave)) return;
    publicacionesTruenoEscuchadas.add(clave);
    sonido("trueno");
  }

  function escucharPublicacionesTrueno() {
    if (!db || typeof db.channel!=="function") return;
    try {
      db.channel("indiscretos-poder-del-trueno")
        .on("postgres_changes",{event:"INSERT",schema:"public",table:"posts"},payload=>{
          const post=payload?.new;
          if (!post || !post.id || (usuario && post.user_id===usuario.id)) return;
          let contenido={};
          try { contenido=JSON.parse(post.content||"{}"); } catch (_) {}
          if (contenido.poderTrueno) reproducirTruenoUnaVez(post.id);
        })
        .subscribe();
    } catch(error) {
      console.warn("El sonido de trueno usará la actualización periódica como alternativa.",error);
    }
  }

  // Al volver a la pestaña (especialmente en PC), refrescar la bandeja y el chat abierto.
  // El intervalo puede pausarse cuando el navegador deja la pestaña en segundo plano.
  async function refrescarMensajesAlVolver() {
    if (document.hidden || !db || !usuario) return;
    await sincronizarChatsEntrantes();
    const mensajesVisible = $("#view-mensajes") && !$("#view-mensajes").classList.contains("hidden");
    const salaVisible = $("#chatRoom") && !$("#chatRoom").classList.contains("hidden");
    if (chatActivoId && mensajesVisible && salaVisible && !$("#chatMessageInput")?.value) {
      await actualizarMensajesChat();
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refrescarMensajesAlVolver();
  });
  window.addEventListener("focus", () => refrescarMensajesAlVolver());

  // Arranque
  async function iniciar() {
    cargarLocal();
    // Si el colegio guardado ya no existe en la lista, limpiar la selección vieja.
    if (datos.grupoId && !escuelaPorId(datos.grupoId)) {
      datos.grupoId=null;
      guardarLocal();
    }
    iniciarSplash();
    localStorage.setItem("indiscretos_feed_visitado","1");
    dibujarEscuelas();
    dibujarGrupo();
    actualizarPerfilLocal();
    actualizarGrupo();
    iniciarContador();

    try {
      await conectar();
      await cargarRemoto(true);
      await iniciarMensajesPrivados();
      iniciarNotificaciones();
      escucharPublicacionesTrueno();
      // No redibujar el muro mientras alguien está escribiendo un comentario o respuesta:
      // el refresco reemplaza el DOM y podría borrar el borrador.
      setInterval(()=>{
        // Evita peticiones y repintados si la pestaña no se ve o alguien está escribiendo.
        if (document.hidden) return;
        const camposEditables = [...document.querySelectorAll(".comment-form textarea, #postText, #postTitle, .group-composer textarea, .group-composer input")];
        const editando = camposEditables.some(campo =>
          campo === document.activeElement || campo.value.length > 0
        );
        if (!editando) cargarRemoto(false);
      },60000);
    } catch (error) {
      console.error(error);
      avisar("No se pudo conectar a Supabase. Revisá la configuración.");
    }
  }

  if (document.readyState==="loading") {
    document.addEventListener("DOMContentLoaded",iniciar,{once:true});
  } else {
    iniciar();
  }
})();