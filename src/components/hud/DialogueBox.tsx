import { useEffect, useRef } from "react";
import type { DialogueHud } from "@/game/engine";
import { cn } from "@/utils/cn";
import { PauseIcon } from "../ui/Icons";
import OptionIcon from "../ui/OptionIcon";
import { usePeel } from "../ui/peel";
import { pageDots } from "./pageDots";

interface Props {
  dialogue: DialogueHud;
  onAdvance: () => void;
  onChoose: (id: string) => void;
  onPause: () => void;
}

/**
 * Conversación a pantalla completa: la cámara enfoca a quien habla y el resto
 * de la interfaz se retira. Un toque en cualquier sitio sigue el texto; con
 * respuestas a la vista solo valen los botones, para no elegir sin querer.
 */
export default function DialogueBox({ dialogue, onAdvance, onChoose, onPause }: Props) {
  const written = dialogue.revealed >= dialogue.text.length;
  const { options } = dialogue;
  const box = usePeel<HTMLDivElement>();
  const list = useRef<HTMLDivElement>(null);
  // El toque que abrió la charla termina aquí encima: ese clic no cuenta. Sin
  // esto el texto salía entero de golpe y nadie llegaba a oír la voz.
  const pressedHere = useRef(false);
  useEffect(() => {
    list.current?.querySelector('[data-cursor="true"]')?.scrollIntoView({ block: "nearest" });
  }, [dialogue.cursor, options]);

  // Con muchas respuestas la caja taparía a quien habla: van en lista, a la derecha.
  const many = (options?.length ?? 0) > 4;
  const answers = options && (
    <div ref={list} className={cn("talk-options", many && "is-side")} role="group" aria-label="Respuestas">
              {options.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  data-kind={option.kind ?? "chat"}
                  data-cursor={index === dialogue.cursor}
                  className={cn("talk-option", index === dialogue.cursor && "is-current")}
                  style={{ animationDelay: `${index * 45}ms` }}
                  onClick={() => onChoose(option.id)}
                >
                  <OptionIcon kind={option.kind ?? "chat"} />
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          );

  return (
    <div className="talk-layer" role="dialog" aria-label={`Conversación con ${dialogue.speaker}`}>
      {!options && <button type="button" className="talk-catcher" aria-label="Seguir la conversación" 
          onPointerDown={() => { pressedHere.current = true; }}
          onClick={(event) => {
            if (event.detail !== 0 && !pressedHere.current) return;
            pressedHere.current = false;
            onAdvance();
          }}
        />}
      <button type="button" className="hud-btn talk-pause" onClick={onPause} aria-label="Pausa"><PauseIcon className="h-4 w-4" /></button>
      {many && answers}
      <div className="talk-stage">
        <div ref={box} className="talk-box">
          <div className="talk-name" style={{ background: dialogue.tone }}>
            <b>{dialogue.speaker}</b> <span className="talk-role">{dialogue.role}</span>
          </div>
          {/* El texto completo reserva el alto: la caja no salta al escribirse. */}
          <p className="talk-text">
            <span aria-hidden="true">{dialogue.text.slice(0, dialogue.revealed)}</span>
            <span aria-hidden="true" className="invisible">{dialogue.text.slice(dialogue.revealed)}</span>
            <span className="sr-only" aria-live="polite">{written ? dialogue.text : ""}</span>
          </p>
          {!many && answers}
          <div className="talk-foot">
            {dialogue.pages > 1 && (
              <span className="talk-pages" role="img" aria-label={`Página ${dialogue.page} de ${dialogue.pages}`}>
                {pageDots(dialogue.page, dialogue.pages).dots.map((dot, i) => <i key={i} className={`is-${dot}`} />)}
              </span>
            )}
            {written && !options && <span className="talk-next" aria-hidden="true" />}
          </div>
        </div>
      </div>
    </div>
  );
}
