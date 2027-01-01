#!/usr/bin/env node
/* Torneo: combates 3 contra 3 simulados turno a turno para medir la estrategia del modo combate.
   Uso: node tools/torneo.js [combates=200] [liga=great] [semilla=1] [duda de energía=0,2]
   Tres consejeros juegan los MISMOS combates (mismos equipos, mismo rival) contra un rival que juega como una persona:
     nuevo = bloque //<MOTOR>; reglas = tools/reglas-antiguas.js (lo que usaba la app antes); persona = igual que el rival.
   El consejero solo sabe lo que sabe la app: los rivales ya vistos y una energía suya estimada, no la real. */
const S = require('./cargar.js')();
const [, , NC = '200', LIGA = 'great', SEM = '1', RUIDO = '0.2', SOLO = 'nuevo,reglas,persona'] = process.argv;
const L = S.liga(LIGA), CP = LIGA.includes('ultra') ? 2500 : LIGA.includes('master') ? 10000 : 1500;
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const META = L.p.slice(0, 40).filter(x => S.ESP[x[0]] && !/mega|aegislash|morpeko|minior|cramorant/.test(x[0])).map(x => S.luchador(S.ESP[x[0]], CP, x[3][0], x[3].slice(1), S.MOVS));
const memo = new Map(), uno = (A, B) => { const k = A.id + '|' + B.id; if(!memo.has(k)) memo.set(k, S.simular(A, B, 1, 1).r); return memo.get(k); };
const RELOJ = 90, nuevoP = F => ({F, hp:F.hp, e:0, b:[0, 0], dis:S.tieneDisfraz(F.id) ? 1 : 0});
/* ── Consejeros: turno(yo, el, t, r) → {tira:id} | {cambia:i} | null; escuda(…) → bool; saca(…) → i ── */
const persona = {
  turno(Y, R, t, r){
    const a = Y.p[Y.i], b = R.p[R.i];
    if(t >= Y.reloj && uno(a.F, b.F) < 380 && a.hp > a.F.hp * 0.5 && r() < 0.15){
      const j = Y.p.map((x, i) => i).filter(i => i !== Y.i && Y.p[i].hp > 0).sort((x, y) => uno(Y.p[y].F, b.F) - uno(Y.p[x].F, b.F))[0];
      if(j != null && uno(Y.p[j].F, b.F) > 450) return {cambia:j};
    }
    const c = a.F.c.slice().sort((x, y) => x.e - y.e), listos = c.filter(m => a.e >= m.e); if(!listos.length) return null;
    const d = m => S.danoGolpe(a.F, b.F, m, a.b[0], b.b[1]), fuerte = c.slice().sort((x, y) => d(y) - d(x))[0];
    const ko = listos.find(m => d(m) >= b.hp); if(ko && !R.esc) return {tira:ko};
    if(R.esc && r() < 0.6) return a.quiere === fuerte && a.e < fuerte.e ? null : {tira:listos[0]};
    if(R.esc) a.quiere = fuerte;
    if(a.e >= fuerte.e){ a.quiere = null; return {tira:fuerte}; }
    return a.hp < a.F.hp * 0.2 ? {tira:listos.sort((x, y) => d(y) - d(x))[0]} : null;
  },
  escuda(Y, R, t, r, e0){ const a = Y.p[Y.i], b = R.p[R.i]; const peor = Math.max(...b.F.c.filter(m => e0 >= m.e).map(m => S.danoGolpe(b.F, a.F, m, b.b[0], a.b[1]))); return peor >= a.hp ? r() < 0.9 : peor > a.F.hp * 0.25 && r() < 0.75; },
  saca(Y, R){ const b = R.p[R.i]; return Y.p.map((x, i) => i).filter(i => Y.p[i].hp > 0).sort((x, y) => uno(Y.p[y].F, b.F) - uno(Y.p[x].F, b.F))[0]; }
};
const vistos = R => R.p.filter(x => x.visto);
function estado(Y, R, t, e0, r){
  const pm = x => ({F:x.F, h:Math.max(0, x.hp) / x.F.hp, e:x.e, dis:x.dis, b:x.b.slice()});
  const v = vistos(R), act = R.p[R.i], eR = e0 == null ? act.e : e0, est = Math.min(100, eR * (1 + (r() - 0.7) * RUIDO));
  const riv = v.map(x => Object.assign(pm(x), x === act ? {e:est} : {})), falta = 3 - v.length, ids = new Set(v.map(x => x.F.id));
  const pool = META.filter(F => !ids.has(F.id)), n = falta === 1 ? 4 : 3;
  const dudas = falta ? Array.from({length:n}, (_, k) => Array.from({length:falta}, (_, q) => ({F:pool[(k * 7 + q * 3 + 1) % pool.length], h:1, e:0, dis:0}))) : [];
  return {yo:Y.p.map(pm), riv, iy:Y.i, ir:v.indexOf(act), sy:Y.esc, sr:R.esc, eMax:Math.min(100, est * 1.1 + 4), cambio:t >= Y.reloj, cambioR:t >= R.reloj, dudas};
}
const nuevo = {
  turno(Y, R, t, r){
    const a = Y.p[Y.i], b = R.p[R.i], clave = [Y.i, R.i, R.esc, Y.esc].join(), barato = Math.min(...a.F.c.map(m => m.e));
    if(!(Y.m && Y.m.clave === clave && t - Y.m.t < 8 && !(a.e >= barato && Y.m.e < barato))) { const p = estado(Y, R, t, null, r); Y.m = {clave, t, e:a.e, d:S.motor(p)}; }
    const d = Y.m.d; if(d.tiro) Y.firme = S.motorFirme(Y.firme, d, t >= Y.reloj, clave);
    if(d.tiro && Y.firme.cambia != null){ Y.m = null; return {cambia:Y.firme.cambia}; }
    const lu = d.tiro && Y.firme.luego; if(lu && lu.tipo === 'carga') return null;
    const q = lu || (d.tiro && d.tiro[0]); if(!q || q.sig < 0) return null;
    const m = a.F.c[q.sig]; if(a.e >= m.e){ Y.m = null; return {tira:m}; }
    return null;
  },
  escuda(Y, R, t, r, e0){ Y.m = null; const d = S.motor(estado(Y, R, t, e0, r)); return !!(d.escudo && d.escudo.usa); },
  saca(Y, R, t, r){ Y.m = null; const p = estado(Y, R, t, null, r); p.eligiendo = true; return S.motor(p).saca[0].i; }
};
const reglas = {
  s(Y, R, t, r, e0){
    const a = Y.p[Y.i], b = R.p[R.i], eR = e0 == null ? b.e : e0, fr = (A, B, m) => S.danoGolpe(A.F, B.F, m) / B.F.hp, P = x => Math.max(0, x.hp / x.F.hp);
    const otros = Y.p.filter((x, i) => i !== Y.i && x.hp > 0), seg = Math.max(0, Math.ceil((Y.reloj - t) / 2));
    const pl = S.plan({esc:{yo:Y.esc, riv:R.esc}, cambio:{listo:!seg, seg}, eligiendo:!(a.hp > 0), sinVer:3 - vistos(R).length, rivs:vistos(R).map(x => ({n:x.F.id, vivo:x.hp > 0, act:x === b, vida:P(x)})),
      mios:Y.p.map((x, i) => ({n:x.F.id, vida:P(x), vivo:x.hp > 0, act:i === Y.i && a.hp > 0, orden:i, v:uno(x.F, b.F), guarda:null, disfraz:!!x.dis,
        golpes:vistos(R).filter(y => y.hp > 0).map(y => { const m = y.F.c.slice().sort((p, q) => fr(y, x, q) - fr(y, x, p))[0]; return {r:y.F.id, m:m.n, d:fr(y, x, m), ef:S.mult(m.t, x.F.t)}; })}))});
    const v = uno(a.F, b.F), g = pl.guardaEsc && pl.guardaEsc.para !== a.F.id ? pl.guardaEsc : null;
    return {pl, c:a.hp > 0 ? S.consejo({v, cambio:{listo:!seg, seg}, guardaEsc:g,
      yo:{n:a.F.id, vida:P(a), esc:Y.esc, disfraz:!!a.dis, en:[a.e, a.e], cs:a.F.c.map(m => ({n:m.n, e:m.e, d:fr(a, b, m)})), rapD:fr(a, b, a.F.f), vivos:otros.length, valioso:v >= 500 || !otros.length},
      riv:{n:b.F.id, vida:P(b), esc:R.esc, disfraz:!!b.dis, en:[eR * 0.85, eR], g:b.F.f.g, rapS:b.F.f.tu / 2, cs:b.F.c.map(m => ({n:m.n, e:m.e, d:fr(b, a, m), ef:S.mult(m.t, a.F.t)})), rapD:fr(b, a, b.F.f), vivos:R.p.filter(x => x.hp > 0).length - 1},
      alt:otros.map(x => ({n:x.F.id, v:uno(x.F, b.F), vida:P(x), aguanta:Object.fromEntries(b.F.c.map(m => [m.n, fr(b, x, m) / Math.max(0.01, P(x))])), guarda:null}))}) : []};
  },
  turno(Y, R, t, r){
    const l = this.s(Y, R, t, r).c.slice(0, 4), a = Y.p[Y.i], c = l.find(o => o.k === 'cambia');
    if(c && t >= Y.reloj){ const i = Y.p.findIndex((x, i) => i !== Y.i && x.hp > 0 && c.t.includes(x.F.id)); if(i > -1) return {cambia:i}; }
    const q = l.find(o => o.k === 'tira'); if(!q) return null;
    const m = a.F.c.find(m => q.t.includes(m.n)); return m && a.e >= m.e ? {tira:m} : null;
  },
  escuda(Y, R, t, r, e0){ return this.s(Y, R, t, r, e0).c.some(o => o.k === 'esc'); },
  saca(Y, R, t, r){ const s = this.s(Y, R, t, r).pl.siguiente, i = s ? Y.p.findIndex(x => x.hp > 0 && x.F.id === s.n) : -1; return i > -1 ? i : persona.saca(Y, R); }
};
function combate(eqY, eqR, agente, sem){
  const r = azar(sem), Y = {p:eqY.map(nuevoP), i:0, esc:2, reloj:0, ag:agente}, R = {p:eqR.map(nuevoP), i:0, esc:2, reloj:0, ag:persona};
  Y.p[0].visto = R.p[0].visto = 1; const LA = [Y, R]; for(const l of LA) l.cd = 0;
  const D = (A, B, m) => S.danoGolpe(A.F, B.F, m, A.b[0], B.b[1]), entra = (l, i) => { const v = l.p[l.i]; v.b = [0, 0]; l.i = i; l.p[i].visto = 1; l.cd = 0; l.rap = null; l.m = null; };
  let t = 0;
  for(; t < 1200; t++){
    const tiros = [];
    for(const k of [0, 1]){ const l = LA[k], o = LA[1-k]; if(l.cd > 0) continue;
      const x = l.ag.turno(l, o, t, r);
      if(x && x.cambia != null){ entra(l, x.cambia); l.cd = 1; l.reloj = t + RELOJ; }
      else if(x && x.tira) tiros.push([k, x.tira]); else { l.cd = l.p[l.i].F.f.tu; l.rap = l.p[l.i].F.f; } }
    tiros.sort((a, b) => LA[b[0]].p[LA[b[0]].i].F.atk - LA[a[0]].p[LA[a[0]].i].F.atk);
    for(const [k, m] of tiros){ const l = LA[k], o = LA[1-k], a = l.p[l.i], b = o.p[o.i]; if(a.hp <= 0 || b.hp <= 0) continue;
      const e0 = a.e, d = D(a, b, m); a.e -= m.e;
      if(o.esc && o.ag.escuda(o, l, t, r, e0)){ o.esc--; } else if(b.dis){ b.dis = 0; b.b[1] = Math.max(-4, b.b[1] - 1); } else b.hp -= d;
      if(m.b && r() < (m.bc || 0)){ const ap = (p, v) => { if(v) for(let q = 0; q < 2; q++) p.b[q] = Math.max(-4, Math.min(4, p.b[q] + (v[q] || 0))); };
        if(m.bt === 'self') ap(a, m.b); else if(m.bt === 'opponent') ap(b, m.b); else if(m.bt === 'both'){ ap(a, m.bs); ap(b, m.bo); } }
      if(l.m) l.m = null; if(o.m) o.m = null; }
    const golpes = [];
    for(const k of [0, 1]){ const l = LA[k]; if(l.cd > 0 && --l.cd === 0 && l.rap){ const a = l.p[l.i], b = LA[1-k].p[LA[1-k].i]; if(a.hp > 0){ golpes.push([b, D(a, b, l.rap)]); a.e = Math.min(100, a.e + l.rap.g); } l.rap = null; } }
    for(const [b, d] of golpes) b.hp -= d;
    const vivos = LA.map(l => l.p.filter(x => x.hp > 0).length); if(!vivos[0] || !vivos[1]) return vivos[0] === vivos[1] ? 0.5 : vivos[0] ? 1 : 0;
    const caen = LA.filter(l => l.p[l.i].hp <= 0); for(const l of caen.sort((a, b) => (a === Y) - (b === Y))) entra(l, l.ag.saca(l, l === Y ? R : Y, t, r));
  }
  return 0.5;
}
const AG = {nuevo, reglas, persona}, tot = {}, r0 = azar(+SEM), nom = SOLO.split(','); for(const k of nom) tot[k] = 0;
for(let n = 0; n < +NC; n++){
  const eq = () => { const e = []; while(e.length < 3){ const F = META[Math.floor(r0() * META.length)]; if(!e.some(x => S.ESP[x.id].d === S.ESP[F.id].d)) e.push(F); } return e; };
  const a = eq(), b = eq(), sm = Math.floor(r0() * 1e9); for(const k of nom) tot[k] += combate(a, b, AG[k], sm);
}
console.log(`${LIGA}, ${NC} combates: ` + nom.map(k => `${k} gana ${tot[k]} (${(tot[k] / NC * 100).toFixed(1).replace('.', ',')} %)`).join(' · '));
