import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { Knowledge, KNOWLEDGE_KEY, PER_DAY, QUESTIONS, TOPICS } from "../src/game/rules/knowledge";
beforeEach(() => saved.clear());

it("cada pregunta tiene una sola respuesta buena, dos malas y su porqué", () => {
  expect(new Set(QUESTIONS.map((q) => q.q)).size).toBe(QUESTIONS.length);
  for (const q of QUESTIONS) { expect(new Set([q.right, ...q.wrong]).size, q.q).toBe(3); expect(q.note.length, q.q).toBeGreaterThan(15); }
  for (const t of TOPICS) expect(QUESTIONS.filter((q) => q.topic === t.id).length, t.label).toBeGreaterThanOrEqual(5);
});
it("tres al día y de temas distintos; mañana hay otras, y en dos semanas salen todas", () => {
  let day = 20000; const book = new Knowledge(() => day), out = new Set<string>();
  for (let d = 0; d < 14; d++, day++) {
    const topics = new Set<string>();
    for (let i = 0; i < PER_DAY; i++) { const { question, options } = book.current!; expect(options).toContain(question.right); expect(options.length).toBe(3); topics.add(question.topic); out.add(question.id); expect(book.answer(question.right)).toBe(true); }
    expect(topics.size).toBe(PER_DAY); expect(book.current).toBeNull(); expect(book.finished).toBe(true);
    expect(new Knowledge(() => day).finished).toBe(true);
  }
  expect(out.size).toBeGreaterThanOrEqual(QUESTIONS.length - 3);
  expect(book.board.reduce((n, t) => n + t.known, 0)).toBe(out.size);
});
it("fallar baja la cuenta y la pregunta vuelve pronto; un guardado roto no rompe nada", () => {
  let day = 20000; const book = new Knowledge(() => day), { question } = book.current!;
  expect(book.answer(question.wrong[0])).toBe(false);
  expect(book.board.find((t) => t.id === question.topic)).toMatchObject({ known: 0, seen: 1 });
  let back = 0; for (day = 20001; day < 20012 && !back; day++) for (let i = 0; i < PER_DAY; i++) { const now = book.current!; if (now.question.id === question.id) back = day; book.answer(now.question.right); }
  expect(back).toBeGreaterThan(0);
  saved.set(KNOWLEDGE_KEY, '{"seen":{"fuego-0":{"run":"x"}},"at":"ayer","ids":[1]}'); expect(new Knowledge(() => day).current).not.toBeNull();
});
