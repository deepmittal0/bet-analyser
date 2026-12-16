'use strict';
const fs = require('node:fs');
const {originals} = require('../game-registry.json');
const rows = originals.map(({name, id, family, guide}) => [name, id, family, guide]);
fs.writeFileSync(__dirname + '/../ext/catalog.js',
  '// Generated from game-registry.json by node qa/catalog.cjs\nwindow.GameCatalog = ' +
  JSON.stringify(rows, null, 2) + ';\n');
