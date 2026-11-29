import assert from 'node:assert/strict';
import { BeforeStep, Given, Then, When } from '@cucumber/cucumber';
import { PickleStepType } from '@cucumber/messages';
import { presente } from '../soporte/comprobar.ts';
import {
  APUNTES,
  PAGINA_CITADA,
  listaDeMaterial,
  prepararPaginaAnadida,
  unEspacio,
} from '../soporte/escenario-material.ts';
import { aBytes } from '../soporte/externos.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { paginasConHuecos, pdfDePrueba } from '../soporte/pdf.ts';
import type { PaginaCitada } from '../soporte/tipos-de-parametro.ts';

// Pasos del material del dominio (antecedentes y MATE-1, también las páginas sin texto).

const URL = /^https?:\/\//;
/** Lo que dice una página web que añade la persona sin que el escenario diga nada de ella (MATE-1.1). */
const PAGINA_WEB_POR_DEFECTO = 'El tema 3 trata de los pasos P1 y P2.';
const PAGINA_WEB_CAMBIADA = 'Esta página ahora trata de otra cosa.';

// Lo que hacen los «Dado» de MATE con la aplicación espera a lo externo (añadir material), así que la
// preparación se ejecuta aquí, antes del primer paso que no es un «Dado».
BeforeStep({ tags: '@MATE' }, async ({ pickleStep }) => {
  if (pickleStep.type !== PickleStepType.CONTEXT) {
    await mundo().listoAsincrono();
  }
});

// --- Antecedentes ----------------------------------------------------------------------------------

Given('que el material de {texto} incluye {pagina_citada}', (dominio: string, citada: PaginaCitada) => {
  const actual = mundo();
  // Los apuntes de prueba siempre son estos: los pasos de MATE-3 solo cambian cómo se parte la frase.
  assert.equal(citada.documento, APUNTES);
  assert.equal(citada.pagina, PAGINA_CITADA);
  actual.material.frase = citada.frase;
  actual.material.lineasDeLaFrase = [citada.frase];
  actual.prepararAsincrono(async () => {
    const pdf = pdfDePrueba(actual.material.paginasDeLosApuntes());
    aceptado(await actual.aplicacion().anadirMaterial({ dominio, nombre: APUNTES, bytes: pdf }));
  });
});

// --- MATE-1: el material se añade en PDF, PPTX, DOCX o URL ---------------------------------------

/** Lo que manda el móvil al añadir el material: la URL, o el fichero con unos bytes de su tipo. */
function peticionDeMaterial(actual: Mundo, dominio: string, material: string) {
  if (URL.test(material)) {
    if (!actual.externos.web.existe(material)) {
      actual.externos.web.publicar(material, PAGINA_WEB_POR_DEFECTO);
    }
    return { dominio, url: material };
  }
  const paginas = actual.material.paginasDe.get(material);
  if (material.endsWith('.pdf')) {
    return { dominio, nombre: material, bytes: pdfDePrueba(paginas ?? [[`Contenido de ${material}`]]) };
  }
  // Un PPTX o un DOCX llega como bytes cualquiera; las páginas que lleva son las que devuelve LibreOffice.
  actual.externos.libreOffice.paginas = paginas;
  return { dominio, nombre: material, bytes: aBytes(`Contenido de ${material}`) };
}

/** La aplicación rechazó el último material por `causa` y se lo dice a la persona. */
function comprobarRechazo(causa: string): { readonly motivo: string } {
  const resultado = presente(mundo().ultimoResultado, 'ninguna respuesta al añadir el material');
  assert.ok(!resultado.ok, 'La aplicación añadió el material');
  assert.equal(resultado.causa, causa);
  return resultado;
}

/** La aplicación rechazó el último material por `causa` y no lo puso en la lista (MATE-1.3, MATE-1.4). */
function comprobarNoAnadido(causa: string): void {
  comprobarRechazo(causa);
  const actual = mundo();
  assert.ok(!listaDeMaterial(actual).includes(actual.material.ultimoMaterial), 'El material está en la lista');
}

/**
 * Las páginas sin texto que la aplicación avisó al añadir el último material (MATE-1.7, MATE-1.8). Siempre
 * van en el resultado, también cuando no falta ninguna; si no están, la aplicación aún no avisa.
 */
function paginasSinTexto(): readonly number[] {
  const valor = aceptado(presente(mundo().ultimoResultado, 'ninguna respuesta al añadir el material'));
  const avisadas =
    valor !== null && typeof valor === 'object' && 'paginasSinTexto' in valor ? valor.paginasSinTexto : undefined;
  assert.ok(Array.isArray(avisadas), 'La aplicación no devuelve las páginas sin texto del documento');
  return avisadas as readonly number[];
}

Given('que LibreOffice está instalado en el PC', () => {
  mundo().externos.libreOffice.estaInstalado = true;
});

Given('que LibreOffice no está instalado en el PC', () => {
  mundo().externos.libreOffice.estaInstalado = false;
});

When('la persona añade {texto} al material de {texto}', async (material: string, dominio: string) => {
  const actual = mundo();
  actual.material.ultimoMaterial = material;
  const peticion = peticionDeMaterial(actual, dominio, material);
  actual.ultimoResultado = await actual.aplicacion().anadirMaterial(peticion);
});

Then('{texto} aparece en la lista de material de {texto}', (material: string, dominio: string) => {
  const actual = mundo();
  aceptado(presente(actual.ultimoResultado, 'ninguna respuesta al añadir el material'));
  assert.ok(listaDeMaterial(actual, dominio).includes(material), `${material} no está en la lista de material`);
});

Then('la aplicación guarda una versión en PDF de {texto}, convertida con LibreOffice', (fichero: string) => {
  const { libreOffice, ficheros } = mundo().externos;
  const conversion = presente(
    libreOffice.conversiones.find((candidata) => candidata.nombre === fichero),
    `ninguna conversión de ${fichero} con LibreOffice`,
  );
  const pdf = Buffer.from(conversion.pdf);
  assert.ok(
    ficheros.escritos.some((escrito) => Buffer.from(escrito.bytes).equals(pdf)),
    'La aplicación no ha guardado el PDF que devolvió LibreOffice',
  );
});

Then('la aplicación no lo añade e indica que para los PPTX y los DOCX hay que instalar LibreOffice en el PC', () => {
  comprobarNoAnadido('falta_libreoffice');
});

Then('la aplicación no lo añade e indica que admite PDF, PPTX, DOCX y URL', () => {
  comprobarNoAnadido('tipo_no_admitido');
});

Given('que la persona añadió {texto} cuando la página decía {texto}', (url: string, frase: string) => {
  const actual = mundo();
  prepararPaginaAnadida(actual, { dominio: actual.dominio, url, frase });
});

Given('que después la página ya no dice esa frase', () => {
  const actual = mundo();
  actual.preparar(() => {
    actual.externos.web.publicar(actual.material.ultimoMaterial, PAGINA_WEB_CAMBIADA);
  });
});

Given('que después la página ya no existe', () => {
  const actual = mundo();
  actual.preparar(() => {
    actual.externos.web.retirar(actual.material.ultimoMaterial);
  });
});

Then('«Ver fuente» de {item} muestra la frase dentro de la copia que se guardó al añadir la página', (item: string) => {
  const actual = mundo();
  const hoja = aceptado(actual.aplicacion().verFuente({ dominio: actual.dominio, pieza: item }));
  assert.equal(hoja.documento, actual.material.ultimoMaterial);
  assert.equal(hoja.fragmento, actual.material.fraseWeb);
  assert.ok(unEspacio(hoja.texto).includes(actual.material.fraseWeb), 'La hoja no trae la frase de la copia');
});

// --- MATE-1.6 a 1.9: páginas sin texto --------------------------------------------------------------

Given('que ninguna de las {int} páginas de {texto} tiene texto', (total: number, fichero: string) => {
  const todas = Array.from({ length: total }, (_, posicion) => posicion + 1);
  mundo().material.paginasDe.set(fichero, paginasConHuecos(total, todas));
});

/** Qué páginas dice la persona que no tienen texto: «solo la 2», «la 2 y la 4», … → [2] y [2, 4]. */
function numerosDe(frase: string): number[] {
  return [...frase.matchAll(/\d+/g)].map((numero) => Number(numero[0]));
}

Given(
  /^que «([^»]+)» tiene (\d+) páginas y las que no tienen texto son (.+)$/,
  (fichero: string, total: string, sinTexto: string) => {
    // Una página con espacios y saltos de línea también cuenta como una página sin texto.
    const lineas = sinTexto.includes('espacios') ? ['   ', ' ', '  '] : [];
    mundo().material.paginasDe.set(fichero, paginasConHuecos(Number(total), numerosDe(sinTexto), lineas));
  },
);

const PAGINA_SOLO_CON_UN_NUMERO = /^«([^»]+)» tiene (\d+) páginas, que la página (\d+) solo dice «([^»]*)»/;

Given(/^que («.+») y que las demás tienen texto$/, (frase: string) => {
  const partes = PAGINA_SOLO_CON_UN_NUMERO.exec(frase);
  assert.ok(partes !== null, `«${frase}» no es un documento con una página que solo dice un número`);
  const [, fichero = '', total = '', pagina = '', texto = ''] = partes;
  mundo().material.paginasDe.set(fichero, paginasConHuecos(Number(total), [Number(pagina)], [texto]));
});

Given('que {texto} es una página sin texto, hecha solo de imágenes', (url: string) => {
  const actual = mundo();
  actual.preparar(() => {
    actual.externos.web.publicarSoloImagenes(url);
  });
});

Then('la aplicación no lo añade e indica que ninguna de sus páginas tiene texto y que no lee texto de imágenes', () => {
  const { motivo } = comprobarRechazo('documento_sin_texto');
  assert.match(motivo, /im[aá]genes/i, 'El motivo no dice que la aplicación no lee texto de imágenes');
});

Then('la aplicación no la añade e indica que la página no tiene texto', () => {
  comprobarRechazo('documento_sin_texto');
});

Then('{texto} no aparece en la lista de material de {texto}', (material: string, dominio: string) => {
  assert.ok(!listaDeMaterial(mundo(), dominio).includes(material), `${material} está en la lista de material`);
});

Then(/^la aplicación avisa: «([^»]+)»$/, (aviso: string) => {
  assert.deepEqual(paginasSinTexto(), numerosDe(aviso));
});

Then('la aplicación no avisa de ninguna página sin texto', () => {
  assert.deepEqual(paginasSinTexto(), []);
});
