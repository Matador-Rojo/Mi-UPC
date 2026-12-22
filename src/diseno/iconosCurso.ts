// Qué ícono lleva cada curso, por su nombre: así sirve para las mallas antiguas y las nuevas, que cambian los códigos.
// Probado con los nombres de 58 mallas de pregrado que publica la UPC (2026).
import { llave } from '../upc/ciclo.ts';
import { type NombreIcono } from './glifos.ts';

/** Gana la primera que coincide, así que lo específico va antes. Los nombres llegan sin tildes y en minúsculas. */
const REGLAS: [NombreIcono, RegExp][] = [
	[
		'translate',
		/\bingles|english|translat|traduc|interpretacion (consec|simul|profes|inver|direc|bilat)|introduccion a la interpretacion|doblaje|subtitul|posedicion|estilistica contr/,
	],
	['chats-circle', /\bchino|\bfrances|portugues|quechua|idioma/],
	[
		'mask-happy',
		/teatr|actoral|de actores$|actuac|\bescenic|dramat|dramac|personaje|clown|impro|ensayo y repres/,
	],
	[
		'head-circuit',
		/inteligencia artificial|machine learning|deep learning|aprendizaje (automatico|profundo)|redes neuron/,
	],
	['robot', /robot|mecatron/],
	['chart-bar', /estadist|statist|probabil|politometr/],
	['brackets-curly', /compilador|lenguajes? de programacion|automatas/],
	[
		'chart-scatter',
		/data (science|analytics)|ciencia de (los )?datos|big data|analytics|mineria de datos|business intell|inteligencia de negoc/,
	],
	['database', /bases? de datos|databases?/],
	[
		'shield-check',
		/ciberseg|seguridad (informat|de (la )?inform|de sistem|de integ|en red|computac)|criptogr|hacking/,
	],
	[
		'cpu',
		/arquitectura de comput|microcontrol|microproces|embebid|sistemas? digitales|hardware|high performance/,
	],
	[
		'network',
		/\bredes (y|de com|de dat|inal|neu)|^redes|telecom|comunicaciones de datos|ingenieria de comunicaciones/,
	],
	['broadcast', /\biot\b|sensores|objetos intelig|transductor/],
	['cloud', /cloud|nube|sistemas distribuid/],
	['device-mobile', /movil|mobile|\bapps?\b/],
	['browser', /\bweb\b|front ?end|back ?end/],
	['dice-five', /teoria de (los )?juegos|probabilidades y juegos/],
	['game-controller', /videojueg|\bjuegos?\b|gamific|e sports/],
	[
		'scan',
		/procesamiento de imag|vision (por|artif|comput)|imagenolog|radiolog|diagnostico por imag/,
	],
	['cube', /\b3d\b|modelado digital|computacion grafica|digital fabrication|fabricacion/],
	['cursor-click', /experiencia de usuario|\bux\b|interaccion hum|usabilidad|interfaces/],
	['tree-structure', /estructuras? de datos|complejidad algor/],
	['stack', /arquitecturas? de (aplic|soft)|arquitectura empres/],
	['plugs-connected', /integracion de aplic|sistemas integrad/],
	['list-checks', /requisitos|requerimientos/],
	['map-trifold', /geografia(?! tur)|geografic|ecogeograf/],
	[
		'person-simple-run',
		/(actividad|preparacion|educacion) fisica|\bafd\b|acondicionam|natacion|motor\b|motric|psicomotor|locomotor/,
	],
	[
		'heartbeat',
		/ejercicio(?! prof)|fisiolog|cardio|signos vit|circulator|hematop|dispositivos med/,
	],
	[
		'atom',
		/\bfisica|^estatica|^dinamica|electromagnet|mecanica (racional|cuant|vector|para ing)|fenomenos fisic/,
	],
	['code', /programacion(?! del)|algorit|software|desarrollo de (aplic|sist)|computational/],
	['terminal-window', /sistemas operativ|computac|informatic/],
	[
		'desktop',
		/(sistemas|soportes tecnol|tecnologias?|gerencia) de (la )?informac|tecnologias? de ti\b/,
	],
	['circuitry', /circuit|electronic|semiconduct/],
	['lightning', /electric|energia|potencia|electrotec/],
	['wave-sine', /senales|\bondas|vibracion|acustic/],
	['sliders', /(ingenieria|sistemas|teoria) de control|automatizac|instrumentacion/],
	[
		'hard-hat',
		/seguridad (industrial|y salud|minera|ocupac)|ocupacional|prevencion de riesgos lab/,
	],
	['pi', /algebra|geometria anal|trigonom|matematica bas|matematica anal/],
	['sigma', /metodos cuantit|cuantitativ|econometr|optimizacion|investigacion de operac/],
	['function', /calculo|ecuacion|analisis (numer|matem)|matematic|metodos numer/],
	['puzzle-piece', /\blogica|pensamiento(?! eco)|critic|razonamiento cuant/],
	['paw-print', /veterin|animal|fauna|zootec|canin|felin|semiotec/],
	['bird', /\baves\b|avicol/],
	['horse', /equin|rumiant|bovin|porcin|pecuar/],
	['drop', /fluidos|hidraul|hidrolog|\baguas?\b|saneamiento|irrigac|cuencas/],
	['fire', /termodin|transferencia de calor|combust/],
	[
		'dna',
		/genetic|biologia (molec|sint)|biotec|genom|\bomicas|fenotip|biomolec|moleculares|proteina/,
	],
	['flask', /quimic|biofuncional/],
	['virus', /inmun|infecc|agresion y def|virolog|epidemiolog|enfermedades/],
	[
		'microscope',
		/biolog|celul|histolog|tejid|microbio|parasit|embriol|biociencias|estructura y funcion$/,
	],
	['wheelchair', /terapia(?! nut)|rehabilit|kinesi|fisioter|ortesis/],
	['bone', /anatom|traumat|\bosteo|biomecan|musculo|morfolog/],
	['tooth', /odontol|dental|\bdent|oclus|endodon|periodon|ortodon|cariolog|bucal|estomatog/],
	['wind', /respirator|calidad del aire|neumolog/],
	['pill', /farmac|medicament|toxicol|terapeutica/],
	['baby', /pediatr|\bnin(o|os|ez)\b|matern|neonat|obstet|infan|temprana|gineco/],
	['syringe', /cuidado|enfermer|emergenc|urgenc|primeros aux/],
	['scissors', /cirugia|quirurg/],
	[
		'brain',
		/psic|neuro|cognit|\bmental|psiquiat|emocion|personalidad|conducta|conductual|cerebro|nervioso|comportamiento(?! (org|del cons|y dis))/,
	],
	[
		'stethoscope',
		/clinic|medic(in|o|a)|semiolog|internado|externado|patolog|diagnostico|digestiv|endocrin|excretor|tegument|integracion de (los )?sist|disfuncion/,
	],
	['first-aid-kit', /salud|sanitari/],
	['wine', /\bvinos?|enolog|bebida|cocteler|sommel/],
	['bread', /panader|pasteler|reposter|chocolat/],
	['fork-knife', /culinar|gastronom|cocina|restaur|catering|\bmenu\b|insumos/],
	['carrot', /nutri|aliment|dietet|dietas|bromatol/],
	['bed', /hotel|hosped|alojam|housekeep/],
	['airplane-tilt', /turis|viaje|aviac|destinos/],
	['confetti', /evento|entreten/],
	[
		'mountains',
		/geolog|\bminer|\bminas?\b|minado|metalurg|yacimiento|topograf|voladura|geotec|\bsuelos?\b/,
	],
	['plant', /\bagro|cultivo|agric|botan|vegetal/],
	['recycle', /residuo|contaminac|economia circular|ciclo de vida|ecoeficien|efluente/],
	['leaf', /ambient|ecolog|sostenib|sustentab|climat|recursos natural|biodiv/],
	['bridge', /ingenieria civil|puentes/],
	['road-horizon', /\bvias\b|carretera|pavimento|transporte|transito|movilidad/],
	['hammer', /madera|carpint|artesan|herramientas y tec|materiales y herram/],
	['crane-tower', /construcc|\bobras?\b|edificac|albanil|encofrad|constru/],
	['wall', /concreto|\bacero|estructural|resistencia de mat|sism|cimentac/],
	['city', /urban|ciudad|territor|paisaj/],
	['thermometer', /confort/],
	['lamp', /iluminac|luminot/],
	['armchair', /interior|mobiliar|\bmueble|escenograf/],
	['blueprint', /arquitect|\bplanos|\bbim\b|instalaciones/],
	['t-shirt', /\bmoda\b|textil|vestua|indument|prenda|costura|patronaj|confeccion|joyer/],
	['gavel', /penal|procesal|litig|delito|forense|arbitraj|contencioso/],
	['receipt', /tribut|impuest/],
	[
		'scales',
		/derech|legal|legisl|juridic|constituc|\bley(es)?\b|contratos|contratac|notarial|responsabilidad civil|normativ|regulac|garantias/,
	],
	['guitar', /taller de instrumento|ensamble|guitarra|ejecut|taller de ejecuc|sight playing/],
	['piano-keys', /piano|armonia|contrapunt|solfeo|auditiv|teclado/],
	['microphone', /podcast|locuc|\bvoz|vocal|\bcanto|oratoria|vocer/],
	['headphones', /sonido|audio\b|grabac|mezcla|produccion music|homestudio/],
	[
		'music-notes',
		/music|orquest|cancion|composicion (i|ii|iii|iv)$|taller de composicion|a la composicion|arreglos/,
	],
	['sneaker-move', /danza|baile|coreog|ballet|corporal/],
	[
		'film-slate',
		/audiovisual|\bcine\b|television|guion|realizac|montaje|postprod|post prod|animacion|documental/,
	],
	['newspaper', /periodis|periodist|journalis|noticia|prensa|entrevista/],
	['camera', /foto/],
	['medal', /olimp|alto rendimiento|atlet/],
	['soccer-ball', /futbol|deport|voley|basquet/],
	['presentation-chart', /diseno de la informac|infograf|visual data|visualizac/],
	['compass-tool', /dibujo (mec|tec|de ing|asist)|\bcad\b|geometria descr/],
	['swatches', /\bcolor|coloriz|estilos|estilistic/],
	[
		'pen-nib',
		/branding|diseno graf|tipograf|identidad (graf|vis)|diagramac|editorial|caligraf|packaging|ilustrac/,
	],
	['pencil-ruler', /diseno industrial|ergonom|antropometr|prototip/],
	['paint-brush', /dibujo|pintura|bocet|expresion plast|acuarel|desnudo/],
	['image', /exposicion|curadur|museo/],
	[
		'monitor-play',
		/nuevos medios|medios (dig|inter)|multimedia|transmedia|multiplataf|diseno digital|plataformas digit|era digital/,
	],
	['palette', /\bartes?\b|artistic|estetic|visual/],
	['instagram-logo', /redes sociales|social media|community|marketing digital|digital marketing/],
	['tag', /precio|pricing/],
	[
		'chart-pie-slice',
		/investigacion de mercad|consumidor|customer|segmentac|metrics|medicion y rent/,
	],
	[
		'trend-up',
		/bolsa|\binversion|portafolios|mercado de cap|derivad|\brenta\b|bursat|valorac|valorizac/,
	],
	['megaphone', /publicid|publicit|advert|campan|\bmedios\b|\bmedia\b|activismo/],
	['storefront', /emprend|startup|modelos? de negoc|plan de neg/],
	['shopping-cart', /retail|e ?commerce|comercio elect|canales|trade|ventas|\bsales\b/],
	['target', /marketing|mercado|posicionam|\bmarcas?\b|comercial$/],
	['shipping-container', /aduan|importac|exportac|comercio (int|ext)/],
	['calculator', /contab|costo|costeo|auditor|estados financ|\bee ff|presupuest|\bniif/],
	['bank', /\bbanc|monetar|politica econ|sistema financ/],
	[
		'users-three',
		/recursos humanos|rrhh|\bhr\b|talento|capital humano|\bpersonal\b|personas|equipos?\b|organizac|employee|compensac|remunerac|gestion human/,
	],
	['coins', /finan|capitales|riesgo|tesorer|\bcfa\b|deuda/],
	['chart-line', /macroeconom/],
	['chart-pie', /microeconom/],
	['chart-line-up', /econom|crecimiento/],
	['truck', /logist|cadena de sum|supply|distribuc|almacen|inventar|abastec/],
	[
		'kanban',
		/gestion de proy|gerencia de proy|direccion de proy|\bagil|scrum|planificac|planeamiento y con|formulacion y eval/,
	],
	['seal-check', /\bcalidad|certific|metrolog|mejora cont/],
	['timer', /ingenieria de metodos|estudio del trabajo|productiv/],
	['factory', /manufact|industri|produccion|planta\b|operaciones|lean/],
	['gear-six', /maquina|mecanism|mantenim|mecanic|materiales|material$/],
	['flow-arrow', /procesos(?! (soc|edu))/],
	['graph', /simulac|modelam|modelac|dinamica de sist/],
	[
		'globe-hemisphere-west',
		/internac|global|geopolit|multinac|mundo|diplom|\basia|africa|europa|latinoamer/,
	],
	['handshake', /negociac|conflict|conciliac|mediac|relaciones|responsabilidad soc|coaching/],
	['crown', /lider|gerenc|direccion (de emp|gen)|directiv/],
	['strategy', /estrateg|competitiv|decision/],
	[
		'lightbulb',
		/innovac|innovador|design thinking|ideac|creativ|soluciones dig|tecnologias? (emerg|apl)|aplicaciones tecnol/,
	],
	['flag-banner', /\bperu|\bnacional|realidad/],
	['hourglass', /histor|arqueol|civilizac/],
	['castle-turret', /patrimonio/],
	[
		'hand-heart',
		/ciudadan|\betic|\bvalores|voluntar|inclus|diversidad|intercult|deontolog|intervencion|comunitari|cooperac/,
	],
	['megaphone-simple', /politic|elector|gobierno|\bestado\b|ideolog/],
	['columns', /\bpublic(o|a)s?\b/],
	['books', /literat|narrativ|narrac|poesi|poet|cuento|novela/],
	['article', /contenidos|storytelling|content/],
	['pencil-line', /redacc|escrit|escritura|writing|ortograf|gramat|^lengua \d/],
	[
		'chat-text',
		/comunicac|lenguaje|linguist|discurso|semiotic|argument|debate|retoric|expresion/,
	],
	['chalkboard-teacher', /educa|didact|pedagog|curricul|ensenan|docen|aprendizaje|tutor|escolar/],
	['scroll', /\btesis/],
	[
		'rocket-launch',
		/proyecto (final|de fin|profes)|para el proyecto prof|capstone|integracion prof/,
	],
	['binoculars', /metodolog|cualitat|conocimiento/],
	['magnifying-glass', /investig|seminario|research|invetig/],
	['kanban', /proyecto|project/],
	['shapes', /diseno|composicion|\bformas?\b|creador|objeto|representac|signos|proposito/],
	['planet', /filosof|antropolog|sociolog|cultur|socied|social|human|religio|teolog/],
	['warning', /crisis/],
	['briefcase', /administ|gestion|empresa|negocio|business|management|corporat/],
	[
		'student',
		/practica|pre ?profes|taller|integrador|portafolio|desempeno|electivo|empleab|carrera|desarrollo prof/,
	],
];

/** Un ícono por nivel, desde Inglés 0: letras, saludo, conversación, escuchar, leer, hablar… */
const INGLES: NombreIcono[] = [
	'text-aa',
	'hand-waving',
	'chat-circle-dots',
	'headphones',
	'book-open-text',
	'microphone-stage',
	'globe-stand',
	'crown-cross',
];
const ROMANOS = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

/** 2 para «Inglés 2» o «Inglés II»; null si el curso no es un nivel de inglés. */
export function nivelDeIngles(curso: string) {
	const n = /^ingles\b.*\b(\d|[iv]+)$/.exec(llave(curso))?.[1];
	if (!n) return null;
	const nivel = /\d/.test(n) ? Number(n) : ROMANOS.indexOf(n);
	return nivel < 0 ? null : nivel;
}

export function iconoDeCurso(curso: string): NombreIcono {
	const nivel = nivelDeIngles(curso);
	if (nivel !== null) return INGLES[nivel % INGLES.length];
	const nombre = llave(curso);
	return REGLAS.find(([, r]) => r.test(nombre))?.[0] ?? 'book-open-text';
}
