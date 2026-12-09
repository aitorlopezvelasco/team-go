#!/usr/bin/env node
/* Prueba del consejero en directo (bloque //<CONSEJO> de la plantilla) con situaciones típicas de combate.
   Uso: node tools/test-consejo.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const consejo = new Function(plantilla.split('//<CONSEJO>')[1].split('//</CONSEJO>')[0] + '; return consejo;')();

/* Base: Medicham (tú) contra Swampert. Su Hidrocañón cuesta 40 E y te quita el 55 %; Terremoto, 65 E y 70 %. */
const base = () => ({
  v:520, cambio:{listo:true, seg:0},
  yo:{n:'Medicham', vida:1, esc:2, en:[0, 0], cs:[{n:'Puño Hielo', e:40, d:0.3}, {n:'Psíquico', e:55, d:0.45}], rapD:0.06, vivos:2},
  riv:{n:'Swampert', vida:1, esc:2, en:[10, 14], g:8, seguro:false, cs:[{n:'Hidrocañón', e:40, d:0.55, ef:1}, {n:'Terremoto', e:65, d:0.7, ef:1}], rapD:0.05, vivos:2},
  alt:[{n:'Azumarill', v:600, vida:1, aguanta:{'Hidrocañón':0.2, 'Terremoto':0.35}, guarda:null}, {n:'Registeel', v:300, vida:1, aguanta:{'Hidrocañón':0.3, 'Terremoto':0.9}, guarda:null}]
});
const casos = [
  ['Lejos de su cargado: avisa cuánto le falta', s => s, o => o[0].k === 'info' && /Hidrocañón en ≈ 4 rápidos/.test(o[0].t)],
  ['Con la vida llena, su cebo no te deja KO: no hace falta escudarlo', s => { s.riv.en = [36, 44]; return s; }, o => ['esc', 'aguanta', 'noesc'].includes(o[0].k)],
  ['Con el 50 % de vida, el mismo cargado (55 %) te deja KO: escuda', s => { s.riv.en = [36, 44]; s.yo.vida = 0.5; return s; }, o => o[0].k === 'esc' && /te queda ≈ 50 %/.test(o[0].d)],
  ['Con el 60 % de vida y su cebo listo: no escudes y guarda el escudo', s => { s.riv.cs[0].d = 0.25; s.riv.en = [44, 50]; s.yo.vida = 0.6; return s; }, o => o[0].k === 'noesc'],
  ['Te queda un 10 % (cae igual con 2 rápidos): no gastes el escudo', s => { s.riv.en = [44, 50]; s.yo.vida = 0.1; return s; }, o => o[0].k === 'noesc' && /Guarda el escudo/.test(o[0].d)],
  ['Sin escudos y te deja KO: cambia a quien lo aguanta', s => { s.riv.en = [44, 50]; s.yo.vida = 0.5; s.yo.esc = 0; return s; }, o => o[0].k === 'cambia' && /Azumarill/.test(o[0].t)],
  ['Sin escudos, te deja KO y no puedes cambiar: tira tu cargado antes', s => { s.riv.en = [44, 50]; s.yo.vida = 0.5; s.yo.esc = 0; s.cambio = {listo:false, seg:20}; s.yo.en = [40, 46]; return s; }, o => o[0].k === 'tira'],
  ['Sin escudos suyos y tu cargado le deja KO: tíralo', s => { s.riv.esc = 0; s.riv.vida = 0.25; s.yo.en = [42, 48]; return s; }, o => o[0].k === 'tira' && /Puño Hielo/.test(o[0].t)],
  ['Le quedan escudos y tienes energía: tira el barato', s => { s.yo.en = [60, 66]; return s; }, o => o[0].k === 'tira' && /Puño Hielo/.test(o[0].t)],
  ['Pierdes el enfrentamiento con mucha vida: cambia', s => { s.v = 300; return s; }, o => o[0].k === 'cambia' && /Azumarill/.test(o[0].t)],
  ['Pierdes el enfrentamiento con poca vida: quédate y que caiga', s => { s.v = 300; s.yo.vida = 0.3; return s; }, o => o[0].k === 'quedate' && !o.some(x => /escúdalo/.test(x.d))],
  ['Si el único que gana es tu respuesta a otro rival, lo avisa', s => { s.v = 300; s.alt[0].guarda = 'Galvantula'; return s; }, o => o.some(x => x.k === 'cambia' && /Galvantula/.test(x.d))],
  ['Con poca vida y el enfrentamiento perdido, su cargado letal no se escuda', s => { s.v = 300; s.yo.vida = 0.4; s.riv.en = [44, 50]; return s; }, o => o[0].k === 'noesc'],
  ['Su último Pokémon sin escudos', s => { s.riv.vivos = 0; s.riv.esc = 0; return s; }, o => o.some(x => /último/.test(x.t))],
];
let ok = 0;
for(const [n, prep, comp] of casos){
  const o = consejo(prep(base())), bien = comp(o);
  if(bien) ok++;
  console.log(`${bien ? '✓' : '✗'} ${n}\n    → ${o.map(x => `[${x.k}] ${x.t}: ${x.d}`).join('\n      ')}`);
}
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);
