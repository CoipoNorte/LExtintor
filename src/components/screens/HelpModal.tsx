import { useState } from "react";
import type { InstallOptions } from "@/pwa";
import { serves } from "@/game/rules/coach";
import { keyNames } from "@/game/input/controls";
import { IDEAL_EXTINGUISHER, type FireType } from "@/game/rules/extinguishers";
import { answer, findQuestions, questionsAt, TOPICS, type Place, type Question } from "@/game/dialogue/faq";
import ExtinguisherMark from "../ui/ExtinguisherMark";
import InstallButton from "../settings/InstallButton";
import ResetData from "../settings/ResetData";
import { MenuHeader, Modal, Tabs } from "../ui/Menu";
import { ExtinguisherIcon, FlameIcon, HelpIcon, JoystickIcon, PlayIcon, RabbitIcon, StairsIcon } from "../ui/Icons";

type Tab = "start" | "fires" | "ask";
const TABS = [{ id: "start", label: "Empezar", icon: PlayIcon }, { id: "fires", label: "Fuegos", icon: FlameIcon }, { id: "ask", label: "Preguntas", icon: HelpIcon }] as const;
const FIRES: ReadonlyArray<{ type: FireType; what: string; never: string }> = [
  { type: "A", what: "Madera, papel y tela", never: "El CO₂ no enfría la brasa: vuelve a prender." },
  { type: "B", what: "Gasolina y otros líquidos", never: "Agua nunca: el líquido flota y lleva las llamas a otra parte." },
  { type: "C", what: "Aparatos con corriente", never: "Agua nunca: conduce la electricidad." },
  { type: "D", what: "Metales que arden", never: "Con agua o CO₂ arden con más fuerza." },
  { type: "K", what: "Aceite y grasa de cocina", never: "Agua nunca: salta una llamarada." },
];

function Faq({ list, open }: { list: readonly Question[]; open?: boolean }) {
  const keys = keyNames();
  return <div className="faq">{list.map((q, i) => <details key={q.id} open={open && i === 0}><summary>{q.q}</summary><p>{answer(q, keys)}</p></details>)}</div>;
}

/** Cómo jugar: lo básico, qué apaga qué y las dudas de siempre. En partida empieza por las de donde se está. */
export default function HelpModal({ install, place, onSteps, onClose }: { install: InstallOptions; place?: Place; /** Empieza el curso guiado; solo en un mapa abierto. */ onSteps?: () => void; onClose: () => void }) {
  // Para pruebas: cinco toques en el título descubren el borrado de datos.
  const [taps, setTaps] = useState(0);
  const [tab, setTab] = useState<Tab>(place && place !== "zone" ? "ask" : "start");
  const [text, setText] = useState("");
  const keys = keyNames(), found = findQuestions(text, keys);
  const steps = [
    { title: "Muévete", body: `Con ${keys.move}.`, icon: JoystickIcon, tone: "#cfe0d2" },
    { title: "Elige bien", body: `Cada fuego tiene su letra. Junto a otro extintor, mantén ${keys.swap} para cambiar el tuyo.`, icon: FlameIcon, tone: "#f9deab" },
    { title: "Apaga a un par de pasos", body: `Mantén ${keys.spray} hasta que se apague. Muy cerca, el calor no te deja.`, icon: ExtinguisherIcon, tone: "#f7cdb8" },
    { title: "Calma y conversa", body: `Con ${keys.act} calmas a quien se asusta, hablas y usas las cosas.`, icon: RabbitIcon, tone: "#d8d3ec" },
    { title: "Sube", body: "En el Edificio X, la escalera se abre cuando no queda ningún foco.", icon: StairsIcon, tone: "#e8d8b8" },
  ];
  return (
    <Modal label="Cómo jugar">
      <div onClick={() => setTaps((n) => n + 1)}>
        <MenuHeader icon={HelpIcon} tone="bg-[#b9c9e6]" title="Cómo jugar" subtitle={place ? "La partida te espera en pausa." : "Lo justo, y tus dudas resueltas."} onClose={onClose} />
      </div>
      <Tabs<Tab> label="Ayuda" value={tab} onChange={setTab} items={[...TABS]} />
      {tab === "start" && (
        <>
          {onSteps && <button type="button" className="steps-start" onClick={onSteps}><b>Aprender paso a paso</b><small>Hablar, entrar en edificios, encargos, Metro, bus… jugando.</small></button>}
          <ol className="space-y-2">
            {steps.map((step) => (
              <li key={step.title} className="list-card">
                <span className="list-icon" style={{ background: step.tone }}><step.icon className="h-5 w-5" /></span>
                <span><b>{step.title}</b><small>{step.body}</small></span>
              </li>
            ))}
          </ol>
          {!place && <InstallButton state={install.state} onInstall={() => void install.install()} onHelp={() => {}} />}
        </>
      )}
      {tab === "fires" && (
        <ul className="space-y-2">
          {FIRES.map(({ type, what, never }) => (
            <li key={type} className="list-card">
              <span className="list-icon" style={{ background: "#fff6e4" }}><svg viewBox="-7 -7 14 14" className="h-9 w-9" aria-hidden="true"><ExtinguisherMark type={IDEAL_EXTINGUISHER[type]} /></svg></span>
              <span><b>{type} · {what}</b><small><strong>Sirve {serves(type)}.</strong> {never}</small></span>
            </li>
          ))}
        </ul>
      )}
      {tab === "ask" && (
        <>
          <input type="search" className="faq-search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Busca tu duda: escalera, guardar…" aria-label="Buscar una duda" />
          {text.trim() ? found.length ? <Faq key={text} list={found} open /> : <p className="faq-none">Nada con esas palabras. Prueba con una sola, como «mapa» o «tiempo».</p>
            : <>
              {place && <section aria-label="Aquí se suele preguntar"><h3 className="faq-title">Aquí se suele preguntar</h3><Faq list={questionsAt(place)} /></section>}
              {TOPICS.map(({ title, list }) => { const rest = place ? list.filter((q) => !questionsAt(place).includes(q)) : list; return rest.length > 0 && <section key={title} aria-label={title}><h3 className="faq-title">{title}</h3><Faq list={rest} /></section>; })}
            </>}
        </>
      )}
      {taps >= 5 && <ResetData />}
    </Modal>
  );
}
