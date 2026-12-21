/* Consejero de reglas fijas que usaba la app hasta diciembre de 2026 (resultado a vida llena + umbrales).
   La app ya no lo usa: queda solo como referencia para que tools/torneo.js mida si el motor juega mejor. */
const BOLSA = {arrokuda:'te baja 1 de defensa', pikachu:'te baja 2 de ataque'};
function consejo(s){
  const Y = s.yo, R = s.riv, out = [], P = x => Math.max(0, Math.round(x * 100)) + ' %';
  const ya = new Set();
  const mete = (k, t, d) => { if(ya.has(t)) return; ya.add(t); out.push({k, t, d}); };
  const seg = R.seguro ? '' : ' (estimado)';
  /* Sus cargados: si puede tenerlo ya (energía máxima estimada) y si te deja KO con la vida que te queda. */
  const suyos = R.cs.map(c => ({...c, seguro:R.en[0] >= c.e, puede:R.en[1] >= c.e,
    faltan:Math.max(0, Math.ceil((c.e - R.en[1]) / Math.max(R.g || 1, 1))), letal:c.d >= Y.vida - 0.005}));
  const listos = suyos.filter(c => c.puede);
  const peor = listos.slice().sort((a, b) => b.d - a.d)[0];
  const caro = suyos.slice().sort((a, b) => b.e - a.e)[0];
  const esCebo = c => caro && c !== caro && caro.e - c.e >= 10;
  const mios = Y.cs.map(c => ({...c, listo:Y.en[0] >= c.e, casi:Y.en[1] >= c.e}));
  const misListos = mios.filter(c => c.listo || c.casi);
  const altOk = s.alt.filter(a => a.vida > 0);
  /* Con la vida que te queda, ¿caes igual con 2 o 3 de sus rápidos? Entonces escudar no salva al Pokémon. */
  const caesIgual = Y.vida <= (R.rapD || 0) * 3;
  /* Enfrentamiento perdido y poca vida: mejor que caiga sin gastar escudo (sale el siguiente sin reloj). */
  const sacrificable = s.v < 450 && Y.vida < 0.45 && Y.vivos > 0;
  /* Tu último escudo está reservado para tu cierre (cae de un golpe) y este Pokémon no lo necesita para ganar. */
  const reservado = s.guardaEsc && Y.esc === 1 && Y.vivos > 0 && !Y.valioso;
  /* Cuánto aguantas aquí con sus rápidos (segundos), para saber si llegarás a poder cambiar. */
  const aguantoS = Y.vida / Math.max(0.001, (R.rapD || 0) / Math.max(0.5, R.rapS || 1));
  const Yf = Y.forma || null, Rf = R.forma || null;
  const fuerteMio = mios.slice().sort((a, b) => b.d - a.d)[0];

  /* 0. Su disfraz: el primer cargado sin escudo no le quita nada. Que lo rompa el barato, no el fuerte. */
  if(R.disfraz && R.esc === 0 && misListos.length){
    const b = misListos.slice().sort((a, b) => a.e - b.e)[0];
    mete('tira', `Tira ${b.n} para romperle el disfraz`, `Su disfraz absorbe tu primer cargado sin quitarle vida (no le quedan escudos). Gasta ahí el barato (${b.e} E) y luego le quitas vida de verdad, con un nivel menos de defensa.`
      + (b.listo ? '' : ' Tu energía es estimada: tíralo en cuanto se encienda.'));
  }
  /* 1. Rematar: sin escudos y con un cargado que le deja KO. */
  if(R.esc === 0 && !R.disfraz){
    const ko = misListos.filter(c => c.d >= R.vida - 0.005).sort((a, b) => a.e - b.e)[0];
    if(ko) mete('tira', `Tira ${ko.n} ya`, `No le quedan escudos y le deja KO (le quitas ${P(ko.d)}, le queda ≈ ${P(R.vida)}).`
      + (ko.listo ? '' : ' Tu energía es estimada: tíralo en cuanto se encienda.'));
  }

  /* 2. Lo que te puede tirar ahora. */
  if(peor && Y.disfraz){
    /* Tu disfraz se come su primer cargado: escudarlo solo gasta un escudo y deja el disfraz para luego (es lo mismo). */
    const otro = suyos.filter(c => c !== peor).sort((a, b) => b.d - a.d)[0], sig = otro && otro.d > peor.d ? otro : peor;
    const tras = Math.min(1, sig.d * 1.25);
    mete('noesc', `No escudes su ${peor.n}: tu disfraz lo absorbe`, `${peor.seguro ? 'Ya lo tiene' : 'Puede tenerlo ya' + seg}. Tu disfraz lo para sin quitarte vida (te quedas con ≈ ${P(Y.vida)}). Después tu defensa baja: su ${sig.n} te quitaría ≈ ${P(tras)}${tras >= Y.vida - 0.005 ? ', te dejaría KO' : ''}.`);
  } else if(peor){
    const pre = peor.seguro ? `Su ${peor.n} ya está` : `Su ${peor.n} puede estar ya${seg}`;
    if(peor.letal){
      if(Y.esc > 0){
        if(caesIgual && Y.vivos > 0 && !misListos.length)
          mete('noesc', `No escudes su ${peor.n}`, `Te queda ≈ ${P(Y.vida)}: caerías igual con ${Math.max(1, Math.ceil(Y.vida / Math.max(R.rapD, 0.01)))} rápido(s). Guarda el escudo para el siguiente.`);
        else if(sacrificable)
          mete('noesc', `No escudes su ${peor.n}`, `Te deja KO, pero este enfrentamiento lo pierdes y te queda ≈ ${P(Y.vida)}. Guarda el escudo para el siguiente.`);
        else if(reservado)
          mete('noesc', `No escudes su ${peor.n}`, `Te deja KO, pero este enfrentamiento no lo ganas y tu último escudo es para ${s.guardaEsc.para} (${s.guardaEsc.d}).`);
        else mete('esc', `Escuda su ${peor.n}`, `${pre}: te quita ${P(peor.d)} y te queda ≈ ${P(Y.vida)}. Te deja KO.`);
      } else {
        const sal = s.cambio.listo && Y.vivos > 0 ? altOk.filter(a => (a.aguanta[peor.n] || 9) < 0.9).sort((a, b) => b.v - a.v)[0] : null;
        if(sal) mete('cambia', `Cambia a ${sal.n} ya`, `${pre} y te deja KO sin escudos. A ${sal.n} le quita ${P(sal.aguanta[peor.n])} de su vida.`);
        else if(misListos.length){ const t = misListos.slice().sort((a, b) => b.d - a.d)[0];
          mete('tira', `Tira ${t.n} antes`, `${pre} y te deja KO (no te quedan escudos). Que no se quede tu energía sin usar.`); }
        else mete('ojo', `Su ${peor.n} te deja KO`, `${pre} y no te quedan escudos${s.cambio.listo ? '' : ' ni puedes cambiar aún'}. Este Pokémon cae: aprovecha cada rápido.`);
      }
    } else if(Y.esc > 0){
      const queda = Y.vida - peor.d;
      if(reservado)
        mete('aguanta', `Aguanta su ${peor.n}`, `Te quita ${P(peor.d)} (te quedaría ≈ ${P(queda)}). Tu último escudo es para ${s.guardaEsc.para}.`);
      else if(Yf && Yf.tipo === 'cramorant' && Yf.bolsa && queda >= 0.2)
        mete('aguanta', `Aguanta su ${peor.n}: tu bolsa se lo devuelve`, `Te quita ${P(peor.d)} (te quedaría ≈ ${P(queda)}), pero si no lo escudas le quitas el 15 % de su vida y ${BOLSA[Yf.bolsa].replace('te baja', 'le bajas')}.`);
      else if(queda <= (R.rapD || 0) * 2 && !(caesIgual && Y.vivos > 0))
        mete('esc', `Escuda su ${peor.n}`, `${pre}: te dejaría con ≈ ${P(queda)}, casi KO.`);
      else if(esCebo(peor) && queda >= 0.25)
        mete('noesc', `No escudes su ${peor.n}`, `Es su cebo (${peor.e} E): te quedaría ≈ ${P(queda)}. Guarda el escudo para ${caro.n} (${P(caro.d)}).`);
      else if(peor.ef > 1 && peor.d >= 0.4)
        mete('esc', `Escuda su ${peor.n}`, `${pre}: súper eficaz, te quita ${P(peor.d)} (te quedaría ≈ ${P(queda)}).`);
      else mete('aguanta', `Aguanta su ${peor.n}`, `Te quita ${P(peor.d)}: te quedaría ≈ ${P(queda)}.`);
    } else mete('ojo', `Su ${peor.n} te quita ${P(peor.d)}`, `${pre}. Sin escudos te quedarías con ≈ ${P(Y.vida - peor.d)}.`);
  } else {
    const prox = suyos.slice().sort((a, b) => a.faltan - b.faltan || a.e - b.e)[0];
    if(prox) mete('info', `Su ${prox.n} en ≈ ${prox.faltan} rápido${prox.faltan === 1 ? '' : 's'}`,
      Y.disfraz ? `Tu disfraz lo absorberá sin quitarte vida: no hace falta escudarlo.`
      : prox.letal ? (Y.esc > 0 ? (sacrificable || caesIgual ? `Te deja KO (te queda ≈ ${P(Y.vida)}), pero no merece la pena escudarlo: guarda el escudo.` : `Te deja KO (te queda ≈ ${P(Y.vida)}): escúdalo cuando llegue.`) : 'Te deja KO y no te quedan escudos: lanza lo tuyo antes o cambia.')
                 : `Te quitará ${P(prox.d)} (te quedaría ≈ ${P(Y.vida - prox.d)}).`);
  }

  /* 2b. Formas de combate del rival. */
  if(Rf && Rf.tipo === 'cramorant' && Rf.bolsa){
    const muere = Y.vida <= 0.155;
    mete('ojo', `Su ${R.n} tiene la bolsa llena`, `Si le das con un cargado y no lo escuda, te devuelve el 15 % de tu vida y ${BOLSA[Rf.bolsa]}, aunque caiga.`
      + (muere ? ` Con ≈ ${P(Y.vida)} caerías tú también.` : ' Mejor que lo escude: tírale el barato.'));
  }
  if(Rf && Rf.tipo === 'aegislash'){
    if(Rf.espada) mete('info', `Su ${R.n} está en forma Espada`, `Defensa muy baja hasta que use un escudo${fuerteMio ? `: tu ${fuerteMio.n} le quita ≈ ${P(fuerteMio.d)}` : ''}. Cada cargado que no escude le hace mucho daño.`);
    else {
      /* En Escudo aguanta muchísimo: si va a tirar pronto, espera a que pase a Espada para gastar tu energía. */
      const pronto = suyos.some(c => c.puede || c.faltan <= 1), f = fuerteMio && Rf.dEspada && Rf.dEspada[fuerteMio.n];
      if(misListos.length && pronto && !(peor && peor.letal) && R.esc > 0)
        mete('aguanta', 'Espera a su cargado para tirar el tuyo', `En forma Escudo aguanta muchísimo. Al lanzar su cargado pasa a Espada${f ? `: entonces tu ${fuerteMio.n} le quitará ≈ ${P(f)} en vez de ${P(fuerteMio.d)}` : ' y será frágil'}.`);
      else mete('info', `Su ${R.n} está en forma Escudo`, `Aguanta mucho y sus rápidos casi no hacen daño. Tras su cargado pasará a Espada y será frágil${f ? ` (tu ${fuerteMio.n}: ≈ ${P(f)})` : ''}.`);
    }
  }
  if(Rf && Rf.tipo === 'minior') mete('info', Rf.nucleo ? `Su ${R.n} ya no tiene coraza` : `Su ${R.n} tiene coraza`,
    Rf.nucleo ? 'Pega mucho más fuerte y aguanta menos.' : `Aguanta mucho y pega poco. Por debajo del 50 % pierde la coraza${Rf.dNucleo ? `: su ${Rf.dNucleo.n} te quitaría ≈ ${P(Rf.dNucleo.d)}` : ' y pegará mucho más'}.`);
  if(Rf && Rf.tipo === 'morpeko' && Rf.rueda){ const w = Rf.rueda;
    mete('info', `Su Rueda Aural ahora es de tipo ${w.t}`, `Te quita ≈ ${P(w.d)}. Cambia con cada cargado suyo: luego será ${w.otro.t} (≈ ${P(w.otro.d)}).`); }
  /* Formas de combate tuyas. */
  if(Yf && Yf.tipo === 'aegislash' && Yf.espada) mete('ojo', 'Estás en forma Espada', 'Tu defensa es muy baja hasta que uses un escudo (con el escudo vuelves a forma Escudo).');
  if(Yf && Yf.tipo === 'cramorant' && !Yf.bolsa && Yf.llena && Yf.llena.length) mete('info', `Tu ${Yf.llena[0]} llena la bolsa`,
    Y.vida > 0.5 ? 'Con más del 50 % de vida, Arrokuda: al que te pegue un cargado sin que lo escudes le quitas el 15 % y le bajas la defensa.' : 'Con menos del 50 % de vida, Pikachu: al que te pegue un cargado sin que lo escudes le quitas el 15 % y le bajas 2 de ataque.');
  if(Yf && Yf.tipo === 'morpeko' && Yf.rueda){ const w = Yf.rueda;
    mete('info', `Tu Rueda Aural ahora es de tipo ${w.t}`, `Le quita ≈ ${P(w.d)}. Tras tu próximo cargado será ${w.otro.t} (≈ ${P(w.otro.d)}).`); }
  if(Yf && Yf.tipo === 'minior' && !Yf.nucleo) mete('info', 'Tu Minior tiene coraza', `Aguantas mucho. Por debajo del 50 % pierdes la coraza${Yf.dNucleo ? `: tu ${Yf.dNucleo.n} le quitará ≈ ${P(Yf.dNucleo.d)}` : ' y pegas más fuerte'}.`);

  /* 3. Cambiar o quedarse (por el enfrentamiento). */
  const mejor = altOk.filter(a => a.v >= 500).sort((a, b) => (!!a.guarda - !!b.guarda) || b.v - a.v)[0];
  if(!out.some(o => o.k === 'cambia')){
    if(s.v < 450 && mejor && s.cambio.listo && Y.vida >= 0.45)
      mete('cambia', `Cambia a ${mejor.n}`, `Este enfrentamiento lo pierdes (${s.v}) y ${mejor.n} le gana (${mejor.v}).` + (mejor.guarda ? ` Ojo: es tu respuesta a ${mejor.guarda}.` : ''));
    else if(s.v < 450 && Y.vida < 0.45 && Y.vivos > 0)
      mete('quedate', 'Quédate y que caiga', `Con ≈ ${P(Y.vida)} no merece la pena cambiar: gástale energía${R.esc > 0 ? ' o un escudo' : ''} y saca al siguiente sin reloj.`);
    else if(s.v < 450 && mejor && !s.cambio.listo){
      /* El cambio está bloqueado: no se cuenta con él si no vas a llegar vivo al final del temporizador. */
      if(s.cambio.seg + 2 < aguantoS)
        mete('info', `En ${s.cambio.seg} s podrás cambiar a ${mejor.n}`, `Hasta entonces aguanta aquí (duras ≈ ${Math.round(aguantoS)} s con sus rápidos) y no gastes escudos en este.`);
      else
        mete('quedate', 'Juega este enfrentamiento', `No puedes cambiar hasta dentro de ${s.cambio.seg} s y aquí duras ≈ ${Math.round(aguantoS)} s: no llegarás a cambiar. Gasta tu energía en él${R.esc > 0 ? ' (o fuérzale un escudo)' : ''}.`);
    }
  }

  /* 4. Tu cargado. */
  if(!out.some(o => o.k === 'tira' || /^Espera a su cargado/.test(o.t)) && misListos.length){
    const barato = misListos.slice().sort((a, b) => a.e - b.e)[0], fuerte = misListos.slice().sort((a, b) => b.d - a.d)[0];
    const todosFuerte = mios.slice().sort((a, b) => b.d - a.d)[0];
    if(R.esc > 0) mete('tira', `Tira ${barato.n}`, `Le quedan ${R.esc} escudo${R.esc === 1 ? '' : 's'}${R.disfraz ? ' y el disfraz (si no escuda, se come el golpe sin perder vida)' : ''}: fuérzalo con el barato${todosFuerte && todosFuerte !== barato ? ` y guarda ${todosFuerte.n}` : ''}.`);
    else if(todosFuerte && todosFuerte !== fuerte && !(peor && peor.letal))
      mete('info', `Guarda energía para ${todosFuerte.n}`, `Sin escudos suyos, ${todosFuerte.n} le quita ${P(todosFuerte.d)}; ${fuerte.n}, ${P(fuerte.d)}. Tira ${fuerte.n} solo si vas a caer antes.`);
    else mete('tira', `Tira ${fuerte.n}`, `No le quedan escudos: le quitas ${P(fuerte.d)} (le queda ≈ ${P(R.vida)}).`);
  }

  /* 5. Situación de escudos y de lo que le queda. */
  if(R.vivos === 0) mete('info', 'Es su último Pokémon', R.esc === 0 ? (R.disfraz ? 'Sin escudos, pero con el disfraz: tu primer cargado no le quita nada; el segundo que le deje KO gana el combate.' : 'Sin escudos: el primer cargado que le deje KO gana el combate.') : 'Si cae, ganas.');
  if(Y.disfraz && !peor && R.esc > 0 && Y.esc > 0) mete('info', 'Tienes el disfraz intacto', 'Cuenta como un escudo más: su primer cargado sin escudar no te quita vida.');
  /* Primero lo que hay que hacer; los avisos, detrás (sin cambiar el orden dentro de cada grupo). */
  return out.filter(o => o.k !== 'info').concat(out.filter(o => o.k === 'info'));
}
/* Estrategia del combate entero, con todo lo que se ha visto. JavaScript puro (tools/test-consejo.js la prueba).
   p = {
     mios: [{n, vida, vivo, act, orden, v, guarda, disfraz, golpes:[{r, m, d, ef}]}]   disfraz = Mimikyu con el disfraz intacto
           v = resultado contra el rival en juego (0–1000); guarda = rival al que solo gana él;
           golpes = por cada rival vivo que se ha visto, su cargado más fuerte contra él (d = fracción de vida llena).
     rivs: [{n, vivo, act, vida}], sinVer: rivales que aún no ha enseñado,
     esc: {yo, riv}, cambio: {listo, seg}, eligiendo: tu Pokémon acaba de caer y tienes que sacar otro
   }
   Devuelve {lineas:[{k, t, d}], siguiente:{n, d} | null, guardaEsc:{para, d} | null}. */
function plan(p){
  const P = x => Math.max(0, Math.round(x * 100)) + ' %', out = [];
  const vivos = p.mios.filter(x => x.vivo), banca = vivos.filter(x => !x.act);
  /* ¿Le deja KO de un golpe algún rival vivo con la vida que tiene ahora? */
  /* Con el disfraz intacto, el primer cargado no le quita vida: no cae de un golpe. */
  const fragil = x => x.disfraz ? null : x.golpes.filter(g => g.d >= x.vida - 0.005).sort((a, b) => b.d - a.d)[0] || null;
  const txtF = (x, f) => `${f.r} le deja KO de un golpe con ${f.m} (${P(f.d / Math.max(x.vida, 0.01))} de su vida${f.ef > 1 ? ', súper eficaz' : ''})`;
  let siguiente = null, guardaEsc = null;

  /* 1. Te han debilitado un Pokémon: a quién sacar. */
  if(p.eligiendo && banca.length){
    if(banca.length === 1) siguiente = {n:banca[0].n, d:`Es el último que te queda${banca[0].v != null ? ` (contra el rival en juego: ${banca[0].v})` : ''}.`};
    else {
      const nota = banca.map(a => {
        const b = banca.find(x => x !== a), fa = fragil(a), fb = fragil(b);
        let s = a.v == null ? 500 : a.v, por = [];
        if(fb && !fa){ s -= 250; por.push(`si lo sacas, ${b.n} queda para el final y ${txtF(b, fb)}`); }
        if(fa && !fb){ s += 120; }
        if(a.guarda){ s -= 80; }
        return {a, b, s, fa, fb, por};
      }).sort((x, y) => y.s - x.s);
      const g = nota[0], d = [];
      if(g.a.v != null) d.push(g.a.v >= 500 ? `gana al rival en juego (${g.a.v})` : `contra el rival en juego: ${g.a.v}`);
      if(g.fa && !g.fb) d.push(`así no lo dejas para el final: ${txtF(g.a, g.fa)}`);
      if(nota[1].por.length && !(g.fa && !g.fb)) d.push(`no saques a ${nota[1].a.n}: ${nota[1].por[0]}`);
      if(g.a.guarda) d.push(`ojo: es tu respuesta a ${g.a.guarda}`);
      siguiente = {n:g.a.n, d:d.length ? d.join('; ').replace(/^./, c => c.toUpperCase()) + '.' : 'Es el que mejor le va.'};
    }
  }

  /* 2. Tu cierre: el último que vas a sacar no puede caer de un golpe. */
  const cierre = banca.length ? banca.slice().sort((a, b) => b.orden - a.orden)[0] : null;
  if(cierre && !p.eligiendo){
    const f = fragil(cierre);
    if(f){
      const otro = banca.find(x => x !== cierre);
      let d = `${txtF(cierre, f)}.`;
      if(p.esc.yo > 0){ d += ` Guarda un escudo para él${otro ? ` o sácalo antes que ${otro.n}` : ''}.`; guardaEsc = {para:cierre.n, d:`${f.r} le deja KO de un golpe`}; }
      else d += otro ? ` Sin escudos: sácalo antes que ${otro.n}, contra un rival que no le pegue tan fuerte.` : ' Sin escudos: que entre cuando ese rival ya haya caído o con su energía gastada.';
      out.push({k:'ojo', t:`No dejes a ${cierre.n} para el final`, d});
    }
  }

  /* 3. Escudos: cuándo gastarlos. */
  const y = p.esc.yo, r = p.esc.riv, act = vivos.find(x => x.act);
  const gana = act && act.v != null && act.v >= 500;
  let de;
  if(y > r) de = {t:`Escudos ${y}–${r} (vas por delante)`, d:`Puedes gastar uno para ganar este enfrentamiento${guardaEsc && y === 1 ? '' : ' sin quedarte atrás'}.`};
  else if(y < r) de = {t:`Escudos ${y}–${r} (vas por detrás)`, d:'No los gastes en enfrentamientos perdidos. Fuerza los suyos con tu cargado barato antes de tirar el fuerte.'};
  else if(y === 0) de = {t:'Escudos 0–0', d:'Ya nadie escuda: cuenta la energía y lanza el cargado que deje KO primero.'};
  else de = {t:`Escudos ${y}–${r} (igualados)`, d:gana ? 'Este enfrentamiento lo ganas: si escudas, que sea para no perderlo.' : 'Gástalo solo si salva a un Pokémon que gana o a tu respuesta a otro rival.'};
  if(guardaEsc && y === 1) de.d += ` Tu último escudo es para ${guardaEsc.para} (${guardaEsc.d}) salvo que este Pokémon lo necesite para ganar.`;
  out.push({k:'esc', t:de.t, d:de.d});

  /* 4. Lo que le queda al rival. */
  const rv = p.rivs.filter(x => x.vivo);
  if(rv.length || p.sinVer){
    const ls = rv.map(x => `${x.n}${x.act ? ' (en juego' + (x.vida < 0.995 ? ', ≈ ' + P(x.vida) : '') + ')' : x.vida < 0.995 ? ' (≈ ' + P(x.vida) + ')' : ''}`);
    if(p.sinVer) ls.push(p.sinVer === 1 ? 'uno sin ver' : p.sinVer + ' sin ver');
    const caidos = p.rivs.filter(x => !x.vivo).length;
    out.push({k:'info', t:`Le quedan ${rv.length + p.sinVer}${caidos ? ` (${caidos} caído${caidos === 1 ? '' : 's'})` : ''}`, d:ls.join(' · ') + (p.sinVer && y > 0 && r === 0 ? '. Aún no sabes quién cierra: no gastes todos tus escudos.' : '.')});
  }

  /* 6. El cambio. */
  if(banca.length && !p.eligiendo) out.push({k:'info', t:p.cambio.listo ? 'Puedes cambiar' : `Cambio en ${p.cambio.seg} s`,
    d:p.cambio.listo ? 'Si cambias, no podrás volver a cambiar hasta que pase el temporizador.' : 'Mientras tanto, juega con el que tienes: la estrategia no cuenta con un cambio que aún no puedes hacer.'});
  return {lineas:out, siguiente, guardaEsc};
}
module.exports = {consejo, plan};
