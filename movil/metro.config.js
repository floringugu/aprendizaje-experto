// Metro, el empaquetador de Expo, con la lógica de siempre: la app importa src/dominio/ y src/aplicacion/ (carpetas
// hermanas de movil/) tal cual, sin copiarlas. Por eso vigila esas dos carpetas; los paquetes de npm son solo los de
// movil/node_modules.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.watchFolders = [...config.watchFolders, `${__dirname}/../src/dominio`, `${__dirname}/../src/aplicacion`];
config.resolver.nodeModulesPaths = [`${__dirname}/node_modules`];

module.exports = config;
