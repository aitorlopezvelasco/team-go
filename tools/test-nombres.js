#!/usr/bin/env node
/* Prueba qué Pokémon se reconoce con el nombre leído de los recuadros y de los avisos del combate.
   Uso: node tools/test-nombres.js   (usa datos/) */
const fs = require('fs'), path = require('path'), S = require('./cargar.js')();
const pl = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const norma = pl.match(/^const norm = .*$/m)[0], trozo = pl.slice(pl.indexOf('const claveNombre ='), pl.indexOf('function capHTML()'));
const {claveNombre, capIndice, capBuscar} = new Function('indiceBus', 'cap', norma + '\n' + trozo + '; return {claveNombre, capIndice, capBuscar};')(() => lista, {});
const orden = S.liga('megagreat').p.map(r => r[0]);
const lista = Object.values(S.ESP).filter(e => !/_shadow$/.test(e.id)).map(e => { const e2 = Object.assign({}, e, {en:e.en || e.n}), i = orden.indexOf(e.id); return {e:e2, r:i < 0 ? 1e4 : i + 1}; });
const lee = t => (capBuscar(t, capIndice()) || {}).id;
const casos = [
  ['«Mega-Sableye», tal como salió en un combate real', () => lee('Mega-Sableye') === 'sableye_mega'],
  ['…con espacio en vez de guion', () => lee('Mega Sableye') === 'sableye_mega'],
  ['…y mal leído en el aviso', () => lee('iMega-Sableve') === 'sableye_mega'],
  ['«Sableye» a secas es el normal, no la Mega', () => lee('Sableye') === 'sableye'],
  ['Todas las Megas de la pokédex se reconocen por su nombre', () => { const mal = lista.filter(x => /_mega/.test(x.e.id) && lee(x.e.n) !== x.e.id); if(mal.length) console.log('   ', mal.map(x => x.e.n + ' → ' + lee(x.e.n)).join(', ')); return !mal.length; }],
  ['…y también por el inglés', () => claveNombre('Sableye (Mega)') === 'megasableye' && claveNombre('Charizard (Mega X)') === claveNombre('Mega-Charizard X')],
  ['Las formas regionales siguen saliendo con el nombre a secas', () => /^stunfisk/.test(lee('Stunfisk')) && /^marowak/.test(lee('Marowak')) && claveNombre('Stunfisk de Galar') === 'stunfisk'],
  ['Meganium no es una Mega', () => lee('Meganium') === 'meganium'],
  ['Los demás rivales del mismo registro, igual que antes', () => ['Lopunny', 'Primarina', 'Talonflame', 'Gastrodon', 'Cradily', 'Obstagoon'].every(n => lee(n) === n.toLowerCase())],
  ['Una lectura sin sentido no se da por buena', () => !lee('Obst Nn')],
];
let ok = 0;
for(const [n, f] of casos){
  let r; try{ r = f(); }catch(err){ r = false; console.log('   ', err.message); }
  console.log((r ? '✔ ' : '✘ ') + n); if(r) ok++;
}
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);
