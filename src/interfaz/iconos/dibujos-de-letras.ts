// Los dibujos de los iconos de los objetivos de la economía, las letras y la sociedad (de Economía y empresa a Tema general): el contenido del <svg> (solo los trazos) de cada id de
// `config/parametros/catalogo_iconos_objetivo.json`, en su orden. Son propios, de línea y de la retícula de 24 × 24, y son los de la
// maqueta `docs/areas/PANT/maquetas/catalogo-iconos.html` (una prueba lo comprueba). Los reúne `dibujos.ts`.

/** Pares `[id, contenido del <svg>]`. Son pares y no un objeto porque un id como «datos», como clave, lo niega `id-denylist`. */
export const DIBUJOS_DE_LETRAS: readonly (readonly [string, string])[] = [
  // Economía y empresa
  [
    'moneda',
    '<circle cx="12" cy="12" r="9.5"/><path d="M15 9.5c-.8-1-2-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3.3 6 1.8 6 4.6 0 1.3-1.3 2.2-3 2.2-1.2 0-2.4-.5-3.2-1.5M12 5.5V8M12 16v2.5"/>',
  ],
  ['crecimiento', '<path d="M3 3v18h18M7 15l4-4 3 3 6-6M16 8h4v4"/>'],
  [
    'maletin',
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
  ],
  ['etiqueta', '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>'],
  [
    'contabilidad',
    '<rect x="5" y="2.5" width="14" height="19" rx="2"/><rect x="8" y="5.5" width="8" height="3"/><circle cx="9" cy="12.3" r="0.5"/><circle cx="12" cy="12.3" r="0.5"/><circle cx="15" cy="12.3" r="0.5"/><circle cx="9" cy="15.5" r="0.5"/><circle cx="12" cy="15.5" r="0.5"/><circle cx="15" cy="15.5" r="0.5"/><circle cx="9" cy="18.7" r="0.5"/><circle cx="12" cy="18.7" r="0.5"/><circle cx="15" cy="18.7" r="0.5"/>',
  ],
  ['marketing', '<path d="M4 10v4h3l8 4V6L7 10z"/><path d="M18 9.5c1.3 1.2 1.3 3.8 0 5M7 14l1.5 5h2.5l-1-4.5"/>'],
  [
    'comercio',
    '<path d="M2.5 4h3l2.5 11h10.5l2-8H6.5"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  ],
  [
    'banca',
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 9v1.5M12 13.5V15M9 12h1.5M13.5 12H15"/>',
  ],
  [
    'estadistica-economica',
    '<path d="M5 5v3M5 15v3M12 3v2M12 13v4M19 7v3M19 16v3"/><rect x="3.25" y="8" width="3.5" height="7"/><rect x="10.25" y="5" width="3.5" height="8"/><rect x="17.25" y="10" width="3.5" height="6"/>',
  ],
  [
    'emprendimiento',
    '<path d="M12 2c3 2 5 6 5 10l-2 3H9l-2-3c0-4 2-8 5-10z"/><circle cx="12" cy="9" r="1.5"/><path d="M7.5 11.5l-3 4 3.5-.5M16.5 11.5l3 4-3.5-.5M10 18l2 4 2-4"/>',
  ],
  // Derecho
  [
    'balanza',
    '<path d="M12 3v18M7 21h10M5 6h14"/><path d="M5 6l-3 7M5 6l3 7M2 13h6a3 3 0 0 1-6 0zM19 6l-3 7M19 6l3 7M16 13h6a3 3 0 0 1-6 0z"/>',
  ],
  [
    'mazo',
    '<g transform="rotate(45 12 12)"><rect x="5" y="3.5" width="14" height="6" rx="1.5"/><path d="M12 9.5v10"/></g><path d="M4 21h8"/>',
  ],
  ['contrato', '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h4"/>'],
  ['columnas', '<path d="M3 9l9-5 9 5z"/><path d="M6 11v7M10 11v7M14 11v7M18 11v7M4 18h16M3 21h18"/>'],
  ['penal', '<path d="M4 21V10a8 8 0 0 1 16 0v11z"/><path d="M8 3.1V21M12 2v19M16 3.1V21"/>'],
  [
    'civil',
    '<path d="M3 11l9-8 9 8M5 10v10h14V10"/><circle cx="12" cy="13" r="1.8"/><path d="M8.5 19c0-2 1.5-3.2 3.5-3.2s3.5 1.2 3.5 3.2"/>',
  ],
  [
    'laboral',
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M10 6h4"/><circle cx="12" cy="10.5" r="2.5"/><path d="M7.5 18c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4"/>',
  ],
  ['internacional', '<path d="M5 21V3M5 4h13l-2.5 4 2.5 4H5"/>'],
  ['propiedad', '<circle cx="7.5" cy="15.5" r="3.5"/><path d="M10 13l9-9M16 7l2.5 2.5M13.5 9.5L16 12"/>'],
  ['constitucion', '<path d="M9 3h9v14a3 3 0 0 1-3 3H6a3 3 0 0 0 3-3V3z"/><path d="M12 8h3.5M12 11.5h3.5M12 15h2"/>'],
  // Filosofía
  ['pregunta', '<circle cx="12" cy="12" r="9.5"/><path d="M9 9.5a3 3 0 1 1 4.4 2.6c-.9.5-1.4 1.1-1.4 2.2M12 17h.01"/>'],
  ['argumento', '<path d="M3 8h14M13 4l4 4-4 4M21 16H7M11 12l-4 4 4 4"/>'],
  ['idea', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'],
  [
    'dualidad',
    '<circle cx="12" cy="12" r="9.5"/><path d="M12 2.5a4.75 4.75 0 0 1 0 9.5 4.75 4.75 0 0 0 0 9.5"/><path d="M12 7.25h.01M12 16.75h.01"/>',
  ],
  [
    'politica',
    '<path d="M8.5 11V4.5h7V11"/><path d="M10.5 7.5l1.2 1.2 2-2.4"/><rect x="4" y="11" width="16" height="9" rx="1.5"/><path d="M9 14.5h6"/>',
  ],
  ['estetica', '<path d="M6 4h12l4 5-10 12L2 9z"/><path d="M2 9h20M9 4L7 9l5 12M15 4l2 5-5 12"/>'],
  [
    'mente',
    '<path d="M7.5 21v-4A8 8 0 0 1 4 10.5 7.5 7.5 0 0 1 11.5 3 7.5 7.5 0 0 1 19 10.5l1.5 3-2 .8V17a2 2 0 0 1-2 2H14v2"/><circle cx="11.5" cy="10" r="2.2"/>',
  ],
  ['filosofia-antigua', '<path d="M9 3h6M10 3v3c-3 1-4 4-4 7 0 4 2 6 6 6s6-2 6-6c0-3-1-6-4-7V3M9 21h6M12 19v2"/>'],
  ['existencialismo', '<path d="M12 21v-9M12 12L6 5M12 12l6-7M6 9V5h4M14 5h4v4"/>'],
  [
    'religion',
    '<rect x="9" y="11" width="6" height="10" rx="1"/><path d="M12 9v2M12 3c2 2.5 2.5 4 2.5 5.5A2.5 2.5 0 0 1 9.5 8.5C9.5 7 10 5.5 12 3z"/>',
  ],
  // Historia y geografía
  ['arena', '<path d="M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9"/>'],
  ['globo', '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19"/>'],
  ['brujula', '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'],
  ['castillo', '<path d="M4 21V9h3v2h2.5V9h5v2H17V9h3v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>'],
  ['antiguedad', '<path d="M3 20L12 4l9 16z"/><path d="M7.5 12h9M5.5 16h13"/>'],
  ['edad-moderna', '<path d="M3 15h18l-3 5H6zM12 3v12"/><path d="M12 4c4 1 6 5 6 9h-6M12 6c-3 1-5 4-5 7h5"/>'],
  [
    'siglo-xx',
    '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8l8-5"/><circle cx="8.5" cy="14" r="2.5"/><path d="M14.5 12h3.5M14.5 15h3.5"/>',
  ],
  ['cartografia', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'],
  [
    'clima',
    '<path d="M7 15.5a4 4 0 1 1 .8-7.9 5.5 5.5 0 0 1 10.4 1.7 3.3 3.3 0 0 1-.7 6.2z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>',
  ],
  [
    'arqueologia',
    '<path d="M12 12c0-1.4 1.6-2 2.6-1.2 1.4 1.1 1 3.4-.8 4.3-2.4 1.2-5.4-.3-6-3-.8-3.5 2-6.6 5.4-6.6 4.3 0 7.4 4 6.6 8.2"/><path d="M4 20c4 1.5 12 1.5 16 0"/>',
  ],
  // Lenguas y literatura
  ['libro', '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>'],
  [
    'dialogo',
    '<path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 9h8M8 12h5"/>',
  ],
  ['pluma', '<path d="M20 3c-9 0-14 6-14 14 6 0 13-5 14-14z"/><path d="M6 17l-3 4M9.5 13.5h5"/>'],
  ['letras', '<path d="M3 19L8.5 5 14 19M5 14h7"/><circle cx="18" cy="15.5" r="2.5"/><path d="M20.5 13v6.5"/>'],
  [
    'filologia-inglesa',
    '<path d="M8.5 21V8M15.5 21V8M8.5 8L12 2l3.5 6zM7 21h10"/><circle cx="12" cy="12" r="2.2"/><path d="M12 10.8V12h1M10.5 17h3M10.5 19h3"/>',
  ],
  [
    'poesia',
    '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 6.5h7M9.5 9.5h5M8.5 12.5h7M12 19c-1.6-1.2-2.4-2-2.4-3 0-.8.6-1.3 1.3-1.3.5 0 .9.2 1.1.6.2-.4.6-.6 1.1-.6.7 0 1.3.5 1.3 1.3 0 1-.8 1.8-2.4 3z"/>',
  ],
  [
    'teatro',
    '<path d="M4 4h16v8a8 8 0 0 1-16 0z"/><path d="M8 9.5c1-1 2-1 3 0M13 9.5c1-1 2-1 3 0M8.5 14c1 2 5 2 7 0"/>',
  ],
  [
    'linguistica',
    '<path d="M12 6L6 10M12 6L18 10M6 13L3 17.5M6 13L9 17.5M18 13L15 17.5M18 13L21 17.5"/><rect x="10" y="3" width="4" height="3" rx=".6"/><rect x="4" y="10" width="4" height="3" rx=".6"/><rect x="16" y="10" width="4" height="3" rx=".6"/><rect x="1" y="17.5" width="4" height="3" rx=".6"/><rect x="7" y="17.5" width="4" height="3" rx=".6"/><rect x="13" y="17.5" width="4" height="3" rx=".6"/><rect x="19" y="17.5" width="4" height="3" rx=".6"/>',
  ],
  [
    'traduccion',
    '<rect x="2.5" y="3" width="9" height="11" rx="1.5"/><path d="M5 6.5h4M5 9h4M5 11.5h2"/><rect x="12.5" y="10" width="9" height="11" rx="1.5"/><path d="M15 13.5h4M15 16h4M15 18.5h2"/><path d="M15 4c3 0 5 1.5 5 4.5M18 7l2 2 2-2"/>',
  ],
  [
    'retorica',
    '<path d="M12 3a2 2 0 0 1 2 2v3a2 2 0 0 1-4 0V5a2 2 0 0 1 2-2z"/><path d="M7.5 10a4.5 4.5 0 0 0 9 0M12 14.5V19M8.5 19h7"/>',
  ],
  // Arte y música
  ['nota', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
  [
    'paleta',
    '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.3.3-2.8 1.8-2.8H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><path d="M7.5 11h.01M10 7.5h.01M15 7.5h.01"/>',
  ],
  ['lapiz', '<path d="M3 21l1.5-5.5L16 4l4 4L8.5 19.5z"/><path d="M13 7l4 4"/>'],
  ['camara', '<path d="M3 8h4l1.5-3h7L17 8h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>'],
  [
    'escultura',
    '<ellipse cx="12" cy="7.2" rx="3.3" ry="4.2"/><path d="M10.5 11.2v2M13.5 11.2v2M4.5 17c0-2.2 2-3.4 5.5-3.7M19.5 17c0-2.2-2-3.4-5.5-3.7"/><rect x="4.5" y="17" width="15" height="4.5" rx=".5"/>',
  ],
  ['arquitectura', '<path d="M5 21V8h6V3h8v18zM3 21h18"/><path d="M14 7h2M14 11h2M14 15h2M8 12h1M8 16h1"/>'],
  [
    'cine',
    '<rect x="3" y="10" width="18" height="11" rx="1.5"/><g transform="rotate(-8 3 9)"><rect x="3" y="5" width="18" height="4"/><path d="M8 5L6 9M13 5l-2 4M18 5l-2 4"/></g>',
  ],
  ['danza', '<circle cx="12" cy="4" r="1.8"/><path d="M12 6.5v7M12 9L6 6.5M12 9l6-3M12 13.5l-3 7M12 13.5l4 3-1 4.5"/>'],
  [
    'diseno',
    '<path d="M5 18C5 9 12 6 19 6"/><rect x="3" y="17" width="4" height="4"/><rect x="17" y="4" width="4" height="4"/><circle cx="11" cy="6.5" r="1"/>',
  ],
  ['historia-del-arte', '<rect x="3" y="3" width="18" height="14" rx="1"/><path d="M3 14l5-4 4 3 3-2 6 4M9 21h6"/>'],
  // Psicología y educación
  [
    'cerebro',
    '<path d="M12 4.5a3.5 3.5 0 0 0-6.6 1.6A3.8 3.8 0 0 0 4 12.5a3.5 3.5 0 0 0 2.3 3.3A3.5 3.5 0 0 0 12 18.5z"/><path d="M12 4.5a3.5 3.5 0 0 1 6.6 1.6A3.8 3.8 0 0 1 20 12.5a3.5 3.5 0 0 1-2.3 3.3A3.5 3.5 0 0 1 12 18.5"/><path d="M12 18.5V21"/>',
  ],
  ['birrete', '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>'],
  ['pizarra', '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 9h6M7 12h3"/>'],
  [
    'personas',
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 4.5 2 4.5 5"/>',
  ],
  ['aprendizaje', '<path d="M12 21V11M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11c0-4 2-6 6-6 0 4-2 6-6 6zM7 21h10"/>'],
  [
    'desarrollo-infantil',
    '<rect x="3" y="14" width="8" height="7"/><rect x="13" y="14" width="8" height="7"/><rect x="8" y="7" width="8" height="7"/>',
  ],
  ['orientacion', '<path d="M12 3v18M12 5h7l2 2-2 2h-7zM12 12H5l-2 2 2 2h7z"/>'],
  [
    'neuropsicologia',
    '<path d="M10.2 10.2L6 6H3.5M6 6V3.5M13.8 10.2L17.5 6.5H20M17.5 6.5V4M10.2 13.8L6.5 17.5H4M12 14.5V18"/><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="19.5" r="1.5"/>',
  ],
  ['comunicacion', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'],
  ['pedagogia', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4M10 8h6M10 12h6"/>'],
  // Tema general
  ['tema-general', '<path d="M3 6a1 1 0 0 1 1-1h5l2 2.5h9a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>'],
  ['lupa', '<circle cx="10.5" cy="10.5" r="7"/><path d="M15.5 15.5L21 21"/>'],
  ['nota-adhesiva', '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6"/>'],
  ['lista', '<path d="M4 6l2 2 3-3M12 7h8M4 14l2 2 3-3M12 15h8"/>'],
  ['ejercicios', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'],
  ['resumen', '<path d="M12 3v7M9 7l3 3 3-3M12 21v-7M9 17l3-3 3 3M5 12h14"/>'],
];
