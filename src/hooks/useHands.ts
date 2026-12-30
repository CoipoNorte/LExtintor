import { type RefObject, useMemo } from "react";
import type { GameEngine } from "@/game/engine";

/** De los botones en pantalla al motor. Siempre los mismos objetos: los mandos no se redibujan por ellos. */
export function useHands(engineRef: RefObject<GameEngine | null>) {
  return useMemo(() => ({
    handleMove: (x: number, y: number) => engineRef.current?.controls.setVirtualInput(x, y),
    handleSpray: (down: boolean) => engineRef.current?.setSprayButton(down),
    handleRescue: (down: boolean) => engineRef.current?.setRescueButton(down),
    activityControls: {
      onPress: (down: boolean) => engineRef.current?.play.press(down),
      onLook: (dx: number, dy: number) => engineRef.current?.play.look(dx, dy),
      onPoint: (x: number, y: number) => engineRef.current?.play.point(x, y),
      onStick: (x: number, y: number) => engineRef.current?.controls.setVirtualInput(x, y),
      onAction: (down: boolean) => engineRef.current?.play.action(down),
      onHold: (id: string, down: boolean) => engineRef.current?.play.hold(id, down),
      onLeave: () => engineRef.current?.play.leave(),
      onChoose: (id: string) => engineRef.current?.play.choose(id),
      onSkip: () => engineRef.current?.play.skipCaption(),
    },
  }), []);
}
