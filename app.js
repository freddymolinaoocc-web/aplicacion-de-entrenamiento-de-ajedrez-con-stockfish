{
/* ============ utilidades ============ */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('escaque.' + k); return v ? JSON.parse(v) : d }catch(e){ return d } },
  set(k, v){ try{ localStorage.setItem('escaque.' + k, JSON.stringify(v)) }catch(e){} }
};
const SS = {
  get(k){ try{ return JSON.parse(sessionStorage.getItem('escaque.' + k)) }catch(e){ return null } },
  set(k, v){ try{ sessionStorage.setItem('escaque.' + k, JSON.stringify(v)) }catch(e){} }
};
const cap = n => (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null);

const F = 'abcdefgh';
const PN = {p:'peón', n:'caballo', b:'alfil', r:'torre', q:'dama', k:'rey'};
const ART = {p:'el', n:'el', b:'el', r:'la', q:'la', k:'el'};
const TU = {p:'tu peón', n:'tu caballo', b:'tu alfil', r:'tu torre', q:'tu dama', k:'tu rey'};
const VAL = {p:1, n:3, b:3, r:5, q:9, k:100};
const ESN = {K:'R', Q:'D', R:'T', B:'A', N:'C'};
const sanEs = s => s ? s.replace(/[KQRBN]/g, c => ESN[c]) : '';
const pname = t => ART[t] + ' ' + PN[t];
const ag = (t, w) => w + ('rq'.includes(t) ? 'a' : 'o');
const u2m = u => ({from:u.slice(0,2), to:u.slice(2,4), promotion:u[4] || undefined});
const other = c => c === 'w' ? 'b' : 'w';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/* ============ niveles, ejercicios ============ */
const LEVELS = [
  {n:1, name:'Peón',    elo:500,  skill:0,  depth:1,  rnd:.35, p:'p', desc:'Se equivoca a menudo. Para aprender a mover y capturar.'},
  {n:2, name:'Caballo', elo:800,  skill:1,  depth:2,  rnd:.18, p:'n', desc:'Ve capturas simples, pero deja piezas sin defensa.'},
  {n:3, name:'Alfil',   elo:1100, skill:4,  depth:4,  rnd:.07, p:'b', desc:'Juega con sentido y castiga los descuidos.'},
  {n:4, name:'Torre',   elo:1400, skill:8,  depth:6,  rnd:0,   p:'r', desc:'Táctica sólida a corto plazo.'},
  {n:5, name:'Dama',    elo:1700, skill:13, depth:9,  rnd:0,   p:'q', desc:'Combina y planifica varias jugadas.'},
  {n:6, name:'Rey',     elo:2000, skill:20, depth:12, rnd:0,   p:'k', desc:'Toda la fuerza del motor en tu navegador.'}
];
const PUZ = [
  {id:'p1', t:'El mate del pasillo', th:'mate', lvl:1, goal:'mate', fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
   idea:'Cuando el rey rival está encerrado por sus propios peones, una torre o dama en la última fila da mate. Por eso conviene abrir una «ventana» al rey (mover h3 o g3) en tus partidas.'},
  {id:'p2', t:'Mate de torre y rey', th:'mate', lvl:1, goal:'mate', fen:'k7/8/1K6/8/8/8/8/7R w - - 0 1',
   idea:'El rey propio quita casillas de escape y la torre da jaque en la fila del borde. Es el final básico que todo jugador debe dominar.'},
  {id:'p3', t:'Mate con la dama', th:'mate', lvl:1, goal:'mate', fen:'7k/8/6K1/8/8/8/8/Q7 w - - 0 1',
   idea:'La dama controla la última fila y el rey cubre las casillas cercanas. Antes de dar jaque, cuenta las casillas de escape del rey rival.'},
  {id:'p4', t:'El punto débil f7', th:'mate', lvl:1, goal:'mate', fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
   idea:'Al comienzo de la partida, f7 (y f2) solo está defendido por el rey. Dama y alfil juntos lo atacan. Para defenderte: desarrolla y no dejes que te ataquen dos piezas a la vez.'},
  {id:'p5', t:'Captura lo que está suelto', th:'capture', lvl:1, goal:1, fen:'r1bqkbnr/pppp1ppp/2n5/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3',
   idea:'Una pieza sin defensores es material gratis. Antes de cada jugada pregúntate: ¿qué piezas están sueltas, las mías o las del rival?'},
  {id:'p6', t:'Coronación', th:'promote', lvl:1, goal:1, fen:'r7/1P6/8/8/8/8/k7/4K3 w - - 0 1',
   idea:'Un peón que llega a la última fila se convierte en otra pieza. Capturando, además, eliminas al defensor de la casilla de coronación.'},
  {id:'p7', t:'Horquilla de caballo', th:'fork', lvl:2, goal:2, fen:'q3k3/pp3ppp/8/1N6/8/8/PP3PPP/4K3 w - - 0 1',
   idea:'El caballo ataca en forma de L y puede amenazar dos piezas a la vez. Un jaque con ataque doble es especialmente fuerte: el rival debe salvar al rey y pierde la otra pieza.'},
  {id:'p8', t:'Ataque doble de la dama', th:'fork', lvl:2, goal:2, fen:'6k1/5p1p/6p1/r7/8/8/5PPP/3Q2K1 w - - 0 1',
   idea:'La dama se mueve en todas las direcciones: busca casillas desde donde dé jaque y, a la vez, ataque una pieza sin defensa.'},
  {id:'p9', t:'La enfilada', th:'skewer', lvl:2, goal:2, fen:'4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1',
   idea:'En la enfilada atacas una pieza valiosa (aquí el rey) que, al apartarse, deja expuesta la pieza que está detrás en la misma línea.'},
  {id:'p10', t:'La clavada', th:'pin', lvl:2, goal:1, fen:'4k3/3q4/8/8/P7/8/1PP5/4KB2 w - - 0 1',
   idea:'Una pieza clavada no puede moverse sin dejar en jaque a su rey. Si además está atacada por una pieza de menor valor, se pierde.'},
  {id:'p11', t:'La escalera', th:'mate', lvl:2, goal:'mate', fen:'6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1',
   idea:'Dos torres se turnan: una corta una fila y la otra da jaque en la siguiente. Primero encierra, luego da jaque.'},
  {id:'p12', t:'Mate de la coz', th:'mate', lvl:3, goal:'mate', fen:'6rk/6pp/8/6N1/8/8/8/1Q4K1 w - - 0 1',
   idea:'Hay dos mates: Cf7, el «mate de la coz» (el rey queda encerrado por sus propias piezas y nadie puede bloquear el salto de un caballo), y Dxh7, porque el caballo protege a la dama.'}
];
const THEMES = {mate:'Mates', capture:'Capturas', promote:'Coronación', fork:'Ataque doble', skewer:'Enfilada', pin:'Clavada'};

/* ============ ajustes y progreso ============ */
const BOARDS = {
  madera:{n:'Madera', lt:'#f0d9b5', dk:'#b58863'}, nogal:{n:'Nogal', lt:'#e6c79c', dk:'#8a5a3b'},
  azul:{n:'Azul hielo', lt:'#dee3e6', dk:'#8ca2ad'}, pizarra:{n:'Pizarra', lt:'#c9ced6', dk:'#56637a'},
  marmol:{n:'Mármol', lt:'#efebe6', dk:'#a49c92'}, coral:{n:'Coral', lt:'#f7e4d8', dk:'#cf7f69'},
  cuaderno:{n:'Cuaderno', lt:'#fffdf6', dk:'#a9c2db'}, contraste:{n:'Alto contraste', lt:'#ffffff', dk:'#6b6b6b'}
};
const SETS = {clasico:'Clásico', marfil:'Marfil', azulcoral:'Azul y crema', tipo:'Tipográfico', escolar:'Escolar con letras'};
const DEF_SET = {board:'madera', pieces:'clasico', coords:true, legal:true, sound:true, anim:true, depth:'normal', name:'', autoflip:false};
const ST = Object.assign({}, DEF_SET, LS.get('set', {}));
const saveSet = () => LS.set('set', ST);
const AD = () => ({rapida:9, normal:11, profunda:14})[ST.depth] || 11;

const P0 = () => ({v:1, rating:600, unlocked:2, games:[], lv:{}, puz:{}, miss:{}, ts:0});
let PR = Object.assign(P0(), LS.get('prog', {}));
let DOC = null, saveChain = Promise.resolve();
function saveProg(){
  PR.ts = Date.now(); LS.set('prog', PR);
  if (DOC){ const snap = JSON.parse(JSON.stringify(PR)); saveChain = saveChain.then(() => DOC.set(snap)).catch(() => {}); }
  const h = $('#hdrRating'); if (h) h.textContent = Math.round(PR.rating);
}

/* ============ piezas ============ */
const GLY = {k:'♚', q:'♛', r:'♜', b:'♝', n:'♞', p:'♟'};
const LET = {k:'R', q:'D', r:'T', b:'A', n:'C', p:'P'};
const TYPEN = {p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king'};
const pcache = {};
function recolor(svg, map){ for (const [a, b] of map) svg = svg.split(a).join(b); return svg }
function pieceSVG(c, t, set = ST.pieces){
  const key = set + c + t; if (pcache[key]) return pcache[key];
  let s = window.CBURNETT[c + TYPEN[t]];
  if (set === 'marfil') s = c === 'w' ? recolor(s, [['#fff', '#f6ead2'], ['#000', '#4a3324']]) : recolor(s, [['#000', '#3d2c22'], ['#ececec', '#d8c3a5']]);
  else if (set === 'azulcoral') s = c === 'w' ? recolor(s, [['#fff', '#fff4e6'], ['#000', '#7a3a1d']]) : recolor(s, [['fill="#000"', 'fill="#1e4f8f"'], ['stroke="#000"', 'stroke="#0d2747"'], ['#ececec', '#b9d1f3']]);
  else if (set === 'tipo') s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><text x="22.5" y="37.5" text-anchor="middle" font-size="38" font-family="'Noto Sans Symbols 2','Segoe UI Symbol',serif" fill="${c==='w'?'#fffaf2':'#1d1712'}" stroke="${c==='w'?'#1d1712':'#fffaf2'}" stroke-width="1.3" paint-order="stroke">${GLY[t]}︎</text></svg>`;
  else if (set === 'escolar') s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><circle cx="22.5" cy="23" r="17" fill="${c==='w'?'#fbf6ec':'#2b231d'}" stroke="${c==='w'?'#3a2417':'#d8c3a5'}" stroke-width="2.2"/><circle cx="22.5" cy="23" r="13" fill="none" stroke="${c==='w'?'#3a241733':'#f6eadc33'}" stroke-width="1.5"/><text x="22.5" y="30.5" text-anchor="middle" font-size="${t==='p'?17:21}" font-weight="700" font-family="Outfit,Inter,sans-serif" fill="${c==='w'?'#3a2417':'#f6eadc'}">${LET[t]}</text></svg>`;
  return pcache[key] = s;
}
function applyBoardTheme(){
  const b = BOARDS[ST.board] || BOARDS.madera;
  document.documentElement.style.setProperty('--lt', b.lt);
  document.documentElement.style.setProperty('--dk', b.dk);
}

/* ============ motor Stockfish ============ */
class Engine {
  constructor(){ this.q = []; this.cur = null; this.ready = this.boot() }
  async boot(){
    const tryW = w => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('tiempo')), 30000);
      w.onerror = e => { clearTimeout(t); rej(e) };
      w.onmessage = e => { for (const l of String(e.data).split('\n')) if (l.trim() === 'uciok'){ clearTimeout(t); res(w) } };
      w.postMessage('uci');
    });
    let w;
    try { w = await tryW(new Worker('engine.js')) }
    catch (e) {
      const r = await fetch('engine.js'); const b = await r.blob();
      w = await tryW(new Worker(URL.createObjectURL(new Blob([b], {type:'text/javascript'}))));
    }
    this.w = w;
    w.onmessage = e => { for (const l of String(e.data).split('\n')) this.line(l.trim()) };
    w.onerror = null;
    const rd = new Promise(r => this.onReady = r);
    this.send('isready'); await rd;
  }
  send(c){ this.w.postMessage(c) }
  line(l){
    if (l === 'readyok' && this.onReady){ const f = this.onReady; this.onReady = null; f(); return }
    const j = this.cur; if (!j) return;
    if (l.startsWith('info') && l.includes(' pv ') && !l.includes('bound')){
      const g = k => { const m = l.match(new RegExp(' ' + k + ' (-?\\d+)')); return m ? +m[1] : null };
      const mpv = g('multipv') || 1, d = g('depth');
      const ln = {depth:d, cp:g('cp'), mate:null, pv:l.split(' pv ')[1].trim().split(/\s+/)};
      const mm = l.match(/ score mate (-?\d+)/); if (mm){ ln.mate = +mm[1]; ln.cp = null }
      j.lines[mpv - 1] = ln;
    } else if (l.startsWith('bestmove')){
      const b = l.split(/\s+/)[1];
      this.cur = null;
      j.res({best: (!b || b === '(none)') ? null : b, lines: j.lines.filter(Boolean)});
      this.pump();
    }
  }
  async run(o){ await this.ready; return new Promise(res => { this.q.push(Object.assign({}, o, {res, lines:[]})); this.pump() }) }
  pump(){
    if (this.cur || !this.q.length) return;
    const j = this.cur = this.q.shift();
    this.send('setoption name Skill Level value ' + (j.skill ?? 20));
    this.send('setoption name MultiPV value ' + (j.multipv || 1));
    this.send('position fen ' + j.fen);
    this.send('go depth ' + (j.depth || 10) + (j.movetime ? ' movetime ' + j.movetime : ''));
  }
  clear(){ for (const j of this.q) j.res(null); this.q = []; if (this.cur) this.send('stop') }
}
const engine = new Engine();
engine.ready.then(() => { $('#loader').hidden = true; refresh() })
  .catch(() => { $('#loaderTxt').textContent = 'No se pudo iniciar el motor en este navegador.'; });

const ACACHE = new Map(), EV = new Map();
const lcp = l => !l ? 0 : (l.mate != null ? (l.mate > 0 ? 3000 - 10 * l.mate : -3000 - 10 * l.mate) : (l.cp || 0));
function analyze(fen, mpv = 3, depth = AD()){
  const c = ACACHE.get(fen);
  if (c && c.mpv >= mpv && c.depth >= depth) return c.p;
  const p = engine.run({fen, multipv:mpv, depth, movetime: depth >= 14 ? 4500 : 2600, skill:20}).then(r => {
    if (!r || !r.lines.length){ if (ACACHE.get(fen) && ACACHE.get(fen).p === p) ACACHE.delete(fen); return null }
    const sgn = fen.split(' ')[1] === 'w' ? 1 : -1, l = r.lines[0];
    EV.set(fen, {cp: sgn * lcp(l), mate: l.mate != null ? sgn * l.mate : null});
    return r;
  });
  ACACHE.set(fen, {mpv, depth, p});
  return p;
}
const wp = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const accOf = d => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * d) - 3.1669));
function fmtEval(e){ if (!e) return '…'; if (e.mate != null) return (e.mate > 0 ? '+' : '−') + 'M' + Math.abs(e.mate); const v = e.cp / 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) }
function sanOf(fen, uci){ const g = new Chess(fen); const m = g.move(u2m(uci)); return m ? m.san : uci }
function pvSan(fen, pv, n = 6){
  const g = new Chess(fen); let out = []; let num = +fen.split(' ')[5]; let t = g.turn();
  for (const u of pv.slice(0, n)){
    const m = g.move(u2m(u)); if (!m) break;
    if (t === 'w') out.push(num + '. ' + sanEs(m.san)); else out.push((out.length ? '' : num + '… ') + sanEs(m.san));
    if (t === 'b') num++; t = other(t);
  }
  return out.join(' ');
}

/* ============ geometría y táctica ============ */
const sqXY = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const xySq = (x, y) => F[x] + (y + 1);
function boardMap(g){ const m = {}; g.board().forEach((row, i) => row.forEach((p, j) => { if (p) m[F[j] + (8 - i)] = p })); return m }
function attacksFrom(m, sq){
  const p = m[sq]; if (!p) return [];
  const [x, y] = sqXY(sq), out = [];
  const add = (a, b) => { if (a >= 0 && a < 8 && b >= 0 && b < 8) out.push(xySq(a, b)) };
  if (p.type === 'p'){ const d = p.color === 'w' ? 1 : -1; add(x - 1, y + d); add(x + 1, y + d) }
  else if (p.type === 'n') [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([a, b]) => add(x + a, y + b));
  else if (p.type === 'k'){ for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) add(x + a, y + b) }
  else {
    const dirs = [];
    if (p.type !== 'b') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
    if (p.type !== 'r') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
    for (const [a, b] of dirs){ let i = x + a, j = y + b; while (i >= 0 && i < 8 && j >= 0 && j < 8){ const s = xySq(i, j); out.push(s); if (m[s]) break; i += a; j += b } }
  }
  return out;
}
function attackers(m, sq, color){ const r = []; for (const s in m) if (m[s].color === color && attacksFrom(m, s).includes(sq)) r.push(s); return r }
function hanging(m, sq){
  const p = m[sq]; if (!p || p.type === 'k') return false;
  const att = attackers(m, sq, other(p.color)); if (!att.length) return false;
  if (!attackers(m, sq, p.color).length) return true;
  return Math.min(...att.map(s => VAL[m[s].type])) < VAL[p.type];
}
function mateThreat(fen){
  const g0 = new Chess(fen); if (g0.in_check()) return null;
  const parts = fen.split(' '); parts[1] = other(parts[1]); parts[3] = '-';
  const g = new Chess(); if (!g.load(parts.join(' '))) return null;
  for (const m of g.moves({verbose:true})){ g.move(m); const mate = g.in_checkmate(); g.undo(); if (mate) return m }
  return null;
}
function cctOf(fen){
  const g = new Chess(fen), ms = g.moves({verbose:true}), B = boardMap(g), me = g.turn();
  return {
    checks: ms.filter(m => /[+#]/.test(m.san)),
    caps: ms.filter(m => m.captured),
    danger: Object.keys(B).filter(s => B[s].color === me && hanging(B, s)),
    mt: mateThreat(fen), B
  };
}

/* Explica una jugada en lenguaje de entrenador. role: best | played | threat (voz del rival) */
function explain(fen, uci, o = {}){
  const g = new Chess(fen); const B = boardMap(g); const wasCheck = g.in_check(); const n = +fen.split(' ')[5];
  const mv = g.move(u2m(uci)); if (!mv) return {theme:'quiet', reasons:[], warn:[]};
  const A = boardMap(g), me = mv.color, op = other(me), riv = o.role === 'threat';
  const R = [], W = []; let theme = null; const T = t => { if (!theme) theme = t };
  const pc = mv.promotion || mv.piece;
  if (g.in_checkmate()){ R.push(riv ? '¡Te daría jaque mate!' : '¡Es jaque mate! El rey rival no tiene escapatoria.'); T('mate') }
  else if (o.mate && o.mate > 0){ R.push(riv ? `Tendría un ataque con mate en ${o.mate}.` : `Inicia una secuencia de mate en ${o.mate}.`); T('mate') }
  if (wasCheck && !riv){ R.push('Resuelve el jaque, que siempre es lo primero.'); T('checkdef') }
  if (/[kq]/.test(mv.flags)){ R.push(riv ? 'Enroca y pone a salvo a su rey.' : 'Enrocas: tu rey queda protegido tras los peones y la torre entra en juego.'); T('castle') }
  if (mv.captured){
    const v = VAL[mv.captured], mvv = VAL[pc], rec = attackers(A, mv.to, op).length;
    if (!rec) R.push(riv ? `Captura ${TU[mv.captured]} y no podrías recapturar: pierdes material.` : `Capturas ${pname(mv.captured)} y nadie puede recapturar: ganas material.`);
    else if (v > mvv) R.push(riv ? `Cambia su ${PN[mv.piece]} por ${TU[mv.captured]}, que vale más.` : `Cambias tu ${PN[mv.piece]} por ${pname(mv.captured)}, que vale más: ganas material.`);
    else if (v === mvv) R.push(riv ? `Cambia piezas de igual valor.` : `Cambias piezas del mismo valor (${PN[mv.captured]} por ${PN[mv.piece]}).`);
    else R.push(riv ? `Captura ${TU[mv.captured]}.` : `Capturas ${pname(mv.captured)}; aunque pueden recapturar, la jugada se justifica por lo que sigue.`);
    T('capture');
  }
  if (mv.promotion){ R.push(riv ? 'Corona un peón.' : `Coronas: tu peón se convierte en ${PN[mv.promotion]}.`); T('promote') }
  if (g.in_check() && !g.in_checkmate()){ R.push(riv ? 'Te da jaque y te obliga a responder.' : 'Das jaque: tu rival está obligado a responder.'); T('check') }
  if (!riv && hanging(B, mv.from) && !hanging(A, mv.to)){ R.push(`Pones a salvo ${TU[mv.piece]}, que estaba ${ag(mv.piece, 'amenazad')} en ${mv.from}.`); T('escape') }
  if (!riv) for (const s in B) if (B[s].color === me && s !== mv.from && hanging(B, s) && A[s] && A[s].color === me && !hanging(A, s)){ R.push(`Proteges ${TU[B[s].type]} de ${s}, que estaba en peligro.`); T('defend'); break }
  const tg = attacksFrom(A, mv.to).filter(s => A[s] && A[s].color === op && A[s].type !== 'k' && (hanging(A, s) || VAL[A[s].type] > VAL[pc]));
  const chk = g.in_check();
  if (!g.in_checkmate() && (tg.length >= 2 || (chk && tg.length))){
    const list = tg.map(s => (riv ? TU[A[s].type] : pname(A[s].type)) + ' de ' + s);
    if (chk) list.unshift(riv ? 'tu rey' : 'el rey');
    R.push(riv ? `Haría un ataque doble sobre ${list.join(' y ')}.` : `¡Ataque doble! Atacas a la vez ${list.join(' y ')}.`); T('fork');
  } else if (tg.length){ R.push(riv ? `Amenaza ${TU[A[tg[0]].type]} de ${tg[0]}.` : `Amenazas ${pname(A[tg[0]].type)} de ${tg[0]}.`); T('threat') }
  if (!riv){
    for (const s in A) if (A[s].color === me && s !== mv.to && B[s] && B[s].color === me && B[s].type === A[s].type){
      const nw = attacksFrom(A, s).filter(x => A[x] && A[x].color === op && (A[x].type === 'k' || hanging(A, x) || VAL[A[x].type] > VAL[A[s].type]) && !attacksFrom(B, s).includes(x));
      if (nw.length){ R.push(`Al moverse, deja libre el camino de ${TU[A[s].type]} hacia ${A[nw[0]].type === 'k' ? 'el rey' : pname(A[nw[0]].type)}: es un ataque descubierto.`); T('discover'); break }
    }
  }
  if (!riv && n <= 10){
    const back = mv.from[1] === (me === 'w' ? '1' : '8');
    if ('nb'.includes(mv.piece) && back){ R.push('Desarrollas una pieza menor: en la apertura conviene sacar caballos y alfiles antes que la dama.'); T('develop') }
    if (mv.piece === 'p' && ['d4','e4','d5','e5'].includes(mv.to)){ R.push('Ocupas el centro: los peones centrales dan espacio y movilidad a tus piezas.'); T('center') }
    if (mv.piece === 'q' && n <= 6 && !mv.captured) W.push('Sacar la dama tan pronto suele ser arriesgado: el rival la ataca mientras desarrolla sus piezas.');
    if (mv.piece === 'k' && !/[kq]/.test(mv.flags) && !wasCheck) W.push('Mover el rey en la apertura te quita el derecho a enrocar.');
  }
  if (!riv && mv.piece === 'n' && 'ah'.includes(mv.to[0]) && !mv.captured) W.push('«Caballo en el borde, caballo sin aporte»: desde la orilla controla pocas casillas.');
  if (!riv && mv.piece === 'r' && !mv.captured){
    const file = mv.to[0]; let pawns = 0; for (let r = 1; r <= 8; r++){ const x = A[file + r]; if (x && x.type === 'p') pawns++ }
    if (!pawns){ R.push('Tu torre ocupa una columna abierta, donde es más activa.'); T('rook') }
  }
  if (!riv && hanging(A, mv.to) && !g.in_checkmate()){
    if (o.role === 'best') R.push(`Ofrece ${TU[pc]}: es un sacrificio que el motor considera correcto.`);
    else W.push(`${TU[pc][0].toUpperCase() + TU[pc].slice(1)} queda en ${mv.to}, donde puede ser ${ag(pc, 'capturad')}.`);
  }
  if (!riv && o.role === 'played') for (const s in A) if (A[s].color === me && s !== mv.to && hanging(A, s) && !hanging(B, s)){ W.push(`Tu jugada deja sin defensa ${TU[A[s].type]} de ${s}.`); break }
  if (!R.length){ R.push(riv ? 'Mejora su posición y prepara un plan.' : 'Es una jugada tranquila: mejora tu posición sin crear debilidades y prepara lo que sigue.'); T('quiet') }
  return {theme, reasons:R, warn:W};
}
const THEME_HINT = {
  mate:'Hay un mate o un ataque decisivo. Revisa todos los jaques.',
  checkdef:'Estás en jaque: busca la forma más segura de salir.',
  castle:'Piensa en la seguridad de tu rey.',
  capture:'Hay una captura que te conviene. Cuenta atacantes y defensores.',
  promote:'Un peón está muy cerca de coronar.',
  check:'Un jaque puede ayudarte. Revisa los jaques posibles.',
  escape:'Una de tus piezas está en peligro: ponla a salvo.',
  defend:'Hay una pieza tuya que necesita protección.',
  fork:'Busca una jugada que ataque dos cosas a la vez.',
  threat:'Busca atacar una pieza valiosa o sin defensa.',
  discover:'Mover una pieza puede destapar el ataque de otra.',
  develop:'Piensa en el desarrollo: ¿qué pieza todavía no ha salido?',
  center:'Lucha por el centro del tablero.',
  rook:'Activa tus torres en columnas abiertas.',
  quiet:'No hay táctica inmediata: mejora tu pieza menos activa.'
};
const MISS_NAME = {mate:'mates', capture:'capturas ventajosas', fork:'ataques dobles', threat:'amenazas', escape:'piezas en peligro', defend:'defensa de piezas', check:'jaques', discover:'ataques descubiertos', develop:'desarrollo', center:'centro', castle:'seguridad del rey', promote:'coronación', rook:'torres activas', quiet:'jugadas de posición', checkdef:'salir del jaque'};
const MISS_PUZ = {mate:'mate', capture:'capture', fork:'fork', threat:'fork', escape:'capture', defend:'capture', check:'mate', discover:'skewer', promote:'promote'};

const CLS = {
  best:{t:'La mejor', m:'Encontraste la jugada que elige el motor.'},
  excelente:{t:'Excelente', m:'Prácticamente tan buena como la mejor.'},
  buena:{t:'Buena', m:'Jugada razonable, aunque había algo mejor.'},
  imprecision:{t:'Imprecisión', m:'Pierdes parte de tu ventaja o de tus opciones.'},
  error:{t:'Error', m:'Esta jugada empeora claramente tu posición.'},
  grave:{t:'Error grave', m:'Esta jugada puede costarte la partida.'}
};

/* ============ sesiones ============ */
const SES = {ai:null, puz:null, duo:null};
let S = null, VIEW = 'jugar';
const UI = {sel:null, legal:[], drag:null, review:null, showBest:false, setup:{ai:true, duo:true}, duoMode:'local', msg:''};
function mkSes(kind, o = {}){
  return Object.assign({kind, g:new Chess(o.fen || START), startFen:o.fen || START, plies:[], over:null, coach:'pistas', hint:0, cct:null, pre:null, paused:null, busy:false, aids:0, orient:'w', thinking:false}, o);
}
const live = s => ['guiado','pistas','revision'].includes(s.coach);
const hintsOK = s => ['guiado','pistas'].includes(s.coach);
const rr = (s, anim) => { if (S === s) render(anim) };

function addPly(s, mv, fenBefore, human){
  const p = {san:mv.san, uci:mv.from + mv.to + (mv.promotion || ''), color:mv.color, piece:mv.piece, fenBefore, fenAfter:s.g.fen(), human};
  s.plies.push(p); return p;
}
function resultOf(g){
  if (g.in_checkmate()) return {res: g.turn() === 'w' ? '0-1' : '1-0', why:'Jaque mate'};
  if (g.in_stalemate()) return {res:'1/2-1/2', why:'Rey ahogado'};
  if (g.insufficient_material()) return {res:'1/2-1/2', why:'Material insuficiente'};
  if (g.in_threefold_repetition()) return {res:'1/2-1/2', why:'Triple repetición'};
  return {res:'1/2-1/2', why:'Regla de las 50 jugadas'};
}
function endCheck(s){
  if (s.over) return true;
  if (!s.g.game_over()) return false;
  s.over = resultOf(s.g); finish(s); return true;
}

async function classify(p, mpv = 3, depth = AD()){
  const pre = await analyze(p.fenBefore, mpv, depth); if (!pre) return false;
  const g = new Chess(p.fenAfter); let post = null, played;
  if (g.game_over()) played = g.in_checkmate() ? 3000 : 0;
  else { post = await analyze(p.fenAfter, 1, Math.max(8, depth - 2)); if (!post) return false; played = -lcp(post.lines[0]) }
  const best = pre.best || pre.lines[0].pv[0];
  let drop = Math.max(0, wp(lcp(pre.lines[0])) - wp(played)); if (p.uci === best) drop = 0;
  p.drop = drop; p.acc = accOf(drop);
  p.cls = p.uci === best ? 'best' : drop <= 2 ? 'excelente' : drop <= 6 ? 'buena' : drop <= 12 ? 'imprecision' : drop <= 22 ? 'error' : 'grave';
  p.bestUci = best; p.bestSan = sanOf(p.fenBefore, best);
  p.bestWhy = explain(p.fenBefore, best, {role:'best', mate:pre.lines[0].mate});
  p.why = explain(p.fenBefore, p.uci, {role:'played'});
  if (post && post.best){ p.reply = post.best; p.replySan = sanOf(p.fenAfter, post.best); p.replyWhy = explain(p.fenAfter, post.best, {role:'threat', mate:post.lines[0].mate}) }
  if (g.game_over()) EV.set(p.fenAfter, {cp: g.in_checkmate() ? (p.color === 'w' ? 3000 : -3000) : 0, mate: g.in_checkmate() ? 0 : null});
  return true;
}

async function next(s){
  if (s.over || endCheck(s)){ rr(s); return }
  const t = s.g.turn();
  if (s.kind === 'ai' && t !== s.player) return engineMove(s);
  if (s.kind === 'online' && t !== s.my){ s.pre = null; rr(s); return }
  s.hint = s.coach === 'guiado' ? 3 : 0; s.cct = null; s.pre = null; rr(s);
  if (s.coach === 'guiado') s.aids++;
  if (live(s)){
    const fen = s.g.fen(); const a = await analyze(fen, 3);
    if (!a || s.g.fen() !== fen) return;
    s.pre = {fen, a}; rr(s);
  }
}
async function engineMove(s){
  s.thinking = true; rr(s);
  const fen = s.g.fen(), lv = LEVELS[s.level - 1], t0 = performance.now();
  let uci = null;
  const legal = s.g.moves({verbose:true});
  if (Math.random() < lv.rnd){ const m = legal[Math.random() * legal.length | 0]; uci = m.from + m.to + (m.promotion || '') }
  else {
    const r = await engine.run({fen, skill:lv.skill, depth:lv.depth, movetime: lv.depth >= 9 ? 2200 : 1200, multipv:1});
    if (!r || !r.best || s.g.fen() !== fen){ s.thinking = false; rr(s); return }
    uci = r.best;
  }
  await sleep(Math.max(0, 550 - (performance.now() - t0)));
  if (s.g.fen() !== fen || s.over){ s.thinking = false; return }
  const mv = s.g.move(u2m(uci)); s.thinking = false; if (!mv) return;
  addPly(s, mv, fen, false); sfx(mv); rr(s, true); next(s);
}
async function humanMove(m){
  const s = S, fenBefore = s.g.fen();
  const mv = s.g.move(m); if (!mv) return;
  UI.sel = null; UI.legal = []; UI.showBest = false;
  const p = addPly(s, mv, fenBefore, true);
  sfx(mv); s.hint = 0; s.cct = null; s.pre = null; s.claude = null;
  if (s.kind === 'duo' && ST.autoflip) s.orient = s.g.turn();
  render(true);
  if (s.kind === 'online') pushOnline(s);
  if (s.kind === 'puz') return puzCheck(s, p);
  if (live(s) && !s.g.game_over()){
    s.busy = true; rr(s);
    await classify(p); s.busy = false;
    if (!s.plies.includes(p)) return;
    if (p.cls && (p.cls === 'error' || p.cls === 'grave') && p.bestWhy) bumpMiss(p.bestWhy.theme);
    if ((p.cls === 'error' || p.cls === 'grave') && s.kind !== 'online' && !s.over){ s.paused = p; rr(s); return }
  } else if (live(s)) { classify(p).then(() => rr(s)) }
  next(s);
}
function bumpMiss(t){ if (!t) return; PR.miss[t] = (PR.miss[t] || 0) + 1; saveProg() }

function undoMove(){
  const s = S; if (!s || !s.plies.length || s.over || s.kind === 'online') return;
  engine.clear(); s.thinking = false; s.busy = false;
  if (s.kind === 'ai'){
    let p; do { s.g.undo(); p = s.plies.pop() } while (s.plies.length && !p.human);
  } else { s.g.undo(); s.plies.pop() }
  s.paused = null; s.aids++; UI.review = null; UI.sel = null; UI.showBest = false;
  next(s);
}
function resumeAfterPause(retry){
  const s = S; if (!s || !s.paused) return;
  if (retry){ s.g.undo(); s.plies.pop(); s.aids++ }
  s.paused = null; UI.showBest = false; next(s);
}

/* fin de partida y progreso */
async function finish(s){
  engine.clear(); s.thinking = false; s.overClosed = false; UI.sel = null;
  rr(s);
  if (s.kind !== 'ai') return;
  const mine = s.plies.filter(p => p.human);
  if (mine.some(p => !p.cls)){
    s.analyzing = 0; rr(s);
    for (const p of mine){ if (!p.cls){ await classify(p, 1, Math.min(AD(), 10)); s.analyzing++; rr(s) } }
    s.analyzing = null;
  }
  const accs = mine.filter(p => p.acc != null).map(p => p.acc);
  const acc = accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : null;
  const sc = s.over.res === '1/2-1/2' ? .5 : ((s.over.res === '1-0') === (s.player === 'w') ? 1 : 0);
  const lv = LEVELS[s.level - 1];
  const exp = 1 / (1 + Math.pow(10, (lv.elo - PR.rating) / 400));
  const aided = s.coach === 'guiado' || s.aids > 0;
  const K = (PR.games.length < 10 ? 48 : 32) * (aided ? .5 : 1);
  const delta = Math.round(K * (sc - exp));
  PR.rating = Math.max(100, PR.rating + delta);
  const st = PR.lv[s.level] || (PR.lv[s.level] = {w:0, d:0, l:0});
  st[sc === 1 ? 'w' : sc === .5 ? 'd' : 'l']++;
  let unlocked = null;
  if (sc === 1 && s.level >= PR.unlocked && PR.unlocked < 6){ PR.unlocked = Math.min(6, s.level + 1); unlocked = PR.unlocked }
  while (PR.unlocked < 6 && PR.rating >= LEVELS[PR.unlocked].elo - 50){ PR.unlocked++; unlocked = PR.unlocked }
  const cnt = {}; mine.forEach(p => { if (p.cls) cnt[p.cls] = (cnt[p.cls] || 0) + 1 });
  PR.games.unshift({d:Date.now(), lvl:s.level, col:s.player, res:s.over.res, sc, acc: acc == null ? null : Math.round(acc), delta, coach:s.coach, aided, n:mine.length, cnt});
  PR.games = PR.games.slice(0, 80);
  s.summary = {sc, acc, delta, unlocked, cnt};
  saveProg(); rr(s);
}
async function analyzeWhole(s){
  if (s.analyzing != null) return;
  s.analyzing = 0; rr(s);
  for (const p of s.plies){ if (!p.cls){ await classify(p, 1, Math.min(AD(), 10)) } s.analyzing++; if (S === s) renderSide() }
  s.analyzing = null; rr(s);
}

/* ============ ejercicios ============ */
function startPuz(i){
  const P = PUZ[i]; engine.clear();
  const s = SES.puz = mkSes('puz', {fen:P.fen}); s.i = i; s.side = s.g.turn(); s.orient = s.side; s.done = 0; s.tries = 0;
  S = s; UI.review = null; UI.sel = null; render(); prepPuz(s);
}
async function prepPuz(s){
  s.hint = 0; s.pre = null; rr(s);
  const fen = s.g.fen(); const a = await analyze(fen, 3, Math.max(AD(), 12));
  if (!a || s.g.fen() !== fen) return; s.pre = {fen, a}; rr(s);
}
async function puzCheck(s, p){
  s.wait = true; s.wrong = null; rr(s);
  const pre = await analyze(p.fenBefore, 3, Math.max(AD(), 12));
  const g = new Chess(p.fenAfter); let ok = false, post = null;
  const bm = pre && pre.lines[0].mate;
  if (g.in_checkmate()) ok = true;
  else if (pre && p.uci === pre.best) ok = true;
  if (!g.game_over()){ post = await analyze(p.fenAfter, 1, 12) }
  if (!ok && pre && post){
    const pm = post.lines[0].mate;
    ok = bm > 0 ? (pm != null && pm < 0 && -pm < bm) : (wp(lcp(pre.lines[0])) - wp(-lcp(post.lines[0])) <= 4);
  }
  if (S !== s && SES.puz !== s) return;
  s.wait = false;
  if (!ok){
    s.tries++; s.wrong = p;
    if (post && post.best){ p.replySan = sanOf(p.fenAfter, post.best); p.reply = post.best; p.replyWhy = explain(p.fenAfter, post.best, {role:'threat', mate:post.lines[0].mate}) }
    p.why = explain(p.fenBefore, p.uci, {role:'played'});
    rr(s); return;
  }
  s.done++;
  const P = PUZ[s.i];
  const solved = P.goal === 'mate' ? g.in_checkmate() : s.done >= P.goal;
  if (solved || g.game_over()){
    s.solved = true;
    if (!PR.puz[P.id]){ PR.puz[P.id] = {t:Date.now(), tries:s.tries}; saveProg() }
    rr(s); return;
  }
  s.okMsg = '¡Bien! Sigue así…'; rr(s);
  await sleep(500);
  const reply = post && post.best; if (!reply) return;
  const fb = s.g.fen(); const mv = s.g.move(u2m(reply)); if (!mv) return;
  addPly(s, mv, fb, false); sfx(mv); s.okMsg = null; rr(s, true); prepPuz(s);
}
function puzRetry(){ const s = S; if (!s || !s.wrong) return; s.g.undo(); s.plies.pop(); s.wrong = null; s.pre = null; render(); prepPuz(s) }

/* ============ partida en línea (room) ============ */
const ROOMP = cap('room');
let ROOM = null; ROOMP.then(r => { ROOM = r; if (VIEW === 'dos') renderSide() });
const randCode = () => Array.from({length:5}, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join('');
async function onlineStart(role, code, opts = {}){
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (!code){ UI.msg = 'Escribe el código que te dio tu rival.'; renderSide(); return }
  const room = await ROOMP;
  if (!room){ UI.msg = 'La conexión en línea no está disponible en esta vista.'; renderSide(); return }
  UI.msg = 'Conectando…'; renderSide();
  let nr;
  try { nr = await room.join('escaque-' + code) } catch (e){ UI.msg = 'No se pudo entrar a la sala (' + (e && e.code || 'error') + '). Inténtalo de nuevo.'; renderSide(); return }
  if (SES.duo && SES.duo.nr && SES.duo.nr !== nr){ try { SES.duo.unsub && SES.duo.unsub(); SES.duo.nr.leave() } catch (e){} }
  let col = opts.col; if (col === 'r') col = Math.random() < .5 ? 'w' : 'b';
  const s = mkSes('online', {role, code, nr, my: role === 'host' ? col : null, coach: role === 'host' ? (opts.coach ? 'pistas' : 'off') : 'off', nick:(ST.name || 'Jugador').slice(0, 24)});
  s.orient = s.my || 'w'; SES.duo = s; S = s; UI.msg = ''; UI.review = null;
  SS.set('online', {code, role, col:s.my, coach:s.coach !== 'off'});
  s.unsub = nr.onPeers(ch => onPeers(s, ch.peers), e => { s.err = e && e.code; rr(s) });
  try { await nr.presence({v:1, nick:s.nick, role, col:s.my, coach:s.coach !== 'off', mv:[], res:null, why:null, offer:false}) } catch (e){}
  render();
}
function onPeers(s, peers){
  if (SES.duo !== s) return;
  const opp = peers.find(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.v === 1 && p.presence.role !== s.role);
  s.opp = opp ? {nick:String(opp.presence.nick || 'Rival').slice(0, 24), guest:!!opp.guest} : null;
  if (!opp){ rr(s); return }
  const pr = opp.presence;
  if (s.role === 'guest' && (pr.col === 'w' || pr.col === 'b')){
    const my = other(pr.col);
    if (s.my !== my){ s.my = my; s.orient = my; s.coach = pr.coach ? 'pistas' : 'off'; s.nr.presence({col:my, coach:!!pr.coach}).catch(() => {}); SS.set('online', {code:s.code, role:'guest', col:my, coach:!!pr.coach}) }
  }
  s.started = true;
  const om = Array.isArray(pr.mv) ? pr.mv.filter(x => typeof x === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x)).slice(0, 600) : [];
  const mm = s.plies.map(p => p.uci);
  const pre = (a, b) => a.length <= b.length && a.every((x, i) => b[i] === x);
  let changed = false;
  if (om.length > mm.length && pre(mm, om)){
    for (const u of om.slice(mm.length)){ const fb = s.g.fen(); const mv = s.g.move(u2m(u)); if (!mv) break; addPly(s, mv, fb, mv.color === s.my); sfx(mv); changed = true }
  } else if (!pre(om, mm) && !pre(mm, om) && s.role === 'guest'){
    s.g = new Chess(); s.plies = [];
    for (const u of om){ const fb = s.g.fen(); const mv = s.g.move(u2m(u)); if (!mv) break; addPly(s, mv, fb, mv.color === s.my) }
    changed = true;
  }
  if (!s.over && ['1-0','0-1','1/2-1/2'].includes(pr.res)){
    s.over = {res:pr.res, why: pr.why === 'abandono' ? 'Abandono' : pr.why === 'tablas' ? 'Tablas acordadas' : 'Fin de la partida'};
    finish(s);
  }
  s.oppOffer = !!pr.offer && !s.over;
  if (changed){ UI.sel = null; rr(s, true); next(s) } else rr(s);
}
function pushOnline(s){ if (s.nr) s.nr.presence({mv:s.plies.map(p => p.uci), offer:false}).catch(() => {}) }
function onlineEnd(kind){
  const s = S; if (!s || s.kind !== 'online' || s.over) return;
  if (kind === 'resign'){ s.over = {res: s.my === 'w' ? '0-1' : '1-0', why:'Abandono'}; s.nr.presence({res:s.over.res, why:'abandono'}).catch(() => {}) }
  if (kind === 'offer'){ s.myOffer = true; s.nr.presence({offer:true}).catch(() => {}); render(); return }
  if (kind === 'accept'){ s.over = {res:'1/2-1/2', why:'Tablas acordadas'}; s.nr.presence({res:'1/2-1/2', why:'tablas'}).catch(() => {}) }
  finish(s);
}
function onlineLeave(){
  const s = SES.duo; if (s && s.nr){ try { s.unsub && s.unsub(); s.nr.leave() } catch (e){} }
  SES.duo = null; SS.set('online', null); S = null; UI.setup.duo = true; render();
}

/* ============ Claude explica (sample) ============ */
const SAMPLEP = cap('sample');
let SAMPLE = null; SAMPLEP.then(x => { SAMPLE = x; if (S) renderSide() });
async function askClaude(kind){
  const s = S; if (!SAMPLE || !s) return;
  let prompt;
  const intro = `Eres un entrenador de ajedrez paciente y claro. Tu alumno tiene un puntaje aproximado de ${Math.round(PR.rating)} puntos Elo. Escribe en español de Chile, con notación algebraica en español (R rey, D dama, T torre, A alfil, C caballo).`;
  if (kind === 'pos'){
    const {fen, a} = s.pre, l = a.lines[0], best = a.best || l.pv[0];
    const facts = explain(fen, best, {role:'best', mate:l.mate});
    const ev = EV.get(fen); const persp = s.g.turn() === 'w' ? 1 : -1;
    prompt = `${intro}
Posición (FEN): ${fen}
Le toca jugar a las ${s.g.turn() === 'w' ? 'blancas' : 'negras'} (el alumno).
Stockfish recomienda ${sanEs(sanOf(fen, best))}. Evaluación para el alumno: ${fmtEval(ev ? {cp:ev.cp * persp, mate:ev.mate != null ? ev.mate * persp : null} : null)}.
Línea principal: ${pvSan(fen, l.pv, 8)}.
Otras candidatas: ${a.lines.slice(1).map(x => sanEs(sanOf(fen, x.pv[0]))).join(', ') || 'ninguna'}.
Hechos detectados por el programa: ${facts.reasons.join(' ')}
Explica en 4 a 6 frases cortas: qué está pasando en la posición, por qué la jugada recomendada funciona y una idea general que el alumno pueda usar en otras partidas. No propongas jugadas distintas de las indicadas ni inventes piezas. Sin títulos ni listas.`;
  } else {
    const p = kind;
    prompt = `${intro}
Posición antes de la jugada (FEN): ${p.fenBefore}
El alumno jugó ${sanEs(p.san)}, calificada como «${CLS[p.cls].t}».
${p.replySan ? `Tras esa jugada, la mejor respuesta del rival es ${sanEs(p.replySan)}. ${(p.replyWhy && p.replyWhy.reasons.join(' ')) || ''}` : ''}
La mejor jugada era ${sanEs(p.bestSan)}. ${p.bestWhy ? p.bestWhy.reasons.join(' ') : ''}
${p.why && p.why.warn.length ? 'Advertencias detectadas: ' + p.why.warn.join(' ') : ''}
Explica en 4 a 6 frases cortas y alentadoras qué se le escapó al alumno, por qué la otra jugada era mejor y qué pregunta debería hacerse antes de mover para no repetir el error. No inventes jugadas ni piezas. Sin títulos ni listas.`;
  }
  s.claude = {text:'Pensando…', busy:true}; renderSide();
  try {
    const r = await SAMPLE(prompt, {onText: ({text}) => { if (s.claude){ s.claude.text = text; const el = $('#claudeTxt'); if (el) el.textContent = text } }});
    s.claude = {text:r.text, busy:false};
  } catch (e){ s.claude = {text: e && e.code === 'rate_limited' ? 'Demasiadas consultas seguidas. Espera un momento.' : 'No se pudo obtener la explicación ahora.', busy:false} }
  renderSide();
}

/* ============ sonido ============ */
let AC = null;
function sfx(mv){
  if (!ST.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = 'triangle'; o.frequency.value = mv.captured ? 300 : /[+#]/.test(mv.san) ? 660 : 480;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .13);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .15);
  } catch (e){}
}

/* ============ tablero ============ */
const boardEl = $('#board'), arrowsEl = $('#arrows');
function viewInfo(){
  const s = S;
  if (!s) return {fen:START, last:null};
  if (UI.review != null){
    if (UI.review < 0) return {fen:s.startFen, last:null, ply:null};
    const p = s.plies[UI.review]; return {fen:p.fenAfter, last:p, ply:p};
  }
  return {fen:s.g.fen(), last:s.plies[s.plies.length - 1] || null};
}
function canHumanMove(){
  const s = S; if (!s || UI.review != null || s.over || s.paused || VIEW === 'progreso') return false;
  const t = s.g.turn();
  if (s.kind === 'ai') return t === s.player && !s.thinking && !s.busy;
  if (s.kind === 'duo') return !s.busy;
  if (s.kind === 'online') return t === s.my && !!s.started;
  if (s.kind === 'puz') return t === s.side && !s.solved && !s.wait && !s.wrong;
  return false;
}
function marks(){
  const s = S, mk = {}; if (!s) return mk;
  const vi = viewInfo();
  if (UI.review == null && !s.over){
    if (s.cct && s.pre !== undefined){
      const c = cctOf(s.g.fen());
      if (s.cct === 'checks') c.checks.forEach(m => mk[m.to] = 'mk-c');
      if (s.cct === 'caps') c.caps.forEach(m => mk[m.to] = 'mk-x');
      if (s.cct === 'danger'){ c.danger.forEach(q => mk[q] = 'mk-d'); if (c.mt) mk[c.mt.to] = 'mk-d' }
    }
    if (s.pre && s.hint >= 1 && (hintsOK(s) || s.kind === 'puz')){ const b = s.pre.a.best || s.pre.a.lines[0].pv[0]; if (b) mk[b.slice(0, 2)] = 'mk-h' }
  }
  return mk;
}
function arrows(){
  const s = S, A = []; if (!s) return A;
  if (UI.review != null){
    const p = UI.review >= 0 ? s.plies[UI.review] : null;
    if (p && p.cls && p.cls !== 'best' && p.bestUci) A.push([p.bestUci, 'best']);
    if (p && p.cls && ['error','grave','imprecision'].includes(p.cls) && p.reply) A.push([p.reply, 'bad']);
    return A;
  }
  if (s.paused){ if (s.paused.reply) A.push([s.paused.reply, 'bad']); if (UI.showBest && s.paused.bestUci) A.push([s.paused.bestUci, 'best']); return A }
  if (s.wrong && s.wrong.reply){ A.push([s.wrong.reply, 'bad']); return A }
  if (UI.showBest){ const p = [...s.plies].reverse().find(x => x.human && x.bestUci); if (p && p.cls !== 'best') A.push([p.bestUci, 'best']) }
  if (s.pre && s.hint >= 3 && !s.over && (hintsOK(s) || s.kind === 'puz')){ const b = s.pre.a.best || s.pre.a.lines[0].pv[0]; if (b) A.push([b, 'coach']) }
  return A;
}
function sqPos(sq, flip){ const [x, y] = sqXY(sq); return flip ? [7 - x + .5, y + .5] : [x + .5, 7 - y + .5] }
function drawArrows(flip){
  const col = {coach:'#2563eb', best:'#0f9d7a', bad:'#e0342b'};
  arrowsEl.innerHTML = '<defs>' + Object.entries(col).map(([k, c]) => `<marker id="ah-${k}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('') + '</defs>' +
    arrows().map(([u, k]) => {
      const [x1, y1] = sqPos(u.slice(0, 2), flip), [x2, y2] = sqPos(u.slice(2, 4), flip);
      const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      return `<line x1="${x1 + ux * .25}" y1="${y1 + uy * .25}" x2="${x2 - ux * .42}" y2="${y2 - uy * .42}" stroke="${col[k]}" stroke-width=".17" stroke-linecap="round" opacity=".88" marker-end="url(#ah-${k})"/>`;
    }).join('');
}
function renderBoard(anim){
  const s = S, vi = viewInfo(), g = new Chess(vi.fen), m = boardMap(g);
  const flip = s ? s.orient === 'b' : false, mk = marks();
  const legalTo = {}; UI.legal.forEach(x => legalTo[x.to] = x.captured ? 'ring' : 'dot');
  let kingChk = null; if (g.in_check()) for (const q in m) if (m[q].type === 'k' && m[q].color === g.turn()) kingChk = q;
  let h = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++){
    const x = flip ? 7 - f : f, y = flip ? r : 7 - r, sq = F[x] + (y + 1), dark = (x + y) % 2 === 0;
    const cl = ['sq', dark ? 'd' : '', vi.last && (vi.last.uci.slice(0, 2) === sq || vi.last.uci.slice(2, 4) === sq) ? 'last' : '', UI.sel === sq ? 'sel' : '', kingChk === sq ? 'chk' : '', mk[sq] || ''].filter(Boolean).join(' ');
    let inner = '';
    if (ST.coords){
      const tone = dark ? 'color:var(--lt)' : 'color:var(--dk)';
      if (f === 0) inner += `<span class="co r" style="${tone}">${y + 1}</span>`;
      if (r === 7) inner += `<span class="co f" style="${tone}">${F[x]}</span>`;
    }
    if (m[sq]) inner += `<div class="pc" data-s="${sq}">${pieceSVG(m[sq].color, m[sq].type)}</div>`;
    if (ST.legal && legalTo[sq]) inner += `<i class="${legalTo[sq]}"></i>`;
    h += `<div class="${cl}" data-s="${sq}">${inner}</div>`;
  }
  boardEl.innerHTML = h;
  drawArrows(flip);
  if (anim && ST.anim && vi.last && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const el = boardEl.querySelector(`.pc[data-s="${vi.last.uci.slice(2, 4)}"]`);
    if (el){
      const [x1, y1] = sqPos(vi.last.uci.slice(0, 2), flip), [x2, y2] = sqPos(vi.last.uci.slice(2, 4), flip);
      el.style.transform = `translate(${(x1 - x2) * 100}%,${(y1 - y2) * 100}%)`; el.getBoundingClientRect();
      el.classList.add('anim'); el.style.transform = '';
    }
  }
  // barra de evaluación
  const e = EV.get(vi.fen), evb = $('#evb');
  const hide = !s || s.coach === 'examen' && !s.over || s.coach === 'off' && !s.over || s.kind === 'puz' && !s.solved;
  evb.classList.toggle('off', !!hide);
  let pct = 50; if (e) pct = e.mate != null ? (e.mate > 0 ? 100 : e.mate < 0 ? 0 : (e.cp > 0 ? 100 : 0)) : wp(e.cp);
  $('#evf').style.height = pct + '%';
  $('#evf').style.top = flip ? '0' : ''; $('#evf').style.bottom = flip ? 'auto' : '0';
  evb.title = 'Evaluación: ' + fmtEval(e);
}
function material(fen){
  const m = boardMap(new Chess(fen)); const c = {w:{}, b:{}}; let d = 0;
  for (const q in m){ const p = m[q]; if (p.type !== 'k'){ c[p.color][p.type] = (c[p.color][p.type] || 0) + 1; d += (p.color === 'w' ? 1 : -1) * VAL[p.type] } }
  const full = {p:8, n:2, b:2, r:2, q:1};
  const lost = col => Object.keys(full).flatMap(t => Array(Math.max(0, full[t] - (c[col][t] || 0))).fill(t));
  return {d, wLost:lost('w'), bLost:lost('b')};
}
function renderPlayers(){
  const s = S, top = $('#pTop'), bot = $('#pBot');
  if (!s){ top.innerHTML = ''; bot.innerHTML = ''; return }
  const flip = s.orient === 'b', vi = viewInfo(), mat = material(vi.fen);
  const label = c => {
    if (s.kind === 'ai') return c === s.player ? 'Tú' : 'Stockfish · nivel ' + LEVELS[s.level - 1].name + (s.thinking ? ' · pensando…' : '');
    if (s.kind === 'online') return c === s.my ? 'Tú (' + esc(s.nick) + ')' : (s.opp ? esc(s.opp.nick) + (s.opp.guest ? ' · invitado' : '') : 'Esperando rival…');
    if (s.kind === 'puz') return c === s.side ? 'Tú resuelves' : 'Rival';
    return c === 'w' ? 'Blancas' : 'Negras';
  };
  const caps = c => { const L = c === 'w' ? mat.bLost : mat.wLost; const adv = (c === 'w' ? 1 : -1) * mat.d; return `<span>${L.map(t => sanEs(t.toUpperCase()).replace('P', '♟')).join(' ')}${adv > 0 ? ' <b>+' + adv + '</b>' : ''}</span>` };
  const row = c => `<span><b>${label(c)}</b></span>${caps(c)}`;
  top.innerHTML = row(flip ? 'w' : 'b'); bot.innerHTML = row(flip ? 'b' : 'w');
}

/* interacción con el tablero */
const ghost = $('#ghost');
function trySelect(sq){
  const g = S.g, p = g.get(sq);
  if (p && p.color === g.turn()){ UI.sel = sq; UI.legal = g.moves({square:sq, verbose:true}); return true }
  UI.sel = null; UI.legal = []; return false;
}
async function attempt(from, to){
  const ms = UI.legal.filter(m => m.from === from && m.to === to);
  if (!ms.length) return false;
  let promo;
  if (ms.some(m => m.promotion)){ promo = await askPromo(S.g.turn()); if (!promo){ UI.sel = null; UI.legal = []; render(); return true } }
  humanMove({from, to, promotion:promo});
  return true;
}
function askPromo(c){
  return new Promise(res => {
    const box = $('#promo'), btns = $('#promoBtns');
    btns.innerHTML = ['q','r','b','n'].map(t => `<button data-t="${t}" aria-label="${PN[t]}">${pieceSVG(c, t)}</button>`).join('') + '<button data-t="" aria-label="Cancelar">✕</button>';
    box.classList.add('on');
    btns.onclick = e => { const b = e.target.closest('button'); if (!b) return; box.classList.remove('on'); res(b.dataset.t || null) };
  });
}
boardEl.addEventListener('pointerdown', e => {
  const t = e.target.closest('.sq'); if (!t || !canHumanMove()) return;
  const sq = t.dataset.s;
  if (UI.sel && UI.legal.some(m => m.to === sq)){ attempt(UI.sel, sq); return }
  const was = UI.sel === sq;
  if (!trySelect(sq)){ render(); return }
  UI.drag = {from:sq, x:e.clientX, y:e.clientY, moved:false, was, size:t.getBoundingClientRect().width};
  boardEl.setPointerCapture(e.pointerId);
  render();
});
boardEl.addEventListener('pointermove', e => {
  const d = UI.drag; if (!d) return;
  if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5){
    d.moved = true; const p = S.g.get(d.from);
    ghost.innerHTML = pieceSVG(p.color, p.type); ghost.style.width = ghost.style.height = d.size + 'px'; ghost.style.display = 'block';
    const pe = boardEl.querySelector(`.pc[data-s="${d.from}"]`); if (pe) pe.classList.add('lift');
  }
  if (d.moved){ ghost.style.left = (e.clientX - d.size / 2) + 'px'; ghost.style.top = (e.clientY - d.size / 2) + 'px' }
});
boardEl.addEventListener('pointerup', async e => {
  const d = UI.drag; UI.drag = null; ghost.style.display = 'none'; if (!d) return;
  if (d.moved){
    const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('.sq');
    if (t && t.dataset.s !== d.from && await attempt(d.from, t.dataset.s)) return;
    render(); return;
  }
  if (d.was){ UI.sel = null; UI.legal = []; render() }
});
boardEl.addEventListener('pointercancel', () => { UI.drag = null; ghost.style.display = 'none'; render() });
document.addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.key === 'ArrowLeft'){ nav(-1); e.preventDefault() }
  if (e.key === 'ArrowRight'){ nav(1); e.preventDefault() }
});
function nav(d){
  const s = S; if (!s || !s.plies.length) return;
  const last = s.plies.length - 1;
  let r = UI.review == null ? last : UI.review;
  if (d === -99) r = -1; else if (d === 99) r = last; else r += d;
  r = Math.max(-1, Math.min(last, r));
  UI.review = (r === last && !s.over) ? null : r;
  UI.sel = null; UI.legal = []; render();
}

/* ============ paneles ============ */
const side = $('#side'), ctrl = $('#ctrl');
function render(anim){
  const full = VIEW === 'progreso';
  $('#stage').classList.toggle('full', full);
  $('#bcol').style.display = full ? 'none' : '';
  if (!full){ renderBoard(anim); renderPlayers(); renderCtrl(); renderOver() }
  renderSide();
}
function refresh(){ render() }
function btn(id, label, cls = '', dis = false){ return `<button class="btn ${cls}" data-a="${id}" ${dis ? 'disabled' : ''}>${label}</button>` }
function renderCtrl(){
  const s = S; let h = '';
  if (s && s.plies.length) h += btn('nav-first', '⏮', 'sm') + btn('nav-prev', '◀', 'sm') + btn('nav-next', '▶', 'sm') + btn('nav-last', '⏭', 'sm');
  if (s) h += btn('flip', 'Girar tablero', 'sm');
  if (s && s.kind === 'ai'){ h += btn('undo', 'Deshacer', 'sm', !s.plies.length || !!s.over) + btn('resign', 'Abandonar', 'sm', !!s.over || !s.plies.length) + btn('new-ai', 'Nueva partida', 'sm wal') }
  if (s && s.kind === 'duo'){ h += btn('undo', 'Deshacer', 'sm', !s.plies.length || !!s.over) + btn('new-duo', 'Nueva partida', 'sm wal') }
  if (s && s.kind === 'online' && !s.over){ h += btn('offer', s.myOffer ? 'Tablas ofrecidas' : 'Ofrecer tablas', 'sm', !!s.myOffer || !s.started) + btn('oresign', 'Abandonar', 'sm', !s.started) }
  if (s && s.kind === 'puz'){ h += btn('puz-reset', 'Reiniciar ejercicio', 'sm') + btn('puz-next', 'Siguiente ejercicio', 'sm wal') }
  ctrl.innerHTML = h;
}
function renderOver(){
  const s = S, box = $('#over');
  if (!s || !s.over || s.overClosed || UI.review != null){ box.classList.remove('on'); return }
  const r = s.over.res; let title = r === '1/2-1/2' ? 'Tablas' : 'Ganan las ' + (r === '1-0' ? 'blancas' : 'negras');
  const mine = s.kind === 'ai' ? s.player : s.kind === 'online' ? s.my : null;
  if (mine && r !== '1/2-1/2') title = ((r === '1-0') === (mine === 'w')) ? '¡Ganaste!' : 'Esta vez no';
  let h = `<h2>${title}</h2><p>${esc(s.over.why)}</p>`;
  if (s.kind === 'ai'){
    if (s.analyzing != null) h += `<p class="row" style="justify-content:center"><span class="spin"></span> Revisando tus jugadas…</p>`;
    else if (s.summary){
      const sm = s.summary;
      h += `<p>${sm.acc != null ? 'Precisión <b>' + Math.round(sm.acc) + '%</b> · ' : ''}Puntaje <b>${sm.delta >= 0 ? '+' : ''}${sm.delta}</b> → ${Math.round(PR.rating)}</p>`;
      if (sm.unlocked) h += `<p><b>¡Desbloqueaste el nivel ${LEVELS[sm.unlocked - 1].name}!</b></p>`;
    }
  }
  h += `<div class="row" style="justify-content:center">${btn('review', 'Revisar la partida', 'pri')}${s.kind === 'ai' ? btn('rematch', 'Otra vez') + (s.summary && s.summary.unlocked ? btn('nextlvl', 'Subir de nivel', 'wal') : '') : s.kind === 'duo' ? btn('new-duo', 'Nueva partida') : btn('oleave', 'Salir')}</div>`;
  $('#overCard').innerHTML = h; box.classList.add('on');
}

function statusLine(){
  const s = S; const t = s.g.turn();
  let txt, busy = false;
  if (s.over) txt = 'Partida terminada';
  else if (s.kind === 'ai'){ if (s.thinking){ txt = 'La máquina está pensando…'; busy = true } else if (s.busy){ txt = 'El entrenador revisa tu jugada…'; busy = true } else txt = t === s.player ? 'Tu turno' : 'Turno de la máquina' }
  else if (s.kind === 'online'){ txt = !s.started ? 'Esperando a tu rival…' : t === s.my ? 'Tu turno' : 'Turno de ' + esc(s.opp ? s.opp.nick : 'tu rival'); busy = !s.started }
  else if (s.kind === 'puz') txt = s.solved ? '¡Resuelto!' : (s.side === 'w' ? 'Juegan las blancas' : 'Juegan las negras');
  else txt = 'Juegan las ' + (t === 'w' ? 'blancas' : 'negras') + (s.busy ? ' · el entrenador revisa…' : '');
  return `<div class="status">${busy ? '<span class="spin"></span>' : `<span class="pip ${t}"></span>`}<span>${txt}</span></div>`;
}
function fbCard(p, opts = {}){
  if (!p) return '';
  if (!p.cls) return `<div class="card"><div class="row"><span class="spin"></span> Analizando ${esc(sanEs(p.san))}…</div></div>`;
  const C = CLS[p.cls], bad = ['imprecision','error','grave'].includes(p.cls);
  let h = `<div class="card fb ${p.cls}"><div><span class="badge ${p.cls}">${C.t}</span> ${opts.who || 'Jugaste'} <b>${esc(sanEs(p.san))}</b></div><p>${C.m}</p>`;
  if (!bad && p.why && p.why.theme !== 'quiet') h += `<p><b>Lo bueno:</b> ${p.why.reasons.slice(0, 2).join(' ')}</p>`;
  if (bad){
    if (p.replySan) h += `<p><b>El problema:</b> ahora tu rival puede jugar <b>${esc(sanEs(p.replySan))}</b>. ${p.replyWhy ? p.replyWhy.reasons[0] : ''}</p>`;
    if (p.why && p.why.warn.length) h += `<p><b>Ojo:</b> ${p.why.warn[0]}</p>`;
    h += `<p><b>Mejor era ${esc(sanEs(p.bestSan))}.</b> ${p.bestWhy ? p.bestWhy.reasons.slice(0, 2).join(' ') : ''}</p>`;
  } else if (p.cls !== 'best') h += `<p class="mute">El motor prefería ${esc(sanEs(p.bestSan))}.</p>`;
  if (p.why && p.why.warn.length && !bad && p.cls !== 'best') h += `<p class="mute">Ojo: ${p.why.warn[0]}</p>`;
  if (opts.actions) h += opts.actions;
  return h + '</div>';
}
function cctCard(s){
  const c = cctOf(s.g.fen()); const nd = c.danger.length + (c.mt ? 1 : 0);
  let h = `<div class="card"><h3>Antes de mover, revisa</h3><p class="mute" style="margin-top:2px">La rutina de los buenos jugadores: jaques, capturas y amenazas. Toca cada una para verla en el tablero.</p>
  <div class="cct"><button data-a="cct-checks" aria-pressed="${s.cct === 'checks'}"><b>${c.checks.length}</b>Jaques</button><button data-a="cct-caps" aria-pressed="${s.cct === 'caps'}"><b>${c.caps.length}</b>Capturas</button><button data-a="cct-danger" aria-pressed="${s.cct === 'danger'}"><b>${nd}</b>Peligros</button></div>`;
  if (s.cct === 'checks') h += `<p>${c.checks.length ? 'Jaques posibles: ' + c.checks.map(m => '<b>' + sanEs(m.san) + '</b>').join(', ') + '. Un jaque no siempre es bueno: pregúntate qué gana.' : 'No tienes jaques disponibles.'}</p>`;
  if (s.cct === 'caps') h += `<p>${c.caps.length ? c.caps.map(m => { const gain = hanging(c.B, m.to) || VAL[m.captured] > VAL[m.piece]; return '<b>' + sanEs(m.san) + '</b>' + (gain ? ' (gana material)' : '') }).join(', ') + '. Cuenta cuántas piezas atacan y defienden la casilla.' : 'No hay capturas disponibles.'}</p>`;
  if (s.cct === 'danger') h += `<p>${c.mt ? `<b>¡Cuidado!</b> Tu rival amenaza jaque mate con ${sanEs(c.mt.san)}. ` : ''}${c.danger.length ? 'Piezas tuyas en peligro: ' + c.danger.map(q => TU[c.B[q].type] + ' en ' + q).join(', ') + '.' : (c.mt ? '' : 'Ninguna pieza tuya está en peligro inmediato.')}</p>`;
  return h + '</div>';
}
function hintCard(s){
  if (!s.pre) return `<div class="card tone"><div class="row"><span class="spin"></span> El entrenador estudia la posición…</div></div>`;
  const {fen, a} = s.pre, l = a.lines[0], best = a.best || (l && l.pv[0]);
  if (!best) return '';
  const why = explain(fen, best, {role:'best', mate:l.mate});
  const g = new Chess(fen), pc = g.get(best.slice(0, 2));
  let h = `<div class="card tone"><h3>${s.kind === 'puz' ? 'Pistas' : 'Pistas del entrenador'}</h3>`;
  if (s.hint >= 1) h += `<p>1. Fíjate en ${TU[pc.type]} de <b>${best.slice(0, 2)}</b>.</p>`;
  if (s.hint >= 2) h += `<p>2. ${THEME_HINT[why.theme] || THEME_HINT.quiet}</p>`;
  if (s.hint >= 3){
    h += `<p>3. La jugada: <b>${esc(sanEs(sanOf(fen, best)))}</b></p><ul>${why.reasons.map(r => '<li>' + r + '</li>').join('')}</ul>`;
    h += `<p class="pv">Continuación probable: ${pvSan(fen, l.pv, 6)}</p>`;
    if (a.lines.length > 1){
      const persp = g.turn() === 'w' ? 1 : -1;
      h += `<div class="cand"><p class="mute" style="margin:4px 0 0">Las mejores candidatas (evaluación para ti):</p>${a.lines.map(x => `<div><b>${esc(sanEs(sanOf(fen, x.pv[0])))}</b><span>${fmtEval({cp:x.cp, mate:x.mate})}</span></div>`).join('')}</div>`;
    }
  }
  if (s.hint < 3) h += `<div class="row" style="margin-top:6px">${btn('hint', ['Pista 1 · ¿Qué pieza?', 'Pista 2 · ¿Cuál es la idea?', 'Pista 3 · Muéstrame la jugada'][s.hint], 'pri sm')}</div>`;
  if (s.hint === 0) h += `<p class="note">Intenta primero solo. Cada pista te acerca un poco más, sin regalarte la respuesta.</p>`;
  return h + '</div>';
}
function claudeCard(kind){
  const s = S; if (!SAMPLE) return '';
  let h = '';
  if (s.claude) h += `<div class="card"><h3>El profesor explica</h3><p class="ai" id="claudeTxt">${esc(s.claude.text)}</p></div>`;
  if (!s.claude || !s.claude.busy) h += `<div>${btn(kind, s.claude ? 'Explícamelo de nuevo' : 'Explícamelo con palabras (Claude)', 'sm')}</div>`;
  return h;
}
function movesCard(s){
  if (!s.plies.length) return '';
  let h = '<div class="moves">';
  s.plies.forEach((p, i) => {
    if (i % 2 === 0 || (i === 0 && p.color === 'b')){
      const n = Math.floor(i / 2) + +s.startFen.split(' ')[5];
      h += `<span>${n}.</span>`; if (i === 0 && p.color === 'b') h += '<span></span>';
    }
    const cur = UI.review === i || (UI.review == null && i === s.plies.length - 1);
    h += `<button data-a="ply-${i}" class="${cur ? 'cur' : ''}"><i class="${p.cls || ''}"></i>${esc(sanEs(p.san))}</button>`;
  });
  h += '</div>';
  const pts = [[-1, EV.get(s.startFen)], ...s.plies.map((p, i) => [i, EV.get(p.fenAfter)])].filter(x => x[1]);
  if (pts.length > 2){
    const n = s.plies.length, X = i => ((i + 1) / Math.max(1, n)) * 100, Y = e => 100 - wp(e.mate != null ? (e.mate >= 0 ? (e.cp > 0 || e.mate > 0 ? 3000 : -3000) : -3000) : e.cp);
    const d = pts.map(([i, e], k) => (k ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(e).toFixed(2)).join(' ');
    h += `<div class="graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="#2b2724"/><path d="${d} L${X(pts[pts.length - 1][0]).toFixed(2)} 100 L${X(pts[0][0]).toFixed(2)} 100Z" fill="#f4efe8"/><line x1="0" x2="100" y1="50" y2="50" stroke="#888" stroke-width=".6" vector-effect="non-scaling-stroke"/>${UI.review != null && UI.review >= 0 ? `<line x1="${X(UI.review)}" x2="${X(UI.review)}" y1="0" y2="100" stroke="#2563eb" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}</svg></div><p class="note" style="margin:0">Gráfico de ventaja: blanco arriba = ventaja de las blancas.</p>`;
  }
  return `<div class="card"><h3 style="margin-bottom:6px">La partida</h3>${h}</div>`;
}
function reviewCard(s){
  if (UI.review == null) return '';
  if (UI.review < 0) return `<div class="card tone"><p>Posición inicial. Usa ▶ o las flechas del teclado para avanzar.</p>${btn('nav-live', s.over ? 'Ir al final' : 'Volver a la partida', 'sm')}</div>`;
  const p = s.plies[UI.review];
  let h = `<div class="card tone"><p class="mute" style="margin:0 0 6px">Revisando la jugada ${Math.floor(UI.review / 2) + 1} · ${p.color === 'w' ? 'blancas' : 'negras'}</p>`;
  if (p.cls) h += fbCard(p, {who: p.color === 'w' ? 'Blancas jugaron' : 'Negras jugaron'}).replace('<div class="card fb', '<div class="fb card');
  else h += `<p>${esc(sanEs(p.san))}: aún sin analizar.</p>`;
  if (p.cls && SAMPLE && ['imprecision','error','grave'].includes(p.cls)) h += `<div style="margin-top:8px">${btn('claude-ply', 'Explícame este error (Claude)', 'sm')}</div>`;
  h += `<div class="row" style="margin-top:8px">${btn('nav-live', s.over ? 'Ir al final' : 'Volver a la partida', 'sm')}</div>`;
  return h + '</div>';
}
function levelIcon(t){ return `<span class="ic">${pieceSVG('w', t)}</span>` }
function ladder(sel, onlyUnlocked){
  return `<div class="ladder">${LEVELS.map(l => {
    const lock = onlyUnlocked && l.n > PR.unlocked, st = PR.lv[l.n];
    return `<button data-a="lvl-${l.n}" aria-pressed="${sel === l.n}" ${lock ? 'disabled' : ''}>${levelIcon(l.p)}<span><b>${l.n}. ${l.name}</b><small>${lock ? 'Bloqueado: gana al nivel anterior para abrirlo.' : l.desc}</small></span><em>≈${l.elo}${st ? '<br>' + st.w + 'G ' + st.d + 'T ' + st.l + 'P' : ''}</em></button>`;
  }).join('')}</div>`;
}
const COACH_MODES = [
  ['guiado', 'Guiado', 'El entrenador te muestra siempre la mejor jugada y por qué. Ideal para empezar.'],
  ['pistas', 'Con pistas', 'Piensas tú; si te atascas, pides pistas graduales. Te avisa cuando te equivocas.'],
  ['revision', 'Solo revisión', 'Sin pistas. Después de cada jugada te dice qué tan buena fue.'],
  ['examen', 'Examen', 'Sin ayuda ni barra de evaluación. Al final, revisión completa y puntaje completo.']
];
function recLevel(){ let r = 1; LEVELS.forEach(l => { if (PR.rating >= l.elo - 150 && l.n <= PR.unlocked) r = l.n }); return r }

function renderSide(){
  let h = '';
  if (VIEW === 'jugar') h = sideAI();
  else if (VIEW === 'ejercicios') h = sidePuz();
  else if (VIEW === 'dos') h = sideDuo();
  else if (VIEW === 'progreso') h = sideProg();
  else if (VIEW === 'apariencia') h = sideLook();
  side.innerHTML = h;
  if (VIEW === 'progreso') drawProgChart();
}
function sideAI(){
  const s = SES.ai;
  if (!s || UI.setup.ai){
    const cfg = UI.cfg || (UI.cfg = {level: recLevel(), col:'w', coach:'pistas'});
    return `<h2>Nueva partida</h2>
    <div><h3 style="margin-bottom:8px">Elige el nivel del rival</h3>${ladder(cfg.level, true)}<p class="note">Recomendado para tu puntaje (${Math.round(PR.rating)}): <b>${LEVELS[recLevel() - 1].name}</b>. Ganar a tu nivel más alto abre el siguiente.</p></div>
    <div><h3 style="margin-bottom:8px">Juegas con</h3><div class="seg">${[['w','Blancas'],['b','Negras'],['r','Al azar']].map(([k, n]) => `<button data-a="col-${k}" aria-pressed="${cfg.col === k}">${n}</button>`).join('')}</div></div>
    <div><h3 style="margin-bottom:8px">Cómo te acompaña el entrenador</h3><div class="seg">${COACH_MODES.map(([k, n]) => `<button data-a="coach-${k}" aria-pressed="${cfg.coach === k}">${n}</button>`).join('')}</div><p class="mute">${COACH_MODES.find(x => x[0] === cfg.coach)[2]}</p></div>
    <div class="row">${btn('start-ai', 'Empezar partida', 'pri')}${s && !s.over ? btn('back-ai', 'Volver a la partida actual') : ''}</div>
    <p class="note">Las partidas con ayudas (modo guiado, pistas reveladas o jugadas deshechas) cuentan la mitad para tu puntaje.</p>`;
  }
  let h = statusLine();
  const lastMine = [...s.plies].reverse().find(p => p.human);
  if (UI.review != null) return h + reviewCard(s) + movesCard(s);
  if (s.over){
    h += `<div class="card tone"><h3>Resultado: ${s.over.res.replace('1/2-1/2', '½–½')}</h3><p>${esc(s.over.why)}.</p>`;
    if (s.summary){
      const c = s.summary.cnt || {};
      h += `<p>${s.summary.acc != null ? 'Tu precisión: <b>' + Math.round(s.summary.acc) + '%</b>. ' : ''}${Object.keys(CLS).filter(k => c[k]).map(k => `<span class="badge ${k}">${c[k]} ${CLS[k].t.toLowerCase()}</span>`).join(' ')}</p><p class="mute">Toca una jugada de la lista o usa ◀ ▶ para revisar cada decisión con el entrenador.</p>`;
    }
    return h + '</div>' + movesCard(s);
  }
  if (s.paused){
    h += fbCard(s.paused, {actions:`<div class="row" style="margin-top:8px">${btn('retry', 'Reintentar esta jugada', 'pri sm')}${btn('show-best', UI.showBest ? 'Ocultar la mejor' : 'Ver la mejor en el tablero', 'sm')}${btn('cont', 'Seguir así', 'sm')}</div><p class="note">La flecha roja muestra la respuesta del rival. Reintentar cuenta como ayuda.</p>`});
    if (SAMPLE) h += `<div>${btn('claude-paused', 'Explícame este error (Claude)', 'sm')}</div>` + (s.claude ? `<div class="card"><h3>El profesor explica</h3><p class="ai" id="claudeTxt">${esc(s.claude.text)}</p></div>` : '');
    return h + movesCard(s);
  }
  if (live(s) && lastMine) h += fbCard(lastMine, {actions: lastMine.cls && lastMine.cls !== 'best' && !['error','grave'].includes(lastMine.cls) ? `<div style="margin-top:6px">${btn('show-best', UI.showBest ? 'Ocultar' : 'Ver la mejor en el tablero', 'sm')}</div>` : ''});
  const myTurn = s.g.turn() === s.player && !s.thinking && !s.busy;
  if (myTurn){
    if (s.coach !== 'examen') h += cctCard(s);
    if (hintsOK(s)) h += hintCard(s) + (s.pre ? claudeCard('claude-pos') : '');
    else if (s.coach === 'revision') h += `<p class="note">Modo «solo revisión»: piensa tu jugada; el entrenador opinará después.</p>`;
    else h += `<p class="note">Modo examen: el entrenador observa en silencio. Al final verás la revisión completa.</p>`;
  }
  return h + movesCard(s);
}
function sidePuz(){
  const s = SES.puz;
  const nSolved = PUZ.filter(p => PR.puz[p.id]).length;
  let h = '';
  if (s && UI.review == null){
    const P = PUZ[s.i];
    const goal = P.goal === 'mate' ? 'dan jaque mate' : 'ganan ventaja';
    h += `<div><p class="mute" style="margin:0">Ejercicio ${s.i + 1} de ${PUZ.length} · ${THEMES[P.th]} · nivel ${P.lvl}</p><h2>${P.t}</h2><p style="margin:6px 0 0">Juegan las <b>${s.side === 'w' ? 'blancas' : 'negras'}</b> y ${goal}.</p></div>`;
    if (s.solved) h += `<div class="card fb best"><span class="badge best">¡Resuelto!</span>${s.tries ? ` en ${s.tries + 1} intentos` : ' al primer intento'}<p><b>La idea:</b> ${P.idea}</p><div class="row">${btn('puz-next', 'Siguiente ejercicio', 'pri sm')}</div></div>`;
    else if (s.wrong){
      const p = s.wrong;
      h += `<div class="card fb error"><span class="badge error">Todavía no</span> ${esc(sanEs(p.san))} no funciona.<p>${p.replySan ? 'Tu rival respondería <b>' + esc(sanEs(p.replySan)) + '</b>. ' + (p.replyWhy ? p.replyWhy.reasons[0] : '') : ''}</p>${p.why && p.why.warn.length ? '<p>Ojo: ' + p.why.warn[0] + '</p>' : ''}<div class="row">${btn('puz-retry', 'Intentar de nuevo', 'pri sm')}</div></div>`;
    } else if (s.wait) h += `<div class="card"><div class="row"><span class="spin"></span> Comprobando…</div></div>`;
    else if (s.okMsg) h += `<div class="card fb best">${s.okMsg}</div>`;
    if (!s.solved && !s.wrong && !s.wait) h += hintCard(s);
  } else if (s && UI.review != null) h += reviewCard(s);
  else h += `<h2>Ejercicios tácticos</h2><p class="mute">Posiciones cortas para entrenar los patrones que más se repiten. El motor revisa tu solución: si encuentras otra jugada igual de buena, también vale.</p>`;
  h += `<div><h3 style="margin-bottom:8px">Todos los ejercicios <span class="mute">(${nSolved}/${PUZ.length} resueltos)</span></h3><div class="puz">${PUZ.map((p, i) => `<button data-a="puz-${i}" class="${PR.puz[p.id] ? 'ok' : ''}" aria-pressed="${!!(s && s.i === i)}"><b>${p.t}</b><span class="mute">${THEMES[p.th]} · nivel ${p.lvl}</span></button>`).join('')}</div></div>`;
  h += `<details class="card"><summary><b>Valor de las piezas</b></summary><p>Peón 1 · Caballo 3 · Alfil 3 · Torre 5 · Dama 9. El rey no tiene precio: perderlo es perder la partida. Antes de capturar, suma lo que ganas y resta lo que puedes perder.</p></details>`;
  return h;
}
function sideDuo(){
  const s = SES.duo;
  if (s && !UI.setup.duo){
    let h = statusLine();
    if (s.kind === 'online'){
      h += `<div class="card tone"><p class="mute" style="margin:0">Código de la partida</p><div class="code">${esc(s.code.toUpperCase())}</div><p class="note">${s.opp ? 'Conectado con ' + esc(s.opp.nick) + '.' : 'Pásale este código a tu rival. Debe abrir esta misma app, ir a «Dos jugadores → En línea» y escribirlo.'} ${s.coach !== 'off' ? 'Partida didáctica: ambos ven al entrenador.' : 'Sin ayudas durante la partida.'}</p>${s.err ? '<p class="note">La conexión se interrumpió (' + esc(s.err) + '). Sal y vuelve a entrar con el mismo código.</p>' : ''}</div>`;
      if (s.oppOffer && !s.over) h += `<div class="card fb buena">${esc(s.opp ? s.opp.nick : 'Tu rival')} ofrece tablas.<div class="row" style="margin-top:6px">${btn('accept', 'Aceptar tablas', 'pri sm')}</div></div>`;
    }
    if (UI.review != null) return h + reviewCard(s) + movesCard(s) + duoFoot(s);
    if (s.paused){
      h += fbCard(s.paused, {who: s.paused.color === 'w' ? 'Blancas jugaron' : 'Negras jugaron', actions:`<div class="row" style="margin-top:8px">${btn('retry', 'Reintentar', 'pri sm')}${btn('show-best', UI.showBest ? 'Ocultar la mejor' : 'Ver la mejor', 'sm')}${btn('cont', 'Seguir', 'sm')}</div>`});
      return h + movesCard(s) + duoFoot(s);
    }
    const last = s.plies[s.plies.length - 1];
    if (live(s) && last && (s.kind !== 'online' || last.color === s.my)) h += fbCard(last, {who: last.color === 'w' ? 'Blancas jugaron' : 'Negras jugaron'});
    const myTurn = !s.over && (s.kind === 'duo' || s.g.turn() === s.my);
    if (myTurn && live(s) && !s.busy) h += cctCard(s) + hintCard(s) + (s.pre ? claudeCard('claude-pos') : '');
    if (s.over) h += `<div class="card tone"><h3>Resultado: ${s.over.res.replace('1/2-1/2', '½–½')}</h3><p>${esc(s.over.why)}.</p>${s.plies.some(p => !p.cls) ? (s.analyzing != null ? `<p class="row"><span class="spin"></span> Analizando ${s.analyzing}/${s.plies.length}…</p>` : btn('analyze', 'Analizar toda la partida', 'pri sm')) : '<p class="mute">Revisa cada jugada con ◀ ▶.</p>'}</div>`;
    return h + movesCard(s) + duoFoot(s);
  }
  const prev = SS.get('online');
  let h = `<h2>Dos jugadores</h2><div class="seg">${btn2('dm-local', 'En este dispositivo', UI.duoMode === 'local')}${btn2('dm-online', 'En línea', UI.duoMode === 'online')}</div>`;
  if (UI.duoMode === 'local'){
    h += `<p class="mute">Dos personas se turnan en la misma pantalla. Útil en clases: el entrenador puede acompañar a ambos.</p>
    <label class="tog">Entrenador para ambos jugadores<input type="checkbox" id="duoCoach" ${UI.duoCoach !== false ? 'checked' : ''}></label>
    <label class="tog">Girar el tablero en cada turno<input type="checkbox" id="duoFlip" ${ST.autoflip ? 'checked' : ''}></label>
    <div class="row">${btn('start-duo', 'Empezar partida', 'pri')}${s && s.kind === 'duo' && !s.over ? btn('back-duo', 'Volver a la partida') : ''}</div>`;
  } else {
    if (!ROOM) h += `<div class="card tone"><p><b>El juego en línea no está disponible en esta vista.</b></p><p class="mute">Funciona cuando la app se abre desde claude.ai con la sesión iniciada. Comparte el enlace con tu rival (alguien de tu organización o invitado por correo) y ambos ábranlo.</p></div>`;
    h += `<label class="f">Tu nombre visible<input type="text" id="nick" maxlength="24" value="${esc(ST.name)}" placeholder="Ej.: Profe Freddy" autocomplete="off"></label>
    <div class="card"><h3>Crear una partida</h3><div class="seg" style="margin:8px 0">${[['w','Blancas'],['b','Negras'],['r','Al azar']].map(([k, n]) => btn2('ocol-' + k, n, (UI.ocol || 'w') === k)).join('')}</div>
    <label class="tog">Partida didáctica (ambos ven al entrenador)<input type="checkbox" id="oCoach" ${UI.oCoach ? 'checked' : ''}></label>
    <div class="row" style="margin-top:8px">${btn('ocreate', 'Crear y obtener código', 'pri', !ROOM)}</div></div>
    <div class="card"><h3>Unirme con un código</h3><div class="row" style="margin-top:8px"><input type="text" id="ocode" maxlength="8" placeholder="Código" autocomplete="off" style="flex:1;text-transform:uppercase">${btn('ojoin', 'Unirme', 'wal', !ROOM)}</div></div>
    ${prev && prev.code && !(s && s.kind === 'online') ? `<div>${btn('orejoin', 'Volver a la partida ' + esc(String(prev.code).toUpperCase()), 'sm', !ROOM)}</div>` : ''}
    ${s && s.kind === 'online' ? `<div>${btn('back-duo', 'Volver a la partida en curso', 'sm')}</div>` : ''}
    ${UI.msg ? `<p class="note">${esc(UI.msg)}</p>` : ''}
    <p class="note">Cómo funciona: quien crea la partida recibe un código de 5 letras y se lo pasa a su rival. La conexión es en vivo mientras ambos tengan la app abierta; si alguien recarga, vuelve con el mismo código y la partida continúa.</p>`;
  }
  return h;
}
function duoFoot(s){ return `<div class="row">${s.kind === 'online' ? btn('oleave', 'Salir de la partida', 'sm') : ''}${btn('duo-setup', s.kind === 'online' ? 'Opciones' : 'Opciones de partida', 'sm')}</div>` }
function btn2(a, l, on){ return `<button data-a="${a}" aria-pressed="${!!on}">${l}</button>` }
function sideProg(){
  const g = PR.games, last10 = g.slice(0, 10).filter(x => x.acc != null);
  const avg = last10.length ? Math.round(last10.reduce((a, b) => a + b.acc, 0) / last10.length) : null;
  const wins = g.filter(x => x.sc === 1).length;
  const nSolved = PUZ.filter(p => PR.puz[p.id]).length;
  const miss = Object.entries(PR.miss).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const fmtD = t => new Date(t).toLocaleDateString('es-CL', {day:'numeric', month:'short'});
  let h = `<div class="prog"><div><p class="mute" style="margin:0">Tu puntaje actual</p><div class="big">${Math.round(PR.rating)}</div><p>Nivel recomendado: <b>${LEVELS[recLevel() - 1].name}</b>. Niveles abiertos: ${PR.unlocked} de 6.</p>
  <div class="kpis"><div><b>${g.length}</b><span>partidas</span></div><div><b>${wins}</b><span>victorias</span></div><div><b>${avg != null ? avg + '%' : '—'}</b><span>precisión (últimas 10)</span></div><div><b>${nSolved}/${PUZ.length}</b><span>ejercicios</span></div></div></div>
  <div><h3 style="margin-bottom:8px">Precisión partida a partida</h3><div class="graph" style="height:170px"><svg id="accChart"></svg></div><p class="note">Cada punto es una partida contra la máquina (de la más antigua a la más reciente).</p></div></div>`;
  h += `<div class="prog"><div><h3 style="margin-bottom:8px">Qué conviene entrenar</h3>${miss.length ? `<p>Cuando cometes errores, lo que más se te escapa es: ${miss.map(([k, v]) => `<b>${MISS_NAME[k] || k}</b> (${v})`).join(', ')}.</p><div class="row">${miss.filter(([k]) => MISS_PUZ[k]).slice(0, 2).map(([k]) => btn('train-' + MISS_PUZ[k], 'Practicar ' + THEMES[MISS_PUZ[k]].toLowerCase(), 'sm')).join('')}</div>` : '<p class="mute">Juega algunas partidas con el entrenador activo y aquí verás qué patrones se te escapan más.</p>'}
  <h3 style="margin:16px 0 8px">Escalera de niveles</h3>${ladder(null, true).replace(/data-a="lvl-/g, 'data-a="plvl-')}</div>
  <div><h3 style="margin-bottom:8px">Últimas partidas</h3>${g.length ? `<table class="stack"><thead><tr><th>Fecha</th><th>Rival</th><th>Resultado</th><th class="n">Precisión</th><th class="n">Puntaje</th></tr></thead><tbody>${g.slice(0, 15).map(x => `<tr><td>${fmtD(x.d)}</td><td>${LEVELS[x.lvl - 1].name}${x.aided ? ' · con ayuda' : ''}</td><td>${x.sc === 1 ? 'Victoria' : x.sc === .5 ? 'Tablas' : 'Derrota'}</td><td class="n">${x.acc != null ? x.acc + '%' : '—'}</td><td class="n">${x.delta >= 0 ? '+' : ''}${x.delta}</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Aún no hay partidas. ¡Empieza una en «Jugar contra la máquina»!</p>'}
  <p class="note">${DOC ? 'Tu progreso se guarda en tu cuenta y te sigue en cualquier dispositivo.' : 'Tu progreso se guarda en este navegador.'}</p>
  <div class="row">${btn('reset-prog', 'Reiniciar mi progreso', 'sm')}</div></div></div>`;
  return h;
}
function drawProgChart(){
  const s = $('#accChart'); if (!s) return;
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight, pts = PR.games.filter(x => x.acc != null).slice(0, 30).reverse();
    if (!pts.length){ s.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="currentColor" opacity=".6" font-size="14">Sin datos todavía</text>`; return }
    const pad = 28, X = i => pad + (pts.length === 1 ? (W - pad * 2) / 2 : i * (W - pad * 2) / (pts.length - 1)), Y = v => 10 + (H - 30) * (1 - v / 100);
    let g = [0, 50, 100].map(v => `<line x1="${pad}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${pad - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${v}</text>`).join('');
    g += `<polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="${pts.map((p, i) => X(i) + ',' + Y(p.acc)).join(' ')}"/>`;
    g += pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.acc)}" r="4.5" fill="${p.sc === 1 ? '#178a55' : p.sc === .5 ? '#b86e00' : '#c8362b'}"><title>${LEVELS[p.lvl - 1].name}: ${p.acc}%</title></circle>`).join('');
    s.innerHTML = g;
  };
  draw(); if (!s._ro){ s._ro = new ResizeObserver(draw); s._ro.observe(s) }
}
function sideLook(){
  const mini = set => `<div class="mini">${['k','q','n','p'].map((t, i) => `<div style="background:${i % 2 ? 'var(--dk)' : 'var(--lt)'}">${pieceSVG(i < 2 ? 'w' : 'b', t, set)}</div>`).join('')}</div>`;
  return `<h2>Apariencia</h2><p class="mute">Los cambios se ven al instante en el tablero.</p>
  <div><h3 style="margin-bottom:8px">Tablero</h3><div class="sw">${Object.entries(BOARDS).map(([k, b]) => `<button data-a="bd-${k}" aria-pressed="${ST.board === k}"><div class="mini" style="grid-template-columns:repeat(4,1fr);aspect-ratio:2">${[0,1,2,3,4,5,6,7].map(i => `<span style="background:${(i + (i > 3 ? 1 : 0)) % 2 ? b.dk : b.lt}"></span>`).join('')}</div>${b.n}</button>`).join('')}</div></div>
  <div><h3 style="margin-bottom:8px">Piezas</h3><div class="sw">${Object.entries(SETS).map(([k, n]) => `<button data-a="ps-${k}" aria-pressed="${ST.pieces === k}">${mini(k)}${n}</button>`).join('')}</div><p class="note">«Escolar con letras» muestra la inicial de cada pieza en español (R, D, T, A, C, P): ayuda a aprender la notación.</p></div>
  <div><h3 style="margin-bottom:4px">Opciones</h3>
  ${[['coords', 'Mostrar coordenadas'], ['legal', 'Marcar jugadas posibles'], ['sound', 'Sonido al mover'], ['anim', 'Animar las jugadas']].map(([k, n]) => `<label class="tog">${n}<input type="checkbox" data-st="${k}" ${ST[k] ? 'checked' : ''}></label>`).join('')}
  <label class="tog">Profundidad del entrenador<select id="depthSel" style="border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--panel)">${[['rapida', 'Rápida'], ['normal', 'Normal'], ['profunda', 'Profunda (más lenta)']].map(([k, n]) => `<option value="${k}" ${ST.depth === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>`;
}

/* ============ acciones ============ */
function setView(v){
  VIEW = v; UI.sel = null; UI.legal = []; UI.review = null;
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v));
  if (v === 'jugar') S = SES.ai;
  else if (v === 'ejercicios'){ S = SES.puz; if (!S){ const i = PUZ.findIndex(p => !PR.puz[p.id]); startPuz(i < 0 ? 0 : i); return } }
  else if (v === 'dos') S = UI.setup.duo ? null : SES.duo;
  else if (v === 'apariencia') S = S || SES.ai || SES.puz || SES.duo;
  render();
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v) });
function startAI(){
  const c = UI.cfg; engine.clear();
  const col = c.col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : c.col;
  const s = SES.ai = mkSes('ai', {player:col, level:c.level, coach:c.coach, orient:col});
  S = s; UI.setup.ai = false; UI.review = null; UI.showBest = false;
  if (engine.w) engine.send('ucinewgame');
  render(); next(s);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, s = S;
  if (a.startsWith('lvl-')){ UI.cfg.level = +a.slice(4); renderSide(); return }
  if (a.startsWith('plvl-')){ UI.cfg = Object.assign(UI.cfg || {col:'w', coach:'pistas'}, {level:+a.slice(5)}); UI.setup.ai = true; setView('jugar'); return }
  if (a.startsWith('col-')){ UI.cfg.col = a.slice(4); renderSide(); return }
  if (a.startsWith('coach-')){ UI.cfg.coach = a.slice(6); renderSide(); return }
  if (a.startsWith('ply-')){ UI.review = +a.slice(4); if (UI.review === s.plies.length - 1 && !s.over) UI.review = null; render(); return }
  if (a.startsWith('puz-') && /^\d+$/.test(a.slice(4))){ startPuz(+a.slice(4)); return }
  if (a.startsWith('cct-')){ const k = a.slice(4); s.cct = s.cct === k ? null : k; render(); return }
  if (a.startsWith('bd-')){ ST.board = a.slice(3); saveSet(); applyBoardTheme(); render(); return }
  if (a.startsWith('ps-')){ ST.pieces = a.slice(3); saveSet(); render(); return }
  if (a.startsWith('ocol-')){ UI.ocol = a.slice(5); renderSide(); return }
  if (a.startsWith('train-')){ const th = a.slice(6); const i = PUZ.findIndex(p => p.th === th && !PR.puz[p.id]); setView('ejercicios'); startPuz(i < 0 ? PUZ.findIndex(p => p.th === th) : i); return }
  switch (a){
    case 'start-ai': startAI(); break;
    case 'back-ai': UI.setup.ai = false; S = SES.ai; render(); break;
    case 'new-ai': UI.setup.ai = true; UI.cfg = UI.cfg || {level:recLevel(), col:'w', coach:'pistas'}; render(); break;
    case 'rematch': UI.cfg = {level:s.level, col:s.player, coach:s.coach}; startAI(); break;
    case 'nextlvl': UI.cfg = {level:Math.min(6, s.level + 1), col:s.player, coach:s.coach}; startAI(); break;
    case 'undo': undoMove(); break;
    case 'resign': if (s && !s.over){ s.over = {res: s.player === 'w' ? '0-1' : '1-0', why:'Abandono'}; finish(s) } break;
    case 'flip': if (s){ s.orient = other(s.orient); render() } break;
    case 'nav-first': nav(-99); break; case 'nav-prev': nav(-1); break; case 'nav-next': nav(1); break; case 'nav-last': nav(99); break;
    case 'nav-live': UI.review = null; if (s.over) s.overClosed = true; render(); break;
    case 'review': s.overClosed = true; UI.review = s.plies.length ? s.plies.length - 1 : null; if (s.kind !== 'ai' && s.plies.some(p => !p.cls)) analyzeWhole(s); render(); break;
    case 'hint': if (s.hint < 3){ s.hint++; if (s.kind !== 'puz') s.aids++; render() } break;
    case 'retry': resumeAfterPause(true); break;
    case 'cont': resumeAfterPause(false); break;
    case 'show-best': UI.showBest = !UI.showBest; render(); break;
    case 'claude-pos': askClaude('pos'); break;
    case 'claude-paused': askClaude(s.paused); break;
    case 'claude-ply': askClaude(s.plies[UI.review]); break;
    case 'puz-next': startPuz(((s && s.kind === 'puz') ? s.i + 1 : 0) % PUZ.length); break;
    case 'puz-reset': startPuz(s.i); break;
    case 'puz-retry': puzRetry(); break;
    case 'dm-local': UI.duoMode = 'local'; renderSide(); break;
    case 'dm-online': UI.duoMode = 'online'; renderSide(); break;
    case 'start-duo': {
      const coach = $('#duoCoach').checked; ST.autoflip = $('#duoFlip').checked; saveSet(); engine.clear();
      if (SES.duo && SES.duo.kind === 'online') onlineLeave();
      const d = SES.duo = mkSes('duo', {coach: coach ? 'pistas' : 'off'}); S = d; UI.setup.duo = false; UI.review = null; render(); next(d); break;
    }
    case 'new-duo': UI.setup.duo = true; S = null; render(); break;
    case 'back-duo': UI.setup.duo = false; S = SES.duo; render(); break;
    case 'duo-setup': UI.setup.duo = true; UI.duoMode = s && s.kind === 'online' ? 'online' : 'local'; S = null; render(); break;
    case 'analyze': analyzeWhole(s); break;
    case 'ocreate': saveNick(); UI.setup.duo = false; onlineStart('host', randCode(), {col:UI.ocol || 'w', coach:!!($('#oCoach') && $('#oCoach').checked)}); break;
    case 'ojoin': saveNick(); UI.setup.duo = false; onlineStart('guest', $('#ocode').value); break;
    case 'orejoin': { const p = SS.get('online'); saveNick(); UI.setup.duo = false; onlineStart(p.role, p.code, {col:p.col, coach:p.coach}); break }
    case 'oleave': onlineLeave(); break;
    case 'offer': onlineEnd('offer'); break;
    case 'oresign': onlineEnd('resign'); break;
    case 'accept': onlineEnd('accept'); break;
    case 'reset-prog': if (b.dataset.sure){ PR = P0(); saveProg(); render() } else { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez para borrar todo' } break;
  }
});
function saveNick(){ const n = $('#nick'); if (n){ ST.name = n.value.trim().slice(0, 24); saveSet() } }
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.st){ ST[t.dataset.st] = t.checked; saveSet(); render() }
  if (t.id === 'depthSel'){ ST.depth = t.value; saveSet() }
  if (t.id === 'oCoach') UI.oCoach = t.checked;
  if (t.id === 'duoCoach') UI.duoCoach = t.checked;
  if (t.id === 'nick') saveNick();
});

/* ============ progreso en la cuenta (db) ============ */
(async () => {
  const [db, user] = await Promise.all([cap('db'), cap('user')]);
  if (!db || !user) return;
  try {
    const id = await user.id(); if (!id) return;
    const ref = db.collection('data/users/' + id).doc('progreso');
    const snap = await Promise.race([ref.get(), sleep(10000).then(() => null)]);
    if (!snap) return;
    DOC = ref;
    const d = snap.exists ? snap.data() : null;
    if (d && d.v === 1 && (d.ts || 0) > (PR.ts || 0)){ PR = Object.assign(P0(), JSON.parse(JSON.stringify(d))); LS.set('prog', PR) }
    else if (PR.games.length || Object.keys(PR.puz).length) saveProg();
    $('#hdrRating').textContent = Math.round(PR.rating);
    if (VIEW === 'progreso' || !S) render();
  } catch (e){ DOC = null }
})();

/* ============ inicio ============ */
applyBoardTheme();
$('#hdrRating').textContent = Math.round(PR.rating);
UI.cfg = {level:recLevel(), col:'w', coach:'pistas'};
render();
}
