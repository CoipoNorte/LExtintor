import { FRIENDS, keepsakeId } from "./friends";
import type { FurnitureKind } from "../world/levelTypes";
import type { TokenId } from "./tokens";

/**
 * La cabaña del Centro: abandonada hasta que el bosque se fía de ti, después
 * una lista de materiales y, al repararla, una casa que se amuebla entera.
 */
export const HOME_KEY = "raton-bombero:home:v1";
/** Variantes de `lodge`: planta media, planta alta y subterráneo. */
export const HOME_MAIN = 3;
export const HOME_UPPER = 4;
export const HOME_CELLAR = 5;
/** Las demás propiedades, cada una en su barrio. */
export const HOME_FLAT = 6;
export const HOME_OFFICE = 7;
export const HOME_ROOM = 8;
export const HOME_STORE = 9;
export const HOME_LUX = 10;
export const HOME_LUX_UP = 11;
export type HomeFloor = typeof HOME_MAIN | typeof HOME_UPPER | typeof HOME_CELLAR | typeof HOME_FLAT | typeof HOME_OFFICE | typeof HOME_ROOM | typeof HOME_STORE | typeof HOME_LUX | typeof HOME_LUX_UP;
export const HOME_FLOORS: readonly HomeFloor[] = [HOME_MAIN, HOME_UPPER, HOME_CELLAR, HOME_FLAT, HOME_OFFICE, HOME_ROOM, HOME_STORE, HOME_LUX, HOME_LUX_UP];
/** Plantas con puerta a la calle: a las otras se llega por escalera. */
export const isEntry = (floor: number) => floor !== HOME_UPPER && floor !== HOME_CELLAR && floor !== HOME_LUX_UP;
export const FLOOR_NAMES: Record<HomeFloor, string> = { [HOME_MAIN]: "Tu cabaña", [HOME_UPPER]: "Segundo piso", [HOME_CELLAR]: "Subterráneo", [HOME_FLAT]: "Departamento 4B", [HOME_OFFICE]: "Tu oficina", [HOME_ROOM]: "Tu pieza", [HOME_STORE]: "Bodega 7", [HOME_LUX]: "Ático Miralagos", [HOME_LUX_UP]: "Terraza del ático" };
/** Puntos del Forestal, por focos y actividades, que hacen falta para que Anya confíe. */
export const REP_GOAL = 500;

export interface Part { id: string; token: TokenId; price: number; label: string; need: string; note: string }
export const PARTS: readonly Part[] = [
  { id: "vigas", token: "araucaria", price: 15, label: "Vigas de lenga", need: "vigas", note: "Secas dos inviernos. Aguantan nieve, viento y visitas." },
  { id: "tejas", token: "manzana", price: 15, label: "Tejuelas para el techo", need: "tejuelas", note: "De la poda del huerto. Aquí no se tira nada." },
  { id: "vidrios", token: "uva", price: 15, label: "Vidrios de ventana", need: "vidrios", note: "Fueron botellas. Con sol verás la casa un poco más alegre." },
  { id: "puerta", token: "zanahoria", price: 15, label: "Puerta con bisagras", need: "una puerta", note: "Era del granero. No chirría: saluda." },
  { id: "barniz", token: "caracol", price: 15, label: "Barniz de cera", need: "barniz", note: "Se pone despacito. Como todo lo bueno." },
  { id: "chimenea", token: "olla", price: 15, label: "Cañón de chimenea", need: "una chimenea", note: "Tira de maravilla. Límpialo cada otoño y no habrá sustos." },
  { id: "telas", token: "volantin", price: 15, label: "Telas para cortinas", need: "telas", note: "¡Sobraron de los volantines! Si hay viento, agarra la casa." },
  { id: "flores", token: "rosa", price: 15, label: "Jardineras con flores", need: "jardineras", note: "Riégalas y cuéntales cosas. Lo segundo es importante." },
  { id: "alarma", token: "mariquita", price: 15, label: "Detector de humo y extintor", need: "un detector de humo", note: "Lo primero de una casa. Antes que el sofá, incluso." },
];

export type Room = "cocina" | "baño" | "living" | "dormitorio" | "bodega" | "todo";
/** Todo se paga con monedas. `token`: solo lo enseña ese vecino, a quien tiene su emblema. */
export interface Decor { id: string; kind: FurnitureKind; label: string; token?: TokenId; seller?: string; price: number; w: number; d: number; h: number; variant?: number }
/** Los precios del oficio se escriben del 1 al 8; cada punto son cinco monedas. */
const CRAFT = 5;
const decor = (id: string, kind: FurnitureKind, label: string, token: TokenId, price: number, [w, d, h]: [number, number, number], variant = 0): Decor => ({ id, kind, label, token, price: price * CRAFT, w, d, h, variant });
const goods = (seller: string, id: string, kind: FurnitureKind, label: string, price: number, [w, d, h]: [number, number, number], variant = 0): Decor => ({ id, kind, label, seller, price, w, d, h, variant });
/** Todo lo que se puede comprar, por vecino. Lo interactivo funciona igual que en el resto del juego. */
export const DECOR: readonly Decor[] = [
  decor("chimenea", "fireplace", "Chimenea", "araucaria", 5, [2.1, 0.9, 1.85]), decor("litera", "bunk", "Litera", "araucaria", 4, [1.15, 2.3, 1.7]), decor("trofeos", "trophies", "Vitrina de trofeos", "araucaria", 3, [1.15, 0.45, 1.05]),
  decor("cocina", "counter", "Cocina de madera", "olla", 4, [2.2, 0.8, 0.9]), decor("nevera", "fridge", "Nevera", "olla", 3, [0.8, 0.8, 1.5]), decor("mesa", "table", "Mesa", "olla", 2, [1, 1, 0.5], 1),
  decor("barrica", "cask", "Barrica", "uva", 2, [0.95, 0.95, 1], 1), decor("pingpong", "pingpong", "Mesa de ping-pong", "uva", 6, [2.3, 1.25, 0.62]), decor("sillon", "chesterfield", "Sillón de cuero", "uva", 4, [1.7, 0.85, 0.85]),
  decor("planta", "plant", "Planta", "rosa", 2, [0.55, 0.55, 0.9], 2), decor("jardinera", "flowerbed", "Jardinera de interior", "rosa", 3, [1.6, 1.2, 0.7], 2), decor("te", "teaset", "Mesita de matcha", "rosa", 4, [1.1, 0.9, 0.6]),
  decor("estatua", "gold", "Figura dorada", "cobre", 6, [0.8, 0.75, 1.3], 2), decor("alfombra-cobre", "homerug", "Alfombra de cobre", "cobre", 3, [2.2, 1.6, 0.03], 2),
  decor("silla", "chair", "Silla", "zanahoria", 1, [0.5, 0.5, 0.5]), decor("caja", "crate", "Caja de la huerta", "zanahoria", 1, [0.9, 0.8, 0.7]), decor("mesa-larga", "table", "Mesa redonda grande", "zanahoria", 3, [1.4, 1.4, 0.6], 1),
  decor("estante", "shelf", "Estantería", "manzana", 2, [1.1, 0.4, 1.6]), decor("velador", "nightstand", "Mesita de noche", "manzana", 2, [0.62, 0.55, 0.52]), decor("catre", "cot", "Cama sencilla", "manzana", 3, [1.1, 2.1, 0.45]),
  decor("lampara", "lamp", "Lámpara", "caracol", 2, [0.45, 0.45, 1.25]), decor("terrario", "terrarium", "Terrario de caracoles", "caracol", 6, [1.75, 1, 1.15], 1), decor("alfombra", "homerug", "Alfombra de colores", "caracol", 2, [2.2, 1.6, 0.03]),
  decor("sofa", "sofa", "Sofá", "volantin", 3, [2, 0.9, 0.85]), decor("telescopio", "telescope", "Telescopio", "volantin", 6, [1.2, 1.2, 1.7]), decor("alfombra-prado", "homerug", "Alfombra de prado", "volantin", 2, [2.6, 1.8, 0.03], 1),
  decor("cama", "guestbed", "Cama grande", "mariquita", 5, [2, 2.3, 0.75]), decor("lavabo", "sink", "Lavabo", "mariquita", 2, [1.5, 0.5, 0.9]), decor("inodoro", "toilet", "Inodoro", "mariquita", 2, [0.5, 0.7, 0.85]), decor("banera", "bath", "Bañera", "mariquita", 4, [2.2, 1, 0.62]),
  decor("ducha", "shower", "Ducha", "tapa", 4, [1.04, 1, 2]), decor("corredora", "treadmill", "Cinta de correr", "tapa", 5, [0.8, 1.7, 1.2]), decor("pesas", "weights", "Pesas", "tapa", 4, [1.6, 0.55, 0.95]),
  decor("fogones", "stove", "Fogones de chef", "gorro", 5, [2.5, 0.9, 0.92]), decor("tapas", "lids", "Colgador de tapas", "gorro", 4, [1.8, 0.7, 1.75]), decor("cafe", "coffeebar", "Barra de café", "gorro", 5, [2.4, 0.8, 1]),
  decor("escritorio", "desk", "Computadora con juegos", "chip", 6, [2, 0.9, 0.78]), decor("piano", "piano", "Piano", "chip", 8, [1.6, 1.3, 0.95]),
  decor("yunque", "anvil", "Yunque", "lingote", 5, [1.4, 0.9, 1]), decor("armario", "suitrack", "Perchero de bombero", "lingote", 4, [1.8, 0.7, 1.75]),
  decor("mesa-araucaria", "table", "Mesa de araucaria caída", "pinon", 3, [1.4, 1.4, 0.6], 1), decor("estufa-reserva", "fireplace", "Chimenea de piedra de la Reserva", "pinon", 5, [2.1, 0.9, 1.85], 1),
  // Flora y los vecinos del centro: cada tienda vende cosas de su oficio.
  decor("atrapasuenos", "dreamhoop", "Atrapasueños de Flora", "rosa", 3, [0.7, 0.5, 1.8]), decor("atrapasuenos-mar", "dreamhoop", "Atrapasueños de cobre", "cobre", 3, [0.7, 0.5, 1.8], 2),
  decor("barra-pesas", "weights", "Barra de Trueno", "pesa", 4, [1.7, 0.7, 1.1]), decor("alfombra-gim", "homerug", "Colchoneta", "pesa", 2, [2.2, 1.6, 0.03], 3),
  decor("cafetera", "coffeebar", "Rincón del café", "grano", 5, [2.2, 0.8, 1], 1), decor("alfombra-cafe", "homerug", "Alfombra de granos", "grano", 2, [2.2, 1.6, 0.03], 4),
  decor("mostrador-soda", "counter", "Mostrador de soda", "quesito", 4, [2.2, 0.8, 0.9], 1), decor("mesa-soda", "table", "Mesa de soda", "quesito", 2, [1, 1, 0.5], 1),
  decor("lavadora", "laundry", "Lavadora", "burbuja", 4, [1.8, 0.8, 1]), decor("alfombra-burbuja", "homerug", "Alfombra de burbujas", "burbuja", 2, [2.2, 1.6, 0.03], 5),
  decor("vitrina-gemas", "jewels", "Vitrina de gemas", "gema", 6, [1.6, 0.7, 1.1]),
  decor("vitrina-tecno", "gadgets", "Mueble de aparatos", "circuito", 5, [1.6, 0.6, 1.2]),
  decor("pc-ciber", "pcdesk", "Puesto de cibercafé", "ficha", 6, [1.4, 0.9, 1.3]),
  decor("botiquin", "medshelf", "Estante de botiquín", "venda", 4, [1.4, 0.5, 1.7]),
  decor("pizarra", "blackboard", "Pizarra", "estrella", 4, [1.8, 0.4, 1.7]), decor("pupitre", "schooldesk", "Pupitre", "estrella", 2, [1, 0.9, 0.8]),
  decor("muro-libros", "bookwall", "Muro de libros", "sello", 5, [1.9, 0.5, 1.9]),
  decor("butacas", "cineseats", "Butacas de cine", "entrada", 5, [2.2, 0.9, 1]), decor("cabritas", "popcorn", "Máquina de cabritas", "entrada", 4, [0.9, 0.7, 1.7]),
  decor("casilleros", "mailboxes", "Casillero del conserje", "llave", 4, [1.4, 0.4, 1.5]),
  decor("percha-19", "suitrack", "Perchero de la 19", "casco", 3, [1.8, 0.7, 1.75], 1), decor("vitrina-33", "trophies", "Copas de la 33", "silbato", 4, [1.15, 0.45, 1.05]),
  decor("sofa-roble", "sofa", "Sofá de Maestro Roble", "clavo", 4, [2, 0.9, 0.85], 1), decor("mesa-roble", "table", "Mesa de roble", "clavo", 3, [1.4, 1.4, 0.6], 1),
  decor("nevera-super", "fridge", "Nevera de bajo consumo", "cupon", 4, [0.8, 0.8, 1.5], 1),
  decor("biombo", "homerug", "Tatami", "grulla", 3, [2.6, 1.8, 0.03], 6), decor("te-grulla", "teaset", "Juego de té de papel", "grulla", 4, [1.1, 0.9, 0.6], 1),
  decor("trofeo-kart", "trophies", "Copas de karts", "volante", 4, [1.15, 0.45, 1.05]), decor("cama-posada", "guestbed", "Cama de la posada", "almohada", 5, [2, 2.3, 0.75], 1),
  decor("recreativa", "arcadebox", "Máquina recreativa", "pixel", 6, [0.9, 0.9, 1.9]), decor("lampara-taller", "lamp", "Lámpara rescatada", "tornillo", 3, [0.45, 0.45, 1.25], 1),
  decor("alfombra-helado", "homerug", "Alfombra de tres sabores", "cucurucho", 3, [2.2, 1.6, 0.03], 7), decor("estante-especias", "shelf", "Estante de especias", "aji", 3, [1.1, 0.4, 1.6], 1),
  decor("percha-escudo", "suitrack", "Equipo completo", "escudo", 4, [1.8, 0.7, 1.75], 2), decor("figura-cobre", "gold", "Figura de cobre", "campanita", 5, [0.8, 0.75, 1.3], 1),
  decor("sofa-rescatado", "sofa", "Sofá rescatado", "lata", 4, [2, 0.9, 0.85], 2), decor("lampara-lata", "lamp", "Lámpara de latas", "lata", 3, [0.45, 0.45, 1.25], 2), decor("estante-cajas", "shelf", "Estante de cajas", "lata", 3, [1.1, 0.4, 1.6], 2),
  decor("compostera", "compost", "Compostera", "lata", 3, [1.4, 1, 1]), decor("reciclaje", "recyclebins", "Punto limpio de casa", "lata", 4, [2.2, 0.8, 1.1]), decor("extintores-casa", "extrack", "Extintores al alcance", "casco", 3, [2, 0.7, 1.8]),
  decor("molino", "windmill", "Molino de jardín", "gota", 5, [1, 1, 3]), decor("quitasol", "beachspot", "Toalla con quitasol", "perla", 4, [1.9, 1.8, 2]), decor("castillo", "sandcastle", "Castillo de arena", "perla", 3, [1.7, 1.6, 1.3]), decor("tablas", "surfrack", "Tablas de surf", "perla", 6, [2.8, 0.8, 2]), decor("palma", "palm", "Palma de maceta", "perla", 5, [0.7, 0.7, 2.4]),
  decor("piano-calle", "streetpiano", "Piano pintado", "corchea", 6, [1.8, 1.5, 1.5], 5), decor("muro-musica", "instruments", "Muro de instrumentos", "corchea", 5, [2.4, 0.7, 2.1]),
  decor("matraces", "flasks", "Mesa de matraces", "probeta", 5, [1.8, 0.8, 1.2]), decor("conejera", "hutch", "Casita de conejos", "probeta", 6, [1.8, 1, 1.2]),
  // Lo general, con monedas.
  goods("Pétalo", "maceta-alta", "plant", "Maceta alta", 12, [0.55, 0.55, 0.9], 1), goods("Pétalo", "balde-flores", "flowerstand", "Puesto de flores", 30, [1.8, 0.8, 1.1]), goods("Pétalo", "cantero", "flowerbed", "Cantero florido", 18, [1.6, 1.2, 0.7], 1),
  goods("Tuerca", "torre-neumaticos", "tirerack", "Estante de neumáticos", 25, [1.6, 0.6, 1.4]), goods("Tuerca", "silla-taller", "chair", "Silla de taller", 8, [0.5, 0.5, 0.5], 1),
  goods("Orégano", "mesa-pizza", "table", "Mesita de pizzería", 12, [1, 1, 0.5], 1), goods("Orégano", "caja-harina", "crate", "Caja de harina", 6, [0.9, 0.8, 0.7]),
  goods("Cromo", "alfombra-auto", "homerug", "Alfombra de pista", 20, [2.6, 1.8, 0.03], 8), goods("Cromo", "lampara-cromo", "lamp", "Lámpara cromada", 15, [0.45, 0.45, 1.25], 2),
  goods("Ensamble", "mesa-feria", "table", "Mesa que fue barco", 14, [1.4, 1.4, 0.6], 1), goods("Ensamble", "estante-feria", "shelf", "Estante que no se cae", 12, [1.1, 0.4, 1.6]), goods("Ensamble", "sofa-feria", "sofa", "Sofá de feria", 22, [2, 0.9, 0.85]), goods("Ensamble", "silla-feria", "chair", "Silla de cuatro patas", 6, [0.5, 0.5, 0.5]), goods("Ensamble", "velador-feria", "nightstand", "Velador con cajón secreto", 9, [0.62, 0.55, 0.52]),
  goods("Señor Llavín", "maqueta", "propboard", "Maqueta de la ciudad", 30, [1.6, 0.6, 1.5]), goods("Cabo Pellín", "pizarra-19", "drillboard", "Plan de evacuación", 15, [1.6, 0.4, 1.6]),
  // Vendedores de los pisos altos y de la Casa de Juegos.
  goods("Doña Melisa", "cama-reposo", "medbed", "Camilla con ruedas", 26, [1.1, 2.1, 0.75], 1),
  goods("Doña Melisa", "lampara-tibia", "lamp", "Lámpara que no calienta", 14, [0.45, 0.45, 1.25], 1),
  goods("Tizón", "pupitre-chicle", "schooldesk", "Pupitre con historia", 12, [1, 0.9, 0.8], 0),
  goods("Tizón", "pizarra-tizon", "blackboard", "Pizarra con dibujos", 22, [1.8, 0.4, 1.7], 1),
  goods("Marcapáginas", "muro-abrigo", "bookwall", "Muro de libros abrigados", 30, [2, 0.5, 1.9], 2),
  goods("Marcapáginas", "sillon-lectura", "chesterfield", "Sillón que no te suelta", 26, [1.7, 0.85, 0.85], 0),
  goods("Percala", "cama-percala", "guestbed", "Cama de sábana tirante", 34, [2, 2.3, 0.75], 1),
  goods("Percala", "alfombra-percala", "homerug", "Alfombra bordada", 15, [2.2, 1.6, 0.03], 4),
  goods("Hilacha", "perchero-hilacha", "clothesrack", "Perchero de costura", 20, [2, 0.7, 1.5], 1),
  goods("Hilacha", "sofa-parches", "sofa", "Sofá de parches", 24, [2, 0.9, 0.85], 1),
  goods("Coral", "vitrina-coral", "jewels", "Vitrina de conchas", 28, [1.6, 0.7, 1.1], 1),
  goods("Coral", "bote-coral", "rowboat", "Bote para el patio", 40, [2.4, 1.2, 0.7], 0),
  goods("Cabo Mate", "litera-guardia", "bunk", "Litera de guardia", 26, [1.15, 2.3, 1.7], 0),
  goods("Cabo Mate", "mapa-compania", "campmap", "Plano de la compañía", 16, [1.4, 0.5, 1.5], 0),
  goods("Pancho Tuercas", "lavadora-pancho", "laundry", "Lavadora que ya no hace ruido", 28, [1.8, 0.8, 1], 1),
  goods("Pancho Tuercas", "banco-pancho", "workbench", "Banco de arreglos", 22, [2.2, 0.8, 1], 1),
  goods("Tía Rayuela", "maquina-rayuela", "arcadebox", "Máquina de la Casa", 45, [0.95, 0.9, 1.8], 4),
  goods("Tía Rayuela", "pantalla-rayuela", "bigscreen", "Pantalla grande", 40, [2.8, 0.3, 1.8], 0),
  goods("Don Dominó", "mesa-domino", "longtable", "Mesa de dominó", 24, [2.4, 1, 0.75], 0),
  goods("Don Dominó", "copas-domino", "trophies", "Copas prestadas", 18, [1.15, 0.45, 1.05], 0),
  // Adornos con gracia.
  goods("Tía Rayuela", "lava", "trinket", "Lámpara de lava", 24, [0.45, 0.45, 1.05], 0),
  goods("Marcapáginas", "globo", "trinket", "Globo terráqueo", 20, [0.7, 0.7, 1.2], 1),
  goods("Don Dominó", "tocadiscos", "trinket", "Tocadiscos", 28, [0.8, 0.6, 0.8], 2),
  goods("Coral", "pecera", "trinket", "Pecera con tres peces", 30, [0.9, 0.5, 1.05], 3),
  goods("Pétalo", "cactus", "trinket", "Cactus con flor", 12, [0.65, 0.5, 1.1], 4),
  goods("Percala", "reloj-pie", "trinket", "Reloj de pie", 32, [0.55, 0.4, 1.75], 5),
  goods("Cromo", "semaforo", "trinket", "Semáforo jubilado", 26, [0.5, 0.5, 1.7], 6),
  goods("Pancho Tuercas", "robot", "trinket", "Robot de lata", 28, [0.75, 0.45, 1.25], 7),
  goods("Hilacha", "pudu", "trinket", "Pudú de peluche", 22, [0.7, 0.7, 1.1], 8),
  goods("Tía Rayuela", "neon-patita", "trinket", "Letrero de patita", 36, [0.95, 0.35, 1.6], 9),
  goods("Orégano", "cajas-pizza", "trinket", "Torre de cajas de pizza", 10, [0.65, 0.65, 0.7], 10),
  goods("Coral", "velero", "trinket", "Velero de repisa", 26, [0.9, 0.45, 1.45], 11),
  goods("Cabo Pellín", "letrero-salida", "trinket", "Letrero de salida", 16, [0.9, 0.45, 1.35], 12),
  goods("Doña Melisa", "fuente", "trinket", "Fuente que calma", 30, [0.8, 0.8, 1.05], 13),
  // Recuerdos de amistad: cada vecino especial regala el suyo, y no hay otro igual.
  ...FRIENDS.map((f, i) => goods(f.name, keepsakeId(f.name), "keepsake", f.keepsake, 0, [0.7, 0.6, 1.15], i)),
  // Recuerdos de la brigada: no se venden, se ganan con la última misión de cada zona.
  goods("Brigada", "premio-forest", "campmap", "Mapa de la brigada forestal", 0, [1.4, 0.5, 1.5], 0),
  goods("Brigada", "premio-gasolinera", "extrack", "Extintores de colección", 0, [1.8, 0.6, 1.6], 0),
  goods("Brigada", "premio-cocina", "lids", "Tapas de honor", 0, [1.8, 0.7, 1.75], 0),
  goods("Brigada", "premio-servidores", "gadgets", "Vitrina de fusibles vencidos", 0, [1.6, 0.6, 1.2], 1),
  goods("Brigada", "premio-fundidora", "anvil", "Yunque de la Capitana", 0, [1.4, 0.9, 1], 0),
  goods("Brigada", "premio-centro", "maquette", "Maqueta con todas las salidas", 0, [1.6, 1.2, 1], 0),
  goods("Brigada", "premio-laboratorio", "flasks", "Matraces etiquetados", 0, [1.8, 0.8, 1.2], 0),
  goods("Brigada", "premio-playa", "surfrack", "Tablas del Guardia Salitre", 0, [1.8, 0.7, 1.8], 0),
  goods("Brigada", "premio-represa", "telescope", "Catalejo de la Vigía", 0, [1.2, 1.2, 1.7], 0),
  goods("Brigada", "premio-basural", "lamp", "Lámpara de Ñato", 0, [0.45, 0.45, 1.25], 1),
  goods("Brigada", "premio-reserva", "dreamhoop", "Aro del guardaparque", 0, [0.7, 0.5, 1.8], 1),
];
export const findDecor = (id: string) => DECOR.find((d) => d.id === id);

/** Papel mural: tonos lisos y un dibujo sencillo, siempre plano. Se pone por planta. */
export type PaperMotif = "liso" | "rayas" | "lunares" | "zocalo" | "ondas" | "hojas";
export interface Paper { id: string; label: string; token?: TokenId; seller?: string; price: number; wall: string; trim: string; motif: PaperMotif; ink: string }
const paper = (id: string, label: string, by: TokenId | null, price: number, wall: string, trim: string, motif: PaperMotif, ink: string): Paper => ({ id, label, price: by ? price * CRAFT : price, wall, trim, motif, ink, ...(by ? { token: by } : { seller: "Dedal" }) });
export const PAPERS: readonly Paper[] = [
  paper("crema", "Crema lisa", null, 10, "#f2e4c8", "#c99a66", "liso", "#f2e4c8"), paper("cielo", "Celeste liso", null, 10, "#bfdcea", "#6f9ab5", "liso", "#bfdcea"), paper("menta", "Menta a rayas", null, 18, "#cfe6d0", "#6f9c7a", "rayas", "#b4d6b8"),
  paper("rosas", "Pétalos rosas", "rosa", 3, "#f7d9e0", "#d98aa4", "lunares", "#ee8fb0"), paper("cafe-leche", "Café con leche", "grano", 3, "#e6cfae", "#8a5f42", "zocalo", "#a87a54"), paper("soda", "Soda roja", "quesito", 3, "#fbeedc", "#d9483b", "rayas", "#ef8a78"),
  paper("espuma", "Espuma", "burbuja", 3, "#cdebf0", "#4fb0c0", "lunares", "#ffffff"), paper("lila", "Lila de vitrina", "gema", 3, "#ddd0f0", "#8a5fc0", "zocalo", "#a98ad8"), paper("neon", "Noche de neón", "ficha", 4, "#4a4580", "#f27ab8", "ondas", "#7a70d0"),
  paper("clinica", "Azulejo limpio", "venda", 3, "#e4f4ee", "#5fb09a", "zocalo", "#9ad4c2"), paper("cuaderno", "Cuaderno", "estrella", 3, "#fff8e2", "#f2b52f", "rayas", "#cfe0ee"), paper("lectura", "Sala de lectura", "sello", 3, "#8f5a42", "#e0b15a", "zocalo", "#6f4230"),
  paper("telon", "Telón", "entrada", 4, "#b8405e", "#f2c14e", "rayas", "#9a2f4c"), paper("mirador", "Hotel Mirador", "llave", 3, "#d8c48a", "#8a6a2f", "ondas", "#c4ac6a"), paper("papel-grulla", "Papel de grulla", "grulla", 3, "#fbeee8", "#e07a8a", "ondas", "#f0b4bc"),
  paper("camino", "Posada del camino", "almohada", 3, "#dcc8e4", "#8a5a9a", "lunares", "#c4a4d0"), paper("arcade", "Salón Arcadia", "pixel", 4, "#3f3a78", "#5fe0d0", "lunares", "#f2c14e"), paper("sabores", "Tres sabores", "cucurucho", 3, "#ffe4ea", "#a8705a", "zocalo", "#bfe8d4"),
  paper("bazar", "Bazar de especias", "aji", 3, "#f0b45a", "#a8402a", "ondas", "#e0953a"), paper("marea", "Papel de mar", "perla", 4, "#d8f0f2", "#2f8fb0", "ondas", "#4fb0c9"), paper("partitura", "Partitura", "corchea", 3, "#fbf3e2", "#7a4ac0", "rayas", "#e0d2f0"), paper("laboratorio", "Laboratorio", "probeta", 4, "#d4f0e8", "#6a55b8", "lunares", "#2fa58a"), paper("patagua", "Bosque de Anya", "araucaria", 3, "#a9c79a", "#4f7a4a", "hojas", "#7fa86f"),
];
export const findPaper = (id: string | undefined) => PAPERS.find((p) => p.id === id);
/** Lo que vende cada quien para la casa. `mine`: vecinos de quien ya se tiene el emblema. */
export const soldBy = <T extends { token?: TokenId; seller?: string; price: number }>(list: readonly T[], mine: readonly TokenId[], name: string) => list.filter((d) => d.token ? mine.includes(d.token) : d.seller === name && d.price > 0);

export const WINDOW_STYLES = ["Clásica", "Cortinas rojas", "Cortinas verdes", "Redonda", "Con flores", "Postigos cerrados"] as const;

/** Un mueble puesto: `r` son cuartos de vuelta. */
export interface Placed { piece: string; floor: HomeFloor; x: number; z: number; r: number }
export type HomeStage = "wait" | "call" | "repair" | "home";
const whole = (n: unknown, top: number) => (typeof n === "number" && Number.isInteger(n) && n > 0 ? Math.min(top, n) : 0);

export class HomeBook {
  rep = 0;
  /** Puntos que había la última vez: solo lo nuevo suma reputación. */
  points = 0;
  asked = false;
  fixed = false;
  readonly parts = new Set<string>();
  /** Cuántos hay de cada mueble, puestos o en la caja. */
  readonly owned = new Map<string, number>();
  placed: Placed[] = [];
  readonly windows = new Map<string, number>();
  /** Papeles comprados y el que tiene cada planta. */
  readonly rolls = new Set<string>();
  readonly papers = new Map<HomeFloor, string>();
  /** De qué planta se viene: decide dónde se aparece. No se guarda. */
  from: HomeFloor | null = null;

  constructor() { this.load(); }
  load() {
    this.rep = this.points = 0; this.asked = this.fixed = false; this.parts.clear(); this.owned.clear(); this.windows.clear(); this.rolls.clear(); this.papers.clear(); this.placed = [];
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_KEY) ?? "{}") as Record<string, unknown>;
      this.rep = whole(raw.rep, 1e6); this.points = whole(raw.points, 1e9); this.asked = raw.asked === true; this.fixed = raw.fixed === true;
      if (Array.isArray(raw.parts)) for (const id of raw.parts) if (PARTS.some((p) => p.id === id)) this.parts.add(id as string);
      for (const [id, n] of Object.entries((raw.owned ?? {}) as Record<string, unknown>)) if (findDecor(id) && whole(n, 99)) this.owned.set(id, whole(n, 99));
      for (const [id, n] of Object.entries((raw.windows ?? {}) as Record<string, unknown>)) if (whole(n, WINDOW_STYLES.length - 1)) this.windows.set(id, whole(n, WINDOW_STYLES.length - 1));
      if (Array.isArray(raw.rolls)) for (const id of raw.rolls) if (typeof id === "string" && findPaper(id)) this.rolls.add(id);
      for (const floor of HOME_FLOORS) { const id = ((raw.papers ?? {}) as Record<string, unknown>)[floor]; if (typeof id === "string" && this.rolls.has(id)) this.papers.set(floor, id); }
      if (Array.isArray(raw.placed)) for (const p of raw.placed as Placed[]) {
        if (p && findDecor(p.piece) && HOME_FLOORS.includes(p.floor) && Number.isFinite(p.x) && Number.isFinite(p.z) && this.spare(p.piece) > 0) this.placed.push({ piece: p.piece, floor: p.floor, x: p.x, z: p.z, r: Math.abs(Math.trunc(p.r) || 0) % 4 });
      }
    } catch { /* sin almacenamiento o dañado: se empieza de nuevo */ }
  }
  store() {
    try {
      localStorage.setItem(HOME_KEY, JSON.stringify({ rep: this.rep, points: this.points, asked: this.asked, fixed: this.fixed, parts: [...this.parts], owned: Object.fromEntries(this.owned), windows: Object.fromEntries(this.windows), rolls: [...this.rolls], papers: Object.fromEntries(this.papers), placed: this.placed }));
    } catch { /* sin almacenamiento */ }
  }
  get stage(): HomeStage { return this.fixed ? "home" : this.asked ? "repair" : this.rep >= REP_GOAL ? "call" : "wait"; }
  get missing() { return PARTS.filter((p) => !this.parts.has(p.id)); }
  /** Apunta el saldo de puntos del Forestal. Devuelve true justo al llegar a la meta. */
  track(points: number): boolean {
    if (points === this.points) return false;
    const before = this.rep;
    this.rep += Math.max(0, points - this.points);
    this.points = points;
    this.store();
    return before < REP_GOAL && this.rep >= REP_GOAL;
  }
  spare(id: string) { return (this.owned.get(id) ?? 0) - this.placed.filter((p) => p.piece === id).length; }
  /** Lo que espera en la caja de mudanza. */
  get boxed() { return DECOR.filter((d) => this.spare(d.id) > 0); }
  gain(id: string) { this.owned.set(id, Math.min(99, (this.owned.get(id) ?? 0) + 1)); this.store(); }
  get name() { return this.fixed ? "Tu cabaña" : "Cabaña abandonada"; }
}
export const home = new HomeBook();
