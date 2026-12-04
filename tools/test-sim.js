#!/usr/bin/env node
/* Prueba del mini-simulador contra los enfrentamientos que publica PvPoke.
   Uso: node tools/test-sim.js            (antes, node tools/build.js para tener datos/)
   Toma los 10 primeros de Great League y Ultra League y, para cada uno, su mejor victoria («matchups»)
   y su peor derrota («counters») según PvPoke: 40 casos. Compara el signo (gana / pierde) con el
   simulador a 1 escudo por lado. Falla si coincide en menos del 80 %. */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const tabla = plantilla.slice(plantilla.indexOf('const TABLA = {'), plantilla.indexOf('//<CONVERTIDOR>'));
const sim = plantilla.split('//<SIM>')[1].split('//</SIM>')[0];
const S = new Function(tabla + sim + '; return {luchador, simular, puntuaciones, danoGolpe, statsPvP, SIM};')();

const leer = f => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos', f), 'utf8')); } catch (e) { console.error('Falta datos/' + f + '. Ejecuta antes: node tools/build.js'); process.exit(2); } };
const dex = leer('pokedex.json'), MOVS = leer('movimientos.json').m;
const ESP = {}; for (const r of dex.p) { const o = {}; dex.k.forEach((k, i) => o[k] = r[i]); ESP[o.id] = o; }

/* Comprobación rápida de estadísticas: Medicham en Great League con los IVs por defecto de PvPoke. */
const med = S.statsPvP(ESP.medicham, 1500);
console.log(`Medicham 1500: nivel ${med.lv}, IVs ${med.ivs.join('/')}, PC ${med.cp}, Ataque ${med.atk.toFixed(1)}, Defensa ${med.def.toFixed(1)}, PS ${med.hp}`);

let total = 0, ok = 0; const filas = [];
for (const [liga, cp] of [['great', 1500], ['ultra', 2500]]) {
  const L = leer('liga-' + liga + '.json'), porId = {};
  for (const x of L.p) porId[x[0]] = x;
  const crear = id => { const x = porId[id], e = ESP[id]; if (!x || !e) return null; return S.luchador(e, cp, x[3][0], x[3].slice(1), MOVS); };
  for (const x of L.p.slice(0, 10)) {
    for (const [o, r] of [x[6][0], x[7][0]].filter(Boolean)) {
      const A = crear(x[0]), B = crear(o); if (!A || !B) continue;
      const p = S.puntuaciones(A, B), s = p[1];
      const coincide = (s > 500) === (r > 500);
      total++; if (coincide) ok++;
      filas.push(`| ${liga === 'great' ? 'GL' : 'UL'} | ${A.n} | ${B.n} | ${r} | ${p.join(' / ')} | ${coincide ? 'sí' : '**no**'} |`);
    }
  }
}
console.log('\n| Liga | Pokémon | Rival | PvPoke | Simulador 0/1/2 escudos | Coincide |\n|---|---|---|---|---|---|\n' + filas.join('\n'));
const pc = Math.round(100 * ok / total);
console.log(`\nCoinciden ${ok} de ${total} (${pc} %).`);
process.exit(pc >= 80 ? 0 : 1);
