import linkedinPosts from './linkedin-posts.json';

const PERFIL = 'https://www.linkedin.com/in/camiloayalam/';

export interface BlogPost {
  id: string;
  title: string;
  date: Date;
  excerpt: string;
  tags: string[];
  reactions: number;
  featured: boolean;
  /** Enlace a la publicación real en LinkedIn. Sin él, se cae al perfil. */
  url: string;
  content?: string;
}

/**
 * Publicaciones sincronizadas desde el motor social.
 * Las escribe scripts/sync-sitio.mjs cuando una pieza ya salió en LinkedIn:
 * no se editan a mano.
 */
const desdeLinkedIn: BlogPost[] = (linkedinPosts as any[]).map((p) => ({
  ...p,
  date: new Date(p.date),
  url: p.url ?? PERFIL,
}));

const postsEstaticos = [
  {
    id: 'diseño-generativo-ia',
    title: 'Diseño generativo: no es futurismo, es conversación',
    date: new Date('2025-03-08'),
    excerpt: 'El diseño generativo no es solo una herramienta: es una conversación entre el diseñador y el pensamiento computacional. La IA no reemplaza la creatividad, la amplifica.',
    content: `El **diseño generativo** no es solo una herramienta: es una conversación entre el diseñador y el pensamiento computacional. Después de ECADE2022 en Oporto, sigo convencido: la IA no reemplaza la creatividad, la **amplifica**.

La diferencia entre usar ChatGPT para generar un diseño y usar diseño generativo es la intención. Uno es atajar, el otro es arquitectura.

Cuando trabajas con sistemas generativos, defines las reglas, los parámetros, los límites. Y dentro de ese sistema diseñado, la máquina produce variaciones que tú no hubierais pensado en 6 horas de ideación. El resultado no es "el que la máquina eligió", es el que **tú elegiste de las opciones que existían dentro de tu sistema**.

Eso es diseño. Eso sigue siendo diseño.

En mis proyectos con MODULARIO y con marcas internacionales, la IA generativa me permitió:
- Producir 40 variaciones de un elemento en 10 minutos
- Explorar espacios de soluciones que mi intuición no cubría
- Entregar opciones reales a clientes, no *el* diseño

¿Cómo estás integrando la IA en tu proceso creativo?`,
    tags: ['IA', 'Diseño Generativo', 'Educación'],
    reactions: 847,
    featured: true
  },
  {
    id: 'marketing-educativo',
    title: '5 años en marketing educativo: construir proyectos de vida',
    date: new Date('2025-03-01'),
    excerpt: 'Marketing educativo no vende programas, construye proyectos de vida. La diferencia importa, y se nota en cada métrica.',
    content: `5 años liderando comunicaciones en universidades me enseñaron algo clave: el **marketing educativo** no vende programas, construye **proyectos de vida**.

La diferencia importa, y se nota en cada métrica, en cada matrícula, en cada historia de transformación.

Cuando trabajé en Uniandes y ahora en El Bosque, aprendí que:

**Las instituciones educativas no compiten en precio.** Compiten en propósito. En la claridad de quiénes son, a quién sirven, y cuál es el futuro que ofrecen.

Un candidato que elige dónde estudiar no elige "4 años de clase". Elige "dónde voy a aprender a pensar diferente", "dónde hay profesores que entienden el mundo real", "dónde me voy a rodear de gente que piensa como yo".

El marketing educativo es traducir eso a comunicación.

**Lo que aprendí en números:**
- +20% en inscripciones (Uniandes 2021-2023)
- +40% en tráfico web
- +75% en engagement en redes sociales
- Estrategia centrada en historias, no en features

Algunos principios que funcionan:
1. **Habla con narrativa.** No digas "10 diplomados disponibles". Di "especialízate en lo que importa".
2. **Muestra casos reales.** Egresados trabajando en startups, instituciones, innovando. Eso es marketing educativo.
3. **Comunidad primero.** El mejor marketing de una universidad es lo que sus estudiantes dicen en LinkedIn.

¿Tu institución entiende su propósito, o solo vende programas?`,
    tags: ['Marketing Educativo', 'Estrategia'],
    reactions: 1200,
    featured: true
  },
  {
    id: 'modulario-diseño-participativo',
    title: 'MODULARIO: El mejor diseño viene del campo, no del escritorio',
    date: new Date('2025-02-22'),
    excerpt: 'Trabajar con vendedores de la economía informal de Bogotá transformó completamente el brief. El usuario no es un dato: es una persona con una historia.',
    content: `**MODULARIO**: el mejor diseño viene del campo, no del escritorio.

Trabajar con vendedores de la economía informal de Bogotá transformó por completo el brief. El usuario no es un dato: es una persona con una historia.

Este proyecto me enseñó qué significa **diseño participativo en acción**.

Cuando empezamos, teníamos un problema bien definido: los vendedores ambulantes de Bogotá necesitaban un sistema modular para llevar su mercancía. Fácil, ¿no? Diseñamos un módulo ergonómico, bonito, funcional.

Los vendedores lo miraron y dijeron: "Está bien, pero..."

Y ahí empezó el verdadero diseño. Porque resultó que:

- La ergonomía que diseñamos no contemplaba que muchos vendedores tienen problemas de espalda crónica (llevan años en la calle).
- El módulo bonito tenía bolsillos que se rompían rápido por el uso real (no por mal diseño, sino porque el uso real es mucho más brutal que lo que imaginamos).
- Los colores que elegimos no permitían diferenciación entre vendedores, y resulta que la identidad visual SÍ importa en la economía informal.

**El diseño participativo no es una caja de consulta.** Es estar dispuesto a que el usuario te corrija una y otra vez. Y eso duele, porque a veces significa botar semanas de trabajo. Pero eso es lo que hace diferencia.

Lo que salió fue completamente diferente a lo que diseñé en el escritorio. Y fue mucho mejor.

¿Cuándo fue la última vez que dejaste que tu usuario te contradijera por completo?`,
    tags: ['Diseño Participativo', 'Impacto Social'],
    reactions: 2300,
    featured: true
  },
  {
    id: 'datos-sin-estrategia',
    title: 'Datos sin estrategia = números bonitos que no llevan a nada',
    date: new Date('2025-02-15'),
    excerpt: 'En comunicación digital, el "y" es inevitable. Ahora es saber interpretar bien lo que los datos te dicen.',
    content: `¿Datos sin estrategia? Solo números bonitos.
¿Estrategia sin datos? Apuestas al aire.

En comunicación digital el **"y"** es inevitable.

Ahora es saber interpretar bien lo que los datos te dicen.

Tengo un cliente que invirtió Q50k en campaña SEM. Los números decían "éxito": 50k impresiones, 2k clicks, 200 conversiones. Muy bien.

Excepto que... ninguna de esas 200 personas regresó. Ninguna compró dos veces. Ninguna recomendó. La campaña fue una puerta que se abrió y se cerró inmediatamente.

¿Dónde falló? No fue en los datos. Los datos eran correctos. Falló en la **lectura de los datos**.

Porque los datos nunca dicen el por qué. Solo dicen el qué.

**Lo que aprendí:**
- 50k impresiones a personas que no conocen tu marca = basura de tráfico
- 2k clicks a personas sin intención de compra = conversiones falsas
- 200 conversiones sin retorno = dinero que se evaporó

La lectura estratégica de los datos hubiera dicho: "Esta gráfica de abandono es roja. Algo en la experiencia post-click está fallando. No es el tráfico. Es lo que pasa después."

Por eso en mis proyectos de marketing digital empiezo siempre con una pregunta:

**¿Qué queremos que pase?** No es "más clicks". Es "clientes que regresa", "comunidad que crece", "recomendaciones que vienen sin pagar".

Y *luego* miramos qué datos necesitamos para llegar ahí.

¿Tu estrategia de datos tiene una pregunta clara al principio?`,
    tags: ['Datos', 'Estrategia Digital', 'Marketing'],
    reactions: 890,
    featured: false
  },
  {
    id: 'diseño-generativo-ecade',
    title: 'Después de ECADE2022 en Oporto: qué aprendí sobre IA y diseño',
    date: new Date('2025-02-08'),
    excerpt: 'Presentar en una conferencia internacional sobre diseño generativo fue transformador. Estos son los tres insights que más me marqué.',
    content: `Presentar en **ECADE2022** en Oporto fue transformador. Estos son los tres insights que más me marqué:

**1. El mundo del diseño ya está pensando en IA, pero la mayoría no sabe cómo usarla responsablemente**

Había gente desde Portugal, España, Brasil, Argentina. La pregunta que todos hacían era la misma: "¿Esto va a reemplazar los diseñadores?"

Mi respuesta es siempre la misma: No. Pero sí va a reemplazar a los diseñadores que no aprendan a trabajar con IA.

Los que prosperen serán los que entiendan que la IA es una herramienta de amplificación, no de reemplazo.

**2. El contexto latinoamericano en diseño es diferente**

En Portugal estaban hablando de IA generativa en lujo, en moda, en startups de alto costo.

Los que vinimos de Latinoamérica trajimos proyectos reales: diseño participativo con comunidades, sistemas modulares para economía informal, branding para instituciones con recursos limitados.

Y eso fue lo que más resonó en la sala.

**3. La educación es el punto de quiebre**

Si no enseñamos a los próximos diseñadores a usar estas herramientas críticamente, vamos a tener una generación de diseñadores que hace prompt engineering, no diseño.

Por eso en mis clases ahora dedico tiempo no solo a "cómo usar la IA", sino a "qué significa ético, qué significa responsable, cuándo esta herramienta mejora tu trabajo y cuándo lo empeora".

ECADE fue recordarme por qué la docencia importa. Porque el futuro del diseño se entrena en las aulas de hoy.

¿En tu carrera profesional, cuándo fue la última vez que aprendiste algo que te cambió la dirección?`,
    tags: ['IA', 'Diseño', 'Educación', 'Conferencias'],
    reactions: 1450,
    featured: false
  }
];

/**
 * Lo publicado en LinkedIn va primero; los posts estáticos quedan como archivo.
 * Si un id coincide, gana el de LinkedIn: trae la URL real de la publicación.
 */
const idsDeLinkedIn = new Set(desdeLinkedIn.map((p) => p.id));

export const blogPosts: BlogPost[] = [
  ...desdeLinkedIn,
  ...postsEstaticos
    .filter((p) => !idsDeLinkedIn.has(p.id))
    .map((p) => ({ ...p, featured: p.featured ?? false, url: PERFIL })),
];

export function getFeaturedPosts() {
  return blogPosts.filter(post => post.featured).sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function getAllPosts() {
  return [...blogPosts].sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function getPostById(id: string) {
  return blogPosts.find(post => post.id === id);
}
