import type { Act } from "../dialogue/acts";

/** Dibujo de cada tarjeta de capítulo, plano y con los colores del juego. */
export const ACT_ART: Record<Act["id"], string> = {
  // Casco prestado, demasiado grande, sobre dos orejas.
  recluta: `<svg viewBox="0 0 200 130" aria-hidden="true">
<circle cx="100" cy="66" r="58" fill="#f3b04a"/>
<path d="M66 64c-18-6-26 4-24 16s16 16 26 8zM134 64c18-6 26 4 24 16s-16 16-26 8z" fill="#b98d68"/>
<path d="M62 78a38 34 0 0 0 76 0z" fill="#d8b08a"/>
<circle cx="85" cy="88" r="4" fill="#3a2c21"/><circle cx="115" cy="88" r="4" fill="#3a2c21"/>
<path d="M95 97h10l-5 6z" fill="#7a4a33"/>
<path d="M58 72a42 44 0 0 1 84 0z" fill="#d2442f"/>
<path d="M94 28h12v44H94z" fill="#b5341f"/>
<rect x="44" y="70" width="112" height="10" rx="5" fill="#b5341f"/>
<path d="M84 44h32v14c0 9-8 13-16 16-8-3-16-7-16-16z" fill="#ffe3a6"/>
<text x="100" y="62" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="16" fill="#7d2a10">19</text>
</svg>`,
  // Araucarias con su copa de paraguas, los Andes detrás y un pudú que mira.
  bosque: `<svg viewBox="0 0 200 130" aria-hidden="true">
<defs><clipPath id="acto-bosque"><circle cx="100" cy="66" r="62"/></clipPath></defs>
<g clip-path="url(#acto-bosque)">
<path d="M30 0h140v130H30z" fill="#f6cf8a"/><circle cx="104" cy="48" r="20" fill="#f3903f"/>
<path d="M20 110 62 52l20 24 24-36 28 40 14-16 40 46z" fill="#7f9fa3"/><path d="m62 52 9 11-8 4-9-4zM106 40l10 15-10 5-9-6z" fill="#fff6e4"/>
<path d="M30 92c30-10 60-6 80-2s40 2 62-6v50H30z" fill="#4f8a55"/><path d="M30 112c40-10 90-8 142 0v20H30z" fill="#3d7347"/>
<g transform="translate(62 42) scale(0.95)"><path d="M-3 0h6l2 62h-10z" fill="#7a5a3c"/><g fill="#2f6242"><path d="M-17-9a17 9 0 0 1 34 0z"/><path d="M-27 2a27 10 0 0 1 54 0z"/><path d="M-33 14a33 11 0 0 1 66 0z"/></g><g fill="#3f7a50"><path d="M-17-9a17 9 0 0 1 17-9v9zM-27 2A27 10 0 0 1 0-8V2zM-33 14A33 11 0 0 1 0 3v11z"/></g></g>
<g transform="translate(143 48) scale(0.8)"><path d="M-3 0h6l2 62h-10z" fill="#7a5a3c"/><g fill="#2f6242"><path d="M-17-9a17 9 0 0 1 34 0z"/><path d="M-27 2a27 10 0 0 1 54 0z"/><path d="M-33 14a33 11 0 0 1 66 0z"/></g><g fill="#3f7a50"><path d="M-17-9a17 9 0 0 1 17-9v9zM-27 2A27 10 0 0 1 0-8V2zM-33 14A33 11 0 0 1 0 3v11z"/></g></g>
<g fill="#8a4f2c"><path d="M88 96c0-7 6-9 13-9h8c3-1 4-4 5-9l6-1c5 1 7 4 9 7-1 3-5 3-8 3-1 7-3 12-8 14v11h-3v-10H99v10h-3v-10c-5 0-8-2-8-6z"/><path d="M114 78c-3-2-4-5-3-8 3 1 5 3 6 7z"/></g>
<path d="m117 77-1-7m4 7 1-6" stroke="#5a3520" stroke-width="1.6" stroke-linecap="round"/><circle cx="121" cy="81" r="1.3" fill="#2a1c12"/>
</g></svg>`,
  // Un surtidor y un armario de servidores, cada uno con su fuego; en medio, un cactus que no opina.
  letras: `<svg viewBox="0 0 200 130" aria-hidden="true">
<defs><clipPath id="acto-letras"><circle cx="100" cy="66" r="62"/></clipPath></defs>
<g clip-path="url(#acto-letras)">
<path d="M30 0h70v130H30z" fill="#f6b25a"/><path d="M100 0h70v130h-70z" fill="#5f86a8"/><path d="M30 104h140v30H30z" fill="#c9a06a"/><path d="M100 104h70v30h-70z" fill="#a98458"/>
<path d="M54 46h30v60H54z" fill="#c9402f"/><path d="M50 102h38v6H50zM50 42h38v6H50z" fill="#8f2a1f"/><rect x="59" y="53" width="20" height="14" rx="2" fill="#fff3dc"/><path d="M69 72c7 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-6 4-9l3 3z" fill="#ffd35c"/>
<path d="M84 58c9 0 9 6 9 14v16c0 5-7 5-7 0" fill="none" stroke="#4a2a22" stroke-width="3" stroke-linecap="round"/>
<rect x="116" y="38" width="32" height="70" rx="3" fill="#2f3b52"/><path d="M121 46h22v9h-22zM121 59h22v9h-22zM121 90h22v9h-22z" fill="#4f6286"/><g fill="#7ff0b0"><circle cx="125" cy="50.5" r="1.8"/><circle cx="125" cy="63.5" r="1.8"/></g><circle cx="125" cy="94.5" r="1.8" fill="#ff6a4a"/>
<path d="m134 68-7 11h6l-3 10 10-13h-6l4-8z" fill="#ffe14a"/>
<path d="M96 66a4.5 4.5 0 0 1 9 0v40h-9zM88 76a3.5 3.5 0 0 1 7 0v6h3v6h-5c-3 0-5-2-5-5zM113 70a3.5 3.5 0 0 0-7 0v8h-3v6h5c3 0 5-2 5-5z" fill="#4f8f5c"/><circle cx="100.5" cy="61" r="3.4" fill="#f4a6b8"/><circle cx="98.4" cy="74" r="1.1" fill="#21301f"/><circle cx="102.8" cy="74" r="1.1" fill="#21301f"/>
</g></svg>`,
  // Dos patas levantan una barra. Lo que pesa, en medio, es un corazón.
  voluntad: `<svg viewBox="0 0 200 130" aria-hidden="true">
<circle cx="100" cy="66" r="58" fill="#8ccab0"/><path d="M46 92a58 58 0 0 0 108 0z" fill="#5fa88a"/>
<path d="M76 122V74c0-5 12-5 12 0v48zM112 122V74c0-5 12-5 12 0v48z" fill="#b98d68"/><path d="M74 104h16v20H74z" fill="#d2442f"/><path d="M110 104h16v20h-16z" fill="#2f9460"/><path d="M74 104h16v5H74zM110 104h16v5h-16z" fill="#ffe3a6"/>
<rect x="40" y="62" width="120" height="7" rx="3.5" fill="#59667c"/><g fill="#2f3b52"><rect x="46" y="42" width="11" height="47" rx="4"/><rect x="143" y="42" width="11" height="47" rx="4"/></g><g fill="#48587a"><rect x="35" y="50" width="9" height="31" rx="4"/><rect x="156" y="50" width="9" height="31" rx="4"/></g>
<path d="M73 68c0-7 18-7 18 0v5c0 6-18 6-18 0zM109 68c0-7 18-7 18 0v5c0 6-18 6-18 0z" fill="#d8b08a"/>
<path d="M100 58C88 48 82 41 82 33c0-10 13-13 18-3 5-10 18-7 18 3 0 8-6 15-18 25z" fill="#e0452f"/><path d="M88 33c0-4 3-6 6-5" fill="none" stroke="#ffd9c8" stroke-width="3" stroke-linecap="round"/>
</svg>`,
  // Chimeneas apagándose al fondo, tierra gris y tres setas que no pidieron permiso.
  cenizas: `<svg viewBox="0 0 200 130" aria-hidden="true">
<defs><clipPath id="acto-cenizas"><circle cx="100" cy="66" r="62"/></clipPath></defs>
<g clip-path="url(#acto-cenizas)">
<path d="M30 0h140v130H30z" fill="#e8b48a"/><circle cx="128" cy="40" r="17" fill="#f6d48a"/>
<path d="M58 30c-12-2-14-16 0-16 2-10 18-10 20-1 12-3 16 13 4 17z" fill="#8d8792"/><path d="M78 26c-7-1-8-9 0-10 2-6 12-5 12 1 7 0 7 9 0 9z" fill="#a8a2ac"/>
<path d="M52 34h13l3 62H49zM74 46h12l3 50H71z" fill="#8a4a3a"/><path d="M52 34h13l.6 8H51.6zM74 46h12l.5 7H73.5z" fill="#f2e2c4"/><path d="M40 70h62v34H40z" fill="#6f4138"/><path d="M48 78h9v9h-9zM63 78h9v9h-9zM78 78h9v9h-9z" fill="#ffcf6a"/>
<path d="M30 96c30-9 62-5 88-2s38 1 56-4v44H30z" fill="#8f8780"/><path d="M30 112c40-9 96-7 144 0v22H30z" fill="#6f6862"/>
<path d="M115 76h14l3 30h-20z" fill="#fbf1de"/><path d="M94 80a28 24 0 0 1 56 0c0 5-56 5-56 0z" fill="#e0523a"/><g fill="#fff3dc"><circle cx="108" cy="71" r="4"/><circle cx="122" cy="63" r="5"/><circle cx="137" cy="72" r="4"/></g>
<circle cx="118" cy="90" r="1.8" fill="#3a2c21"/><circle cx="126" cy="90" r="1.8" fill="#3a2c21"/><path d="M119 95c2 2 4 2 6 0" fill="none" stroke="#3a2c21" stroke-width="1.5" stroke-linecap="round"/>
<path d="M92 96h7l2 14H90z" fill="#fbf1de"/><path d="M82 98a14 12 0 0 1 28 0c0 3-28 3-28 0z" fill="#e0a23a"/><path d="M147 98h6l2 12h-10z" fill="#fbf1de"/><path d="M138 100a12 10 0 0 1 24 0c0 3-24 3-24 0z" fill="#5fb0a6"/>
</g></svg>`,
  // Un bosque de pie y, del revés bajo el agua, el que se perdió. Tres cascos en la orilla.
  raices: `<svg viewBox="0 0 200 130" aria-hidden="true">
<defs><clipPath id="acto-raices"><circle cx="100" cy="66" r="62"/></clipPath></defs>
<g clip-path="url(#acto-raices)">
<path d="M30 0h140v72H30z" fill="#f3d9a4"/><circle cx="138" cy="26" r="11" fill="#f7b25c"/><path d="M30 60l26-26 16 15 22-27 24 25 18-14 40 29v12H30z" fill="#a8b9a0"/><path d="M94 22l-9 11 6-1 4 4 5-5 4 1z" fill="#fff9ec"/>
<path d="M30 72h140v62H30z" fill="#2f5f7a"/>
<g><g fill="#7a5238"><path d="M67 34h6v38h-6zM98 24h7v48h-7zM130 40h5v32h-5z"/></g>
<g fill="#3f7f4c"><path d="M50 36q20-16 40 0-20-5-40 0zM54 27q16-13 32 0-16-4-32 0zM59 19q11-9 22 0-11-3-22 0z"/><path d="M77 28q24-18 49 0-24-6-49 0zM82 17q19-15 39 0-19-5-39 0zM88 7q13-11 27 0-13-3-27 0z"/><path d="M116 43q16-13 33 0-16-4-33 0zM120 35q12-10 25 0-12-3-25 0z"/></g></g>
<g transform="matrix(1 0 0 -1 0 144)" opacity="0.34"><g fill="#16394c"><path d="M67 34h6v38h-6zM98 24h7v48h-7zM130 40h5v32h-5z"/><path d="M50 36q20-16 40 0-20-5-40 0zM54 27q16-13 32 0-16-4-32 0z"/><path d="M77 28q24-18 49 0-24-6-49 0zM82 17q19-15 39 0-19-5-39 0z"/><path d="M116 43q16-13 33 0-16-4-33 0z"/></g></g>
<g stroke="#8fc0d4" stroke-width="2" stroke-linecap="round" opacity="0.7"><path d="M52 84h20M118 82h24M84 98h26M58 110h16M126 104h14"/></g>
<path d="M30 69h140v5H30z" fill="#c9a36e"/>
<g stroke="#3a2c21" stroke-width="1"><path d="M79 70a7 7 0 0 1 14 0z" fill="#c9473a"/><path d="M106 70a7 7 0 0 1 14 0z" fill="#2f6fae"/><path d="M146 70a7 7 0 0 1 14 0z" fill="#2f9460"/></g>
</g></svg>`,
};
