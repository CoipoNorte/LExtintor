import { idealExtinguisherForFireType, type FireType } from "./extinguishers";
import { serves, type Keys } from "./coach";
import type { Duty } from "./brigade";

/**
 * Lo que una misión no puede callarse: cuál es el siguiente objetivo, cómo se
 * hace y dónde está. Aquí van las palabras; el motor pone el sitio y la flecha.
 */
export interface GuideCard {
  title: string; done?: number; total?: number;
  /** Cuál: a quién o a qué hay que ir ahora. */ which: string;
  /** Cómo se hace, con los botones de quien juega. */ how: string;
  /** Hay un sitio al que llevar. */ lead: boolean;
  /** No es un encargo, solo lo que conviene después: empieza plegada. */ quiet?: boolean;
}
const NAMES: Record<FireType, string> = { A: "madera, papel y hojas", B: "líquidos", C: "aparatos eléctricos", D: "metal", K: "aceite de cocina" };

export interface GuideSpot { /** Nombre propio de lo que se busca. */ name: string; /** Verbo o rótulo del botón que saldrá. */ label?: string }
export function dutyGuide(duty: Duty, want: FireType | undefined, spot: GuideSpot | null, k: Keys): { which: string; how: string } {
  const at = spot?.name;
  switch (duty) {
    case "fire": return {
      which: at ? `Habla con ${at} y elige una oleada.` : "Apaga los focos que salgan por aquí.",
      how: `${want ? `Cuentan los fuegos ${want} (${NAMES[want]}). Lleva el extintor ${serves(want)}.` : "Cuenta cada foco apagado."} Se cambia en los soportes con ${k.swap}. Apunta a la base y usa ${k.spray}.`,
    };
    case "ideal": return {
      which: at ? `Habla con ${at} y elige una oleada.` : "Apaga los focos que salgan por aquí.",
      how: `Mira la letra del fuego y usa su ideal: ${(["A", "B", "C", "D", "K"] as const).map((f) => `${f} con ${idealExtinguisherForFireType(f)}`).join(", ")}. Con otro se apaga, pero no cuenta.`,
    };
    case "mend": return {
      which: at ? `Riesgo más cercano: ${at.toLowerCase()}.` : "Aquí ya no quedan riesgos a la vista.",
      how: at ? `Sigue la flecha, párate al lado y usa ${k.act}.` : "Entra en un local o haz una oleada: aparecen otros.",
    };
    case "talk": return {
      which: at ? `Te falta hablar con ${at}.` : "Busca a alguien con quien no hayas hablado.",
      how: `Ponte a su lado y usa ${k.act}. Cada persona cuenta una vez.`,
    };
    case "venue": return {
      which: at ? `Puerta que te falta: ${at}.` : "Busca una puerta que no hayas cruzado.",
      how: `Párate frente a la puerta y usa ${k.act}. Con entrar ya cuenta; los pisos altos también.`,
    };
    case "play": return {
      which: at ? spot!.label ? `${at}: ${spot!.label}.` : `Juega en: ${at}.` : "Busca a alguien que invite a jugar.",
      how: `Acércate, usa ${k.act} y elige el juego. Basta el bronce: la barra de arriba dice cuánto falta.`,
    };
  }
}
