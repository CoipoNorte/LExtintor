import { useState } from "react";
import { cn } from "@/utils/cn";
import { knowledge, PER_DAY, TOPICS, type Question } from "@/game/rules/knowledge";
import { MenuSection } from "../ui/Menu";

/** Tres preguntas al día y, debajo, cuánto se sabe de cada tema. */
export default function KnowledgeLeaf({ onFinish }: { onFinish: () => void }) {
  const [told, setTold] = useState<{ question: Question; options: string[]; pick: string } | null>(null);
  const [, refresh] = useState(0);
  const shown = told ?? knowledge.current, topic = TOPICS.find((t) => t.id === shown?.question.topic), n = told ? knowledge.done : knowledge.done + 1;
  const answer = (pick: string) => {
    const now = knowledge.current;
    if (told || !now) return;
    knowledge.answer(pick);
    setTold({ ...now, pick });
    if (knowledge.finished) onFinish();
  };
  return (
    <div className="space-y-3">
      {shown && topic ? (
        <section className="quiz-card" style={{ ["--topic" as string]: topic.color }}>
          <p className="quiz-topic"><b>{topic.label}</b><span>{n} de {PER_DAY}</span></p>
          <h3>{shown.question.q}</h3>
          <div className="quiz-options">
            {shown.options.map((option) => (
              <button key={option} type="button" disabled={!!told} onClick={() => answer(option)} className={cn(told && option === shown.question.right && "is-right", told && option === told.pick && option !== shown.question.right && "is-wrong")}>{option}</button>
            ))}
          </div>
          {told && (
            <div role="status">
              <p className="quiz-note"><b>{told.pick === told.question.right ? "¡Eso es!" : "Casi."}</b> {told.question.note}</p>
              <button type="button" className="pill" onClick={() => { setTold(null); refresh((k) => k + 1); }}>{knowledge.finished ? "Ver lo que sé" : "Siguiente"}</button>
            </div>
          )}
        </section>
      ) : <p className="quiz-done"><b>Hoy, {knowledge.hits} de {PER_DAY}.</b> Mañana hay tres nuevas; lo que falló vuelve a salir.</p>}
      <MenuSection title="Lo que sabes">
        <ul className="agenda-rows">
          {knowledge.board.map(({ id, label, color, known, total }) => (
            <li key={id}><div><b>{label}<span>{known} de {total}</span></b><div className="bag-meter" aria-hidden="true"><i style={{ width: `${(known / total) * 100}%`, background: color }} /></div></div></li>
          ))}
        </ul>
        <p className="set-note px-1">Cuenta lo que acertaste la última vez que salió.</p>
      </MenuSection>
    </div>
  );
}
