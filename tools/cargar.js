/* Carga los bloques puros de la plantilla (simulador, consejo, motor y lectura) y los datos/, para las pruebas y el torneo. */
const fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..');
module.exports = () => {
  const pl = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8'), bloque = n => pl.split(`//<${n}>\n`)[1].split(`//</${n}>`)[0];
  const tabla = pl.slice(pl.indexOf('const TABLA = {'), pl.indexOf('//<CONVERTIDOR>'));
  const S = new Function(tabla + bloque('SIM') + bloque('CONSEJO') + bloque('MOTOR') + bloque('ARBOL') + bloque('LECTURA')
    + '; return {luchador, simular, danoGolpe, mult, motor, motorFirme, arbol, motivoCambio, mtDuelo, MOTOR, tieneDisfraz, LEC, lecPanel, lecBarras, lecBotones, lecEnergia, lecSalto, lecPregunta};')();
  const leer = f => JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos', f), 'utf8')), dex = leer('pokedex.json');
  S.MOVS = leer('movimientos.json').m; S.ESP = {};
  for(const r of dex.p){ const o = {}; dex.k.forEach((k, i) => o[k] = r[i]); S.ESP[o.id] = o; }
  S.liga = l => leer('liga-' + l + '.json');
  return Object.assign(S, require('./reglas-antiguas.js'));
};
