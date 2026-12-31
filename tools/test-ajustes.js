#!/usr/bin/env node
/* Prueba lo que se corrige a mano: «no lo tengo» y los ataques que llevas (bloque //<AJUSTES> de la plantilla).
   Uso: node tools/test-ajustes.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const pl = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {ataquesDe, conAtaques, mismosAtaques, leerAjustes, unirAjustes} = new Function(pl.split('//<AJUSTES>')[1].split('//</AJUSTES>')[0] + '; return {ataquesDe, conAtaques, mismosAtaques, leerAjustes, unirAjustes};')();
const e = {f:['BUG_BITE', 'SPARK', 'VOLT_SWITCH'], c:['X_SCISSOR', 'DISCHARGE', 'CRUNCH'], el:['VOLT_SWITCH']};
const p = {id:'charjabug', f:'VOLT_SWITCH', c:['X_SCISSOR', 'DISCHARGE'], fl:{el:['VOLT_SWITCH']}};
const mio = {f:'SPARK', c:['CRUNCH'], ts:5}, okId = id => ['charjabug', 'lopunny'].includes(id), J = JSON.stringify;
const casos = [
  ['Con tus ataques: cambian, sin MT Élite, y se guarda el original', () => { const x = conAtaques(p, mio, e.el); return x.f === 'SPARK' && x.c.join() === 'CRUNCH' && !x.fl.el && x.base === p && p.f === 'VOLT_SWITCH'; }],
  ['Un MT Élite que sí llevas se sigue marcando', () => conAtaques(p, {f:'VOLT_SWITCH', c:['CRUNCH']}, e.el).fl.el.join() === 'VOLT_SWITCH'],
  ['Los mismos en otro orden: no cambia nada', () => conAtaques(p, {f:'VOLT_SWITCH', c:['DISCHARGE', 'X_SCISSOR']}, e.el) === p],
  ['Un ataque que la especie no aprende se ignora', () => ataquesDe({f:'SPARK', c:['SURF']}, e) === null && ataquesDe(mio, e) === mio],
  ['Sin pokédex aún, se dan por buenos; borrado o vacío, no', () => ataquesDe(mio, null) === mio && !ataquesDe({ts:3}, e) && !ataquesDe({f:'SPARK', c:[]}, e)],
  ['Una copia antigua sin correcciones no borra las tuyas', () => leerAjustes({mis:{}}, okId) === null],
  ['Al traer: fuera ids desconocidos, ataques raros y más de dos cargados', () => J(leerAjustes({no:{charjabug:5, falso:5, lopunny:'x'}, mov:{great:{charjabug:mio, falso:mio, lopunny:{f:'<b>', c:['A'], ts:1}}, ultra:{charjabug:{f:'A', c:['A', 'B', 'C'], ts:1}}, otra:{charjabug:mio}}}, okId)) === J({no:{charjabug:5}, mov:{great:{charjabug:mio}}})],
  ['Al combinar gana lo último: «sí lo tengo» después de «no lo tengo»', () => unirAjustes({no:{a:5}, mov:{}}, {no:{a:-9, b:2}, mov:{}}).no.a === -9 && unirAjustes({no:{a:-9}, mov:{}}, {no:{a:5}, mov:{}}).no.a === -9],
  ['…y en los ataques, también si lo último fue borrarlos', () => { const u = unirAjustes({no:{}, mov:{great:{a:mio}}}, {no:{}, mov:{great:{a:{ts:8}}, ultra:{a:mio}}}); return !u.mov.great.a.f && u.mov.ultra.a === mio; }],
];
let ok = 0;
for(const [n, f] of casos){
  let r; try{ r = f(); }catch(err){ r = false; console.log('   ', err.message); }
  console.log((r ? '✔ ' : '✘ ') + n); if(r) ok++;
}
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);
