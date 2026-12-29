import { FUTURE_CAST } from "../actors/futureCast";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";

export interface SiteFolk { name: string; job: string; x: number; z: number; look: RabbitLook; lines: string[]; /** Va y viene por el barrio, y acompaña si se le pide. */ roams?: boolean }
export interface SiteVisitor { name: string; job: string; look: RabbitLook; lines: string[] }
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
const cast = (id: string) => FUTURE_CAST.find((c) => c.id === id)!.look;

/** Quienes trabajan aquí. */
export const GAS_FOLK: SiteFolk[] = [
  { name: "Bidón", job: "Encargado de la gasolinera", x: 1.3, z: 0.8, look: cast("perro-gasolinera"), lines: [
    "Motor apagado, teléfono guardado y nadie fuma. En ese orden. Lo repito hasta dormido.",
    "¿Ves los postes rojos? Son la parada de emergencia. Un golpe y se cortan todos los surtidores.",
    "La gasolina no arde: arden sus vapores. Por eso hay fuego aunque la llama no la toque.",
    "Si se derrama, arena. Hay un cajón rojo a cada lado de la marquesina.",
    "Mi abuelo tenía una gasolinera. Mi padre también. Yo quería ser bailarín, pero mírame.",
    "Un cliente quiso llenar una botella de refresco. Le regalé un café y una charla muy larga.",
    "Esto era de mi familia. Ahora es de Evilla Corporativa. Cambiaron el cartel y las pausas: ya no hay.",
    "Los camiones de la Fundidora repostan aquí de noche y sin recibo. Yo apunto las matrículas. Por si acaso.",
  ] },
  { name: "Chispita", job: "Mecánica", x: 16.9, z: -7.4, look: cast("perra-gasolinera"), lines: [
    "Huelo una fuga a tres manzanas. Es un don. En las fiestas no sirve de mucho.",
    "Los trapos con aceite se calientan solos si los amontonas. Al cubo metálico, y con tapa.",
    "Antes de tocar un motor, desconecto la batería. La prisa quema más que la gasolina.",
    "La cisterna se conecta a tierra antes de descargar. Sin eso, no se abre ni una válvula.",
    "Ese coche del elevador lleva tres semanas. Su dueño dice que «hace un ruido». Es la radio.",
    "Pedí mangueras nuevas en marzo. Evilla me mandó una taza con el logo. No apaga nada, la probé.",
    "¿Fuego en un tablero eléctrico? CO₂. Con espuma te llevas un calambre y una bronca mía.",
  ] },
  { name: "Eucalipto", job: "Vendedor del minimarket", x: -14.6, z: -11, look: cast("koala-tienda"), lines: [
    "Buenas… Tómate tu tiempo. Yo me lo tomo siempre.",
    "El extintor está junto a la puerta. No detrás de las papas fritas. Aprendimos la lección.",
    "Lo más vendido: agua, café y mapas. Los mapas los compran para abanicarse.",
    "Las neveras calientan por detrás. Si les tapas el aire, se quejan. Y luego echan humo.",
    "Hoy hago mi turno, el de ayer y medio de mañana. Lo llaman «espíritu Evilla». Yo lo llamo sueño.",
    "Duermo dieciocho horas. O dormía. Evilla dice que con seis me sobra.",
  ] },
];

/** Clientes de paso: se asustan con la oleada y charlan en calma. */
export const GAS_VISITORS: SiteVisitor[] = [
  { name: "Kilómetro", job: "camionero", look: look({ species: "bear", fur: "#8a6248", light: "#e3c7a2", mark: "#5b3d2a", girth: 1.2, height: 1.08, outfit: "vest", cloth: "#b5462f", trim: "#f2d9a0", head: "cap", headColor: "#2f4f7a", tempo: 0.8 }), lines: ["Llevo mil kilómetros y dos bocadillos. El camión, menos bocadillos.", "Reviso frenos, luces y extintor antes de salir. Los tres me han salvado."] },
  { name: "Maleta", job: "viajera", look: look({ species: "cat", fur: "#d8c2a8", light: "#fff6ea", mark: "#9a7350", marking: "spots", eyes: "lashes", outfit: "dress", cloth: "#d9728a", trim: "#fbe0e4", head: "straw", headColor: "#e8c878" }), lines: ["Traje siete sombreros y ningún paraguas. Mañana llueve, claro.", "Me bajé del coche para cargar. Así, si pasa algo, estoy fuera y no dentro."] },
  { name: "Pistón", job: "motorista", look: look({ species: "goat", fur: "#5d5a60", light: "#d6d2d0", mark: "#38363b", eyes: "sly", outfit: "coat", cloth: "#2b2d33", trim: "#c9452f", gear: ["shades"], tempo: 1.2 }), lines: ["Mi moto se llama Tormenta. Consume como un huracán.", "Toqué metal antes de coger la manguera. La estática da sustos feos."] },
  { name: "Bocina", job: "taxista", look: look({ species: "dog", fur: "#c98f58", light: "#fff0da", mark: "#7f522f", marking: "patch", eyes: "wide", outfit: "shirt", cloth: "#f2c02e", trim: "#2b2522", tempo: 1.35, bounce: 1.2 }), lines: ["¿A dónde lo llevo? Ay, perdón. La costumbre.", "Lleno hasta el primer clic. Lo que va después, va al suelo."] },
  { name: "Postal", job: "cartero", look: look({ fur: "#f0e2cc", mark: "#b98556", marking: "blaze", outfit: "shirt", cloth: "#4f7fae", trim: "#e9f1f8", head: "cap", headColor: "#3a5f88", gear: ["satchel"] }), lines: ["Tengo una carta para «quien apague los incendios». Creo que eres tú.", "Me sé el camino a la salida de cada sitio al que entro. Manías de cartero."] },
  { name: "Manta", job: "excursionista", look: look({ species: "sheep", fur: "#f3efe6", light: "#fffaf2", mark: "#cfc4b0", eyes: "sleepy", outfit: "sweater", cloth: "#6d9a78", trim: "#e4efd9", tempo: 0.75 }), lines: ["Íbamos a la playa. El mapa estaba al revés.", "Los niños esperan lejos de los surtidores, con un helado. Regla de la familia."] },
  { name: "Rueda", job: "ciclista", look: look({ species: "fox", fur: "#e08a4a", light: "#fff2e0", mark: "#6f3f26", ears: "fox", outfit: "stripes", cloth: "#3f8f8a", trim: "#f4f0e0", head: "bandana", headColor: "#f2b84b", tempo: 1.4 }), lines: ["Yo solo paro por el agua. Mi motor funciona con plátanos.", "Vi humo y avisé antes de acercarme. Primero avisar, siempre."] },
  { name: "Remolque", job: "granjero", look: look({ species: "beaver", fur: "#93643f", light: "#e6c8a0", mark: "#573723", girth: 1.12, outfit: "overalls", cloth: "#5f7fa8", trim: "#e9d8b0", head: "straw", headColor: "#dcb860", tempo: 0.9 }), lines: ["El bidón, siempre en el suelo al llenarlo. En la caja de la camioneta, jamás.", "Vine por gasolina para el tractor. Llevo una hora mirando los helados."] },
];
