import * as THREE from "three";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { CAMPER_CAST } from "../actors/rabbitCast";
import type { Gang } from "../rules/expeditions";
import type { ScenarioId } from "../world/scenarios";

const LINES = ["¡Era el mejor escondite! …Salvo por las orejas.", "No me reí. Fue la mata.", "¿Cómo supiste? ¡Si cerré los ojos!", "Yo ya me aburría. ¿Quién falta?", "Se me durmió una pata. Gracias.", "¡Me delató la mochila!"];
/** La pandilla de las escondidas: cachorros del barrio, siempre distintos según la zona. */
export function hidingGang(mobile: boolean, zone: ScenarioId): Gang {
  const rigs = new Map<number, { rig: RabbitRig; at: number }>(), shift = [...zone].reduce((n, c) => n + c.charCodeAt(0), 0);
  return {
    make: (i) => {
      const rig = createRabbit(mobile, { look: CAMPER_CAST[(shift + i * 3) % CAMPER_CAST.length].look }), holder = new THREE.Group();
      rig.root.scale.multiplyScalar(0.72); holder.add(rig.root); rigs.set(i, { rig, at: 0 });
      return holder;
    },
    line: (i) => LINES[i % LINES.length],
    animate: (i, walk, found, t) => {
      const kid = rigs.get(i); if (!kid) return;
      const dt = Math.max(0, Math.min(0.1, t - kid.at)); kid.at = t;
      animateRabbit(kid.rig, "walk", false, walk, t + i, dt, found && walk < 0.4 ? "cheer" : undefined);
    },
    clear: () => { rigs.forEach(({ rig }) => rig.dispose()); rigs.clear(); },
  };
}
