/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
/* =====================================================================
   La Lista — lógica del dashboard de prospección
   Datos: window.LEADS y window.META (data/leads.js, DENUE del INEGI)
          window.GOOGLE (data/google.js, Google Places API; puede venir vacío)
   Todo lo que edita el equipo se guarda en localStorage ("lista.v1").
   ===================================================================== */
(function () {
  "use strict";

  // Cada página del sitio dice cuál es en <body data-pagina="…">.
  const VISTA = document.body.dataset.pagina;

  const LEADS = window.LEADS || [];
  const META = window.META || { mercado: {}, nacional: {} };
  const GOOGLE = window.GOOGLE || {};

  /* ---------------------------------------------------------------
     Planes (PDF del 2 de diciembre de 2026). MXN sin IVA.
     --------------------------------------------------------------- */
  const PLANES = [
    { id: "web", nombre: "Sitio / página web", para: "Promoción y marketing", creacion: 1150, anio1: 884, anio2: 1718, socio: 407, correos: "1 buzón o alias gratis", desc: "Para que lo encuentren: quién es, qué ofrece y cómo contactarlo." },
    { id: "dinamico", nombre: "Sitio dinámico", para: "Para el negocio", creacion: 1150, anio1: 884, anio2: 3884, socio: 407, correos: "1 buzón o alias gratis", desc: "Publica y administra su propio contenido, con blog y panel." },
    { id: "tienda", nombre: "Tienda en línea", para: "Para el negocio", creacion: 2664, anio1: 2456, anio2: 6956, socio: 1024, correos: "3 correos", desc: "Vende las 24 horas con catálogo, carrito y pago con tarjeta." },
    { id: "app", nombre: "App web full stack", para: "Para el negocio", creacion: 2687, anio1: 3753, anio2: 9753, socio: 1288, correos: "3 correos", desc: "Un sistema con usuarios, datos propios, reportes y roles." },
    { id: "ia", nombre: "Full stack con IA", para: "Para el negocio", creacion: 3866, anio1: 14954, anio2: 26954, socio: 3764, correos: "5 correos", desc: "Una app con asistente de inteligencia artificial para sus clientes." },
  ];
  const PLAN = Object.fromEntries(PLANES.map((p) => [p.id, p]));

  /* ---------------------------------------------------------------
     Sectores: carta de lotería, venta y brief del demo
     --------------------------------------------------------------- */
  const ICONOS = {
    taller: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    estetica: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/>',
    fonda: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-2 2-2 2-4M12 7c0-2 2-2 2-4"/>',
    cafe: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
    hotel: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>',
    dentista: '<path d="M7 3c-2.5 0-4 2-4 4.5 0 3 1.5 5 2 8 .5 3 1 5.5 2.5 5.5S9.5 18 12 18s2 3 4.5 3 2-2.5 2.5-5.5c.5-3 2-5 2-8C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>',
    doctor: '<path d="M10 3v5H5v8h5v5h4v-5h5V8h-5V3z"/>',
    terapia: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    veterinaria: '<circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M12 11c-3 0-5 4-5 6s2 3 5 2c3 1 5 0 5-2s-2-6-5-6z"/>',
    contador: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v4"/>',
    abogado: '<path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
    inmobiliaria: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    arquitecto: '<path d="M4 20 20 4v16z"/><path d="M12 20v-4M16 20v-3M8 20v-2"/>',
    fotografo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    escuela: '<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    academia: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    gimnasio: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  };

  // Colores de carta: papel picado, sin repetir dos iguales seguidos.
  const TINTAS = ["#E6007E", "#00A6A6", "#FFB81C", "#127A4E", "#6D28D9", "#C2410C", "#0E7490", "#BE185D"];

  const SECTORES = {
    taller: { carta: "El Taller", plural: "talleres mecánicos", plan: "web", alt: "app", porque: "Lo buscan cuando el auto falla: necesita salir en Google con teléfono y WhatsApp a la mano. Después, una app para seguimiento de reparaciones.", gancho: "Cuando a alguien se le descompone el carro, busca «taller cerca de mí» y llama al primero que sale.", escenas: ["El auto llega al taller con el cofre abierto", "Diagnóstico: el mecánico revisa con lámpara", "Reparación: herramientas y refacciones en acción", "Entrega: auto limpio y cliente satisfecho", "Contacto: WhatsApp y ubicación"], paleta: ["#1F2937", "#F59E0B", "#DC2626", "#F3F4F6"], fotos: "taller mecánico, mecánico trabajando, herramientas", hero: ["Tu auto en manos de expertos", "Diagnóstico honesto, reparación rápida", "Llámanos y te decimos qué tiene tu carro"] },
    estetica: { carta: "La Estética", plural: "estéticas y barberías", plan: "web", alt: "app", porque: "Vive de que la vean: galería de trabajos, precios y citas por WhatsApp. Si tiene mucha clientela, una app de reservas.", gancho: "Hoy las clientas eligen estética viendo fotos en Google antes de llamar.", escenas: ["Entrada al salón con luz cálida", "Antes y después: cortes y peinados", "Servicios y precios en tarjetas", "El equipo de estilistas", "Agenda tu cita por WhatsApp"], paleta: ["#3B0A2A", "#F9A8D4", "#FDE68A", "#FFF7FB"], fotos: "salón de belleza, corte de cabello, barbería", hero: ["Tu mejor versión empieza aquí", "Cortes, color y cuidado con estilo", "Agenda tu cita en un mensaje"] },
    fonda: { carta: "La Fonda", plural: "restaurantes", plan: "web", alt: "tienda", porque: "Menú, fotos de platillos, horarios y ubicación. Si hace pedidos a domicilio, tienda en línea para no pagar comisiones de apps.", gancho: "La gente decide dónde comer buscando en el celular: si no ven el menú, se van con otro.", escenas: ["La cocina encendida: vapor y comal", "El platillo estrella en primer plano", "Menú completo por categorías", "El lugar y su ambiente", "Cómo llegar y pedir por WhatsApp"], paleta: ["#7C2D12", "#FBBF24", "#16A34A", "#FFFBEB"], fotos: "comida mexicana, restaurante mexicano, platillo", hero: ["Sazón de casa, todos los días", "Ve el menú y pide por WhatsApp", "Te esperamos con la mesa lista"] },
    cafe: { carta: "El Cafecito", plural: "cafeterías", plan: "web", alt: "tienda", porque: "Es un negocio de ambiente: fotos, menú y ubicación. Si vende café en grano o postres, tienda en línea.", gancho: "Las cafeterías viven de que las descubran: quien busca «café cerca» elige por fotos.", escenas: ["El grano y la molienda", "Barista preparando un latte", "La carta de bebidas y postres", "El rincón para quedarse", "Ubicación y horario"], paleta: ["#3F2A1E", "#C08457", "#F5E6D3", "#1F3A2E"], fotos: "cafetería, barista, café latte", hero: ["El café que te hace quedarte", "Recién molido, todos los días", "Ven por uno o pídelo para llevar"] },
    hotel: { carta: "El Hotel", plural: "hoteles", plan: "app", alt: "dinamico", porque: "Las reservas directas le ahorran la comisión de las agencias (15–20 %): app con disponibilidad y reservas.", gancho: "Cada reserva por Booking o Expedia le cuesta entre 15 y 20 %; con su propia página reservan directo.", escenas: ["Llegada: fachada al atardecer", "La habitación lista", "Servicios: alberca, desayuno, estacionamiento", "Alrededores y atracciones", "Reserva directa"], paleta: ["#0F3D3E", "#E2C799", "#F2EDE4", "#B45309"], fotos: "habitación de hotel, recepción de hotel, hotel boutique", hero: ["Descansa como en casa", "Reserva directo y paga menos", "Tu estancia empieza aquí"] },
    dentista: { carta: "La Dentista", plural: "consultorios dentales", plan: "app", alt: "web", porque: "Ticket alto y muchas citas: app de agenda en línea con recordatorios. Mínimo, sitio con tratamientos y WhatsApp.", gancho: "Un solo paciente de ortodoncia o implante paga la página varias veces.", escenas: ["Sonrisa en primer plano", "El consultorio limpio y moderno", "Tratamientos: limpieza, ortodoncia, implantes", "Conoce al doctor o doctora", "Agenda tu cita"], paleta: ["#0E4F6E", "#5EEAD4", "#FFFFFF", "#F59E0B"], fotos: "consultorio dental, dentista, sonrisa", hero: ["Sonríe sin miedo", "Tratamientos dentales con trato humano", "Agenda tu valoración hoy"] },
    doctor: { carta: "El Doctor", plural: "consultorios médicos", plan: "app", alt: "web", porque: "Los pacientes buscan especialista en Google: perfil, especialidad, seguros y agenda en línea.", gancho: "Los pacientes nuevos buscan al especialista en Google y comparan antes de llamar.", escenas: ["Bienvenida del especialista", "Padecimientos que atiende", "El consultorio", "Preguntas frecuentes", "Agenda tu consulta"], paleta: ["#1E3A8A", "#38BDF8", "#F8FAFC", "#10B981"], fotos: "médico, consultorio médico, especialista", hero: ["Atención médica especializada", "Te escuchamos y te explicamos", "Agenda tu consulta"] },
    terapia: { carta: "La Terapia", plural: "consultorios de terapia y salud", plan: "web", alt: "app", porque: "Psicología, fisioterapia, nutrición y optometría venden confianza: quién atiende, cómo y cuánto cuesta.", gancho: "Quien busca terapia quiere conocer a la persona antes de llamar: una página le da esa confianza.", escenas: ["Un espacio tranquilo", "Cómo trabajamos", "Servicios y paquetes", "Testimonios", "Primera cita"], paleta: ["#134E4A", "#A7F3D0", "#FEF3C7", "#FFFFFF"], fotos: "fisioterapia, terapia psicológica, nutrióloga", hero: ["Tu bienestar, paso a paso", "Acompañamiento profesional y cercano", "Agenda tu primera sesión"] },
    veterinaria: { carta: "La Veterinaria", plural: "veterinarias", plan: "web", alt: "tienda", porque: "Servicios, urgencias y horarios. Si vende alimento y accesorios, tienda en línea.", gancho: "Cuando una mascota se enferma, el dueño busca «veterinaria abierta» y llama a la que ve primero.", escenas: ["Perro y gato felices en recepción", "Consulta y vacunas", "Estética canina", "Tienda de alimento", "Urgencias y contacto"], paleta: ["#0F766E", "#FCD34D", "#FB7185", "#F0FDFA"], fotos: "veterinaria, perro en consulta, gato veterinario", hero: ["Cuidamos a tu mejor amigo", "Consultas, vacunas y estética", "Escríbenos, te atendemos hoy"] },
    contador: { carta: "El Contador", plural: "despachos contables", plan: "dinamico", alt: "app", porque: "Un blog con avisos fiscales trae clientes; sitio dinámico para publicar. Después, portal de clientes (app).", gancho: "Las pymes buscan contador en Google cuando les llega una carta del SAT.", escenas: ["Escritorio ordenado: calma fiscal", "Servicios: contabilidad, nómina, declaraciones", "Para quién trabajamos", "Avisos fiscales del mes", "Agenda una asesoría"], paleta: ["#1E293B", "#22C55E", "#E2E8F0", "#FFFFFF"], fotos: "contador, oficina contable, asesoría fiscal", hero: ["Tus impuestos en orden", "Contabilidad clara para tu negocio", "Agenda una asesoría sin costo"] },
    abogado: { carta: "El Licenciado", plural: "despachos jurídicos y notarías", plan: "dinamico", alt: "web", porque: "Las áreas de práctica y artículos generan confianza y posicionamiento: sitio dinámico con blog.", gancho: "Quien necesita un abogado busca en Google y elige al que se ve más serio.", escenas: ["El despacho: sobrio y confiable", "Áreas de práctica", "El equipo", "Casos y artículos", "Consulta inicial"], paleta: ["#1C1917", "#B08D57", "#F5F5F4", "#7F1D1D"], fotos: "abogado, despacho jurídico, notaría", hero: ["Defendemos lo que importa", "Asesoría legal clara y directa", "Agenda tu consulta"] },
    inmobiliaria: { carta: "La Inmobiliaria", plural: "inmobiliarias", plan: "app", alt: "ia", porque: "Necesita catálogo de propiedades con filtros y fichas: app full stack. Con IA, un asistente que responde a los interesados.", gancho: "Cada propiedad vendida deja comisión alta: un catálogo propio le trae compradores directos.", escenas: ["Vista aérea del barrio", "Propiedades destacadas", "Buscador por zona y precio", "Ficha de propiedad con fotos", "Agenda una visita"], paleta: ["#0B3954", "#BFD7EA", "#FF5A5F", "#FFFFFF"], fotos: "casa en venta, departamento moderno, inmobiliaria", hero: ["Encuentra tu próximo hogar", "Propiedades verificadas en tu zona", "Agenda una visita hoy"] },
    arquitecto: { carta: "El Arquitecto", plural: "despachos de arquitectura e ingeniería", plan: "web", alt: "dinamico", porque: "Su venta es el portafolio: proyectos grandes con fotos y planos.", gancho: "Los clientes eligen arquitecto por su portafolio; sin página, no lo pueden ver.", escenas: ["Plano que se convierte en obra", "Proyectos destacados", "Proceso de trabajo", "El equipo", "Cotiza tu proyecto"], paleta: ["#111827", "#D1D5DB", "#EA580C", "#FFFFFF"], fotos: "arquitectura moderna, planos, obra", hero: ["Diseñamos espacios que se viven", "Del plano a la obra", "Cuéntanos tu proyecto"] },
    fotografo: { carta: "El Fotógrafo", plural: "estudios de foto y video", plan: "web", alt: "tienda", porque: "Portafolio visual y paquetes (bodas, XV años, eventos). Tienda si vende sesiones en línea.", gancho: "Las novias y los quinceañeros eligen fotógrafo por su portafolio en línea.", escenas: ["Flash: la foto perfecta", "Portafolio por tipo de evento", "Paquetes y precios", "Detrás de cámaras", "Aparta tu fecha"], paleta: ["#0A0A0A", "#F5F5F5", "#EAB308", "#9333EA"], fotos: "fotógrafo de bodas, sesión de fotos, cámara", hero: ["Momentos que se quedan", "Bodas, XV años y eventos", "Aparta tu fecha"] },
    escuela: { carta: "La Escuela", plural: "escuelas y guarderías privadas", plan: "dinamico", alt: "app", porque: "Inscripciones, avisos a padres y galería: sitio dinámico. Después, plataforma de padres (app).", gancho: "Los papás comparan escuelas en internet antes de ir a pedir informes.", escenas: ["Niños entrando al salón", "Nuestra propuesta educativa", "Instalaciones", "Vida escolar y eventos", "Inscripciones abiertas"], paleta: ["#1D4ED8", "#FACC15", "#EF4444", "#FFFFFF"], fotos: "escuela primaria, niños en clase, guardería", hero: ["Aprender con alegría", "Educación cercana y de calidad", "Inscripciones abiertas"] },
    academia: { carta: "La Academia", plural: "academias de idiomas, arte y deporte", plan: "web", alt: "app", porque: "Cursos, horarios y clase muestra. Con muchos alumnos, app de pagos y asistencia.", gancho: "Los papás buscan clases para sus hijos en Google y llaman a la que tiene horarios claros.", escenas: ["Primera clase: nervios y emoción", "Cursos y niveles", "Maestros", "Presentaciones y logros", "Clase muestra gratis"], paleta: ["#5B21B6", "#F472B6", "#FDE047", "#FFFFFF"], fotos: "clase de música, academia de inglés, clase de danza", hero: ["Aprende lo que te apasiona", "Clases para todas las edades", "Agenda tu clase muestra"] },
    gimnasio: { carta: "El Gimnasio", plural: "gimnasios", plan: "web", alt: "app", porque: "Promos, horarios, clases y precios. Con membresías, app de pagos y control de acceso.", gancho: "Cada enero y cada verano la gente busca gimnasio cerca: el que sale en Google se lleva las inscripciones.", escenas: ["Pesas cayendo: arranca el entrenamiento", "Áreas: pesas, cardio, clases", "Horarios y clases", "Planes y precios", "Primera semana gratis"], paleta: ["#0A0A0A", "#84CC16", "#F97316", "#FAFAFA"], fotos: "gimnasio, entrenamiento con pesas, clase de spinning", hero: ["Entrena sin excusas", "Pesas, cardio y clases todo el día", "Ven a tu primera semana gratis"] },
  };
  const ORDEN_SECTORES = Object.keys(SECTORES);
  ORDEN_SECTORES.forEach((k, i) => { SECTORES[k].num = i + 1; SECTORES[k].tinta = TINTAS[i % TINTAS.length]; });

  const ESTADOS = [
    { id: "nuevo", txt: "Sin llamar" },
    { id: "nocontesto", txt: "No contestó" },
    { id: "rellamar", txt: "Volver a llamar" },
    { id: "cita", txt: "Cita agendada" },
    { id: "demo", txt: "Demo listo" },
    { id: "vendido", txt: "Vendido" },
    { id: "descartado", txt: "No le interesa" },
  ];
  const ESTADO_TXT = Object.fromEntries(ESTADOS.map((e) => [e.id, e.txt]));
  const LLAMADAS = new Set(["nocontesto", "rellamar", "cita", "demo", "vendido", "descartado"]);

  const OBJECIONES_BASE = [
    ["No me interesa", "Claro, lo entiendo, y no le quiero quitar su tiempo. Nada más le comento que la página ya la tenemos hecha con el nombre de su negocio. Si gusta, se la enseñamos en unos 10 minutos, sin compromiso, y si no le convence no pasa nada. ¿Le parece si la vemos {opcion1}? (Si vuelve a decir que no, agradece con amabilidad y márcalo como «No le interesa».)"],
    ["Ya tengo Facebook", "Ah, qué bien, eso ayuda mucho. Fíjese que lo que hemos visto es que cuando alguien busca «{giro} cerca de mí» en Google, Facebook casi no aparece, y una página sí. La idea no es reemplazar su Facebook, sino conectarlo todo con su WhatsApp. Si gusta, le enseñamos cómo quedaría."],
    ["Mi sobrino o un conocido me la hace", "Ah, qué bueno que tenga quien le ayude. Si gusta, de todos modos le enseñamos la que le preparamos, para que tenga con qué comparar. Si la de él le gusta más, con toda confianza, sin ningún compromiso."],
    ["Mándame información por WhatsApp", "Claro, con mucho gusto. Nada más le comento que es mucho más fácil verla juntos unos minutos, porque así le podemos hacer cambios al momento. Si le acomoda, la vemos {opcion1} y le mandamos el enlace por WhatsApp. (Manda el enlace solo después de agendar.)"],
    ["No tengo tiempo", "Claro, entiendo que está muy ocupado. Por eso pensamos en algo cortito, unos 10 minutos por videollamada desde su celular. ¿Qué le quedaría mejor, temprano o ya en la tarde?"],
    ["Ya tengo página", "Ah, qué bien. ¿Y le ha funcionado, le llegan clientes por ahí? Si gusta, le enseñamos una versión renovada para que la compare con la suya: cómo se ve en el celular, qué tan rápido carga y si sus clientes le pueden escribir por WhatsApp. Si se queda con la suya, no hay ningún problema."],
    ["¿Quién eres? ¿Es una estafa?", "Claro, es muy válido preguntar. Somos {agencia}, de {ciudad}. No le vamos a pedir ningún dato ni ningún pago: primero ve la página y, solo si le gusta, platicamos del precio, con factura."],
    ["Llámame después", "Claro, con gusto. ¿Qué día y a qué hora le quedaría mejor que le marquemos? (Anótalo en «Volver a llamar» y llama a esa hora exacta.)"],
    ["Lo tengo que consultar con mi socio o mi esposa", "Claro, me parece muy bien. Si gusta, se pueden conectar los dos a la videollamada, así la ven juntos y nos preguntan lo que necesiten."],
    ["Ahorita no, es temporada baja", "Claro, lo entiendo. Justo por eso podría ser buen momento: la página se prepara con calma y, cuando llegue la temporada fuerte, ya lo pueden encontrar en Google. Si gusta, se la enseñamos esta semana."],
    ["Ya me han llamado otros", "Ah, me imagino. La diferencia es que nosotros ya le preparamos la página, entonces usted solo la ve y decide si le gusta. ¿Le parece si se la enseñamos {opcion1} o {opcion2}?"],
  ];

  /* Respuestas cuando sale el tema del dinero: primero el valor, luego la cifra, y siempre sin presión. */
  const PRECIOS = [
    ["¿Cuánto cuesta?", "Qué bueno que lo pregunta. Le comento que lo nuestro es un servicio profesional: no es una plantilla ni algo genérico, es una página diseñada a la medida de su negocio, con su dominio propio, hosting seguro y correo con el nombre del negocio. Manejamos varios planes, según lo que necesite su negocio, y la opción para empezar, con todo incluido y la página hecha, queda en $2,034 más IVA el primer año. Eso es menos de 6 pesos al día, menos que un refresco, por tener su negocio abierto en internet las 24 horas. El costo final puede cambiar según lo que usted quiera agregarle, como más secciones, citas en línea o venta por internet, y eso lo vemos juntos. Y lo mejor es que primero la ve, y solo si le encanta hablamos de pagar. ¿Le parece si se la enseñamos {opcion1}?"],
    ["¿De qué depende el precio?", "Muy buena pregunta. Tenemos varios planes, desde una página para presentar su negocio hasta una tienda en línea o un sistema a la medida. El costo cambia según lo que su negocio necesite: cuántas secciones lleva, si quiere que sus clientes agenden citas o compren en línea, cuántos correos con su nombre necesita y si quiere funciones especiales, como inteligencia artificial. La opción para empezar arranca en $2,034 más IVA el primer año. En la videollamada le recomendamos el plan que mejor le queda, sin venderle de más."],
    ["Está muy caro", "Le entiendo, y qué bueno que me lo dice. Fíjese que la diferencia está en que es un trabajo profesional: una página hecha especialmente para su negocio, que se ve impecable en el celular y le da a sus clientes la confianza de un negocio serio. Con que un solo cliente nuevo lo encuentre por Google y le compre, la inversión del año ya se pagó. Y verla no le cuesta nada: si gusta, primero la conoce y luego decidimos juntos la opción que mejor le acomode."],
    ["Ahorita no tengo dinero", "Claro, lo entiendo perfectamente, hay temporadas más apretadas que otras. Por eso le proponemos verla sin ningún compromiso: no paga nada por conocerla. Así, cuando usted esté listo, ya sabe exactamente lo profesional que va a quedar su negocio en internet y cuánto es la inversión. ¿Le parece si la vemos esta semana y usted decide con calma?"],
    ["¿Hay que pagar cada año?", "Sí, y le explico por qué: el primer año incluye el diseño y la creación de su página. Desde el segundo año ya solo se renueva lo que la mantiene en línea y funcionando de forma profesional, que es su dominio, el hosting seguro y su correo: $1,718 más IVA al año. Es como la renta de su local, pero en internet, abierto todo el día y con clientes que llegan solos."],
    ["¿Por qué tan barato? ¿Cuál es la trampa?", "Qué bueno que lo pregunta. No hay trampa: es un servicio profesional, solo que somos un equipo de aquí de {ciudad}, sin oficinas caras ni intermediarios, y eso nos permite ofrecer un precio justo sin bajar la calidad. Cada página se diseña a la medida del negocio. Y para que esté tranquilo, primero la ve terminada y, solo si le gusta, la publicamos, con factura."],
    ["¿Tengo que pagar por adelantado?", "No, para nada. Trabajamos de forma profesional y transparente: primero le enseñamos la página, usted nos dice qué cambiarle y la dejamos a su gusto. Ya que la apruebe, se hace el pago, le damos su factura y la publicamos con su dominio. Usted no arriesga nada por verla."],
    ["Wix o Facebook me salen gratis", "Sí, son buenas herramientas para empezar. La diferencia es que ahí la tendría que hacer usted, y las versiones gratis llevan anuncios y el nombre de ellos en la dirección, lo que se ve poco profesional ante un cliente. Con nosotros recibe un servicio profesional: una página diseñada para su negocio, con su propio dominio, correo con su nombre y lista para que le escriban por WhatsApp. Usted sigue atendiendo su negocio y nosotros nos encargamos de todo."],
    ["¿Y si quiero vender por internet?", "¡Qué buena idea! Para eso tenemos la tienda en línea profesional: sus clientes ven sus productos, los pagan con tarjeta de forma segura y a usted le llega el pedido. El primer año queda en $5,121 más IVA. Si gusta, en la videollamada le enseñamos cómo se vería con sus productos y vemos si le conviene empezar con la página y crecer a tienda después."],
  ];

  /* Situaciones de la llamada. Cada línea es [quién habla, qué dice]; "nota" es un consejo para ti. */
  const CASOS = [
    ["Contesta directamente el dueño", [
      ["Tú", "Buenos días, ¿hablo con [nombre del negocio]?"],
      ["Contestan", "Sí, soy el dueño, ¿qué se le ofrece?"],
      ["Tú", "Ah, qué gusto, justo con usted quería platicar. ¿Con quién tengo el gusto?… Mucho gusto, don/doña [nombre]. Mi nombre es [tu nombre], de {agencia}. No le quito mucho tiempo."],
      ["nota", "Sigue con el paso 2, «Preséntate con el encargado»."],
    ]],
    ["Quien contesta no te quiere pasar", [
      ["Contestan", "Está ocupado. ¿De parte de quién? ¿Para qué es?"],
      ["Tú", "De parte de [tu nombre], de {agencia}. Le preparamos una página web de muestra al negocio y nos gustaría enseñársela al encargado. No es una venta por teléfono, es algo breve."],
      ["Tú", "¿Me podría decir a qué hora lo encuentro más desocupado? Y disculpe, ¿con quién tengo el gusto? Muchas gracias, [nombre], muy amable."],
      ["nota", "La próxima vez pregunta por el dueño por su nombre y menciona a quien te atendió: «Ya había hablado con [nombre]»."],
    ]],
    ["Te contestan con prisa", [
      ["Contestan", "Ahorita estoy atendiendo, ¿qué pasó?"],
      ["Tú", "Uy, perdón, no le quito tiempo. Solo le comento muy rápido: le preparamos una página web al negocio y nos gustaría enseñársela. ¿A qué hora le puedo marcar con más calma, hoy en la tarde o mañana temprano?"],
      ["nota", "Agenda «Volver a llamar» con esa hora y respétala."],
    ]],
    ["Te piden que mandes un correo o dejes tu número", [
      ["Contestan", "Mándenos un correo / déjeme su número y él le marca."],
      ["Tú", "Claro, con mucho gusto. Nada más que, como es una página que ya le hicimos, es mucho más fácil enseñársela que explicarla. ¿Qué día está el encargado para marcarle yo y no hacerle perder tiempo?"],
      ["nota", "Si insisten, manda el correo desde la ficha, pero anota volver a llamar en dos días."],
    ]],
    ["Buzón de voz o no contestan", [
      ["Tú", "Buenas tardes, le habla [tu nombre], de {agencia}. Le preparamos una página web de muestra a [nombre del negocio] y nos encantaría enseñársela. Le vuelvo a marcar mañana. ¡Que tenga muy buen día!"],
      ["nota", "Mensaje corto, menos de 20 segundos. Marca «No contestó» y vuelve a intentar otro día a otra hora. Después de 3 intentos, pasa al siguiente."],
    ]],
    ["Número equivocado o el negocio ya cerró", [
      ["Tú", "Ah, una disculpa por la molestia, que tenga muy buen día."],
      ["nota", "Márcalo como «No le interesa» y escribe en la nota «número equivocado» o «cerró», para no volver a marcarle."],
    ]],
    ["Le marcas a la hora que te dijeron", [
      ["Tú", "Buenos días, habla [tu nombre], de {agencia}. Quedé de marcarle hoy a esta hora para platicar con el encargado. ¿Se encontrará?"],
      ["nota", "Recordarle que quedaron le da confianza: ya no eres una llamada fría."],
    ]],
    ["El negocio ya tiene página, pero vieja", [
      ["Tú", "Estuvimos viendo su página y nos gustó mucho lo que ofrecen. Notamos que en el celular se ve un poco difícil de usar, y hoy casi todos los clientes buscan desde el celular. Por eso le preparamos una versión renovada, para que la compare con la suya. ¿Le gustaría verla?"],
      ["nota", "Nunca critiques la página actual: a lo mejor la hizo un familiar. Habla de lo que gana con la nueva."],
    ]],
    ["Confirmar la cita un día antes (WhatsApp)", [
      ["Tú", "¡Buenas tardes, don/doña [nombre]! Le escribe [tu nombre], de {agencia}. Solo para confirmarle nuestra videollamada de mañana a las [hora], para enseñarle la página de [nombre del negocio]. Aquí le dejo el enlace: [enlace]. ¡Nos vemos!"],
      ["nota", "Confirmar baja mucho las citas que se caen."],
    ]],
    ["No se conectó a la cita", [
      ["Tú", "¡Hola, don/doña [nombre]! Lo estuvimos esperando, pero entiendo que a veces se atraviesan cosas. ¿Le parece si la movemos a {opcion1} o {opcion2}?"],
      ["nota", "Sin reclamo. Dale dos opciones nuevas y anota la cita otra vez."],
    ]],
    ["Seguimiento después de la demo", [
      ["Tú", "¡Hola, don/doña [nombre]! Le escribe [tu nombre], de {agencia}. ¿Qué le pareció la página? Ya le hicimos los cambios que nos pidió y quedó muy bonita. Si gusta, la dejamos publicada esta semana con su dominio."],
      ["nota", "Escríbele dos o tres días después de la demo. Si no responde, un segundo mensaje a la semana y ahí lo dejas."],
    ]],
    ["Dijo que sí: siguientes pasos", [
      ["Tú", "¡Qué gusto! Va a quedar muy bonita. Le explico lo que sigue: le mandamos por WhatsApp los datos para el pago y la factura, usted nos manda las fotos y los textos que quiera cambiar, y en unos días se la entregamos publicada con su dominio."],
      ["nota", "Márcalo como «Vendido» y avísale a Joseph ese mismo día."],
    ]],
  ];

  /* ---------------------------------------------------------------
     Estado guardado
     El avance vive en localStorage ("lista.v1") con una copia en IndexedDB.
     Antes de escribir se junta con lo que ya está guardado: así otra pestaña,
     o una página que vuelve con «Atrás», no borra lo que anotaste en otra.
     --------------------------------------------------------------- */
  const CLAVE = "lista.v1";
  const leerGuardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) { return null; } };
  const S = Object.assign({ leads: {}, objeciones: [], log: [], ajustes: {} }, leerGuardado() || {});
  S.ajustes = Object.assign({ nombre: "", agencia: "", ciudad: "", github: "" }, S.ajustes);
  S.objBorradas = S.objBorradas || {}; // objeción -> cuándo se borró, para que no reviva al llegar del equipo

  // Junta otro avance con el de esta página. Por negocio gana el cambio más reciente y las notas
  // se suman sin repetir; el registro de llamadas también se suma. Los datos propios y las objeciones
  // los toma de la versión editada más tarde, o los suma si es un respaldo que se está cargando.
  const NO_CAMPOS = new Set(["notas", "borrador", "ts", "tsc"]);
  const horaDe = (l, k) => (l.tsc ? l.tsc[k] || 0 : l.ts || 0);
  // Avance antiguo sin horas por dato: cada dato toma la hora del negocio.
  const horasDe = (l) => l.tsc || Object.fromEntries(Object.keys(l).filter((k) => !NO_CAMPOS.has(k)).map((k) => [k, l.ts || 0]));
  function mezclar(otro, sumarObjeciones) {
    const c = { ids: [], log: false, guion: false };
    if (!otro) return c;
    Object.entries(otro.leads || {}).forEach(([id, v]) => {
      const mio = S.leads[id];
      if (!mio) { S.leads[id] = v; c.ids.push(id); return; }
      const notas = [...(mio.notas || []), ...(v.notas || [])].filter((n, i, arr) => arr.findIndex((x) => x.t === n.t && x.txt === n.txt) === i).sort((a, b) => a.t.localeCompare(b.t));
      // Dato por dato gana la hora más reciente; sin horas por dato (avance antiguo) cuenta la del negocio.
      const nuevo = Object.assign({}, mio, { notas, ts: Math.max(mio.ts || 0, v.ts || 0) });
      const tsc = Object.assign({}, horasDe(mio));
      let cambio = notas.length !== (mio.notas || []).length;
      Object.keys(v).forEach((k) => {
        if (NO_CAMPOS.has(k)) return;
        const suyo = horaDe(v, k), mia = k in mio ? horaDe(mio, k) : -1;
        if (suyo <= mia) return;
        if (nuevo[k] !== v[k]) cambio = true;
        nuevo[k] = v[k];
        tsc[k] = suyo;
      });
      nuevo.tsc = tsc;
      if (cambio) c.ids.push(id);
      S.leads[id] = nuevo;
    });
    const vistos = new Set(S.log.map((e) => e.t + e.id));
    (otro.log || []).forEach((e) => { if (!vistos.has(e.t + e.id)) { S.log.push(e); c.log = true; } });
    if (c.log) S.log.sort((a, b) => a.t.localeCompare(b.t));
    if ((otro.guardado || 0) > (S.guardado || 0)) S.guardado = otro.guardado;
    // Objeciones una por una (por su hora y las borradas), venga de otra pestaña, de un respaldo o de la base.
    const lista = [
      ...(otro.objeciones || []).map((o) => ({ o: o.o, r: o.r, ts: o.ts || otro.tsGuion || 1 })),
      ...Object.entries(otro.objBorradas || {}).map(([o, ts]) => ({ o, borrada: true, ts })),
      ...(otro.objecionesNube || []),
    ];
    if (mezclarObjeciones(lista)) c.guion = true;
    // Los datos propios solo pasan entre pestañas del mismo navegador (no de un respaldo ni del equipo).
    if (!sumarObjeciones && (otro.tsGuion || 0) > (S.tsGuion || 0)) {
      S.ajustes = Object.assign({}, S.ajustes, otro.ajustes);
      S.tsGuion = otro.tsGuion;
      c.guion = true;
    }
    return c;
  }

  // Objeciones que llegan de la base del equipo: por objeción gana la versión más reciente,
  // y una borrada se queda borrada hasta que alguien la vuelva a escribir.
  function mezclarObjeciones(lista) {
    let cambio = false;
    lista.forEach((x) => {
      if (!x || typeof x.o !== "string") return;
      const i = S.objeciones.findIndex((y) => y.o === x.o);
      const mia = i >= 0 ? S.objeciones[i] : null;
      if (x.borrada) {
        if ((S.objBorradas[x.o] || 0) < x.ts) { S.objBorradas[x.o] = x.ts; cambio = true; }
        if (mia && (mia.ts || 0) < x.ts) S.objeciones.splice(i, 1);
        return;
      }
      if ((S.objBorradas[x.o] || 0) >= x.ts) return;
      if (!mia) { S.objeciones.push({ o: x.o, r: x.r, ts: x.ts }); cambio = true; }
      else if ((mia.ts || 0) < x.ts) { if (mia.r !== x.r) { mia.r = x.r; cambio = true; } mia.ts = x.ts; }
    });
    return cambio;
  }

  // Copia en IndexedDB: localStorage lo comparten todas las páginas de josepht2244.github.io,
  // y si alguna lo borra, el avance se recupera de aquí al abrir La Lista.
  let bdLista = null;
  const abrirBD = () => bdLista || (bdLista = new Promise((ok, mal) => {
    if (!window.indexedDB) return mal(new Error("sin IndexedDB"));
    const r = indexedDB.open("la-lista", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("avance");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  }));
  const respaldar = (txt) => abrirBD().then((bd) => bd.transaction("avance", "readwrite").objectStore("avance").put(txt, CLAVE)).catch(() => {});
  const leerRespaldo = () => abrirBD().then((bd) => new Promise((ok) => {
    const r = bd.transaction("avance").objectStore("avance").get(CLAVE);
    r.onsuccess = () => { try { ok(r.result ? JSON.parse(r.result) : null); } catch (e) { ok(null); } };
    r.onerror = () => ok(null);
  })).catch(() => null);

  // «subir» en falso cuando lo guardado acaba de llegar de la base del equipo (no hace falta devolverlo).
  function guardar(subir = true) {
    mezclar(leerGuardado()); // lo que otra pestaña haya guardado mientras tanto
    S.guardado = Date.now();
    const txt = JSON.stringify(S);
    try { localStorage.setItem(CLAVE, txt); } catch (e) { aviso("Este navegador no deja guardar: descarga un respaldo"); }
    respaldar(txt);
    pintarGuardado();
    if (subir && window.Sincronia) Sincronia.programar();
  }
  const st = (id) => S.leads[id] || (S.leads[id] = { estado: "nuevo", notas: [], tsc: {} });
  // Cada dato del negocio lleva su propia hora («tsc»): al juntar con el equipo gana el más reciente
  // por dato, así anotar la cita no regresa el estado que cambió el otro.
  const marcar = (s, campo) => { const t = Date.now(); (s.tsc || (s.tsc = horasDe(s)))[campo] = t; s.ts = t; };
  const stLeer = (id) => S.leads[id] || { estado: "nuevo", notas: [] };

  /* ---------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("es-MX");
  const pesos = (n) => "$" + Math.round(n).toLocaleString("es-MX");
  const telBonito = (t) => (t ? t.replace(/(\d{2,3})(\d{3,4})(\d{4})$/, (m, a, b, c) => (t.length === 10 && /^(55|33|81)/.test(t) ? `${t.slice(0, 2)} ${t.slice(2, 6)} ${t.slice(6)}` : `${a} ${b} ${c}`)) : "");
  // Fecha local AAAA-MM-DD. toISOString da la de Greenwich: en México cambiaría de día a las 6 de la tarde.
  const fechaLocal = (d) => { const x = d ? new Date(d) : new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const hoyISO = () => fechaLocal();
  const q = (t) => encodeURIComponent(t);

  function aviso(txt) {
    const a = $("#aviso");
    a.textContent = txt;
    a.classList.add("aviso--visible");
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => a.classList.remove("aviso--visible"), 2200);
  }

  // La CSP no permite style="…" en el HTML: los valores van en data-css y se aplican por CSSOM.
  function estilar(raiz) {
    $$("[data-css]", raiz).forEach((el) => {
      el.dataset.css.split(";").forEach((d) => {
        const i = d.indexOf(":");
        if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim());
      });
    });
  }
  const cuantos = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

  function copiar(txt, msg) {
    navigator.clipboard?.writeText(txt).then(() => aviso(msg || "Copiado"), () => aviso("No se pudo copiar"));
  }

  function inicioSemana(d = new Date()) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dia = (x.getDay() + 6) % 7; // lunes = 0
    x.setDate(x.getDate() - dia);
    return x;
  }
  const finSemana = () => { const f = inicioSemana(); f.setDate(f.getDate() + 7); return f; };
  const fechaLarga = (iso) => iso ? new Date(iso).toLocaleString("es-MX", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

  /* ---------------------------------------------------------------
     Puntuación efectiva: DENUE + Google Maps (API o captura a mano)
     --------------------------------------------------------------- */
  function infoMaps(l) {
    const g = GOOGLE[l.i];
    const s = stLeer(l.i);
    const manual = s.mrc != null && s.mrc !== "" ? { rc: +s.mrc, r: s.mr ? +s.mr : null, w: s.mw === "si" ? "manual" : "", fuente: "a mano" } : null;
    if (manual) {
      if (s.mw === "no") manual.w = "";
      return manual;
    }
    if (g && g.ok) return { rc: g.rc || 0, r: g.r, w: g.w || "", u: g.u, cerrado: g.st === "CLOSED_PERMANENTLY", fuente: "Google " + (g.f || "") };
    if (g && !g.ok) return { noEncontrado: true, fuente: "Google " + (g.f || "") };
    if (s.mw === "si") return { w: "manual", fuente: "a mano" };
    const pf = (window.PERFILES || {})[l.i];
    if (pf && pf.web) return { w: pf.web, fuente: "internet" }; // encontramos su página al investigarlo
    return null;
  }

  function puntaje(l) {
    let p = l.p;
    const m = infoMaps(l);
    if (m) {
      if (m.cerrado) return 0;
      if (m.rc) p += Math.min(20, Math.round(6.7 * Math.log10(m.rc + 1))); // reseñas = clientes
      if (m.w) return Math.min(45, p - 40);               // sí tiene web: baja a frío
    }
    p += bonoPlan(l);                                       // el que necesita un plan más caro sube
    return Math.max(0, Math.min(100, p));
  }

  // Puntos extra según el plan recomendado: más venta para Ferveeph (precio de arranque y renovación).
  const BONO_PLAN = { web: 0, dinamico: 4, tienda: 8, app: 11, ia: 16 };
  function bonoPlan(l) { return BONO_PLAN[recomendar(l).plan] || 0; }

  function nivel(p) {
    if (p >= 80) return ["prioritario", "Prioritario"];
    if (p >= 65) return ["bueno", "Bueno"];
    if (p >= 50) return ["tibio", "Tibio"];
    return ["frio", "Frío"];
  }

  /* ---------------------------------------------------------------
     Textos de análisis (se generan aquí para no inflar el JSON)
     --------------------------------------------------------------- */
  const TAMANO = {
    "0–5": "pequeño, de hasta 5 personas",
    "6–10": "de 6 a 10 personas",
    "11–30": "mediano, de 11 a 30 personas",
    "31–50": "grande para su giro, de 31 a 50 personas",
    "51–100": "grande, de 51 a 100 personas",
    "101–250": "muy grande, de 101 a 250 personas",
    "251+": "muy grande, de más de 250 personas",
  };

  function trato(l) {
    if (l.e === "0–5") return "Negocio familiar: casi siempre contesta el dueño o alguien de su confianza.";
    if (l.e === "6–10" || l.e === "11–30") return "Negocio local con encargado: pregunta por el dueño y su horario.";
    if (l.e === "31–50") return "Tiene recepción y encargados: pide hablar con el dueño o el gerente general.";
    return "Estructura grande: busca al director o al gerente de marketing, no a recepción.";
  }

  function flujoTexto(l) {
    const nivelF = l.fl >= 80 ? "muy alto" : l.fl >= 55 ? "alto" : l.fl >= 30 ? "medio" : "bajo";
    const extras = [l.av ? "sobre avenida" : "", l.pc ? "en " + l.pc : ""].filter(Boolean).join(", ");
    return `Flujo de gente ${nivelF}: ${num(l.dn)} negocios a su alrededor${extras ? ", " + extras : ""}.`;
  }

  function resumen(l) {
    const zona = [l.co, l.mu].filter(Boolean).join(", ");
    const desde = l.fa ? ` Registrado en el INEGI desde ${l.fa.slice(0, 4)}.` : "";
    return `${l.a}. Negocio ${TAMANO[l.e] || l.e} en ${zona}.${desde}`;
  }

  function mercadoDe(sector, metro) {
    return META.mercado[sector + "|" + metro] || null;
  }

  function gancho(l) {
    const sec = SECTORES[l.s];
    const mk = mercadoDe(l.s, l.m);
    let dato = "";
    if (mk && mk.total) {
      const pct = Math.max(1, Math.round((100 * mk.web) / mk.total));
      dato = ` En ${l.m} hay ${num(mk.total)} ${sec.plural} y solo el ${pct} % tiene página registrada.`;
    }
    return sec.gancho + dato;
  }

  /* ---------------------------------------------------------------
     Filtros
     --------------------------------------------------------------- */
  const F_BASE = {
    sector: "", q: "", entidad: "", municipio: "", estado: "", orden: "c", min: 0, sinweb: false, correo: false, nombre: false, prioridad: true,
    // Más filtros: por número y por detalles del negocio
    tel: "", lada: "", cp: "", tam: "", antig: "", flujo: 0,
    completa: false, info: false, avenida: false, plaza: false, resenas: false, notas: false, vencidas: false, ocultarDesc: false,
  };
  const F = Object.assign({}, F_BASE);
  // Los filtros de «Más filtros» (para saber cuántos hay activos dentro del panel).
  const F_MAS = ["tel", "lada", "cp", "tam", "antig", "flujo", "completa", "info", "avenida", "plaza", "resenas", "notas", "vencidas", "ocultarDesc"];
  const CLAVE_FILTROS = "lista.filtros";
  const ANIO = new Date().getFullYear();
  const soloDigitos = (t) => String(t || "").replace(/\D/g, "");
  const cpDe = (l) => (/CP (\d{4,5})/.exec(l.d || "") || [])[1] || "";

  // Regiones que el equipo trabaja primero (las manda el script en META.prioridad).
  const PRIORIDAD = META.prioridad || ["Hidalgo", "Ciudad de México"];
  const rangoPrioridad = (l) => { const i = PRIORIDAD.indexOf(l.m); return i < 0 ? PRIORIDAD.length : i; };
  // Leads viejos sin campo de estado: lo deducimos de la zona.
  LEADS.forEach((l) => { if (!l.es) l.es = l.m === "Valle de México" || l.m === "Toluca" ? "Estado de México" : l.m; });
  const ordenEntidades = (a, b) => {
    const ia = PRIORIDAD.indexOf(a), ib = PRIORIDAD.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, "es");
  };
  let filtrados = [];
  let pintados = 0;
  const PAGINA = 30;

  function normTxt(t) { return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  // Texto de búsqueda: nombre, razón social, zona, giro, dirección (con CP), correo y teléfono.
  LEADS.forEach((l) => { l._q = normTxt([l.n, l.r, l.co, l.mu, l.m, l.a, SECTORES[l.s]?.carta, l.d, l.x, l.t].join(" ")); });

  const ORDEN_TAM = { "0–5": 0, "6–10": 1, "11–30": 2, "31–50": 3, "51–100": 4, "101–250": 5, "251+": 6 };

  const ENTIDAD_DE_ZONA = {};
  LEADS.forEach((l) => { ENTIDAD_DE_ZONA[l.m] = l.es; });

  function llenarMunicipios() {
    const sel = $("#f-municipio");
    const munis = F.entidad ? [...new Set(LEADS.filter((l) => l.es === F.entidad).map((l) => l.mu))].sort((a, b) => a.localeCompare(b, "es")) : [];
    sel.innerHTML = `<option value="">${F.entidad ? "Todos" : "Elige un estado"}</option>` + munis.map((m) => `<option>${esc(m)}</option>`).join("");
    sel.disabled = !F.entidad;
  }

  function elegirEntidad(ent) {
    F.entidad = ent;
    F.municipio = "";
    $("#f-entidad").value = ent;
    llenarMunicipios();
    $$("[data-atajo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.atajo === ent));
    aplicarFiltros();
  }

  /* Qué tan completa está la ficha para hacer la página sin pedirle nada al cliente.
     Teléfono 25, correo 25, nombre propio 20, dirección con número y CP 15, razón social 10, plaza o edificio 5. */
  function completitud(l) {
    if (l._c != null) return l._c;
    const dir = /\d/.test(l.d.split(",")[0]) && /CP \d{5}/.test(l.d);
    l._c = (l.t ? 25 : 0) + (l.x ? 25 : 0) + (!l.g ? 20 : 0) + (dir ? 15 : 0) + (l.r ? 10 : 0) + (l.pc ? 5 : 0);
    return l._c;
  }
  const fichaCompleta = (l) => completitud(l) >= 85; // teléfono, correo, nombre propio y dirección completa

  /* Información pública para meter a la página (qué hacen, misión, redes): la encontrada en internet
     (data/perfiles.js) más lo que tu socia o tú anoten a mano en la ficha. */
  const PERFILES = window.PERFILES || {};
  function perfilDe(l) {
    const auto = PERFILES[l.i] && PERFILES[l.i].encontrado ? PERFILES[l.i] : null;
    const manual = (stLeer(l.i).perfil || "").trim();
    const m = infoMaps(l);
    const conWeb = !!(l.w || (m && m.w));
    // "util": hay info para la página y el negocio todavía no tiene web (es buen prospecto)
    return { auto, manual, hay: !!(auto || manual), util: !!(auto || manual) && !conWeb };
  }

  /* La búsqueda entiende números: si escribes solo dígitos (con espacios, guiones o paréntesis),
     busca ese número dentro del teléfono o del código postal, sin importar cómo esté escrito. */
  function coincideBusqueda(l, qq, qDig) {
    if (qDig) return (l.t || "").includes(qDig) || cpDe(l).includes(qDig);
    return l._q.includes(qq);
  }

  function aplicarFiltros() {
    const qq = normTxt(F.q).trim();
    const qDig = /^[\d\s()+.-]+$/.test(qq) ? soloDigitos(qq).replace(/^52(?=\d{10}$)/, "") : "";
    const lada = soloDigitos(F.lada);
    const cp = soloDigitos(F.cp);
    const ahora = new Date();
    filtrados = LEADS.filter((l) => {
      if (F.sector && l.s !== F.sector) return false;
      if (F.entidad && l.es !== F.entidad) return false;
      if (F.municipio && l.mu !== F.municipio) return false;
      const s = stLeer(l.i);
      if (F.estado && s.estado !== F.estado) return false;
      if (F.ocultarDesc && s.estado === "descartado") return false;
      if (F.correo && !l.x) return false;
      if (F.nombre && l.g) return false;
      // Por número
      if (F.tel === "si" && !l.t) return false;
      if (F.tel === "no" && l.t) return false;
      if (F.tel === "ambos" && !(l.t && l.x)) return false;
      if (lada && !(l.t || "").startsWith(lada)) return false;
      if (cp && !cpDe(l).startsWith(cp)) return false;
      // Por detalles
      if (F.tam && (F.tam === "51+" ? ORDEN_TAM[l.e] < 4 : l.e !== F.tam)) return false;
      if (F.antig) {
        const anio = l.fa ? +l.fa.slice(0, 4) : 0;
        if (!anio) return false;
        if (F.antig === "n3" ? ANIO - anio >= 3 : ANIO - anio <= +F.antig) return false;
      }
      if (F.flujo && (l.fl || 0) < +F.flujo) return false;
      if (F.avenida && !l.av) return false;
      if (F.plaza && !l.pc) return false;
      if (F.completa && !fichaCompleta(l)) return false;
      if (F.notas && !(s.notas && s.notas.length)) return false;
      if (F.vencidas && !(s.estado === "rellamar" && s.rellamar && new Date(s.rellamar) < ahora)) return false;
      if (F.info && !perfilDe(l).hay) return false;
      const m = infoMaps(l);
      if (F.resenas && !(m && m.rc)) return false;
      if (F.sinweb && (l.w || (m && m.w))) return false;
      if (qq && !coincideBusqueda(l, qq, qDig)) return false;
      l._p = puntaje(l);
      return l._p >= F.min;
    });
    const o = F.orden;
    const anioDe = (l) => (l.fa ? +l.fa.replace("-", "") : 0);
    filtrados.sort((a, b) =>
      o === "n" ? a.n.localeCompare(b.n, "es")
      : o === "e" ? ORDEN_TAM[b.e] - ORDEN_TAM[a.e] || b._p - a._p
      : o === "fl" ? b.fl - a.fl || b._p - a._p
      : o === "viejo" ? (anioDe(a) || 999999) - (anioDe(b) || 999999) || b._p - a._p
      : o === "nuevo" ? anioDe(b) - anioDe(a) || b._p - a._p
      : o === "reciente" ? (stLeer(b.i).ts || 0) - (stLeer(a.i).ts || 0)
      : o === "c" ? perfilDe(b).util - perfilDe(a).util || fichaCompleta(b) - fichaCompleta(a) || (F.prioridad ? rangoPrioridad(a) - rangoPrioridad(b) : 0) || b._p - a._p || completitud(b) - completitud(a)
      : (F.prioridad ? rangoPrioridad(a) - rangoPrioridad(b) : 0) || b._p - a._p || b.fl - a.fl);
    pintados = 0;
    $("#lista").innerHTML = "";
    pintarMas();
    $("#conteo").innerHTML = `<b>${num(filtrados.length)}</b> negocios${F.sector ? " de " + esc(SECTORES[F.sector].carta) : ""}${F.municipio ? " en " + esc(F.municipio) + "," : ""}${F.entidad ? " en " + esc(F.entidad) : ""}, ordenados por ${o === "c" ? `con info para la página y sin web primero (${num(filtrados.filter((l) => perfilDe(l).util).length)}), luego ficha completa${F.prioridad ? ", luego Hidalgo y CDMX" : ""} y puntuación (${num(filtrados.filter(fichaCompleta).length)} con ficha completa)` : o === "p" && F.prioridad ? "Hidalgo y CDMX primero, luego puntuación" : ({ p: "puntuación", n: "nombre", e: "tamaño", fl: "flujo de gente", viejo: "más antiguos primero", nuevo: "más recientes en el INEGI primero", reciente: "último movimiento" })[o]}`;
    pintarPanorama();
    pintarActivos();
    guardarFiltros();
  }

  /* ---------------------------------------------------------------
     Filtros activos: píldoras para quitarlos, guardado y limpieza
     --------------------------------------------------------------- */
  const TXT_SELECT = (id) => { const o = $(`#${id}`)?.selectedOptions[0]; return o ? o.textContent.trim() : ""; };
  const ETIQUETAS = {
    sector: () => SECTORES[F.sector]?.carta,
    q: () => `«${F.q.trim()}»`,
    entidad: () => F.entidad,
    municipio: () => F.municipio,
    estado: () => ESTADO_TXT[F.estado],
    min: () => `Puntuación ≥ ${F.min}`,
    sinweb: () => "Sin web",
    correo: () => "Con correo",
    nombre: () => "Nombre fácil de buscar",
    tel: () => TXT_SELECT("f-tel"),
    lada: () => `Lada ${soloDigitos(F.lada)}`,
    cp: () => `CP ${soloDigitos(F.cp)}…`,
    tam: () => `${TXT_SELECT("f-tam")} personas`,
    antig: () => TXT_SELECT("f-antig"),
    flujo: () => `Flujo: ${TXT_SELECT("f-flujo").toLowerCase()}`,
    completa: () => "Ficha completa",
    info: () => "Con info para la página",
    avenida: () => "Sobre avenida",
    plaza: () => "En plaza o edificio",
    resenas: () => "Con reseñas en Maps",
    notas: () => "Con notas",
    vencidas: () => "Rellamada vencida",
    ocultarDesc: () => "Sin «No le interesa»",
  };
  // Un filtro está activo si difiere de su valor inicial (orden y prioridad no cuentan: no quitan negocios).
  const activo = (k) => k in ETIQUETAS && String(F[k]).trim() !== String(F_BASE[k]) && !((k === "lada" || k === "cp") && !soloDigitos(F[k]));

  function pintarActivos() {
    const claves = Object.keys(ETIQUETAS).filter(activo);
    $("#activos").innerHTML = claves.length
      ? claves.map((k) => `<button class="pildora" type="button" data-quitar="${k}" aria-label="Quitar filtro ${esc(ETIQUETAS[k]())}">${esc(ETIQUETAS[k]())}<span aria-hidden="true">×</span></button>`).join("")
        + `<button class="pildora pildora--limpiar" type="button" data-quitar="*">Limpiar todo</button>`
      : "";
    const nMas = F_MAS.filter(activo).length;
    const g = $("#globo-mas");
    g.hidden = !nMas;
    g.textContent = nMas;
  }

  // Pone cada control del formulario igual que F (al cargar o al limpiar).
  function sincronizarControles() {
    $$("[data-f]").forEach((el) => {
      const v = F[el.dataset.f];
      if (el.type === "checkbox") el.checked = !!v;
      else el.value = v;
    });
    $("#f-min-v").textContent = F.min;
    $("#f-entidad").value = F.entidad;
    llenarMunicipios();
    $("#f-municipio").value = F.municipio;
    $$("[data-atajo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.atajo === F.entidad));
    $$(".carta").forEach((x) => x.setAttribute("aria-pressed", x.dataset.sector === F.sector));
  }

  function quitarFiltro(k) {
    if (k === "*") Object.assign(F, F_BASE, { orden: F.orden, prioridad: F.prioridad });
    else {
      F[k] = F_BASE[k];
      if (k === "entidad") F.municipio = "";
    }
    sincronizarControles();
    aplicarFiltros();
  }

  const guardarFiltros = () => localStorage.setItem(CLAVE_FILTROS, JSON.stringify(F));

  // Recupera los filtros de la última visita, ignorando valores que ya no existen en los datos.
  function cargarFiltros() {
    let g = {};
    try { g = JSON.parse(localStorage.getItem(CLAVE_FILTROS) || "{}") || {}; } catch (e) { g = {}; }
    Object.keys(F_BASE).forEach((k) => { if (k in g && typeof g[k] === typeof F_BASE[k]) F[k] = g[k]; });
    if (F.sector && !SECTORES[F.sector]) F.sector = "";
    if (F.entidad && !LEADS.some((l) => l.es === F.entidad)) { F.entidad = ""; F.municipio = ""; }
    if (F_MAS.some(activo)) $("#mas-filtros").open = true;
  }

  // Copia «Nombre — teléfono» de los negocios filtrados, para armar la ronda de llamadas.
  function copiarTelefonos() {
    const con = filtrados.filter((l) => l.t);
    if (!con.length) return aviso("Ningún negocio filtrado tiene teléfono");
    copiar(con.map((l) => `${l.n} — ${telBonito(l.t)}`).join("\n"), `Copiados ${num(con.length)} teléfonos`);
  }

  /* ---------------------------------------------------------------
     Lotería, panorama y marcador
     --------------------------------------------------------------- */
  function cartaHTML(k, cuenta, extra) {
    const s = SECTORES[k];
    return `<button class="carta" type="button" data-sector="${k}" aria-pressed="${F.sector === k}" data-css="--c:${s.tinta}">
      <span class="carta__marco">
        <svg class="carta__icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[k]}</svg>
        <span class="carta__dato">${num(cuenta)} negocios${extra}</span>
      </span>
      <span class="carta__nombre">${esc(s.carta)}</span>
    </button>`;
  }

  function pintarLoteria() {
    const cuenta = {};
    LEADS.forEach((l) => (cuenta[l.s] = (cuenta[l.s] || 0) + 1));
    const todas = `<button class="carta carta--todas" type="button" data-sector="" aria-pressed="${!F.sector}">
      <span class="carta__marco"><span></span><span class="carta__dato">${num(LEADS.length)} negocios</span></span>
      <span class="carta__nombre">La Lista</span></button>`;
    $("#loteria").innerHTML = todas + ORDEN_SECTORES.filter((k) => cuenta[k]).map((k) => cartaHTML(k, cuenta[k], "")).join("");
    estilar($("#loteria"));
    const entidades = new Set(LEADS.map((l) => l.es)).size;
    const prio = LEADS.filter((l) => PRIORIDAD.includes(l.m)).length;
    $("#loteria-resumen").textContent = `${num(LEADS.length)} negocios en ${Object.keys(cuenta).length} sectores y ${entidades} estados; ${num(prio)} en Hidalgo y CDMX. Arriba van los que más venden y más gente reciben.`;
  }

  function pintarPanorama() {
    // Por zona; si hay un estado elegido, por municipio de ese estado
    const base = LEADS.filter((l) => (!F.sector || l.s === F.sector) && (!F.entidad || l.es === F.entidad));
    const clave = F.entidad ? "mu" : "m";
    $("#titulo-barras").textContent = F.entidad ? `Municipios de ${F.entidad}` : "Por ciudad";
    const porCiudad = {};
    base.forEach((l) => {
      const c = (porCiudad[l[clave]] = porCiudad[l[clave]] || { t: 0, ll: 0 });
      c.t++;
      if (LLAMADAS.has(stLeer(l.i).estado)) c.ll++;
    });
    const filas = Object.entries(porCiudad).sort((a, b) => b[1].t - a[1].t).slice(0, 15);
    const max = Math.max(1, ...filas.map((f) => f[1].t));
    $("#barras-ciudad").innerHTML = filas.map(([c, v]) => `
      <div class="barra" title="${esc(c)}: ${v.t} negocios, ${v.ll} llamados">
        <span class="barra__nombre">${esc(c)}</span>
        <span class="barra__pista"><span class="barra__relleno" data-css="width:${(100 * v.t) / max}%"><span data-css="width:${(100 * v.ll) / v.t}%"></span></span></span>
        <span class="barra__valor">${num(v.t)}</span>
      </div>`).join("") + `<div class="barras__leyenda"><span><i class="ley--lista"></i>En la lista</span><span><i class="ley--llamados"></i>Ya llamados</span></div>`;

    // Embudo
    const cuenta = Object.fromEntries(ESTADOS.map((e) => [e.id, 0]));
    base.forEach((l) => cuenta[stLeer(l.i).estado]++);
    const total = base.length || 1;
    const colores = { nuevo: "var(--texto-2)", nocontesto: "var(--turquesa)", rellamar: "var(--turquesa)", cita: "var(--cempasuchil)", demo: "var(--rosa)", vendido: "var(--nopal)", descartado: "var(--barro)" };
    $("#embudo").innerHTML = ESTADOS.map((e) => `<li data-css="--w:${Math.max(cuenta[e.id] ? 3 : 0, (100 * cuenta[e.id]) / total)}%;--c:${colores[e.id]}"><span>${e.txt}</span><b>${num(cuenta[e.id])}</b></li>`).join("");
    estilar($("#barras-ciudad"));
    estilar($("#embudo"));

    // Mercado (comparación con todo el DENUE)
    let tot = 0, web = 0;
    const sectores = F.sector ? [F.sector] : ORDEN_SECTORES;
    Object.entries(META.mercado).forEach(([k, v]) => {
      const [s, m] = k.split("|");
      if (sectores.includes(s) && (!F.entidad || ENTIDAD_DE_ZONA[m] === F.entidad)) { tot += v.total; web += v.web; }
    });
    const nac = sectores.reduce((a, s) => a + ((META.nacional[s] || {}).total || 0), 0);
    const pctSin = tot ? (100 - (100 * web) / tot).toFixed(1) : "—";
    const conMaps = LEADS.filter((l) => GOOGLE[l.i]).length;
    $("#mercado").innerHTML = `
      <p><b>${pctSin} % sin página registrada.</b> De ${num(tot)} ${F.sector ? esc(SECTORES[F.sector].plural) : "negocios de estos giros"} en ${F.entidad ? esc(F.entidad) : "las " + Object.keys(ENTIDAD_DE_ZONA).length + " zonas"} (${num(nac)} en todo el país), solo ${num(web)} reportan página web al INEGI.</p>
      <p>${conMaps ? `${num(conMaps)} ya comparados con Google Maps.` : "Las reseñas de Google Maps se capturan a mano en cada ficha."}</p>`;
  }

  function pintarMarcador() {
    const hoy = hoyISO();
    const llamadosHoy = new Set(S.log.filter((e) => fechaLocal(e.t) === hoy && LLAMADAS.has(e.e)).map((e) => e.id)).size;
    const ini = inicioSemana(), fin = finSemana();
    let citas = 0, ventas = 0, vencidas = 0;
    Object.values(S.leads).forEach((s) => {
      if (s.cita && (s.estado === "cita" || s.estado === "demo")) { const d = new Date(s.cita); if (d >= ini && d < fin) citas++; }
      if (s.estado === "vendido") ventas++;
      if (s.estado === "rellamar" && s.rellamar && new Date(s.rellamar) < new Date()) vencidas++;
    });
    // No todas las páginas tienen todo el marcador.
    const poner = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
    poner("#mc-llamadas", cuantos(llamadosHoy, "llamada hoy", "llamadas hoy"));
    poner("#mc-citas", cuantos(citas, "cita esta semana", "citas esta semana"));
    poner("#mc-ventas", cuantos(ventas, "venta", "ventas"));
    const frijoles = $("#mc-frijoles");
    if (frijoles) frijoles.innerHTML = "<i></i>".repeat(Math.min(llamadosHoy, 20));
    const g = $("#globo-agenda");
    if (g) { g.hidden = !vencidas; g.textContent = vencidas; }
  }

  /* ---------------------------------------------------------------
     Fichas (boletos)
     --------------------------------------------------------------- */
  const SVG = {
    tel: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
    mapa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  };

  function etiquetaWeb(l) {
    const m = infoMaps(l);
    if (m && m.cerrado) return `<span class="etiqueta">Cerrado en Maps</span>`;
    if (m && m.w) return `<span class="etiqueta etiqueta--web">Sí tiene web (${esc(m.fuente)})</span>`;
    if (l.w) return `<span class="etiqueta etiqueta--web">Tiene web</span>`;
    if (m && !m.noEncontrado) return `<span class="etiqueta etiqueta--sinweb">Sin web · confirmado</span>`;
    return `<span class="etiqueta etiqueta--sinweb">Sin web</span>`;
  }

  function etiquetaEstado(s) {
    if (s.estado === "nuevo") return "";
    const cls = s.estado === "vendido" ? "etiqueta--vendido" : s.estado === "cita" ? "etiqueta--cita" : s.estado === "descartado" ? "etiqueta--descartado" : "etiqueta--estado";
    return `<span class="etiqueta ${cls}">${ESTADO_TXT[s.estado]}</span>`;
  }

  function boletoHTML(l) {
    const p = l._p ?? puntaje(l);
    const [cls, txt] = nivel(p);
    const s = stLeer(l.i);
    const m = infoMaps(l);
    const resenas = m && m.rc ? `<span class="etiqueta">★ ${m.r ?? "–"} · ${num(m.rc)} reseñas</span>` : "";
    const llamado = LLAMADAS.has(s.estado) ? " boleto--llamado" : "";
    return `<article class="boleto${llamado}${s.estado === "descartado" ? " boleto--descartado" : ""}" data-id="${l.i}" tabindex="0" aria-label="${esc(l.n)}, puntuación ${p}">
      <div class="boleto__talon tono-${cls}">
        <span class="boleto__puntos">${p}</span>
        <span class="boleto__nivel">${txt}</span>
      </div>
      <div class="boleto__cuerpo">
        <div>
          <h3 class="boleto__nombre">${esc(l.n)}</h3>
          <p class="boleto__lugar">${esc(SECTORES[l.s].carta)} en ${esc([l.co, l.mu, l.es].filter(Boolean).join(", "))}</p>
        </div>
        <div class="etiquetas">${perfilDe(l).hay ? '<span class="etiqueta etiqueta--info" title="Tiene información pública para la página: qué hacen, servicios o redes">Info para la página</span>' : ""}${fichaCompleta(l) ? '<span class="etiqueta etiqueta--completa" title="Tiene teléfono, correo, nombre propio y dirección completa">Ficha completa</span>' : ""}${etiquetaWeb(l)}${etiquetaEstado(s)}<span class="etiqueta">${esc(l.e)} personas</span>${resenas}${l.fl >= 80 ? '<span class="etiqueta">Mucho flujo</span>' : ""}</div>
        <p class="boleto__resumen">${esc(flujoTexto(l))} ${esc(trato(l))}</p>
        <div class="boleto__acciones">
          ${l.t ? `<a class="accion accion--llamar" href="tel:+52${l.t}" data-llamar="${l.i}">${SVG.tel}${telBonito(l.t)}</a>
          <a class="accion" href="https://wa.me/52${l.t}" target="_blank" rel="noopener">${SVG.wa}WhatsApp</a>` : `<a class="accion accion--llamar" href="mailto:${esc(l.x)}">Escribir correo</a>`}
          <a class="accion" href="${mapsURL(l)}" target="_blank" rel="noopener">${SVG.mapa}Maps</a>
        </div>
      </div>
    </article>`;
  }

  function mapsURL(l) {
    const m = infoMaps(l);
    if (m && m.u) return m.u;
    return `https://www.google.com/maps/search/?api=1&query=${q(l.n + " " + l.mu + " " + l.m)}`;
  }

  function pintarMas() {
    const lista = $("#lista");
    if (!filtrados.length) {
      lista.innerHTML = `<div class="vacio"><b>No hay negocios con estos filtros</b>Quita algún filtro o baja la puntuación mínima.</div>`;
      return;
    }
    const trozo = filtrados.slice(pintados, pintados + PAGINA);
    lista.insertAdjacentHTML("beforeend", trozo.map(boletoHTML).join(""));
    pintados += trozo.length;
  }

  /* ---------------------------------------------------------------
     Ficha detallada (dialog)
     --------------------------------------------------------------- */
  let abierto = null;
  let pestanaFicha = "llamada";

  function abrirFicha(id, pestana) {
    abierto = LEADS.find((l) => l.i === id);
    if (!abierto) return;
    pestanaFicha = pestana || "llamada";
    pintarFicha();
    const d = $("#ficha");
    if (!d.open) d.showModal();
  }

  function cambiarEstado(l, estado) {
    const s = st(l.i);
    s.estado = estado;
    marcar(s, "estado");
    S.log.push({ t: new Date().toISOString(), id: l.i, e: estado });
    guardar();
    pintarFicha();
    refrescarBoleto(l);
    pintarMarcador();
  }

  function refrescarBoleto(l) {
    l._p = puntaje(l);
    const viejo = $(`.boleto[data-id="${l.i}"]`);
    if (viejo) viejo.outerHTML = boletoHTML(l);
  }

  function pintarFicha() {
    const l = abierto;
    const sec = SECTORES[l.s];
    const s = stLeer(l.i);
    const p = puntaje(l);
    const [cls, txt] = nivel(p);
    const m = infoMaps(l);
    const pestanas = [["llamada", "Llamada"], ["maps", "Google Maps"], ["demo", "Preparar demo"], ["plan", "Plan y precio"]];
    $("#ficha-contenido").innerHTML = `
      <header class="ficha__cabeza">
        <div class="ficha__arriba">
          <div>
            <h2 class="ficha__nombre" id="ficha-nombre">${esc(l.n)}</h2>
            <p class="boleto__lugar">${esc(sec.carta)} · ${esc(l.m)} · <b class="tono-${cls}">${p} ${txt}</b></p>
          </div>
          <button class="boton-icono ficha__cerrar" type="button" data-cerrar aria-label="Cerrar ficha">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="ficha__llamar">
          ${l.t ? `<a class="boton boton--rosa" href="tel:+52${l.t}" data-llamar="${l.i}">${SVG.tel} Llamar ${telBonito(l.t)}</a>
          <a class="boton boton--suave" href="https://wa.me/52${l.t}" target="_blank" rel="noopener">${SVG.wa} WhatsApp</a>` : `<a class="boton boton--rosa" href="mailto:${esc(l.x)}">Escribir a ${esc(l.x)}</a><span class="boleto__lugar">Sin teléfono en el INEGI: búscalo en Maps.</span>`}
          <button class="boton boton--suave ficha__guardar" type="button" data-guardar>Guardar progreso</button>
        </div>
      </header>
      <div class="ficha__tabs" role="tablist">
        ${pestanas.map(([k, t]) => `<button class="ficha__tab" role="tab" type="button" data-tab="${k}" aria-selected="${pestanaFicha === k}">${t}</button>`).join("")}
      </div>
      <div class="ficha__panel" role="tabpanel">${
        pestanaFicha === "llamada" ? panelLlamada(l, s, m)
        : pestanaFicha === "maps" ? panelMaps(l, s, m)
        : pestanaFicha === "demo" ? panelDemo(l)
        : panelPlan(l)
      }</div>`;
    estilar($("#ficha-contenido"));
  }

  function panelLlamada(l, s) {
    const campos = [];
    if (s.estado === "rellamar") campos.push(`<label>¿Cuándo le vuelves a llamar?<input type="datetime-local" data-campo="rellamar" value="${esc(s.rellamar || "")}"></label>`);
    if (s.estado === "cita" || s.estado === "demo") {
      const fueraSemana = s.cita && new Date(s.cita) >= finSemana();
      campos.push(`<div class="doble"><label>Día y hora de la cita<input type="datetime-local" data-campo="cita" value="${esc(s.cita || "")}"></label>
        <label>Enlace de la videollamada<input type="url" data-campo="enlace" placeholder="https://meet.google.com/…" value="${esc(s.enlace || "")}"></label></div>
        ${fueraSemana ? '<p class="alerta">Esta cita cae después de esta semana. Intenta moverla antes para que el cliente no se enfríe.</p>' : ""}
        ${s.cita ? `<a class="boton boton--verde" target="_blank" rel="noopener" href="https://wa.me/52${l.t}?text=${q(mensajeCita(l, s))}">Confirmar cita por WhatsApp</a>` : ""}`);
    }
    if (s.estado === "vendido") campos.push(`<div class="doble"><label>Plan vendido<select data-campo="plan">${PLANES.map((p) => `<option value="${p.id}" ${s.plan === p.id ? "selected" : ""}>${p.nombre}</option>`).join("")}</select></label>
      <label>Monto cobrado (MXN)<input type="number" min="0" data-campo="monto" value="${esc(s.monto || "")}"></label></div>`);
    if (s.estado === "descartado") campos.push(`<label>¿Por qué no le interesó?<input type="text" data-campo="motivo" value="${esc(s.motivo || "")}" placeholder="Ej. ya tiene página con su sobrino"></label>`);

    return `
      <section class="bloque"><p class="gancho">${esc(gancho(l))}</p></section>
      <section class="bloque">
        <h3>Con quién vas a hablar</h3>
        <p>${esc(resumen(l))}</p>
        <p class="sep">${esc(flujoTexto(l))}</p>
        <p class="sep"><b>${esc(trato(l))}</b></p>
      </section>
      <section class="bloque">
        <h3>Cómo va</h3>
        <div class="pasos" role="group" aria-label="Estado de la llamada">
          ${ESTADOS.map((e) => `<button class="paso" type="button" data-estado="${e.id}" aria-pressed="${s.estado === e.id}">${e.txt}</button>`).join("")}
        </div>
      </section>
      <section class="bloque formulario">
        <label>Nombre de quien decide (dueño o encargado)<input type="text" data-campo="decide" value="${esc(s.decide || "")}" placeholder="Pregúntalo en la llamada"></label>
        ${campos.join("")}
        <label class="casilla"><input type="checkbox" data-campo="repep" ${s.repep ? "checked" : ""}> Revisé que el número no está en el <a href="https://repep.profeco.gob.mx/" target="_blank" rel="noopener">REPEP</a></label>
      </section>
      <section class="bloque formulario">
        <h3>Notas de la llamada</h3>
        <label class="sr" for="nota-nueva">Nota nueva</label>
        <textarea id="nota-nueva" maxlength="20000" placeholder="Ej. El dueño se llama Rafa, llega a las 10. Le interesa el botón de WhatsApp.">${esc(s.borrador || "")}</textarea>
        <button class="boton" type="button" data-accion="nota">Guardar nota</button>
        <ul class="notas">${(s.notas || []).slice().reverse().map((n) => `<li><time>${new Date(n.t).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</time>${esc(n.txt)}</li>`).join("") || '<li>Aún no hay notas.</li>'}</ul>
      </section>
      <section class="bloque">
        <h3>Datos del negocio</h3>
        <dl class="datos">
          <dt>Teléfono</dt><dd><button class="copiable" type="button" data-copiar="${l.t}">${telBonito(l.t)}</button></dd>
          ${l.x ? `<dt>Correo</dt><dd><a href="mailto:${esc(l.x)}">${esc(l.x)}</a></dd>` : ""}
          <dt>Dirección</dt><dd><button class="copiable" type="button" data-copiar="${esc(l.d + ", " + l.mu)}">${esc(l.d)}, ${esc(l.mu)}</button></dd>
          ${l.r ? `<dt>Razón social</dt><dd>${esc(l.r)}</dd>` : ""}
          <dt>Giro</dt><dd>${esc(l.a)}</dd>
          <dt>Personas</dt><dd>${esc(l.e)}</dd>
          ${l.pc ? `<dt>Plaza</dt><dd>${esc(l.pc)}</dd>` : ""}
        </dl>
      </section>
      <section class="bloque">
        <h3>Investiga antes de llamar</h3>
        <div class="enlaces">
          <a class="accion" target="_blank" rel="noopener" href="${mapsURL(l)}">Google Maps</a>
          <a class="accion" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q(l.n + " " + l.mu)}">Google</a>
          <a class="accion" target="_blank" rel="noopener" href="https://www.facebook.com/search/top?q=${q(l.n + " " + l.mu)}">Facebook</a>
          <a class="accion" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q("site:instagram.com " + l.n)}">Instagram</a>
          <a class="accion" target="_blank" rel="noopener" href="https://repep.profeco.gob.mx/">REPEP</a>
        </div>
      </section>`;
  }

  function panelMaps(l, s, m) {
    const g = GOOGLE[l.i];
    const deApi = g ? (g.ok
      ? `<p>Encontrado en Google Maps el ${esc(g.f)}: ${g.r ? "★ " + g.r : "sin estrellas"}, ${num(g.rc || 0)} reseñas${g.w ? `, web: <a href="${esc(g.w)}" target="_blank" rel="noopener">${esc(g.w)}</a>` : ", sin página web"}.${g.st && g.st !== "OPERATIONAL" ? " Estado: " + esc(g.st) + "." : ""}</p>`
      : `<p>Se buscó en Google Maps el ${esc(g.f)} y no apareció. Puede no tener ficha: otro argumento a favor de la página.</p>`)
      : `<p>Ábrelo en Maps y captura lo que veas: la lista se reordena sola.</p>`;
    return `
      <section class="bloque">
        <h3>Comparación con Google Maps</h3>
        ${deApi}
        <p class="sep-m">Las reseñas son la mejor pista de cuántos clientes tiene: cada reseña suele representar decenas de clientes. Con más reseñas sube en la lista; si resulta que sí tiene web, baja.</p>
        <div class="enlaces sep-l"><a class="boton boton--suave" target="_blank" rel="noopener" href="${mapsURL(l)}">${SVG.mapa} Abrir en Google Maps</a></div>
      </section>
      <section class="bloque formulario">
        <h3>Captura a mano</h3>
        <div class="doble">
          <label>Número de reseñas<input type="number" min="0" data-campo="mrc" value="${esc(s.mrc ?? "")}" placeholder="Ej. 230"></label>
          <label>Estrellas<input type="number" min="1" max="5" step="0.1" data-campo="mr" value="${esc(s.mr ?? "")}" placeholder="Ej. 4.6"></label>
        </div>
        <label>¿Tiene página web en Maps?
          <select data-campo="mw">
            <option value="" ${!s.mw ? "selected" : ""}>Sin revisar</option>
            <option value="no" ${s.mw === "no" ? "selected" : ""}>No tiene</option>
            <option value="si" ${s.mw === "si" ? "selected" : ""}>Sí tiene</option>
          </select>
        </label>
        <p class="boleto__lugar">Puntuación con estos datos: <b>${puntaje(l)}</b> (del INEGI: ${l.p}${bonoPlan(l) ? `; +${bonoPlan(l)} porque le toca ${esc(PLAN[recomendar(l).plan].nombre)}` : ""}).</p>
      </section>`;
  }

  function slug(t) { return normTxt(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28); }

  function perfilBrief(l) {
    const { auto: a, manual } = perfilDe(l);
    if (!a && !manual) return "";
    const lin = ["", "## Lo que sabemos del negocio (usa estos textos como base, con tus palabras)"];
    if (a) {
      if (a.que) lin.push("Qué es y qué hace: " + a.que);
      if (a.servicios && a.servicios.length) lin.push("Servicios: " + a.servicios.join(", "));
      if (a.mision) lin.push("Misión: " + a.mision);
      if (a.vision) lin.push("Visión: " + a.vision);
      if (a.extra) lin.push("Otros datos: " + a.extra);
      const redes = [["Web", a.web], ["Facebook", a.facebook], ["Instagram", a.instagram], ["Google Maps", a.maps]].filter((r) => r[1]);
      if (redes.length) lin.push("Redes: " + redes.map((r) => r[0] + " " + r[1]).join(" · "));
      if (a.fuentes && a.fuentes.length) lin.push("Fuentes: " + a.fuentes.join(" "));
    }
    if (manual) lin.push("Notas propias: " + manual);
    return lin.join("\n") + "\n";
  }

  function briefTexto(l) {
    const sec = SECTORES[l.s];
    const rec = recomendar(l);
    const plan = PLAN[rec.plan];
    const repo = `demo-${l.s}-${slug(l.n)}`;
    return `# Demo: ${l.n}
Giro: ${l.a} (${sec.carta})
Ciudad: ${[l.co, l.mu, l.m].filter(Boolean).join(", ")}
Dirección: ${l.d}, ${l.mu}
Teléfono / WhatsApp: ${l.t}${l.x ? "\nCorreo: " + l.x : ""}
Tamaño: ${l.e} personas
Coordenadas: ${l.la}, ${l.lo}
${perfilBrief(l)}
## Concepto
Página con scrollytelling (skill fabrica-web), en español de México, pensada primero para celular.
Arquetipo de movimiento sugerido: ${rec.arquetipo}. El diseño sale de la identidad del negocio, no del kit.
Escenas:
${sec.escenas.map((e, i) => `${i + 1}. ${e}`).join("\n")}

## Estilo
Paleta sugerida: ${sec.paleta.join(", ")}
Frases para el hero:
${sec.hero.map((h) => "- " + h.replace("{n}", l.n)).join("\n")}

## Secciones obligatorias
Hero, servicios, galería, opiniones (vacía hasta tener reales), ubicación con mapa, contacto con formulario y botón de WhatsApp a +52${l.t}.

## Fotos
Usa fotos libres (Unsplash o Pexels) con búsquedas como: ${sec.fotos}. No copies fotos de su Google Maps ni de sus redes; se cambian por las suyas cuando pague.

## Plan que se le ofrecerá
${plan.nombre}: ${pesos(plan.creacion + plan.anio1)} + IVA para arrancar.
${rec.razones.map((t) => "- " + t).join("\n")}

## Variaciones posibles
${rec.variaciones.map((v) => `- ${v.nombre} (${PLAN[v.plan].nombre}): ${v.lleva}. Movimiento: ${v.arq}.`).join("\n")}

## Publicación
Repo: ${repo} en GitHub${S.ajustes.github ? ` (https://${S.ajustes.github}.github.io/${repo}/)` : ""}. Se entrega con su dominio cuando pague.`;
  }

  function panelDemo(l) {
    const sec = SECTORES[l.s];
    const repo = `demo-${l.s}-${slug(l.n)}`;
    const bbox = [l.lo - 0.004, l.la - 0.0025, l.lo + 0.004, l.la + 0.0025].join(",");
    const { auto: a } = perfilDe(l);
    const enlace = (t, u) => (u ? `<a class="boton boton--suave" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : "");
    return `
      <section class="bloque">
        <h3>Lo que sabemos del negocio</h3>
        ${a ? `<dl class="perfil">
          ${a.que ? `<dt>Qué es y qué hace</dt><dd>${esc(a.que)}</dd>` : ""}
          ${a.servicios && a.servicios.length ? `<dt>Servicios</dt><dd>${esc(a.servicios.join(", "))}</dd>` : ""}
          ${a.mision ? `<dt>Misión</dt><dd>${esc(a.mision)}</dd>` : ""}
          ${a.vision ? `<dt>Visión</dt><dd>${esc(a.vision)}</dd>` : ""}
          ${a.extra ? `<dt>Otros datos</dt><dd>${esc(a.extra)}</dd>` : ""}
        </dl>
        <div class="enlaces">${enlace("Su página", a.web)}${enlace("Facebook", a.facebook)}${enlace("Instagram", a.instagram)}${enlace("Google Maps", a.maps)}</div>
        <p class="nota-vista">Resumen hecho a partir de lo que publican en internet. Revisa las fuentes antes de usarlo y escríbelo con tus palabras.</p>`
        : `<p class="nota-vista">Todavía no encontramos información pública de este negocio. Si la ves en sus redes o en Google Maps, anótala aquí abajo.</p>`}
        <label>Tus notas para la página (qué hacen, misión, redes…)<textarea data-campo="perfil" placeholder="Ej. Hacen pasteles por encargo desde 2008. Facebook: facebook.com/…">${esc(stLeer(l.i).perfil || "")}</textarea></label>
      </section>
      <section class="bloque">
        <h3>Para construirlo en un día</h3>
        <p>Copia el brief y pégalo en Claude con la skill <b>fabrica-web</b>: trae los datos, las escenas, la paleta, el plan recomendado y sus variaciones.</p>
        <div class="enlaces sep-l">
          <button class="boton boton--rosa" type="button" data-accion="brief">Copiar brief completo</button>
          <button class="boton boton--suave" type="button" data-accion="demo-listo">Marcar demo listo</button>
        </div>
      </section>
      <section class="bloque">
        <h3>Recorrido sugerido</h3>
        <ol class="escenas">${sec.escenas.map((e) => `<li>${esc(e)}</li>`).join("")}</ol>
      </section>
      <section class="bloque">
        <h3>Paleta</h3>
        <div class="paleta">${sec.paleta.map((c) => `<span data-css="background:${c};color:${contraste(c)}">${c}</span>`).join("")}</div>
      </section>
      <section class="bloque">
        <h3>Frases para el hero</h3>
        <ul>${sec.hero.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
      </section>
      <section class="bloque">
        <h3>Dónde está</h3>
        <iframe class="mapa" title="Mapa de ${esc(l.n)}" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${l.la},${l.lo}"></iframe>
      </section>
      <section class="bloque">
        <h3>Fotos y servicios del negocio (para inspirarte, no para copiar)</h3>
        <div class="enlaces">
          <a class="accion" target="_blank" rel="noopener" href="${mapsURL(l)}">Fotos en Maps</a>
          <a class="accion" target="_blank" rel="noopener" href="https://www.facebook.com/search/top?q=${q(l.n + " " + l.mu)}">Facebook</a>
          <a class="accion" target="_blank" rel="noopener" href="https://unsplash.com/s/photos/${q(sec.fotos.split(",")[0].trim())}">Fotos libres</a>
        </div>
      </section>
      <section class="bloque">
        <h3>Lo que hay que pedirle cuando pague</h3>
        <ul><li>Logo en buena calidad</li><li>Fotos reales del lugar, del equipo y de los trabajos</li><li>Lista de servicios y precios</li><li>Horarios y días de descanso</li><li>Dominio que quiere (hasta $15 USD al año va incluido)</li><li>Redes sociales para enlazar</li></ul>
      </section>
      <section class="bloque">
        <h3>Publicación</h3>
        <p>Repo sugerido: <button class="copiable" type="button" data-copiar="${repo}">${repo}</button>${S.ajustes.github ? ` · se verá en https://${esc(S.ajustes.github)}.github.io/${repo}/` : " · pon tu usuario de GitHub en la página El guion para ver la URL"}.</p>
      </section>`;
  }

  function contraste(hex) {
    const n = parseInt(hex.slice(1), 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.6 ? "#1E1B4B" : "#FFFFFF";
  }


  /* ---------------------------------------------------------------
     Recomendación de paquete (Ferveeph): giro + análisis del negocio.
     Da un plan principal con sus razones, variaciones de la página
     (qué lleva y con qué arquetipo de movimiento) y el siguiente paso.
     Las mismas reglas están en la skill fabrica-web (references/recomendacion.md).
     --------------------------------------------------------------- */
  // [plan, nombre de la variación, qué lleva, arquetipo de movimiento]
  const VARIANTES = {
    taller: [["web", "Urgencias y cotización", "servicios, cotiza por WhatsApp, cómo llegar", "Proceso pinneado"], ["web", "Antes y después", "reparaciones con fotos, garantía, opiniones", "Antes / después"], ["app", "Seguimiento de reparación", "estado del auto, fotos del avance, aviso por WhatsApp", "Proceso pinneado"]],
    estetica: [["web", "Galería y citas por WhatsApp", "trabajos por servicio, precios, equipo", "Galería horizontal"], ["web", "Transformaciones", "antes y después, paquetes, promociones", "Antes / después"], ["app", "Agenda en línea", "reserva por estilista y horario, recordatorios", "Pila de tarjetas"]],
    fonda: [["web", "Menú y ambiente", "menú con fotos, horario, ubicación", "Recorrido del lugar"], ["tienda", "Pedidos a domicilio sin comisión", "menú con carrito, zona de entrega, pago", "Galería horizontal"], ["dinamico", "Menú del día editable", "el dueño cambia el menú y las promociones", "Pila de tarjetas"]],
    cafe: [["web", "Carta y ambiente", "carta, fotos del lugar, horario", "Recorrido del lugar"], ["tienda", "Café y postres a domicilio", "productos, carrito, envío o recoger", "Producto en 3D"], ["web", "Historia del origen", "de la finca a la taza, carta, ubicación", "Partículas que se transforman"]],
    hotel: [["dinamico", "Habitaciones y promociones", "habitaciones, tarifas y promociones editables", "Recorrido del lugar"], ["app", "Reservas directas", "disponibilidad, reserva y pago sin comisión de agencias", "Portal / zoom-through"], ["web", "Escapada", "qué hacer cerca, cómo llegar, WhatsApp", "Mapa / ruta"]],
    dentista: [["web", "Tratamientos y confianza", "tratamientos, doctora/doctor con cédula, ubicación", "Proceso pinneado"], ["app", "Agenda con recordatorios", "citas en línea, recordatorios, historial", "Pila de tarjetas"], ["web", "Sonrisas antes y después", "casos reales con permiso, tratamientos, opiniones", "Antes / después"]],
    doctor: [["web", "Perfil del especialista", "especialidad, cédula, seguros, consultorio", "Pantalla dividida sticky"], ["app", "Agenda en línea", "citas, recordatorios, indicaciones previas", "Proceso pinneado"], ["dinamico", "Consejos de salud", "blog de prevención que trae pacientes desde Google", "Editorial cinético"]],
    terapia: [["web", "Conoce a quien te atiende", "enfoque, formación con cédula, primera sesión", "Pantalla dividida sticky"], ["app", "Citas y paquetes de sesiones", "agenda, paquetes, recordatorios", "Pila de tarjetas"], ["dinamico", "Artículos y recursos", "blog y recursos para pacientes", "Editorial cinético"]],
    veterinaria: [["web", "Servicios y urgencias", "consultas, vacunas, urgencias, horario", "Proceso pinneado"], ["tienda", "Alimento y accesorios", "catálogo, carrito, recoger en tienda", "Galería horizontal"], ["app", "Cartilla digital", "vacunas y recordatorios por mascota", "Línea de tiempo"]],
    contador: [["dinamico", "Avisos fiscales", "blog de fechas y cambios fiscales, servicios", "Editorial cinético"], ["web", "Servicios y paquetes", "paquetes por tipo de contribuyente, contacto", "Pila de tarjetas"], ["app", "Portal de clientes", "documentos, fechas límite, mensajes", "Línea de tiempo"]],
    abogado: [["dinamico", "Áreas de práctica y artículos", "áreas, artículos, consulta inicial", "Editorial cinético"], ["web", "Despacho y trayectoria", "historia, equipo con cédulas, casos tipo", "Línea de tiempo"], ["web", "Consulta inicial", "cómo trabajamos paso a paso, agenda", "Proceso pinneado"]],
    inmobiliaria: [["app", "Catálogo con filtros", "propiedades por zona y precio, fichas, visitas", "Pantalla dividida sticky"], ["ia", "Asistente para interesados", "catálogo + asistente que responde y agenda", "Partículas que se transforman"], ["dinamico", "Propiedades destacadas", "fichas editables por el dueño", "Galería horizontal"]],
    arquitecto: [["web", "Portafolio de obras", "proyectos con fotos y planos, proceso", "Portal / zoom-through"], ["dinamico", "Proyectos y bitácora", "obras nuevas publicadas por el despacho", "Línea de tiempo"], ["web", "Del plano a la obra", "render contra obra terminada", "Antes / después"]],
    fotografo: [["web", "Portafolio por evento", "bodas, XV, eventos; paquetes", "Galería horizontal"], ["tienda", "Sesiones en línea", "paquetes con anticipo y fecha", "Pila de tarjetas"], ["web", "Detrás de cámaras", "cómo trabajamos, equipo, portafolio", "Portal / zoom-through"]],
    escuela: [["dinamico", "Inscripciones y avisos", "niveles, inscripciones, avisos a padres", "Línea de tiempo"], ["web", "Recorrido por la escuela", "instalaciones, método, admisiones", "Recorrido del lugar"], ["app", "Plataforma para padres", "avisos, pagos, calificaciones", "Pila de tarjetas"]],
    academia: [["web", "Cursos y clase muestra", "cursos, horarios, clase muestra", "Pila de tarjetas"], ["app", "Pagos y asistencia", "inscripciones, pagos, asistencia", "Proceso pinneado"], ["dinamico", "Calendario y eventos", "presentaciones, torneos, inscripciones abiertas", "Línea de tiempo"]],
    gimnasio: [["web", "Planes y primera semana gratis", "áreas, clases, planes", "Pila de tarjetas"], ["web", "Transformaciones", "resultados reales, entrenadores, planes", "Antes / después"], ["app", "Membresías y acceso", "pagos recurrentes, control de acceso, clases", "Proceso pinneado"]],
  };
  const ESCALA = { web: 0, dinamico: 1, tienda: 2, app: 2, ia: 3 };
  const GRANDE = ["31–50", "51–100", "101–250", "251+"];

  function recomendar(l) {
    const sec = SECTORES[l.s];
    const m = infoMaps(l) || {};
    const { auto: a, manual } = perfilDe(l);
    const txt = normTxt([a && a.que, a && a.extra, a && (a.servicios || []).join(" "), manual].filter(Boolean).join(" "));
    const razones = [];
    let plan = sec.plan;
    let fuerza = 0; // capacidad y demanda del negocio
    if (GRANDE.includes(l.e)) { fuerza += 2; razones.push(`Es un negocio ${TAMANO[l.e]}: puede invertir más y le rinde.`); }
    else if (l.e === "11–30") { fuerza += 1; razones.push("Negocio mediano: ya tiene volumen para algo más que una tarjeta de presentación."); }
    if (m.rc >= 200) { fuerza += 2; razones.push(`${num(m.rc)} reseñas en Google: mucha demanda que hoy se atiende por teléfono.`); }
    else if (m.rc >= 50) { fuerza += 1; razones.push(`${num(m.rc)} reseñas en Google: clientela constante.`); }
    if (l.fl >= 80) fuerza += 1;
    const vende = /domicilio|pedido|venta de|vende|tienda|producto|alimento|accesorio|refacci|en grano|boutique|catalogo/.test(txt);
    const citas = /cita|reserv|agenda|turno/.test(txt);
    const publica = /blog|aviso|noticia|articulo|eventos|convocatoria/.test(txt);
    const sucursales = /sucursal/.test(txt);

    if (vende && (sec.alt === "tienda" || sec.plan === "tienda")) { plan = "tienda"; razones.push("Ya vende productos o hace pedidos: una tienda en línea le cobra sin comisiones de apps."); }
    else if (citas && (sec.plan === "app" || sec.alt === "app") && fuerza >= 1) { plan = "app"; razones.push("Trabaja con citas o reservas: un sistema de agenda le ahorra llamadas y faltas."); }
    else if ((publica || sucursales) && ESCALA[plan] < 1) { plan = "dinamico"; razones.push(sucursales ? "Tiene sucursales: necesita editar horarios y promociones sin depender de nadie." : "Publica avisos o eventos: un sitio dinámico le deja hacerlo solo."); }
    else if (ESCALA[plan] >= 2 && fuerza === 0 && l.e === "0–5") {
      const menor = ESCALA[sec.alt] < ESCALA[plan] ? sec.alt : "web";
      razones.push(`Es pequeño: conviene arrancar con ${PLAN[menor].nombre.toLowerCase()} y pasar a ${PLAN[plan].nombre.toLowerCase()} cuando crezca.`);
      plan = menor;
    } else if (ESCALA[plan] === 0 && fuerza >= 3) {
      const mayor = ESCALA[sec.alt] > 0 ? sec.alt : "dinamico";
      razones.push(`Por su tamaño y demanda le queda mejor ${PLAN[mayor].nombre.toLowerCase()}.`);
      plan = mayor;
    }
    if (!razones.length || plan === sec.plan) razones.unshift(sec.porque);
    const mk = mercadoDe(l.s, l.m);
    if (mk && mk.total && mk.web / mk.total >= 0.25) razones.push(`En ${l.m} el ${Math.round((100 * mk.web) / mk.total)} % de su competencia ya tiene página: hay que destacar con diseño y SEO.`);
    if (m.w) razones.push("Ya tiene página: se ofrece como rediseño (más rápida, con WhatsApp y lista para Google Ads).");

    const vars = (VARIANTES[l.s] || []).map(([p, nombre, lleva, arq]) => ({ plan: p, nombre, lleva, arq }));
    vars.sort((x, y) => (y.plan === plan) - (x.plan === plan));
    const alt = plan !== sec.plan ? sec.plan : sec.alt;
    const despues = plan === "tienda" ? null : Object.keys(ESCALA).find((k) => ESCALA[k] === ESCALA[plan] + 1 && k !== "tienda") || null;
    return { plan, alt, razones, variaciones: vars, arquetipo: (vars[0] || {}).arq || "Recorrido del lugar", despues };
  }

  function panelPlan(l) {
    const r = recomendar(l);
    const precio = (id) => PLAN[id].creacion + PLAN[id].anio1;
    const tarjeta = (id, titulo) => {
      const p = PLAN[id];
      const total = precio(id);
      return `<article class="plan ${titulo === "Recomendado" ? "plan--elegido" : ""}">
        <span class="etiqueta">${titulo}</span>
        <h3>${p.nombre}</h3>
        <p class="plan__precio">${pesos(total)}<small>para arrancar, más IVA (${pesos(total * 1.16)} con IVA)</small></p>
        <dl><dt>Creación (una vez)</dt><dd>${pesos(p.creacion)}</dd><dt>Plan del año 1</dt><dd>${pesos(p.anio1)}</dd><dt>Desde el año 2</dt><dd>${pesos(p.anio2)}/año</dd><dt>Correos</dt><dd>${p.correos}</dd><dt>Ganas cada socio</dt><dd>${pesos(p.socio)}</dd></dl>
      </article>`;
    };
    return `
      <section class="bloque"><h3>Por qué este plan</h3><ul>${r.razones.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
      <div class="planes">${tarjeta(r.plan, "Recomendado")}${tarjeta(r.alt, "Alternativa")}</div>
      <section class="bloque">
        <h3>Variaciones de la página</h3>
        <ul class="variaciones">${r.variaciones.map((v) => `<li><b>${esc(v.nombre)}</b> · ${esc(PLAN[v.plan].nombre)} (${pesos(precio(v.plan))} + IVA)<br><span>Lleva: ${esc(v.lleva)}. Movimiento: ${esc(v.arq)}.</span></li>`).join("")}</ul>
        ${r.despues ? `<p class="nota-vista">Siguiente paso cuando crezca: ${esc(PLAN[r.despues].nombre)}.</p>` : ""}
      </section>
      <section class="bloque">
        <h3>Cómo decirlo</h3>
        <p class="gancho">«La dejamos publicada esta semana con su dominio. Arranca con ${pesos(precio(r.plan))} más IVA el primer año, con dominio, hosting y correo incluidos. ¿La arrancamos?»</p>
      </section>`;
  }

  function mensajeCita(l, s) {
    const quien = s.decide ? s.decide : "";
    const yo = S.ajustes.nombre || "[tu nombre]";
    const ag = S.ajustes.agencia || "Ferveeph";
    return `Hola${quien ? " " + quien : ""}, soy ${yo} de ${ag}. Le confirmo nuestra videollamada del ${fechaLarga(s.cita)} para enseñarle la página que preparamos para ${l.n}.${s.enlace ? " Este es el enlace: " + s.enlace : ""} ¡Nos vemos!`;
  }

  /* ---------------------------------------------------------------
     Agenda
     --------------------------------------------------------------- */
  function pintarAgenda() {
    const ini = inicioSemana();
    const ahora = new Date();
    const eventos = [];
    const vencidas = [];
    const despues = [];
    LEADS.forEach((l) => {
      const s = S.leads[l.i];
      if (!s) return;
      if ((s.estado === "cita" || s.estado === "demo") && s.cita) {
        const d = new Date(s.cita);
        if (d >= finSemana()) despues.push({ l, d });
        else eventos.push({ l, d, tipo: "cita" });
      }
      if (s.estado === "rellamar" && s.rellamar) {
        const d = new Date(s.rellamar);
        if (d < ahora) vencidas.push({ l, d });
        else eventos.push({ l, d, tipo: "rellamar" });
      }
    });
    const evHTML = (e, cls) => `<button class="evento ${cls}" type="button" data-id="${e.l.i}"><span>${e.d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })} · ${e.tipo === "cita" ? "Cita / demo" : "Volver a llamar"}</span><b>${esc(e.l.n)}</b><span>${esc(SECTORES[e.l.s].carta)} · ${esc(e.l.m)}</span></button>`;

    $("#vencidas").innerHTML = (vencidas.length ? `<div class="alerta"><h2>Rellamadas vencidas (${vencidas.length})</h2>${vencidas.sort((a, b) => a.d - b.d).map((e) => `<button class="evento evento--vencida" type="button" data-id="${e.l.i}"><span>Tocaba ${fechaLarga(e.d)}</span><b>${esc(e.l.n)}</b></button>`).join("")}</div>` : "")
      + (despues.length ? `<div class="alerta"><h2>Citas fuera de esta semana (${despues.length})</h2><p class="nota-vista">Intenta adelantarlas.</p>${despues.map((e) => `<button class="evento" type="button" data-id="${e.l.i}"><span>${fechaLarga(e.d)}</span><b>${esc(e.l.n)}</b></button>`).join("")}</div>` : "");

    const dias = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(ini); d.setDate(d.getDate() + i);
      const delDia = eventos.filter((e) => e.d.toDateString() === d.toDateString()).sort((a, b) => a.d - b.d);
      const hoy = d.toDateString() === ahora.toDateString();
      dias.push(`<section class="dia ${hoy ? "dia--hoy" : ""}"><h2>${hoy ? "Hoy, " : ""}${((t) => (hoy ? t : t[0].toUpperCase() + t.slice(1)))(d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "short" }))}</h2>
        ${delDia.map((e) => evHTML(e, e.tipo === "cita" ? "evento--cita" : "")).join("") || '<p class="dia__vacio">Libre. Buen día para llamar.</p>'}</section>`);
    }
    $("#semana").innerHTML = dias.join("");
  }

  /* ---------------------------------------------------------------
     Horarios libres para proponer la cita (salen de la agenda)
     --------------------------------------------------------------- */
  const HORAS_CITA = [15, 16, 17, 18, 19, 20]; // de 3 a 8, todos los días
  function horariosLibres() {
    // Citas ya agendadas: no se propone nada a menos de una hora de ellas.
    const ocupadas = Object.values(S.leads)
      .filter((s) => s.cita && (s.estado === "cita" || s.estado === "demo"))
      .map((s) => new Date(s.cita).getTime());
    const libre = (d) => ocupadas.every((t) => Math.abs(t - d.getTime()) >= 60 * 60 * 1000);
    const elegidos = [];
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    for (let i = 1; i <= 21 && elegidos.length < 2; i++) {
      const dia = new Date(hoy); dia.setDate(hoy.getDate() + i);
      if (elegidos.length && elegidos[0].toDateString() === dia.toDateString()) continue; // otro día
      // La segunda opción va otro día y, si se puede, a otra hora que la primera.
      const horas = elegidos.length ? [...HORAS_CITA.filter((h) => h !== elegidos[0].getHours()), elegidos[0].getHours()] : HORAS_CITA;
      for (const h of horas) {
        const d = new Date(dia); d.setHours(h);
        if (libre(d)) { elegidos.push(d); break; }
      }
    }
    return elegidos;
  }
  function horarioTexto(d) {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - hoy) / 86400000);
    const nombre = d.toLocaleDateString("es-MX", { weekday: "long" });
    const dia = dias === 1 ? "mañana" : dias < 7 ? `el ${nombre}` : `el ${nombre} ${d.getDate()}`;
    const h = d.getHours(), h12 = h > 12 ? h - 12 : h;
    const hora = h12 === 1 ? "a la 1" : `a las ${h12}`;
    return `${dia} ${hora}${h >= 19 ? " de la noche" : h >= 13 ? " de la tarde" : ""}`;
  }

  /* ---------------------------------------------------------------
     Guion
     --------------------------------------------------------------- */
  function pintarGuion() {
    const a = S.ajustes;
    const yo = esc(a.nombre || "[tu nombre]");
    const ag = esc(a.agencia || "Ferveeph");
    const ci = esc(a.ciudad || "[tu ciudad]");
    const [op1 = "otro día que le acomode", op2 = "otro día que le acomode"] = horariosLibres().map(horarioTexto);
    const sust = (t) => esc(t).replaceAll("{giro}", "su giro").replaceAll("{opcion1}", op1).replaceAll("{opcion2}", op2).replaceAll("{agencia}", ag).replaceAll("{ciudad}", ci);
    $("#guion").innerHTML = `
      <section class="guion-paso formulario">
        <h2>Tus datos (salen en el guion y en los mensajes)</h2>
        <div class="doble">
          <label>Tu nombre<input data-ajuste="nombre" value="${esc(a.nombre)}"></label>
          <label>Nombre de la agencia<input data-ajuste="agencia" value="${esc(a.agencia)}"></label>
          <label>Tu ciudad<input data-ajuste="ciudad" value="${esc(a.ciudad)}"></label>
          <label>Usuario de GitHub (para las URLs de los demos)<input data-ajuste="github" value="${esc(a.github)}"></label>
        </div>
      </section>

      <section class="guion-paso">
        <h2>Cómo suenas</h2>
        <ul>
          <li><b>Sonríe al marcar.</b> Por teléfono se oye. Habla un poco más lento de lo normal y con volumen firme.</li>
          <li><b>Usa su nombre</b> en cuanto lo sepas, dos o tres veces en la llamada. A todos nos gusta oír el nuestro.</li>
          <li><b>Ve paso a paso.</b> Primero confirmas que es el negocio, luego pides al encargado y hasta después dices qué ofreces. Nunca sueltes todo de golpe.</li>
          <li><b>Después de proponer la cita, deja que conteste con calma.</b> No llenes el silencio.</li>
        </ul>
      </section>

      <section class="guion-paso">
        <h2>1. Saluda y pide al encargado</h2>
        <blockquote>
          <p><b>Tú:</b> «Buenos días, ¿hablo con [nombre del negocio]?»</p>
          <p><b>Contestan:</b> «Sí, dígame.»</p>
          <p><b>Tú:</b> «Qué tal, buenos días. Mi nombre es ${yo} y le hablo de ${ag}. Oiga, quería ver si sería posible hablar con el encargado o con el dueño, por favor.»</p>
        </blockquote>
        <ul>
          <li><b>Si te preguntan de qué se trata:</b> «Claro. Somos de ${ag}, aquí en ${ci}, y nos gustaría ofrecerle algo que preparamos para el negocio. Es algo breve. ¿Se encontrará el encargado?».</li>
          <li><b>Si no está:</b> «Ah, muy bien, no se preocupe. ¿Más o menos a qué hora lo podría encontrar? ¿Y me podría decir su nombre, para preguntar por él?». Luego: «Muchas gracias, muy amable». Anota el nombre en la ficha y marca «Volver a llamar» con esa hora.</li>
          <li>Trata con el mismo respeto a quien contesta: muchas veces es quien te pasa con el dueño. Pero no le dejes la propuesta a él, porque él no decide.</li>
        </ul>
      </section>

      <section class="guion-paso">
        <h2>2. Preséntate con el encargado</h2>
        <blockquote>
          <p><b>Tú:</b> «Buenos días, ¿con quién tengo el gusto?… Mucho gusto, don/doña [nombre]. Mi nombre es ${yo}, de ${ag}. No le quito mucho tiempo.»</p>
          <p><b>Tú:</b> «Le platico: nosotros hacemos páginas web para negocios aquí en ${ci}. Estuvimos viendo que cuando la gente busca [su giro] en Google aparecen otros negocios, pero el suyo todavía no. Entonces nos tomamos la libertad de <b>prepararle una página de muestra con el nombre de su negocio</b>, y nos gustaría mucho poder enseñársela, sin ningún compromiso.»</p>
        </blockquote>
        <ul>
          <li>Si encaja, agrega un comentario amable y verdadero: «Nos llamó la atención porque [tiene muchos años / está en muy buena zona / lo que venden]». Sácalo de la ficha.</li>
          <li>El dato del mercado de la ficha también ayuda: «Aquí en ${ci} todavía muy pocos [giro] tienen página».</li>
        </ul>
      </section>

      <section class="guion-paso">
        <h2>3. Propón la cita</h2>
        <blockquote><p><b>Tú:</b> «¿Cree que podríamos agendar una videollamada cortita, de unos 10 minutos, para mostrársela? Podría ser ${op1} o, si le acomoda mejor, ${op2}.»</p></blockquote>
        <p class="nota-vista">Estos horarios salen de tu agenda: son los dos primeros espacios libres a partir de mañana, entre las 3 y las 8, en días distintos. Cambian solos cuando agendas una cita.</p>
        <ul>
          <li>Ofrece dos opciones concretas de esta semana, para que solo tenga que elegir.</li>
          <li><b>Cuando diga que sí:</b> «Muchísimas gracias. ¿A qué número de WhatsApp le podemos mandar el enlace? Entonces quedamos el [día] a las [hora]. Que tenga muy buen día». Mándale la confirmación desde la ficha con el botón.</li>
          <li><b>Si duda:</b> «No se preocupe, la idea es solamente que la vea. Si no le convence, no pasa nada».</li>
        </ul>
      </section>

      <section class="guion-paso">
        <h2>4. En la videollamada</h2>
        <ol>
          <li><b>Rompe el hielo (1 min):</b> «¿Cómo le ha ido hoy? ¿Desde cuándo tiene el negocio?». Escucha de verdad: lo que diga te sirve para cerrar.</li>
          <li><b>Enséñale el demo en su celular:</b> el recorrido, su nombre, sus servicios y el botón de WhatsApp. Deja que la recorra él y observa su cara.</li>
          <li><b>Hazla suya:</b> «¿Qué le cambiaría? ¿Qué le falta?». Anota todo y di «eso se lo dejamos así».</li>
          <li><b>Recomienda un solo plan</b> (el de la ficha), con el total para arrancar y lo que cuesta desde el año 2. Dilo con calma, sin disculparte por el precio.</li>
          <li><b>Cierra con seguridad:</b> «La dejamos publicada esta semana con su dominio. ¿La arrancamos?». Y calla.</li>
          <li><b>Si dice «lo pienso»:</b> «Claro. Para ayudarle a decidir, ¿qué le haría falta para decir que sí?». Resuelve eso y vuelve a cerrar.</li>
        </ol>
      </section>

      <h2 class="titulo-vista titulo-vista--menor">Situaciones de la llamada</h2>
      <div class="objeciones">
        ${CASOS.map(([t, lineas]) => `<details class="objecion caso"><summary>${esc(t)}</summary>${lineas.map(([q, x]) => q === "nota" ? `<p class="caso__nota">${sust(x)}</p>` : `<p><b>${esc(q)}:</b> «${sust(x)}»</p>`).join("")}</details>`).join("")}
      </div>

      <h2 class="titulo-vista titulo-vista--menor">Cuando sale el tema del dinero</h2>
      <p class="nota-vista">Habla del precio con orgullo y con calma, nunca disculpándote. Recalca que es un servicio profesional, hecho a la medida. Primero lo que gana el cliente, luego la cifra, siempre por año (o «menos de 6 pesos al día») y nunca por mes, y recuérdale que verla no le cuesta nada.</p>
      <div class="objeciones">
        ${PRECIOS.map(([o, r]) => `<details class="objecion objecion--precio"><summary>«${esc(o)}»</summary><p>${sust(r)}</p></details>`).join("")}
      </div>

      <h2 class="titulo-vista titulo-vista--menor">Otras objeciones</h2>
      <div class="objeciones">
        ${OBJECIONES_BASE.map(([o, r]) => `<details class="objecion"><summary>«${esc(o)}»</summary><p>${sust(r)}</p></details>`).join("")}
        ${S.objeciones.map((x, i) => `<details class="objecion objecion--propia"><summary>«${esc(x.o)}»</summary><p>${esc(x.r)} <button class="boton boton--suave" type="button" data-borrar-obj="${i}">Borrar</button></p></details>`).join("")}
      </div>
      <section class="guion-paso formulario">
        <h2>¿Te dijeron algo nuevo que se repite?</h2>
        <label>Lo que dicen<input id="obj-o" maxlength="500" placeholder="Ej. Ahorita no, es temporada baja"></label>
        <label>Tu mejor respuesta<textarea id="obj-r" maxlength="5000"></textarea></label>
        <button class="boton" type="button" data-accion="objecion">Agregar objeción</button>
      </section>

      <section class="guion-paso">
        <h2>Antes de cada llamada</h2>
        <ul>
          <li>Revisa que el número no esté en el <a href="https://repep.profeco.gob.mx/" target="_blank" rel="noopener">REPEP de PROFECO</a>. Si está inscrito no se llama: ve en persona o escribe al correo del negocio.</li>
          <li>Preséntate siempre con tu nombre y el de la agencia, y di para qué llamas.</li>
          <li>Las notas de la llamada son datos de contacto: úsalos solo para esta venta y bórralos si te lo piden.</li>
        </ul>
      </section>`;
  }

  /* ---------------------------------------------------------------
     Planes
     --------------------------------------------------------------- */
  function pintarPlanes() {
    $("#planes").innerHTML = `
      <label class="chip chip--solo"><input type="checkbox" id="alias"> El cliente usa alias de correo gratis en vez de buzón (−$393 al año en Sitio web y Sitio dinámico)</label>
      <div class="planes" id="planes-tarjetas"></div>
      <section class="incluye">
        <h2>Todos los paquetes incluyen</h2>
        <ul><li>Diseño para celular, tablet y computadora</li><li>Formulario de contacto y botón directo a WhatsApp</li><li>Candado de seguridad (SSL), hosting rápido y siempre en línea</li><li>Dominio propio por 1 año: incluido si cuesta hasta $15 USD al año; si cuesta más, el cliente paga la diferencia</li><li>El soporte técnico empieza en el año 2</li><li>En la tienda en línea, Stripe cobra 3.6 % + $3 MXN por venta, a cargo del negocio</li></ul>
      </section>`;
    const pintar = () => {
      const alias = $("#alias").checked;
      $("#planes-tarjetas").innerHTML = PLANES.map((p) => {
        const desc = alias && (p.id === "web" || p.id === "dinamico") ? 393 : 0;
        const total = p.creacion + p.anio1 - desc;
        return `<article class="plan"><span class="etiqueta">${esc(p.para)}</span><h2>${esc(p.nombre)}</h2><p>${esc(p.desc)}</p>
          <p class="plan__precio">${pesos(total)}<small>para arrancar · ${pesos(total * 1.16)} con IVA</small></p>
          <dl><dt>Creación</dt><dd>${pesos(p.creacion)}</dd><dt>Plan año 1</dt><dd>${pesos(p.anio1 - desc)}</dd><dt>Desde el año 2</dt><dd>${pesos(p.anio2 - desc)}/año</dd><dt>Correos</dt><dd>${esc(p.correos)}</dd><dt>Cada socio gana</dt><dd>${pesos(p.socio)}</dd></dl></article>`;
      }).join("");
    };
    $("#alias").addEventListener("change", pintar);
    pintar();
  }

  /* ---------------------------------------------------------------
     Exportar / importar
     --------------------------------------------------------------- */
  function descargar(nombre, contenido, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function exportarCSV() {
    const cols = ["puntuacion", "nombre", "sector", "zona", "estado_mx", "municipio", "colonia", "direccion", "telefono", "correo", "personas", "flujo", "estado", "quien_decide", "rellamar", "cita", "resenas_maps", "notas"];
    const fila = (l) => {
      const s = stLeer(l.i);
      const m = infoMaps(l) || {};
      return [puntaje(l), l.n, SECTORES[l.s].carta, l.m, l.es, l.mu, l.co, l.d, l.t, l.x, l.e, l.fl, ESTADO_TXT[s.estado], s.decide, s.rellamar, s.cita, m.rc ?? "", (s.notas || []).map((n) => n.txt).join(" | ")];
    };
    const csv = [cols, ...filtrados.map(fila)].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    descargar(`prospectos-${hoyISO()}.csv`, "﻿" + csv, "text/csv");
    aviso(`Exportados ${num(filtrados.length)} negocios`);
  }

  // Respaldo en archivo: para pasarle el avance al socio o a otro equipo.
  function exportarProgreso() {
    guardar();
    descargar(`progreso-la-lista-${hoyISO()}.json`, JSON.stringify(S), "application/json");
    aviso("Respaldo descargado. Mándale el archivo a tu socio para que lo cargue.");
  }

  function importarProgreso(archivo) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const otro = JSON.parse(r.result);
        if (!otro || typeof otro !== "object" || typeof otro.leads !== "object") throw new Error("no es un progreso");
        mezclar(otro, true);
        guardar(false);
        if (window.Sincronia) Sincronia.subirTodo();
        aplicarFiltros();
        pintarMarcador();
        aviso("Progreso cargado y combinado");
      } catch (e) {
        aviso("Ese archivo no es un progreso de La Lista");
      }
    };
    r.readAsText(archivo);
  }

  /* ---------------------------------------------------------------
     Eventos
     --------------------------------------------------------------- */
  function enlazarLista() {
    $("#loteria").addEventListener("click", (e) => {
      const c = e.target.closest(".carta");
      if (!c) return;
      F.sector = c.dataset.sector;
      $$(".carta").forEach((x) => x.setAttribute("aria-pressed", x.dataset.sector === F.sector));
      aplicarFiltros();
    });

    let t;
    $("#f-entidad").addEventListener("change", (e) => elegirEntidad(e.target.value));
    $$("[data-atajo]").forEach((b) => b.addEventListener("click", () => elegirEntidad(F.entidad === b.dataset.atajo ? "" : b.dataset.atajo)));
    // Todos los demás controles llevan data-f="clave de F": un solo manejador para todos.
    const leerControl = (el) => {
      const k = el.dataset.f;
      F[k] = el.type === "checkbox" ? el.checked : typeof F_BASE[k] === "number" ? +el.value : el.value;
      if (k === "min") $("#f-min-v").textContent = F.min;
    };
    $("#filtros").addEventListener("submit", (e) => e.preventDefault());
    $("#filtros").addEventListener("input", (e) => {
      const el = e.target.closest("[data-f]");
      if (!el || el.tagName === "SELECT" || el.type === "checkbox") return;
      leerControl(el);
      clearTimeout(t); t = setTimeout(aplicarFiltros, 160); // escribir: espera a que termines
    });
    $("#filtros").addEventListener("change", (e) => {
      const el = e.target.closest("[data-f]");
      if (!el) return;
      leerControl(el);
      clearTimeout(t); aplicarFiltros();
    });
    $("#activos").addEventListener("click", (e) => { const b = e.target.closest("[data-quitar]"); if (b) quitarFiltro(b.dataset.quitar); });
    $("#btn-telefonos").addEventListener("click", copiarTelefonos);
    // «/» lleva al buscador (si no estás escribiendo en otro campo)
    document.addEventListener("keydown", (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable]") || $("#ficha").open) return;
      e.preventDefault();
      $("#f-q").focus();
    });

    // Abrir ficha (clic o Enter en el boleto, sin robar los enlaces)
    $("#lista").addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const b = e.target.closest(".boleto");
      if (b) abrirFicha(b.dataset.id);
    });
    $("#lista").addEventListener("keydown", (e) => {
      const b = e.target.closest(".boleto");
      if (b && e.key === "Enter" && e.target === b) abrirFicha(b.dataset.id);
    });

    // Scroll infinito
    new IntersectionObserver((ents) => { if (ents[0].isIntersecting && pintados < filtrados.length) pintarMas(); }, { rootMargin: "600px" }).observe($("#centinela"));

    $("#btn-csv").addEventListener("click", exportarCSV);
    $("#btn-exportar").addEventListener("click", exportarProgreso);
    $("#in-importar").addEventListener("change", (e) => e.target.files[0] && importarProgreso(e.target.files[0]));
  }

  // La ficha es la misma en la lista y en la agenda.
  function enlazarFicha() {
    // Al tocar «Llamar» se abre la ficha para anotar el resultado
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-llamar]");
      if (a && !$("#ficha").open) setTimeout(() => abrirFicha(a.dataset.llamar), 400);
    });

    const ficha = $("#ficha");
    ficha.addEventListener("click", (e) => {
      if (e.target === ficha || e.target.closest("[data-cerrar]")) return ficha.close();
      const tab = e.target.closest("[data-tab]");
      if (tab) { pestanaFicha = tab.dataset.tab; return pintarFicha(); }
      const paso = e.target.closest("[data-estado]");
      if (paso) return cambiarEstado(abierto, paso.dataset.estado);
      const cp = e.target.closest("[data-copiar]");
      if (cp) return copiar(cp.dataset.copiar);
      const acc = e.target.closest("[data-accion]");
      if (!acc) return;
      if (acc.dataset.accion === "nota") {
        if (!guardarNota()) return aviso("Escribe la nota primero");
        guardar(); pintarFicha(); aviso("Nota guardada");
      }
      if (acc.dataset.accion === "brief") copiar(briefTexto(abierto), "Brief copiado: pégalo en Claude");
      if (acc.dataset.accion === "demo-listo") { cambiarEstado(abierto, "demo"); aviso("Marcado como demo listo"); }
    });
    ficha.addEventListener("input", (e) => { if (e.target.dataset.campo) e.target.dataset.editado = "1"; });
    ficha.addEventListener("focusout", (e) => {
      if (fichaVieja && !(e.relatedTarget && ficha.contains(e.relatedTarget))) setTimeout(refrescarFicha, 0);
    });
    ficha.addEventListener("change", (e) => {
      const c = e.target.dataset.campo;
      if (!c) return;
      const s = st(abierto.i);
      s[c] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      marcar(s, c);
      guardar();
      if (["mrc", "mr", "mw", "cita", "rellamar"].includes(c)) { pintarFicha(); pintarMarcador(); }
      refrescarBoleto(abierto);
      aviso("Guardado");
    });
    // La nota a medias se guarda sola como borrador mientras escribes.
    let tBorrador;
    ficha.addEventListener("input", (e) => {
      if (e.target.id !== "nota-nueva") return;
      clearTimeout(tBorrador);
      tBorrador = setTimeout(() => { if (guardarBorrador()) guardar(); }, 600);
    });
    ficha.addEventListener("close", () => {
      if (guardarBorrador()) guardar();
      if (VISTA === "agenda") pintarAgenda();
    });
  }

  function enlazarAgenda() {
    $("#vista-agenda").addEventListener("click", (e) => { const b = e.target.closest(".evento"); if (b) abrirFicha(b.dataset.id); });
  }

  // Guion: ajustes y objeciones
  function enlazarGuion() {
    $("#guion").addEventListener("change", (e) => {
      const k = e.target.dataset.ajuste;
      if (!k) return;
      S.ajustes[k] = e.target.value.trim();
      S.tsGuion = Date.now();
      guardar(); pintarGuion(); aviso("Guardado");
    });
    $("#guion").addEventListener("click", (e) => {
      if (e.target.closest('[data-accion="objecion"]')) {
        const o = $("#obj-o").value.trim(), r = $("#obj-r").value.trim();
        if (!o || !r) return aviso("Escribe la objeción y tu respuesta");
        const ahora = Date.now(), ya = S.objeciones.find((x) => x.o === o);
        if (ya) Object.assign(ya, { r, ts: ahora }); else S.objeciones.push({ o, r, ts: ahora });
        delete S.objBorradas[o]; S.tsGuion = ahora;
        guardar(); pintarGuion(); aviso("Objeción agregada");
      }
      const b = e.target.closest("[data-borrar-obj]");
      if (b) {
        const [x] = S.objeciones.splice(+b.dataset.borrarObj, 1);
        if (x) S.objBorradas[x.o] = Date.now();
        S.tsGuion = Date.now(); guardar(); pintarGuion();
      }
    });
  }

  /* ---------------------------------------------------------------
     Guardar progreso
     Cada cambio se guarda solo; el botón guarda además lo que estés
     escribiendo y pide al navegador que no borre el avance.
     --------------------------------------------------------------- */
  // Pasa el texto de «Nota nueva» a las notas del negocio abierto.
  function guardarNota() {
    const caja = $("#nota-nueva");
    const txt = caja ? caja.value.trim() : "";
    if (!txt || !abierto) return false;
    const s = st(abierto.i);
    s.notas.push({ t: new Date().toISOString(), txt });
    s.borrador = "";
    if (!s.tsc) s.tsc = horasDe(s); // los datos guardan su hora: la nota no los hace «nuevos»
    s.ts = Date.now();
    return true;
  }

  // La nota a medias se queda como borrador del negocio y vuelve a salir al abrir su ficha.
  function guardarBorrador() {
    const caja = $("#nota-nueva");
    if (!caja || !abierto || caja.value === (stLeer(abierto.i).borrador || "")) return false;
    st(abierto.i).borrador = caja.value;
    return true;
  }

  // Un campo se guarda al salir de él; si la página se esconde antes (por ejemplo, al irte a la
  // app de teléfono), esto pasa su valor al avance.
  function confirmarCampo() {
    const el = document.activeElement;
    if (!el || !el.dataset) return false;
    if (el.dataset.campo && abierto) {
      if (!el.dataset.editado) return false;
      const v = el.type === "checkbox" ? el.checked : el.value;
      const s = st(abierto.i);
      if ((s[el.dataset.campo] ?? (el.type === "checkbox" ? false : "")) === v) return false;
      s[el.dataset.campo] = v;
      marcar(s, el.dataset.campo);
      return true;
    }
    if (el.dataset.ajuste) {
      const v = el.value.trim();
      if ((S.ajustes[el.dataset.ajuste] || "") === v) return false;
      S.ajustes[el.dataset.ajuste] = v;
      S.tsGuion = Date.now();
      return true;
    }
    return false;
  }

  async function guardarProgreso() {
    confirmarCampo();
    const nota = guardarNota();
    guardar(false);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (nota) pintarFicha();
    if (!window.Sincronia) return aviso(nota ? "Nota y progreso guardados" : "Progreso guardado en este equipo");
    aviso(nota ? "Nota guardada, compartiendo…" : "Guardado, compartiendo…");
    const ok = await Sincronia.ahora();
    pintarGuardado();
    if (ok) aviso(nota ? "Nota guardada y compartida con el equipo" : "Progreso guardado y compartido con el equipo");
    else aviso(Sincronia.estado() === "sin-sesion" ? "Guardado aquí. Vuelve a entrar con la clave para compartirlo" : "Guardado aquí. Se compartirá en cuanto haya conexión");
  }

  // «Guardado hoy a las 11:24» junto al botón.
  function pintarGuardado() {
    if (!S.guardado) return;
    const d = new Date(S.guardado);
    const hora = d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
    const txt = fechaLocal(d) === hoyISO() ? `Guardado hoy a las ${hora}` : `Guardado el ${d.toLocaleDateString("es-MX", { day: "numeric", month: "short" })} a las ${hora}`;
    const nube = window.Sincronia ? Sincronia.estado() : "";
    $$("[data-guardado]").forEach((el) => {
      el.textContent = txt + (NUBE[nube] || "");
      if (nube !== "sin-sesion") return;
      // La sesión terminó: un enlace para volver a entrar y regresar a esta misma página.
      const a = document.createElement("a");
      a.href = "entrar.html?volver=" + encodeURIComponent("/" + location.pathname.split("/").pop() + location.search);
      a.textContent = "Entrar de nuevo";
      el.append(" ", a);
    });
  }
  const NUBE = {
    listo: " · compartido con el equipo",
    subiendo: " · compartiendo…",
    "sin-conexion": " · sin conexión, se compartirá al volver",
    "sin-sesion": " · tu sesión terminó y no se está compartiendo.",
  };

  // La ficha abierta enseña lo que llegó del equipo. Si estás escribiendo en ella, espera a que salgas
  // del campo para no moverte el cursor; la nota a medias se guarda como borrador y vuelve a salir.
  let fichaVieja = false;
  function refrescarFicha() {
    const el = document.activeElement;
    if (el && $("#ficha").contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { fichaVieja = true; return; }
    fichaVieja = false;
    guardarBorrador();
    pintarFicha();
  }

  // Llegó avance de otra pestaña o de la copia en IndexedDB: se pinta de nuevo lo que cambió.
  function repintar(c) {
    if (!c.ids.length && !c.log && !c.guion) return;
    pintarMarcador();
    pintarGuardado();
    if (VISTA === "inicio") pintarInicio();
    if (VISTA === "guion" && c.guion) pintarGuion();
    if (!LEADS.length) return;
    if (abierto && $("#ficha").open && c.ids.includes(abierto.i)) refrescarFicha();
    if (VISTA === "agenda" && !$("#ficha").open) pintarAgenda();
    if (VISTA === "lista") {
      if (c.ids.length > 50) return aplicarFiltros();
      c.ids.forEach((id) => { const l = LEADS.find((x) => x.i === id); if (l) refrescarBoleto(l); });
    }
  }

  // Autoguardado: lo que estés escribiendo (un campo o la nota a medias) se guarda solo, sin esperar al botón.
  // La nota a medias queda como borrador del negocio; se vuelve nota al tocar «Guardar progreso».
  const CADA_AUTOGUARDADO = 20000;
  function autoguardar() {
    if (confirmarCampo() | guardarBorrador()) guardar();
  }

  // Antes de cerrar o salir: se guarda todo y se manda al equipo. El navegador pregunta si quedó una nota
  // escrita sin guardar, o cambios que no se pudieron compartir (sin conexión o sin sesión).
  function antesDeSalir(e) {
    autoguardar();
    const notaSinGuardar = Boolean(abierto && $("#ficha") && $("#ficha").open && ($("#nota-nueva")?.value || "").trim());
    let sinCompartir = false;
    if (window.Sincronia && Sincronia.porSubir()) {
      sinCompartir = Sincronia.estado() === "sin-conexion" || Sincronia.estado() === "sin-sesion";
      Sincronia.ahora(); // sale con keepalive: termina aunque la página se cierre
    }
    if (notaSinGuardar || sinCompartir) {
      e.preventDefault();
      e.returnValue = ""; // navegadores anteriores
    }
  }

  function enlazarGuardado() {
    document.addEventListener("click", (e) => { if (e.target.closest("[data-guardar]")) guardarProgreso(); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") autoguardar();
    });
    setInterval(autoguardar, CADA_AUTOGUARDADO);
    addEventListener("beforeunload", antesDeSalir);
    // Otra pestaña guardó: esta se pone al día para no enseñar ni volver a guardar un avance viejo.
    // Si otra página del dominio borró el localStorage, esta lo vuelve a escribir.
    addEventListener("storage", (e) => {
      if (e.storageArea !== localStorage) return;
      if (e.key === null || (e.key === CLAVE && !e.newValue)) return guardar();
      if (e.key !== CLAVE) return;
      try { repintar(mezclar(JSON.parse(e.newValue))); } catch (er) { /* valor que no es de La Lista */ }
    });
    // Al volver con «Atrás», el navegador puede enseñar la página tal como la dejaste: se pone al día.
    addEventListener("pageshow", (e) => { if (e.persisted) repintar(mezclar(leerGuardado())); });
    // Si el localStorage se borró, el avance vuelve de la copia en IndexedDB.
    leerRespaldo().then((r) => {
      const c = mezclar(r);
      if (c.ids.length || c.log || c.guion) { guardar(); repintar(c); }
      else if (!r) respaldar(JSON.stringify(S));
    });
    pintarGuardado();
  }

  /* ---------------------------------------------------------------
     Equipo: avance compartido y mudanza desde la dirección anterior
     --------------------------------------------------------------- */
  // Llegó avance del equipo (la base compartida): se junta y se pinta, sin volver a subirlo.
  function aplicarNube(otro) {
    const c = mezclar(otro);
    if (c.ids.length || c.log || c.guion) { guardar(false); repintar(c); }
  }

  function iniciarEquipo() {
    if (!window.Sincronia || /\.github\.io$/.test(location.hostname)) return;
    let avisado = false;
    Sincronia.iniciar({
      estado: () => S,
      aplicar: aplicarNube,
      alCambiar: (e) => {
        pintarGuardado();
        if (e === "sin-sesion" && !avisado) { avisado = true; aviso("Tu sesión terminó: recarga la página y escribe la clave para compartir el avance"); }
      },
    });
    ofrecerMudanza();
    enlazarMudanza();
  }

  // La Lista vivía en josepht2244.github.io y ese avance se quedó en cada navegador. Con un clic se abre la
  // dirección anterior en una ventanita que lo devuelve por postMessage; aquí se junta y se sube al equipo.
  // Allá no se borra nada.
  // En la prueba local, la «dirección anterior» es la copia servida en el puerto 8767.
  const LOCAL = location.hostname === "localhost";
  const ANTERIOR = LOCAL ? "http://localhost:8767" : "https://josepht2244.github.io";
  const CLAVE_MUDANZA = "lista.mudanza";
  // Botón fijo junto a los respaldos: por si alguien cerró el aviso sin traer su avance.
  function enlazarMudanza() {
    const b = $("#btn-mudanza");
    if (!b) return;
    if (/\.github\.io$/.test(location.hostname)) return b.remove();
    b.addEventListener("click", () => traerMudanza(b, () => {
      try { localStorage.setItem(CLAVE_MUDANZA, new Date().toISOString()); } catch (e) { /* sin almacenamiento */ }
      const caja = $(".mudanza");
      if (caja) caja.remove();
    }));
  }

  function ofrecerMudanza() {
    if (!["inicio", "lista", "agenda"].includes(VISTA)) return;
    try { if (localStorage.getItem(CLAVE_MUDANZA)) return; } catch (e) { return; }
    const caja = document.createElement("aside");
    caja.className = "mudanza";
    caja.setAttribute("aria-label", "Avance de la dirección anterior");
    caja.innerHTML = `<p><b>¿Anotaste avance en la dirección anterior de La Lista?</b> Tráelo aquí para compartirlo con el equipo. Hazlo en el mismo navegador donde lo anotaste.</p>
      <div class="mudanza__acciones"><button class="boton boton--rosa" type="button" data-mudanza="traer">Traer mi avance</button><button class="boton boton--suave" type="button" data-mudanza="no">No tenía avance</button></div>`;
    const cerrar = () => { try { localStorage.setItem(CLAVE_MUDANZA, new Date().toISOString()); } catch (e) { /* se vuelve a ofrecer */ } caja.remove(); };
    caja.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mudanza]");
      if (!b) return;
      if (b.dataset.mudanza === "no") return cerrar();
      traerMudanza(b, cerrar);
    });
    document.body.append(caja);
  }

  function traerMudanza(boton, cerrar) {
    const ventana = window.open(`${ANTERIOR}${LOCAL ? "" : "/trejo-dev-prospeccion"}/mudanza.html`, "la-lista-mudanza", "popup,width=460,height=360");
    if (!ventana) return aviso("Tu navegador bloqueó la ventana: permite ventanas emergentes para este sitio");
    boton.disabled = true;
    const plazo = setTimeout(() => terminar(null), 20000);
    function terminar(avances) {
      clearTimeout(plazo);
      removeEventListener("message", oir);
      boton.disabled = false;
      if (!avances) return aviso("No llegó el avance de la dirección anterior. Inténtalo otra vez");
      const antes = Object.keys(S.leads).length;
      let leidos = 0;
      avances.forEach((txt) => {
        try {
          const otro = JSON.parse(txt);
          if (!otro || typeof otro !== "object" || typeof otro.leads !== "object") return;
          mezclar(otro, true);
          // Es la misma persona en el mismo navegador: sus datos propios vienen con ella si aquí están vacíos.
          Object.entries(otro.ajustes || {}).forEach(([k, v]) => { if (v && !S.ajustes[k]) S.ajustes[k] = v; });
          leidos++;
        } catch (e) { /* copia ilegible: se usa la otra */ }
      });
      if (!leidos) { cerrar(); return aviso("La dirección anterior no tenía avance en este navegador"); }
      S.tsGuion = Date.now();
      guardar(false);
      Sincronia.subirTodo();
      repintar({ ids: Object.keys(S.leads), log: true, guion: true });
      cerrar();
      const nuevos = Object.keys(S.leads).length - antes;
      aviso(nuevos > 0 ? `Listo: ${nuevos === 1 ? "llegó 1 negocio" : `llegaron ${num(nuevos)} negocios`} con avance y se están compartiendo` : "Listo: tu avance ya estaba aquí y se está compartiendo");
    }
    function oir(e) {
      if (e.origin !== ANTERIOR || e.source !== ventana || !e.data || e.data.tipo !== "la-lista-mudanza") return;
      terminar(Array.isArray(e.data.avances) ? e.data.avances.filter((x) => typeof x === "string") : []);
    }
    addEventListener("message", oir);
  }

  /* ---------------------------------------------------------------
     Arranque
     --------------------------------------------------------------- */
  // Portada: cifras de data/resumen.js y lo que llevas guardado en este equipo (sin cargar la lista).
  function pintarInicio() {
    const r = window.RESUMEN || {};
    $$("[data-dato]").forEach((el) => { if (r[el.dataset.dato] != null) el.textContent = num(r[el.dataset.dato]); });
    const [libre] = horariosLibres();
    if (libre) $("#hueco").textContent = `Siguiente horario libre: ${horarioTexto(libre)}.`;
    const demos = Object.values(S.leads).filter((s) => s.estado === "demo").length;
    $("#demos").textContent = cuantos(demos, "demo listo", "demos listos");
    const web = PLANES.find((p) => p.id === "web");
    if (web) $("#precio-web").textContent = `${pesos(web.creacion)} de creación y ${pesos(web.anio1)} por el primer año`;
  }

  function iniciarLista() {
    const entidades = [...new Set(LEADS.map((l) => l.es))].sort(ordenEntidades);
    $("#f-entidad").insertAdjacentHTML("beforeend", entidades.map((c) => `<option>${esc(c)}</option>`).join(""));
    cargarFiltros();
    // En el celular el panorama empieza plegado: la socia llega directo a las fichas.
    if (matchMedia("(max-width: 640px)").matches) $("#panorama-caja").open = false;
    pintarLoteria();
    sincronizarControles();
    enlazarLista();
    enlazarFicha();
    aplicarFiltros();
  }

  function iniciar() {
    pintarMarcador();
    enlazarGuardado();
    iniciarEquipo();
    if (VISTA === "inicio") return pintarInicio();
    if (VISTA === "guion") { pintarGuion(); return enlazarGuion(); }
    if (VISTA === "planes") return pintarPlanes();
    if (VISTA !== "lista" && VISTA !== "agenda") return;

    const pie = $("#pie-fuente");
    if (pie && META.generado) pie.textContent = `Fuente: ${META.fuente || "INEGI, DENUE"}. Generado el ${META.generado}. Reseñas y web: Google Maps cuando está disponible, o capturadas a mano.`;
    if (!LEADS.length) {
      $(VISTA === "lista" ? "#lista" : "#semana").innerHTML = '<div class="vacio"><b>No se pudieron cargar los negocios</b>Revisa tu conexión y vuelve a abrir la página.</div>';
      return;
    }
    if (VISTA === "lista") return iniciarLista();
    pintarAgenda();
    enlazarAgenda();
    enlazarFicha();
  }

  iniciar();
})();
/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
