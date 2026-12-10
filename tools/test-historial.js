#!/usr/bin/env node
/* Prueba del historial de combates (bloque //<HISTORIAL> de la plantilla): combinar, resumen y CSV.
   Uso: node tools/test-historial.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {unirHist, resumenHist, csvHist} = new Function(plantilla.split('//<HISTORIAL>')[1].split('//</HISTORIAL>')[0] + '; return {unirHist, resumenHist, csvHist};')();

const c = (id, ini, fin, res, rivales, lead, escYo) => ({id, ini, fin, res, liga:'great', ligaN:'Liga Super Ball',
  equipo:[{n:'Medicham'}, {n:'Azumarill'}, {n:'Registeel'}], rivales:rivales.map(n => ({n, vistos:['Hidrocañón']})),
  lead:{yo:lead, rival:rivales[0]}, escudos:{yo:escYo, rival:0}, ev:[{s:0, k:'rivalSale'}]});
const A = [c('a', '2026-12-10T10:00:00Z', '2026-12-10T10:04:00Z', 'gana', ['Swampert', 'Galvantula', 'Lickitung'], 'Medicham', 1),
           c('b', '2026-12-10T10:05:00Z', '2026-12-10T10:09:00Z', null, ['Swampert', 'Stunfisk de Galar'], 'Medicham', 0)];
const B = [c('b', '2026-12-10T10:05:00Z', '2026-12-10T10:10:00Z', 'pierde', ['Swampert', 'Stunfisk de Galar', 'Lanturn'], 'Medicham', 0),
           c('c', '2026-12-09T20:00:00Z', '2026-12-09T20:04:00Z', 'pierde', ['Swampert, "el pesado"'], 'Azumarill', 0)];
let fallos = 0;
const ok = (nombre, cond) => { console.log((cond ? '✓ ' : '✗ ') + nombre); if(!cond) fallos++; };

const U = unirHist(A, B);
ok('Combina por id sin duplicar', U.length === 3);
ok('Ordena por inicio', U.map(x => x.id).join('') === 'cab');
ok('Gana la versión más reciente del mismo combate', U.find(x => x.id === 'b').res === 'pierde');
ok('No pierde la versión local si es la más reciente', unirHist(B, A).find(x => x.id === 'b').res === 'pierde');
const borr = unirHist(U, [{id:'a', ini:'2026-12-10T10:00:00Z', fin:'2026-12-10T09:00:00Z', borrado:true}]);
ok('Un borrado no vuelve al combinar (aunque sea más antiguo)', borr.find(x => x.id === 'a').borrado && unirHist(borr, A).find(x => x.id === 'a').borrado);

const R = resumenHist(borr.concat([]));
ok('El resumen no cuenta los borrados', R.total === 2 && R.g === 0 && R.p === 2);
const R2 = resumenHist(U);
ok('Totales: 1 ganado, 2 perdidos', R2.total === 3 && R2.g === 1 && R2.p === 2 && R2.sin === 0);
ok('Rival que más cuesta primero', R2.rivales[0].n === 'Stunfisk de Galar' || R2.rivales[0].p > R2.rivales[0].g);
ok('Swampert sale en 2 combates', R2.rivales.find(o => o.n === 'Swampert').c === 2);
ok('Leads contados', R2.leads.find(o => o.n === 'Medicham').c === 2);
ok('Escudos gastados de media (gana 1, pierde 2)', R2.escudos[0] === 1 && R2.escudos[1] === 2);

const csv = csvHist(U).split('\n');
ok('CSV: cabecera + 3 filas', csv.length === 4 && /^fecha;liga;resultado/.test(csv[0]));
ok('CSV: resultado en palabras', /;victoria;/.test(csv[2]) && /;derrota;/.test(csv[1]));
ok('CSV: comillas escapadas', csv[1].includes('"Swampert, ""el pesado"""') || csv[1].includes('""el pesado""'));
if(fallos){ console.log(`\n${fallos} prueba(s) fallida(s)`); process.exit(1); }
console.log('\nTodo bien.');
