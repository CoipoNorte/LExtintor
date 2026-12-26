/**
 * Mantener pulsado es jugar, no seleccionar texto. El CSS lo quita en casi
 * todas partes; esto cubre lo que Safari y Firefox hacen por su cuenta.
 */
const typing = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("input, textarea, [contenteditable='true']");

export function blockSelection(doc: Document = document) {
  const stop = (event: Event) => { if (!typing(event.target)) event.preventDefault(); };
  for (const kind of ["selectstart", "contextmenu", "dragstart"]) doc.addEventListener(kind, stop);
  // Safari a veces selecciona sin avisar: si queda algo marcado, se suelta.
  doc.addEventListener("selectionchange", () => {
    const selection = doc.getSelection();
    if (selection && !selection.isCollapsed && !typing(doc.activeElement)) selection.removeAllRanges();
  });
}
