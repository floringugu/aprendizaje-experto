// Reglas de capas. Capas de la aplicación (propuesta en docs/plan.md):
//   src/dominio          lógica pura: planificador, criterio de dominio, fases, ayuda, calibración
//   src/aplicacion       casos de uso; orquesta el dominio a través de interfaces (puertos)
//   src/infraestructura  SQLite, ficheros, reloj… implementa los puertos
//   src/interfaz         interfaz web local
//   movil                app del móvil (React Native + Expo), con su propio package.json; usa src/dominio y src/aplicacion
// Los módulos de Node (fs, path, child_process…), con o sin «node:». dependency-cruiser los nombra sin el prefijo.
const MODULOS_DE_NODE = `^(node:)?(${require('node:module').builtinModules.join('|')})(/|$)`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'dominio-puro',
      comment:
        'src/dominio no importa otras capas, ni módulos de Node (fs, http, sqlite…), ni paquetes de npm. ' +
        'Pásale los datos como argumentos o define una interfaz en el dominio y impleméntala en infraestructura.',
      severity: 'error',
      from: { path: '^src/dominio/' },
      to: { pathNot: '^src/dominio/' },
    },
    {
      name: 'aplicacion-sin-infraestructura-ni-interfaz',
      comment:
        'src/aplicacion depende solo del dominio. Usa una interfaz (puerto) y que infraestructura la implemente.',
      severity: 'error',
      from: { path: '^src/aplicacion/' },
      to: { path: '^src/(infraestructura|interfaz)/' },
    },
    {
      name: 'infraestructura-sin-interfaz',
      comment: 'src/infraestructura no conoce la interfaz web.',
      severity: 'error',
      from: { path: '^src/infraestructura/' },
      to: { path: '^src/interfaz/' },
    },
    {
      name: 'cliente-aislado',
      comment:
        'El código del navegador (src/interfaz/cliente/) importa solo del cliente: ni node:, ni paquetes de npm, ' +
        'ni otras capas. Se sirve tal cual al navegador (docs/areas/PANT.md, decisión 2).',
      severity: 'error',
      from: { path: '^src/interfaz/cliente/' },
      to: { pathNot: '^src/interfaz/cliente/' },
    },
    {
      name: 'movil-solo-dominio-y-aplicacion',
      comment:
        'movil/ importa de src/dominio/ y de src/aplicacion/, no de la infraestructura ni de la interfaz web, ni de ' +
        'tests, scripts o .claude. Sus paquetes de npm son los de movil/package.json.',
      severity: 'error',
      from: { path: '^movil/' },
      to: { path: '^(src/(infraestructura|interfaz)|tests|scripts|\\.claude)/' },
    },
    {
      name: 'movil-sin-modulos-de-node',
      comment:
        'La app del móvil no corre en Node: ni importa node: (fs, path, child_process…) ni alcanza, por src/aplicacion ' +
        'o src/dominio, un módulo que lo haga. Lo que necesite Node va detrás de un puerto que implementa el PC.',
      severity: 'error',
      from: { path: '^movil/' },
      to: { path: MODULOS_DE_NODE, reachable: true },
    },
    {
      name: 'src-sin-movil',
      comment: 'Nada de src/, ni del arnés, importa de movil/: la app usa la lógica de siempre, no al revés.',
      severity: 'error',
      from: { path: '^(src|tests|scripts|\\.claude)/' },
      to: { path: '^movil/' },
    },
    {
      name: 'aplicacion-sin-tests-ni-arnes',
      comment: 'El código de la aplicación no importa tests, scripts ni hooks.',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^(tests|scripts|\\.claude)/' },
    },
    {
      name: 'aplicacion-sin-dependencias-de-desarrollo',
      comment: 'src/ no puede usar devDependencies: no estarían al ejecutar la aplicación.',
      severity: 'error',
      from: { path: '^src/' },
      to: { dependencyTypes: ['npm-dev'] },
    },
    {
      name: 'arnes-independiente-de-la-aplicacion',
      comment: 'El arnés (scripts, hooks y sus tests) no depende del código de la aplicación.',
      severity: 'error',
      from: { path: '^(scripts|\\.claude/hooks|tests/arnes)/' },
      to: { path: '^src/' },
    },
    {
      name: 'aceptacion-contra-la-capa-de-aplicacion',
      comment: 'Los steps de Cucumber hablan con src/aplicacion, no con el dominio, la infraestructura ni la interfaz.',
      severity: 'error',
      from: { path: '^tests/aceptacion/' },
      to: { path: '^src/(dominio|infraestructura|interfaz)/' },
    },
    {
      name: 'sin-ciclos',
      comment: 'Dependencia circular: extrae lo común a un módulo propio.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'sin-imports-rotos',
      comment: 'Import que no se puede resolver.',
      severity: 'error',
      // movil/ tiene su propio tsconfig (alias, assets…): sus imports rotos los encuentran sus tipos (make check).
      from: { pathNot: '^movil/' },
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      path: '^(node_modules|reports|\\.stryker-tmp|docs|features)/|^movil/(node_modules|\\.expo|android|ios|dist)/',
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
    },
  },
};
