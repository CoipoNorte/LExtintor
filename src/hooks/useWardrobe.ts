import { type RefObject, useCallback, useRef, useState } from "react";
import { HEROES, type HeroId } from "@/game/actors/hero";
import { loadHero, loadUnlockedHeroes, saveUnlockedHeroes } from "@/game/save/storage";
import { useHeroPortraits } from "@/hooks/useHeroPortraits";

/** El vestuario: quién se lleva puesto, quiénes están abiertos y el premio que espera a que lo celebren. */
export function useWardrobe() {
  const [hero, setHero] = useState<HeroId>(() => loadHero());
  const [unlocked, setUnlocked] = useState<ReadonlySet<HeroId>>(() => loadUnlockedHeroes());
  const [heroOpen, setHeroOpen] = useState(false);
  /** El vestuario se abrió desde un teléfono público: al colgar se sigue jugando. */
  const [calling, setCalling] = useState(false);
  const [reward, setReward] = useState<HeroId | null>(null);
  const portraits = useHeroPortraits(hero, heroOpen || !!reward);
  const heroRef: RefObject<HeroId> = useRef(hero);
  heroRef.current = hero;

  /** Desbloquea un personaje; la celebración solo sale la primera vez. */
  const unlockHero = useCallback((id: HeroId) => {
    const current = loadUnlockedHeroes();
    if (current.has(id)) return;
    current.add(id);
    saveUnlockedHeroes(current);
    setUnlocked(current);
    setReward(id);
  }, []);
  /** Panel de pruebas: abre todo el vestuario sin pasar por los premios. */
  const unlockEveryone = useCallback(() => {
    const all = new Set<HeroId>(HEROES.map((item) => (item.key ?? item.who) as HeroId));
    saveUnlockedHeroes(all);
    setUnlocked(all);
  }, []);
  return { hero, setHero, heroRef, unlocked, heroOpen, setHeroOpen, calling, setCalling, reward, setReward, portraits, unlockHero, unlockEveryone };
}
