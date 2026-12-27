import * as THREE from "three";
import { createHero, HERO_CLOSE_UP, type HeroId } from "./hero";

/**
 * Renders the actual in-game characters to PNG data URLs, one per hero,
 * so every picture in the menu shows the real character, not an illustration.
 * Uses one short-lived WebGL context that is released immediately after.
 * Entre uno y otro devuelve el control: la portada no se queda congelada.
 */
export async function renderHeroPortraits(skins: HeroId[], onFirst?: (done: Record<HeroId, string>) => void, size = 384): Promise<Record<HeroId, string>> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4df, 0x4a3527, 1.7));
  scene.add(new THREE.AmbientLight(0xffe9cd, 0.5));
  const key = new THREE.DirectionalLight(0xffe4bd, 2.4);
  key.position.set(2.2, 3.4, 2.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc98a, 0.9);
  rim.position.set(-2.4, 1.6, -1.8);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);

  const out = {} as Record<HeroId, string>;
  try {
    for (const skin of skins) {
      const rig = createHero(false, skin, null);
      rig.root.scale.setScalar(HERO_CLOSE_UP);
      rig.marker.visible = false;
      rig.root.rotation.y = 0.42;
      for (let i = 0; i < 12; i++) rig.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false }, 0.8, 0.05);
      scene.add(rig.root);
      // Encuadre a medida: orejas largas y casco alto entran siempre.
      const top = new THREE.Box3().setFromObject(rig.body).max.y;
      const far = Math.max(1, top / 1.27);
      camera.position.set(1.05 * far, 0.66 * far + 0.66 * far, 2.55 * far);
      camera.lookAt(0, 0.66 * far, 0);
      renderer.render(scene, camera);
      out[skin] = renderer.domElement.toDataURL("image/png");
      scene.remove(rig.root);
      rig.dispose();
      if (skin === skins[0]) onFirst?.({ ...out });
      await new Promise((next) => setTimeout(next, 120));
    }
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return out;
}
