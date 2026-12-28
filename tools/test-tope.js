#!/usr/bin/env node
/* Prueba del tope de PC por liga (bloque //<TOPE> de la plantilla): un Pokémon que ya pasa del tope
   no se puede bajar de nivel, así que no cuenta como «lo tengo» en esa liga.
   Uso: node tools/test-tope.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {cabeEnTope, topeEspecie, cuentaComoTengo, marcasSobrantes, pcHoy, estaListo, elegirEjemplar} = new Function(plantilla.split('//<TOPE>')[1].split('//</TOPE>')[0] + '; return {cabeEnTope, topeEspecie, cuentaComoTengo, marcasSobrantes, pcHoy, estaListo, elegirEjemplar};')();

/* Ejemplares tal como los exporta pogo-scan (mis_pokemon.json). l[k].lv = nivel máximo que cabe en el tope. */
const annihilape43 = {iv:[14, 11, 15], pc:3344, lv:43, l:{great:{r:2669, p:94.4, lv:16, cp:1472}, ultra:{r:1876, p:96, lv:27, cp:2484}, master:{r:74, p:97.5, lv:50, cp:3641}}};
const annihilape15 = {iv:[0, 15, 15], pc:1390, lv:15, l:{great:{r:20, p:99, lv:16.5, cp:1495}, ultra:{r:30, p:98, lv:28, cp:2490}, master:{r:4000, p:90, lv:50, cp:3500}}};
const tinkatinkMalLeido = {iv:[6, 10, 10], pc:6431, lv:null, l:{great:{r:1544, p:84.6, lv:50, cp:853}, ultra:{r:1544, p:84.6, lv:50, cp:853}, master:{r:1544, p:84.6, lv:50, cp:853}}};
const sinNivel = (pc) => ({iv:[1, 1, 1], pc, lv:null, l:{great:{r:1, p:99, lv:20, cp:1490}, ultra:{r:1, p:99, lv:35, cp:2490}, master:{r:1, p:99, lv:50, cp:3000}}});
const azumarillXL = {iv:[0, 15, 15], pc:1500, lv:50, l:{great:{r:1, p:100, lv:50, cp:1500}, ultra:{r:1, p:100, lv:50, cp:1500}, master:{r:1, p:100, lv:50, cp:1500}}};

const cpm = lv => Math.sqrt(lv);   /* de mentira: el PC crece en proporción al nivel */
const ej = (pc, lv, r, p, tope) => ({iv:[0, 0, 0], pc, lv, l:{great:{r, p, lv:tope || 27, cp:1490}, master:{r:1, p:99, lv:50, cp:3000}}});
const subidoMalIV = ej(1472, 26.7, 3435, 93), verdeBuenIV = ej(1106, 20, 893, 97);

const casos = [
  ['Uno de 1100 PC no está listo para 1500; uno de 1472, sí', () => !estaListo(verdeBuenIV, 'great', cpm) && estaListo(subidoMalIV, 'great', cpm)],
  ['Hoy se usa el que está subido aunque tenga peores IV', () => elegirEjemplar([verdeBuenIV, subidoMalIV], 'great', cpm, false) === subidoMalIV],
  ['…y contando con subirlo, el de mejores IV', () => elegirEjemplar([subidoMalIV, verdeBuenIV], 'great', cpm, true) === verdeBuenIV],
  ['Si los dos están subidos, el de mejores IV', () => { const b = ej(1480, 26.8, 5, 99.8); return elegirEjemplar([subidoMalIV, b], 'great', cpm, false) === b; }],
  ['Sin PC leído, sale de su nivel', () => pcHoy(ej(null, 13.5, 1, 99), 'great', cpm) === 745],
  ['PC imposible: manda el nivel, y sin nivel no se sabe (no está listo)', () => pcHoy(ej(6431, 13.5, 1, 99), 'great', cpm) === 745 && pcHoy(ej(6431, null, 1, 99), 'great', cpm) === null && !estaListo(ej(null, null, 1, 99), 'great', cpm)],
  ['Annihilape nivel 43 no cabe en la Copa Festiva (1500 PC)', () => cabeEnTope(annihilape43, 'great', 1500) === false],
  ['…ni en la Ultra (2500 PC)', () => cabeEnTope(annihilape43, 'ultra', 2500) === false],
  ['…pero sí en la Master', () => cabeEnTope(annihilape43, 'master', 10000) === true],
  ['Annihilape nivel 15 sí cabe en 1500 (se puede subir a 16,5)', () => cabeEnTope(annihilape15, 'great', 1500) === true],
  ['Si su nivel máximo es 50 (no llega al tope), cabe', () => cabeEnTope(azumarillXL, 'great', 1500) === true],
  ['Sin nivel, manda el PC escaneado: 1600 PC no cabe en 1500', () => cabeEnTope(sinNivel(1600), 'great', 1500) === false],
  ['Sin nivel, 1400 PC sí cabe', () => cabeEnTope(sinNivel(1400), 'great', 1500) === true],
  ['PC imposible para la especie (OCR mal leído) y sin nivel: se le da por bueno', () => cabeEnTope(tinkatinkMalLeido, 'great', 1500) === true],
  ['Sin datos: se le da por bueno', () => cabeEnTope({iv:[0, 0, 0], pc:0, lv:null, l:{}}, 'great', 1500) === true],
  ['Una especie con un ejemplar que cabe y otro que no', () => { const e = topeEspecie([annihilape43, annihilape15], 'great', 1500); return e.ok.length === 1 && e.fuera.length === 1 && e.ok[0] === annihilape15; }],
  ['Sin ejemplares escaneados: null (mandan las marcas)', () => topeEspecie(undefined, 'great', 1500) === null && topeEspecie([], 'great', 1500) === null],
  ['Marcado ✓ pero todos sus ejemplares se pasan: NO cuenta como tuyo', () => cuentaComoTengo(1, topeEspecie([annihilape43], 'great', 1500)) === false],
  ['Marcado ✓ y uno cabe: cuenta', () => cuentaComoTengo(1, topeEspecie([annihilape43, annihilape15], 'great', 1500)) === true],
  ['Marcado ✓ en Master con el de nivel 43: cuenta', () => cuentaComoTengo(1, topeEspecie([annihilape43], 'master', 10000)) === true],
  ['Forzado a mano (2): cuenta aunque los escaneados se pasen', () => cuentaComoTengo(2, topeEspecie([annihilape43], 'great', 1500)) === true],
  ['Marcado a mano sin escaneados: cuenta', () => cuentaComoTengo(1, null) === true],
  ['Sin marcar: no cuenta aunque quepa', () => cuentaComoTengo(undefined, topeEspecie([annihilape15], 'great', 1500)) === false],
  ['Al importar sobran las marcas de especies sin ningún ejemplar (también las forzadas)', () => marcasSobrantes({toxtricity:1, annihilape:1, lopunny:2}, {annihilape:[annihilape43]}).join() === 'toxtricity,lopunny'],
  ['…una Mega se conserva si queda su forma normal, y sobra si no', () => marcasSobrantes({sableye_mega:1, mewtwo_mega_y:1, kyogre_primal:1}, {sableye:[annihilape15], mewtwo:[annihilape15]}).join() === 'kyogre_primal'],
  ['…un oscuro no cuenta como el normal', () => marcasSobrantes({marowak_shadow:1}, {marowak:[annihilape15]}).join() === 'marowak_shadow'],
  ['…sin marcas no sobra nada', () => marcasSobrantes(undefined, {}).length === 0],
];
let ok = 0;
for(const [n, f] of casos){
  let r; try{ r = f(); }catch(e){ r = false; console.log('   ', e.message); }
  console.log((r ? '✔ ' : '✘ ') + n); if(r) ok++;
}
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);
