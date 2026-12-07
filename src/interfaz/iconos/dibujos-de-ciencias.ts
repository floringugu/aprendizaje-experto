// Los dibujos de los iconos de los objetivos de las ciencias y la técnica (de Matemáticas a Informática): el contenido del <svg> (solo los trazos) de cada id de
// `config/parametros/catalogo_iconos_objetivo.json`, en su orden. Son propios, de línea y de la retícula de 24 × 24, y son los de la
// maqueta `docs/areas/PANT/maquetas/catalogo-iconos.html` (una prueba lo comprueba). Los reúne `dibujos.ts`.

/** Pares `[id, contenido del <svg>]`. Son pares y no un objeto porque un id como «datos», como clave, lo niega `id-denylist`. */
export const DIBUJOS_DE_CIENCIAS: readonly (readonly [string, string])[] = [
  // Matemáticas
  ['limites', '<path d="M3 19c6 0 12-3 14-14"/><path d="M20 3v18"/>'],
  ['derivadas', '<path d="M4 19Q12 1 20 19"/><path d="M3 18L13 6.6"/><circle cx="8" cy="12.25" r="1.5"/>'],
  ['cadena', '<rect x="2.5" y="8" width="12" height="8" rx="4"/><rect x="9.5" y="8" width="12" height="8" rx="4"/>'],
  ['integral', '<path d="M15 3.5c-2.5 0-3 1.5-3 4V16.5c0 2.5-.5 4-3 4"/>'],
  ['serie', '<path d="M18 5H6l6 7-6 7h12"/>'],
  ['extremo', '<path d="M4 5c0 11 16 11 16 0"/><circle cx="12" cy="16" r="1.5"/><path d="M3 21h18"/>'],
  ['superficie', '<path d="M3 15l9-5 9 5-9 5z"/><path d="M12 3v7"/><circle cx="12" cy="14.5" r=".6"/>'],
  ['onda', '<path d="M2 12c3-8 6-8 9 0s6 8 9 0"/><path d="M2 20h20"/>'],
  ['vector', '<path d="M4 20L20 4M12 4h8v8"/>'],
  ['matriz', '<path d="M8 4H5v16h3M16 4h3v16h-3"/><path d="M10 9h.01M14 9h.01M10 15h.01M14 15h.01"/>'],
  [
    'dado',
    '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',
  ],
  ['barras', '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>'],
  // Física
  ['pendulo', '<path d="M12 3L6.5 15"/><circle cx="5.5" cy="17.5" r="2.5"/><path d="M9.5 21.5c4.5.5 9-1.5 11-6"/>'],
  ['rayo', '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>'],
  ['prisma', '<path d="M12 5l7 13H5z"/><path d="M2 13h6M15.6 11.2L22 8M16.6 13.5L22 14.5"/>'],
  [
    'atomo',
    '<circle cx="12" cy="12" r="1.4"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>',
  ],
  [
    'magnetismo',
    '<path d="M5 3v9a7 7 0 0 0 14 0V3"/><path d="M9 3v9a3 3 0 0 0 6 0V3"/><path d="M5 3h4M15 3h4M5 8h4M15 8h4"/>',
  ],
  [
    'ondas-fisicas',
    '<path d="M2 9c2.5-4 5-4 7.5 0s5 4 7.5 0c1.3-2 2.8-3 5-3M2 17c2.5-4 5-4 7.5 0s5 4 7.5 0c1.3-2 2.8-3 5-3"/>',
  ],
  [
    'termodinamica',
    '<path d="M10 14.2V5a2 2 0 0 1 4 0v9.2a4 4 0 1 1-4 0z"/><path d="M12 9v8"/><circle cx="12" cy="17.5" r="1"/><path d="M16.5 6h2M16.5 9h2"/>',
  ],
  [
    'relatividad',
    '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5l7 7 7-7"/><ellipse cx="12" cy="19" rx="7" ry="2.5"/><path d="M5 19l7-7 7 7"/>',
  ],
  [
    'astronomia',
    '<circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10.5" ry="3" transform="rotate(-20 12 12)"/>',
  ],
  ['fluidos', '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>'],
  // Química
  [
    'matraz',
    '<path d="M9 3h6M10 3v6l-5.5 10a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7.5 15h9"/>',
  ],
  [
    'molecula',
    '<circle cx="12" cy="6" r="3"/><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M7.4 14.4l3.2-5.8M16.6 14.4l-3.2-5.8M9 17h6"/>',
  ],
  ['tubo', '<path d="M9 3v13a3 3 0 0 0 6 0V3M7.5 3h9M9 12h6"/>'],
  ['benceno', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 2.3v4.6l-4 2.3-4-2.3v-4.6z"/>'],
  ['tabla-periodica', '<path d="M3 4h4v4h10V4h4v16H3z"/><path d="M3 12h18M8.5 12v8M12 8v12M15.5 12v8"/>'],
  ['enlaces', '<circle cx="6.5" cy="12" r="3.5"/><circle cx="17.5" cy="12" r="3.5"/><path d="M10 10.5h4M10 13.5h4"/>'],
  [
    'acidos-bases',
    '<path d="M7 3c3 3.5 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0C2.5 9 4 6.5 7 3z"/><path d="M7 10v3M5.5 11.5h3"/><path d="M17 8c3 3.5 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0C12.5 14 14 11.5 17 8z"/><path d="M15.5 16.5h3"/>',
  ],
  [
    'disoluciones',
    '<path d="M6 3h12M7 3v15a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V3"/><path d="M7 11h10"/><circle cx="10" cy="15" r="0.6"/><circle cx="14" cy="14" r="0.6"/><circle cx="12" cy="18" r="0.6"/><path d="M16 2l-5 12"/>',
  ],
  [
    'electroquimica',
    '<rect x="2.5" y="7.5" width="17" height="9" rx="1.5"/><path d="M22 10.5v3M6.5 12h4M8.5 10v4M14 12h3"/>',
  ],
  ['cristal', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>'],
  // Biología
  [
    'celula',
    '<circle cx="12" cy="12" r="9.5"/><circle cx="10" cy="11" r="3.2"/><path d="M16.5 15.5h.01M15.5 7.5h.01M8 17.5h.01"/>',
  ],
  ['adn', '<path d="M7 3c0 5 10 5 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 5-10 9s10 4 10 9"/><path d="M7 12h10"/>'],
  ['hoja', '<path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15z"/><path d="M5 19L14 10"/>'],
  ['pez', '<path d="M2.5 12c4-6 11-6 14.5 0-3.5 6-10.5 6-14.5 0z"/><path d="M17 12l4.5-4v8z"/><path d="M7.5 11h.01"/>'],
  [
    'ecosistema',
    '<path d="M12 2.5c-4 0-7 3-7 6.5 0 3 2.5 5 5 5h4c2.5 0 5-2 5-5 0-3.5-3-6.5-7-6.5z"/><path d="M12 14v7M8.5 21h7M12 18l-3-2.5M12 17l3-2.5"/>',
  ],
  [
    'evolucion',
    '<path d="M12 21v-6M12 15c0-4-6-4-6-8M12 15c0-4 6-4 6-8M12 15V6"/><circle cx="6" cy="5.7" r="1.3"/><circle cx="18" cy="5.7" r="1.3"/><circle cx="12" cy="4.7" r="1.3"/>',
  ],
  [
    'microbiologia',
    '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="9" r="1"/><circle cx="13" cy="15" r="1.8"/><circle cx="8" cy="15" r="0.8"/>',
  ],
  [
    'bioquimica',
    '<path d="M5.99 14.26L8.01 10.74M10.41 10.41L13.59 13.59M15.99 13.26L18.01 9.74"/><circle cx="5" cy="16" r="2"/><circle cx="9" cy="9" r="2"/><circle cx="15" cy="15" r="2"/><circle cx="19" cy="8" r="2"/>',
  ],
  [
    'anatomia',
    '<path d="M12 3v8M12 11l-2.5 2M12 11l2.5 2"/><path d="M10 9C7 9 4 14 4 18.5 4 20 5 21 6.5 21S10 19.5 10 18V9z"/><path d="M14 9c3 0 6 5 6 9.5 0 1.5-1 2.5-2.5 2.5S14 19.5 14 18V9z"/>',
  ],
  [
    'microscopia',
    '<rect x="7" y="2" width="6" height="11" rx="1.2" transform="rotate(30 10 7.5)"/><path d="M5 17h7M15.5 9.5c3 3.5 1.5 8.5-3.5 9.5M4 21h16"/>',
  ],
  // Medicina
  ['corazon', '<path d="M12 20S3 14.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 14.5 12 20 12 20z"/>'],
  ['pulso', '<path d="M2 12h5l2-6 4 12 2-6h7"/>'],
  [
    'capsula',
    '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
  ],
  ['cruz', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'],
  [
    'huesos',
    '<g transform="rotate(-45 12 12)"><path d="M6.87 10.7A2 2 0 1 0 5.2 11.6v.8A2 2 0 1 0 6.87 13.3M17.13 10.7A2 2 0 1 1 18.8 11.6v.8A2 2 0 1 1 17.13 13.3M6.87 10.7h10.26M6.87 13.3h10.26"/></g>',
  ],
  [
    'enfermeria',
    '<g transform="rotate(-45 12 12)"><rect x="2" y="8.5" width="20" height="7" rx="3.5"/><rect x="9" y="8.5" width="6" height="7"/></g><circle cx="12" cy="10.7" r="0.5"/><circle cx="12" cy="13.3" r="0.5"/>',
  ],
  [
    'nutricion',
    '<circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2.2"/><path d="M2.5 4v5a1.5 1.5 0 0 0 3 0V4M4 4v16M21.5 4c-2 1-3 4-3 7h3v9"/>',
  ],
  ['salud-publica', '<path d="M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6z"/><path d="M12 9v6M9 12h6"/>'],
  [
    'odontologia',
    '<path d="M9 3.5c-2.8 0-4.5 2-4.5 4.8 0 2.2 1 3.8 1.5 6 .5 2.3.6 6.2 2.3 6.2 1.5 0 1.4-4.3 3.2-4.3s1.7 4.3 3.2 4.3c1.7 0 1.8-3.9 2.3-6.2.5-2.2 1.5-3.8 1.5-6 0-2.8-1.7-4.8-4.5-4.8-1.3 0-2 .7-3 .7s-1.7-.7-3-.7z"/>',
  ],
  [
    'veterinaria',
    '<circle cx="6" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 11.5c-3 0-5.5 3-5.5 5.5 0 2 1.5 2.5 3 2.5 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c1.5 0 3-.5 3-2.5 0-2.5-2.5-5.5-5.5-5.5z"/>',
  ],
  // Ingeniería
  [
    'engranaje',
    '<path d="M18.7 9.9L21.5 10.4L21.5 13.6L18.7 14.1L18.2 15.3L19.8 17.5L17.5 19.8L15.3 18.2L14.1 18.7L13.6 21.5L10.4 21.5L9.9 18.7L8.7 18.2L6.5 19.8L4.2 17.5L5.8 15.3L5.3 14.1L2.5 13.6L2.5 10.4L5.3 9.9L5.8 8.7L4.2 6.5L6.5 4.2L8.7 5.8L9.9 5.3L10.4 2.5L13.6 2.5L14.1 5.3L15.3 5.8L17.5 4.2L19.8 6.5L18.2 8.7z"/><circle cx="12" cy="12" r="2.8"/>',
  ],
  [
    'puente',
    '<path d="M2 18h20M5 18V8M19 18V8"/><path d="M5 8Q12 16 19 8"/><path d="M9 11.3V18M12 12V18M15 11.3V18"/>',
  ],
  ['escuadra', '<path d="M4 4v16h16z"/><path d="M8 20v-2.5M12 20v-2.5M16 20v-2.5"/>'],
  [
    'casco',
    '<path d="M4.5 16C4.5 8.5 8 5 12 5s7.5 3.5 7.5 11"/><path d="M9.5 6v10"/><path d="M14.5 6v10"/><rect x="2.5" y="16" width="19" height="3.5" rx="1.5"/>',
  ],
  ['red-electrica', '<path d="M12 3L7 21M12 3l5 18M6 7h12M6 7v2.5M18 7v2.5M9.5 14h5"/>'],
  [
    'energia',
    '<circle cx="12" cy="9" r="1.2"/><path d="M12 7.8V2.5M10.9 9.6L6.3 12.3M13.1 9.6l4.6 2.7M12 10.2V21M9 21h6"/>',
  ],
  [
    'resistencia',
    '<rect x="3" y="9" width="18" height="3"/><path d="M5 12l-2 5h4zM19 12l-2 5h4z"/><path d="M12 2v5M10 5l2 2 2-2"/>',
  ],
  [
    'robotica',
    '<rect x="5" y="8" width="14" height="10" rx="2"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1"/><circle cx="9.5" cy="12.5" r="1.2"/><circle cx="14.5" cy="12.5" r="1.2"/><path d="M9.5 15.5h5M3 12v3M21 12v3"/>',
  ],
  [
    'aeronautica',
    '<path d="M12 2c1 0 1.5 1 1.5 2.5V9l8 4.5v2l-8-2V18l2.5 1.5V21L12 20l-4 1v-1.5l2.5-1.5v-4.5l-8 2v-2l8-4.5V4.5C10.5 3 11 2 12 2z"/>',
  ],
  [
    'automatica',
    '<path d="M1 8h1.5M5.5 8H7.5M16.5 8H23M20 8v11H4V9.5"/><circle cx="4" cy="8" r="1.5"/><rect x="7.5" y="4" width="9" height="8" rx="1.2"/>',
  ],
  // Informática
  ['codigo', '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'],
  [
    'chip',
    '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 7V3M14 7V3M10 21v-4M14 21v-4M7 10H3M7 14H3M21 10h-4M21 14h-4"/>',
  ],
  [
    'red',
    '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M11 7.3L6.2 15.8M13 7.3l4.8 8.5M7.5 18h9"/>',
  ],
  [
    'datos',
    '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  ],
  [
    'algoritmos',
    '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M12 6v2M12 8l5 4-5 4-5-4zM12 16v2"/><rect x="8" y="18" width="8" height="4" rx="1"/>',
  ],
  [
    'sistemas-operativos',
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 13l3 2.5L7 18M12 18h5"/>',
  ],
  [
    'seguridad',
    '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2"/><path d="M12 16.7v2"/>',
  ],
  [
    'inteligencia-artificial',
    '<path d="M6.7 6.61L10.3 7.89M6.07 7.45L10.93 14.05M6.61 11.2L10.39 9.3M6.61 12.8L10.39 14.7M6.07 16.55L10.93 9.95M6.7 17.39L10.3 16.11M13.61 9.3L17.39 11.2M13.61 14.7L17.39 12.8"/><circle cx="5" cy="6" r="1.8"/><circle cx="5" cy="12" r="1.8"/><circle cx="5" cy="18" r="1.8"/><circle cx="12" cy="8.5" r="1.8"/><circle cx="12" cy="15.5" r="1.8"/><circle cx="19" cy="12" r="1.8"/>',
  ],
  [
    'web',
    '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M2.5 9h19M8 13l8 3-3.5 1.2L11 20.5z"/><circle cx="5.2" cy="6.5" r="0.5"/><circle cx="7.7" cy="6.5" r="0.5"/>',
  ],
  [
    'hardware',
    '<rect x="7" y="2.5" width="10" height="19" rx="1.5"/><path d="M9.5 6h5M9.5 9h5"/><circle cx="12" cy="17" r="1.2"/>',
  ],
];
