import type { FurnitureKind } from "../world/levelTypes";

/**
 * Las pruebas contra Nube Oscura: cinco papeles repartidos por el Centro de
 * datos. Con todas, Tronco las hace públicas y el bosque de Lola se salva.
 */
export type ProofId = "plano" | "correo" | "informe" | "contrato" | "maqueta";
export interface Proof { id: ProofId; kind: FurnitureKind; title: string; text: string; hint: string }
export const PROOFS: readonly Proof[] = [
  { id: "plano", kind: "screenwall", title: "El plano «Fase uno»", text: "«Forestal, fase uno: despejar». La firma es de Risco Alto. Foto hecha.", hint: "En control hay una pantalla enorme. La gente deja planos abiertos en las pantallas enormes." },
  { id: "correo", kind: "controldesk", title: "El correo del río", text: "«El río enfriará gratis el nuevo centro. Los animales, ya se irán». Copiado, con fecha y todo.", hint: "Alguien se dejó el correo abierto en un puesto de control." },
  { id: "informe", kind: "shelf", title: "El informe suspendido", text: "Suspenso en seguridad, grapado a un cheque de Evilla. Lo del cheque no venía en el índice.", hint: "Entre los manuales hay un informe que no es un manual." },
  { id: "contrato", kind: "archive", title: "El contrato secreto", text: "«Si el bosque se quema solo, el terreno sale a mitad de precio». Y dos firmas: Nube Oscura y Evilla.", hint: "Risco Alto tiene un despacho detrás del generador. Con archivador. Yo no te he dicho nada." },
  { id: "maqueta", kind: "maquette", title: "La maqueta sin árboles", text: "El Forestal, en miniatura: veinte naves grises y un árbol de plástico. El árbol, de adorno.", hint: "En el despacho de Risco Alto hay una maqueta. Mírala, si tienes estómago." },
];
export const PROOFS_KEY = "raton-bombero:proofs:v1";
/** 0: buscando; 1: Tronco ya las publicó; 2: Lola ya lo sabe. */
export type ProofStage = 0 | 1 | 2;

export class ProofBook {
  readonly found = new Set<ProofId>();
  stage: ProofStage = 0;
  static load(): ProofBook {
    const book = new ProofBook();
    try {
      const raw = JSON.parse(localStorage.getItem(PROOFS_KEY) ?? "{}") as { found?: unknown; stage?: unknown };
      if (Array.isArray(raw.found)) for (const { id } of PROOFS) if (raw.found.includes(id)) book.found.add(id);
      if (book.full && (raw.stage === 1 || raw.stage === 2)) book.stage = raw.stage;
    } catch { /* sin almacenamiento o dañado: se empieza a buscar */ }
    return book;
  }
  get full() { return this.found.size === PROOFS.length; }
  get missing(): Proof | undefined { return PROOFS.find((p) => !this.found.has(p.id)); }
  add(id: ProofId) { this.found.add(id); this.store(); }
  tell(stage: ProofStage) { if (this.full) { this.stage = stage; this.store(); } }
  private store() { try { localStorage.setItem(PROOFS_KEY, JSON.stringify({ found: [...this.found], stage: this.stage })); } catch { /* sin almacenamiento */ } }
}
export const PROOF_TALK = {
  give: "A ver… Plano, correo, informe, contrato y maqueta. Esto no es una pista: es la sala entera del juicio. Dame un segundo. Enviado a tres periódicos, a la inspección y a la madre de Risco Alto. El permiso de obras del Forestal acaba de «perderse». Ve y cuéntaselo a Lola. Yo lloro un poco, por los ojos, que es por donde se llora.",
  after: "El permiso de obras sigue perdido. Qué despiste el mío.",
  lola: "¿Las cinco pruebas? ¿Y ya no van a talar nada? Espera, que me siento. No, que salto. ¡El bosque se queda! Se lo voy a contar al arroyo, a los caracoles y a la araucaria grande, que es la que más se preocupaba. Gracias. De parte de todo lo que crece.",
} as const;
