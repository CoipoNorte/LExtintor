import { CREW_LOOKS, type RabbitLook } from "../actors/rabbitCast";

/** Quién trabaja en el laboratorio secreto y qué cuenta. Dos por sala. */
export interface LabCrew { name: string; job: string; lines: string[]; look: RabbitLook }
export interface LabRoomInfo { name: string; button: string; react: string; crew: [LabCrew, LabCrew] }

const coat = (part: Partial<RabbitLook>): RabbitLook => ({ ...CREW_LOOKS.cientifico, gear: ["glasses", "badge"], ...part });

export const LAB_HINT = "Mmm… parece que hay algo de este lado.";
export const LAB_FOUND = "¡Una puerta secreta!";
export const LAB_GOAL = "Laboratorio secreto. Curiosea, pulsa botones y habla con el equipo.";
export const LAB_CAGE_GOAL = "Al fondo del pasillo hay una jaula. Algo se mueve dentro.";

/** De la jaula (0, bajo la primera clase) a la puerta oculta (5, frente a la salida). */
export const LAB_ROOMS: LabRoomInfo[] = [
  {
    name: "Jaula", button: "Mirar en la jaula", react: "",
    crew: [
      { name: "Doctora Penumbra", job: "Guardiana de la jaula", look: coat({ fur: "#6f6a78", light: "#d8d2dc", mark: "#3f3b48", ears: "up", eyes: "stern", brows: 1, cloth: "#e4e4ea", trim: "#5b5570" }), lines: [
        "Salió de un espejo. Nos miró, dijo «bzzt» y pidió queso. En blanco y negro.",
        "Los barrotes no lo sujetan. Creo que se queda por educación.",
        "Si lo sueltas, no me lo cuentes. Bueno, sí: cuéntamelo todo.",
      ] },
      { name: "Doctor Temblores", job: "Ayudante valiente", look: coat({ fur: "#f3e3c2", light: "#fff8e8", mark: "#d6a867", marking: "patch", ears: "lop", eyes: "wide", brows: -1, girth: 1.08, height: 0.94, tempo: 1.35 }), lines: [
        "No tengo miedo. Tiemblo porque hay corriente.",
        "Dicen que es Momo, pero malvado. Ayer me escondió un calcetín.",
        "Los espejos son de doble cara. Nosotros veíamos tu clase. ¡Qué bien apagas!",
      ] },
    ],
  },
  {
    name: "Extintor X", button: "Encender el queso", react: "¡El queso brilla! Potencia: muy cremosa.",
    crew: [
      { name: "Profesora Gruyère", job: "Física del queso", look: coat({ fur: "#e9c98f", light: "#fff3d6", mark: "#b98a46", ears: "half", eyes: "lashes", trim: "#e0a52e", head: "bow", headColor: "#f2c33d" }), lines: [
        "El queso tiene agujeros porque la energía necesita por dónde salir. Lo he medido con una galleta.",
        "Este es el plano del Extintor X: apaga las cinco clases. La sexta es el hambre, y también la apaga.",
        "Un gramo de queso curado mueve un ascensor. Dos gramos, y el ascensor pide pan.",
      ] },
      { name: "Doctor Tuerca", job: "Constructor del Extintor X", look: coat({ fur: "#a9794f", light: "#ecd4b2", mark: "#6b452a", marking: "blaze", ears: "short", eyes: "round", brows: 1, girth: 1.1, height: 0.96, head: "pencil", headColor: "#e08b3a" }), lines: [
        "El primer prototipo echaba fondue. Apagaba el fuego, pero nadie quería irse.",
        "Dicen que quien llega hasta arriba del edificio encuentra uno de verdad.",
        "¿Los agujeros? No son decoración: por ahí respira.",
      ] },
    ],
  },
  {
    name: "Café a chorros", button: "Pedir un café", react: "¡Café para todos! Y para el techo.",
    crew: [
      { name: "Doctora Espresso", job: "Ingeniera del café", look: coat({ fur: "#7b5138", light: "#e7cba9", mark: "#4c2f20", ears: "long", eyes: "wide", tempo: 1.7, bounce: 1.3, gear: ["glasses", "mug"] }), lines: [
        "¡Hola! ¡Hola! Llevo catorce cafés. ¿O cuarenta? ¡Hola!",
        "Antes tardaba un minuto en servir una taza. Ahora sirve cien, aunque no acierte ninguna.",
        "La presión es la correcta. Lo que está mal colocado es el techo.",
      ] },
      { name: "Doctor Siesta", job: "Control de calidad", look: coat({ fur: "#cfd3d8", light: "#f6f7f8", mark: "#969ca6", ears: "lop", eyes: "sleepy", tempo: 0.6, bounce: 0.7, head: "nightcap", headColor: "#6f86b8" }), lines: [
        "Zzz… ¿Eh? Yo pruebo el descafeinado. Funciona de maravilla.",
        "He anotado los resultados en la almohada.",
        "Si la máquina se enciende sola, agáchate. Es costumbre.",
      ] },
    ],
  },
  {
    name: "Disco", button: "Subir la música", react: "¡Todo el mundo a la pista! Es por la ciencia.",
    crew: [
      { name: "Doctora Purpurina", job: "Ritmología aplicada", look: coat({ fur: "#f6dfe6", light: "#fff6f8", mark: "#e08fb0", ears: "up", eyes: "happy", trim: "#d1609a", head: "headphones", headColor: "#d1609a", sway: 1.5 }), lines: [
        "Estudiamos si bailar apaga incendios. De momento, apaga los lunes.",
        "La bola gira a treinta y tres vueltas. A cuarenta y cinco se nos despega el bigote.",
        "Hipótesis: tienes ritmo. Experimento: ¡baila!",
      ] },
      { name: "Doctor Compás", job: "Medidor de caderas", look: coat({ fur: "#4f565e", light: "#d9dde0", mark: "#2f343a", marking: "socks", ears: "half", eyes: "sly", girth: 0.92, height: 1.08, sway: 1.6, gear: ["glasses", "bowtie"] }), lines: [
        "Un paso a la izquierda. Otro a la derecha. Ya eres doctor.",
        "Mi tesis son doscientas páginas y una voltereta.",
        "Esa baldosa rosa es la buena. No sabemos por qué.",
      ] },
    ],
  },
  {
    name: "Papeles", button: "Imprimir de todo", react: "¡Informes por triplicado! Uno para el suelo.",
    crew: [
      { name: "Doctora Grapa", job: "Archivo volador", look: coat({ fur: "#e7b98a", light: "#fff0dc", mark: "#b77a48", ears: "short", eyes: "stern", brows: 0, head: "pencil", headColor: "#e0b23f", gear: ["glasses", "clipboard"] }), lines: [
        "Pedí una copia. Una. De eso hace tres semanas.",
        "El informe sobre el exceso de papel ocupa cuatro cajas.",
        "Lejos del fuego, eso sí: el papel es clase A. Lo pone en estos nueve mil folios.",
      ] },
      { name: "Doctor Borrón", job: "Tinta y disculpas", look: coat({ fur: "#f4eee3", light: "#fffaf0", mark: "#3b4a66", marking: "spots", ears: "lop", eyes: "round", brows: -1, height: 0.92 }), lines: [
        "Las manchas no son mías de nacimiento. Abrí el cartucho equivocado.",
        "Atrapo los papeles al vuelo. Llevo dos. Hoy va a ser un buen día.",
        "Si encuentras la página siete, avisa. Dice cómo se apaga la máquina.",
      ] },
    ],
  },
  {
    name: "Burbujas", button: "Remover el caldero", react: "¡Burbujas de colores! Huelen a zanahoria.",
    crew: [
      { name: "Doctora Pompa", job: "Jefa de burbujas", look: coat({ fur: "#dfeef0", light: "#ffffff", mark: "#7fb6c4", ears: "long", eyes: "happy", trim: "#4fa3b5", girth: 1.06 }), lines: [
        "¡Nos has encontrado! Bueno, a la puerta le faltaba aceite.",
        "Buscábamos una espuma que apague fuegos. Nos salió una que da la risa.",
        "Esto es secreto. Tan secreto que hacemos visitas guiadas.",
      ] },
      { name: "Doctor Matraz", job: "Mezclas y sustos", look: coat({ fur: "#c9a27a", light: "#f7e6cf", mark: "#8a6240", marking: "mask", ears: "half", eyes: "wide", brows: -1 }), lines: [
        "La azul con la verde, bien. La roja con la verde… ¿ves ese hueco en mis cejas?",
        "Desde aquí se ve toda la clase. Por fuera parecen espejos, ¿a que sí?",
        "Sigue el pasillo hasta el final. O mejor no. Bueno, tú verás.",
      ] },
    ],
  },
];

export const EVIL_NAME = "¿Momo?";
export const EVIL_TALK = "Bzzt. Mírate. Mírame. Yo soy tú, pero sin colores y con peores ideas. Abre la jaula. Prometo portarme regular.";
export const EVIL_FREE = "Por fin. Quédate con mi traje. Yo me voy a un canal sin señal. Bzz… bzzzt…";
export const EVIL_GONE = "La jaula está vacía. Huele un poco a televisor viejo.";
