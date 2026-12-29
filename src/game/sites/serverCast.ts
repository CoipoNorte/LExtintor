import { FUTURE_CAST } from "../actors/futureCast";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });

/** Quienes mantienen vivo el Centro de datos de Nube Oscura. */
export const SERVER_FOLK: SiteFolk[] = [
  { name: "Tronco", job: "Informático", x: -15, z: 3.6, look: FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look, lines: [
    "Si arde un servidor, primero la corriente de su fila. Si no, lo apagas y vuelve. Como los correos.",
    "Cada fila tiene su color, y su interruptor es del mismo. Lo pinté yo. Con rotuladores míos.",
    "No cortes una fila sana: ahí vive el servicio de alguien. Una vez apagué los semáforos. Qué noche.",
    "Hago copias de seguridad de todo. También de esos correos que «no existen».",
    "Este sitio va al ciento cuarenta por ciento. Lo avisé en enero. Y en febrero. Y en un cartel.",
    "Mi familia construye presas en el Forestal. Aquí me piden los planos «para mejorarlo». Ya.",
  ] },
  { name: "Clavija", job: "Técnica de baterías", x: -16.6, z: -10.4, look: look({ species: "goat", fur: "#c9b08f", light: "#f8eedc", mark: "#7c5f43", marking: "blaze", eyes: "lashes", brows: 1, girth: 0.94, height: 1.02, outfit: "jumpsuit", cloth: "#d9a02e", trim: "#2f3646", gear: ["badge"], tempo: 1.15 }), lines: [
    "Una batería de litio hinchada no se toca, no se pincha y no se guarda «para luego». Se evacúa y se llama a bomberos.",
    "Hincharse es su manera de gritar. Yo la escucho desde lejos.",
    "Regleta con regleta con regleta: eso no es una instalación, es una mecha.",
    "Pedí jubilar estas baterías. Me dijeron que las baterías no tienen derechos laborales. Aquí nadie los tiene.",
    "Hoy todas planas, frías y calladas. Así me gustan.",
  ] },
  { name: "Escarcha", job: "Técnico de refrigeración", x: 17.4, z: -9.4, look: look({ species: "sheep", fur: "#eef3f7", light: "#ffffff", mark: "#b9c6d2", eyes: "sleepy", girth: 1.14, height: 0.98, outfit: "sweater", cloth: "#4f8fc0", trim: "#e4f3fb", head: "beanie", headColor: "#2f5f8a", gear: ["scarf"], tempo: 0.8, bounce: 0.7 }), lines: [
    "Pasillo frío delante, pasillo caliente detrás. Si los mezclas, sudan las máquinas y sudo yo.",
    "No tapes las rejillas. Un servidor sin aire es un horno con contraseña.",
    "El CO₂ apaga sin mojar, pero también se lleva el oxígeno. En sala cerrada: avisa, sal y ventila.",
    "Traigo la lana puesta de casa. Ventajas del puesto.",
    "Quieren poner el próximo centro en el Forestal «porque el río enfría gratis». Gratis para ellos.",
  ] },
  { name: "Acceso", job: "Recepcionista", x: 5.4, z: 9.4, look: look({ species: "cat", fur: "#8d7f78", light: "#eee4da", mark: "#5a4c46", marking: "mask", eyes: "stern", outfit: "office", cloth: "#3f4a63", trim: "#dfe5ea", gear: ["glasses", "badge"], tempo: 0.9 }), lines: [
    "Nombre, motivo de la visita y número de pata. Gracias. ¿Incendio? Pase, pase.",
    "Aquí no hay incendios. Hay «eventos de calor no planificados». Lo dice el manual.",
    "Risco Alto firmó anoche una caja: «Forestal, fase uno». Pesaba como un mapa grande.",
    "La puerta de emergencia se abre empujando. Lo pone en rojo, y aun así tiran.",
  ] },
];

/** Quienes pasan por allí con una tarjeta de visita. */
export const SERVER_VISITORS: SiteVisitor[] = [
  { name: "Becario", job: "alumno en prácticas", look: look({ fur: "#f0d6b0", mark: "#b98556", marking: "patch", eyes: "wide", brows: -1, outfit: "shirt", cloth: "#8fc0e0", trim: "#ffffff", gear: ["badge"], tempo: 1.4, bounce: 1.3 }), lines: ["Me dijeron: «no toques nada». Llevo tres semanas con las patas en los bolsillos.", "¿Ese pitido es normal? ¿Y ese? ¿Y yo?"] },
  { name: "Contraseña", job: "experta en seguridad", look: look({ species: "fox", fur: "#c9683a", light: "#fff1e0", mark: "#4a2f2a", ears: "fox", eyes: "sly", outfit: "coat", cloth: "#3b3f55", trim: "#c9d4e6", gear: ["shades"], tempo: 0.9 }), lines: ["Mi clave tiene ciento doce letras. Se me olvidó la sesenta.", "La puerta más segura es la que deja salir a todos."] },
  { name: "Respaldo", job: "archivero digital", look: look({ species: "bear", fur: "#6f5a4c", light: "#d9c4ad", mark: "#4a3a30", girth: 1.2, height: 1.08, outfit: "sweater", cloth: "#7a8f5a", trim: "#eef2dc", gear: ["glasses"], tempo: 0.7 }), lines: ["Una copia aquí, otra lejos y otra en mi cueva. Así se duerme tranquilo.", "Lo que se borra a escondidas suele ser lo que más conviene guardar."] },
  { name: "Latencia", job: "jugadora en línea", look: look({ species: "mouse", fur: "#d8c8e8", light: "#fbf6ff", mark: "#9a86b8", ears: "mouse", eyes: "sleepy", outfit: "stripes", cloth: "#b07fe0", trim: "#fff6ff", head: "headphones", headColor: "#5ff0a0", tempo: 0.6 }), lines: ["Hola… … …hola. Perdona. Tenía retraso.", "Vengo a ver dónde vive mi partida. Hace mucho frío en mi partida."] },
  { name: "Firma", job: "mensajera", look: look({ species: "dog", fur: "#e2b878", light: "#fff2da", mark: "#a8763f", marking: "spots", outfit: "vest", cloth: "#d5493a", trim: "#ffe6b0", head: "cap", headColor: "#d5493a", gear: ["satchel"], tempo: 1.4 }), lines: ["Cajas de cartón para la sala de servidores. Sí, ya sé. Yo solo las traigo.", "Firma aquí. Y aquí. Y esto es el dibujo de mi hija: aquí no."] },
  { name: "Parche", job: "programador", look: look({ species: "monkey", fur: "#6b4a38", light: "#efd4b6", mark: "#33241d", eyes: "sleepy", outfit: "tropic", cloth: "#3f8f8a", trim: "#f0e2a8", gear: ["mug"], tempo: 0.85 }), lines: ["No es un fallo. Es una sorpresa.", "El café y los servidores no se llevan. Lo descubrí un lunes."] },
];
