/**
 * Band: a conveyor carries five crates of receipts through a gate, on its own,
 * without a hand. Each crate's number is a dot code on its lid. At rest the
 * gate's lintel is bright: the step that runs by itself. Hovering slows the
 * belt on a spring so one crate can be read; the crate under the pointer takes
 * the bright edge. Crates rise out of the belt at one end and sink in at the
 * other. The slider is the rate while hovered.
 */
const {
  Cam, clamp, facing, fit, prism, seg, proj, rings, unproj, spring, stepS, reducedMotion,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BL = 210, BY = 17, BT = 6, XA = 8, SPAN = BL - 16, K = 5, PITCH = SPAN / K;
const CW = 18, CD = 22, CH = 12, XG = BL / 2, GY = 24, GH = 40, SPEED = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let slow = value, over = null;

  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-10, -GY - 4, -4], [BL + 10, GY + 4, -4], [BL + 10, -GY - 4, -4], [-10, GY + 4, -4], [XG, -GY, GH + 6]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [br, bi] = rings(-10, -BY, BL + 10, BY, 11, 2);
  put(solid(g), prism(P, front, br, bi, -4, BT));
  // the slots the crates rise from and sink into
  for (const x of [XA, XA + SPAN]) mk("path", { d: seg(P(x, -BY + 3, BT), P(x, BY - 3, BT)), class: "nf lo" }, g);

  const layer = mk("g", {}, g), items = [];
  const post = (y) => { const el = solid(mk("g", {}, layer)); const [r, i] = rings(XG - 3.5, y - 3.5, XG + 3.5, y + 3.5, 3.5, 0.8); put(el, prism(P, front, r, i, -4, GH)); return { key: XG + y, g: el.g }; };
  items.push(post(-GY));
  const lintel = solid(mk("g", {}, layer));
  { const [r, i] = rings(XG - 4, -GY - 4, XG + 4, GY + 4, 3, 1); put(lintel, prism(P, front, r, i, GH - 2, GH + 5)); }
  items.push({ key: XG, g: lintel.g });
  items.push(post(GY));

  const crates = [];
  for (let k = 0; k < K; k++) {
    const grp = mk("g", {}, layer), el = solid(grp), dots = [];
    for (let d = 0; d <= k; d++) dots.push(flatDot(grp, C, 0.9, "dot m"));
    const c = { k, el, dots, x: 0, key: 0, g: grp, drawn: NaN };
    crates.push(c); items.push(c);
  }

  const rate = spring(1);
  let s = 0, order = "", lit = null;

  function layout() {
    for (const c of crates) {
      c.x = XA + ((((c.k * PITCH + s) % SPAN) + SPAN) % SPAN);
      c.key = c.x;
      const e = clamp(Math.min(c.x - XA, XA + SPAN - c.x) / 16, 0, 1), h = CH * (e * e * (3 - 2 * e));
      if (Math.abs(h - c.drawn) < 0.01 && Math.abs(c.x - c.px) < 0.01) continue;
      c.drawn = h; c.px = c.x;
      const [r, i] = rings(c.x - CW / 2, -CD / 2, c.x + CW / 2, CD / 2, 3, 1.2);
      put(c.el, h < 0.4 ? { sil: "", crease: "" } : prism(P, front, r, i, BT, BT + h));
      c.dots.forEach((el, d) => place(el, P(c.x + (d - c.k / 2) * 3, 0, BT + h)));
    }
    // depth: ascending x + y; move groups only when the order changes
    const sorted = items.slice().sort((a, b) => a.key - b.key), sig = sorted.map((it) => items.indexOf(it)).join();
    if (sig !== order) { order = sig; sorted.forEach((it) => layer.appendChild(it.g)); }
  }

  function pick() {
    let hitC = null;
    if (over) for (const c of crates) if (c.drawn > CH * 0.5 && Math.abs(over[0] - c.x) <= CW / 2 + 2 && Math.abs(over[1]) <= CD / 2 + 3) hitC = c;
    const txt = hitC ? "beleg " + String(hitC.k + 1).padStart(2, "0") : over ? "band" : "rest";
    if (read.textContent !== txt) read.textContent = txt;
    if (hitC === lit) return;
    lit = hitC;
    crates.forEach((c) => c.el.sil.classList.toggle("hi", c === lit));
    lintel.sil.classList.toggle("hi", !lit);
  }

  const B = register(stage, (dt) => {
    stepS(rate, dt);
    if (!reducedMotion()) s += SPEED * rate.x * dt;
    layout(); pick();
    return !reducedMotion();
  });
  bag.add(B.unregister);
  layout(); lintel.sil.classList.add("hi"); read.textContent = "rest";

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], BT + CH / 2); rate.t = slow; pick(); B.wake(); },
    leave: () => { over = null; rate.t = 1; pick(); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { slow = v; if (over) { rate.t = v; B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "band",
  means: "Ein Förderband trägt Belegkisten von selbst durch ein Tor; der Zeiger bremst es, damit man eine Kiste lesen kann.",
  rules: [4, 6, 7, 8],
  range: [0.5, 0.25, 0.06],
  tour: [[150, 160], [230, 200], [270, 220], null],
  mount,
});
