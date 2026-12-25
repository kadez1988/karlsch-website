/**
 * Liquiditaet: eight stacks of coins on a rounded plinth, one stack a month of
 * cash. At rest the row dips and recovers, and the top coin of the trough is
 * bright: that is where the eye should start. The pointer picks a month; its
 * top coin lifts off, and the neighbours' top coins follow less, staggered out
 * from it. The slider is the lift, in world units.
 */
const {
  Cam, fit, open, prism, proj, rings, ringAt, rrect, run, facing,
  tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, PITCH = 26, R = 9, T = 3.4, COINS = [9, 7, 5, 3, 4, 7, 10, 13];
const X0 = -R - 7, X1 = (N - 1) * PITCH + R + 7, Y0 = -R - 7, Y1 = R + 7, PB = 5;
const TROUGH = COINS.indexOf(Math.min(...COINS));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let LIFT = value;

  const C = Cam(45, 0.5, 1.6);
  const top = Math.max(...COINS) * T;
  fit(C, [[X0, Y0, -PB], [X1, Y1, -PB], [X1, Y0, -PB], [X0, Y1, -PB], [X0, Y0, COINS[0] * T + 30], [X1, Y0, top + 30]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(X0, Y0, X1, Y1, 10, 2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  // Stacks along +x: ascending x is painting back to front.
  const stacks = [];
  for (let i = 0; i < N; i++) {
    const cx = i * PITCH, c = COINS[i];
    const ring = rrect(cx - R, -R, cx + R, R, R, 14), inner = rrect(cx - R + 1.6, -R + 1.6, cx + R - 1.6, R - 1.6, R - 1.6, 14);
    const grp = mk("g", {}, g);
    const body = solid(grp);
    put(body, prism(P, front, ring, inner, 0, (c - 1) * T));
    // the seams between coins: the edge each coin really has
    const fr = run(ring, front);
    let seams = "";
    for (let k = 1; k < c - 1; k++) seams += open(ringAt(P, fr, k * T));
    mk("path", { d: seams, class: "nf lo" }, grp);
    const coin = solid(grp);
    stacks.push({ i, c, ring, inner, coin, z: tween(0), drawn: NaN });
  }

  function drawCoin(s, lift) {
    if (lift === s.drawn) return;
    s.drawn = lift;
    const z0 = (s.c - 1) * T + lift;
    put(s.coin, prism(P, front, s.ring, s.inner, z0, z0 + T));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of stacks) { drawCoin(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // hit: the stack whose REST centre is nearest the pointer on screen x; inside the figure's band only
  const centres = stacks.map((s) => P(s.i * PITCH, 0, (s.c * T) / 2));
  function hit([x, y]) {
    let best = -1, bd = Infinity;
    centres.forEach((p, i) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; best = i; } });
    if (bd > PITCH * 0.9 || Math.abs(centres[best][1] - y) > 70) return -1;
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : TROUGH;
    act = a;
    stacks.forEach((s, i) => {
      const d = Math.abs(i - from);
      const lift = a < 0 ? 0 : Math.max(0, 1 - Math.abs(i - a) * 0.34) * LIFT;
      tset(s.z, lift, now, d * 45);
      s.coin.sil.classList.toggle("hi", a < 0 ? i === TROUGH : i === a);
    });
    read.textContent = a < 0 ? "rest" : "monat " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { LIFT = v; const a = act; act = -2; setActive(a); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "liquiditaet",
  means: "Acht Münzstapel, ein Monat Liquidität je Stapel: der Zeiger wählt einen Monat, seine oberste Münze hebt ab.",
  rules: [1, 2, 4, 5],
  range: [8, 16, 26],
  tour: [[170, 175], [250, 210], [300, 170], null],
  mount,
});
