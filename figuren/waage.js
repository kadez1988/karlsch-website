/**
 * Waage: a beam balance on a round foot, two pans on strings, a different
 * weight in each. At rest it leans a little to the left, and the lower pan is
 * bright. The pointer's x is the hand that weighs: the beam tilts towards it
 * on a spring, and the lower pan takes the bright edge. The slider is the
 * widest tilt, in degrees.
 */
const {
  Cam, clamp, extremes, facing, fillet, fit, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const Z = 80, L = 60, DROP = 40, PR = 16, PT = 3, BH = 2.4, TK = 1.6, REST = 5;
const D = [Math.SQRT1_2, -Math.SQRT1_2], N = [Math.SQRT1_2, Math.SQRT1_2];
const WEIGHTS = [[-6, -6, 6, 6, 3, 13], [-9, -9, 9, 9, 3.5, 7]]; // left: tall, right: wide

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = null;

  const C = Cam(45, 0.5, 1.62);
  const ext = [];
  for (const th of [-22, 22]) for (const s of [-1, 1]) {
    const c = Math.cos(rad(th)), sn = Math.sin(rad(th)), ex = s * L * c * D[0], ey = s * L * c * D[1], ez = Z + s * L * sn;
    ext.push([ex - PR, ey - PR, ez - DROP - PT], [ex + PR, ey + PR, ez - DROP + 14]);
  }
  fit(C, ext.concat([[-28, -28, -5], [28, 28, -5], [0, 0, Z + 26]]), 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const foot = rrect(-26, -26, 26, 26, 26, 14), footIn = rrect(-24, -24, 24, 24, 24, 14);
  put(solid(g), prism(P, front, foot, footIn, -5, 0));
  const [pr, pi] = rings(-3.5, -3.5, 3.5, 3.5, 3.5, 0.8);
  put(solid(g), prism(P, front, pr, pi, 0, Z - 2));

  // one pan per side: strings (painted first, behind the pan), the pan, its weight
  const pans = [-1, 1].map((s, k) => {
    const grp = mk("g", {}, g);
    return { s, k, strings: mk("path", { class: "nf dash" }, grp), pan: solid(grp), wt: solid(grp) };
  });
  const back = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil" }, g);
  const pin = mk("circle", { r: 1.6, class: "dot m" }, g);
  const hooks = [mk("circle", { r: 1.1, class: "dot off" }, g), mk("circle", { r: 1.1, class: "dot off" }, g)];

  const beam = fillet([[-L - 3, -BH], [L + 3, -BH], [L + 3, BH], [-L - 3, BH]], [1.4, 1.4, 1.4, 1.4]);
  const th = spring(REST);
  let drawn = NaN;

  function draw(a) {
    if (a === drawn) return;
    drawn = a;
    const c = Math.cos(rad(a)), sn = Math.sin(rad(a));
    const W = (u, v, off) => P((u * c - v * sn) * D[0] + off * N[0], (u * c - v * sn) * D[1] + off * N[1], Z + u * sn + v * c);
    back.setAttribute("d", poly(beam.map(([u, v]) => W(u, v, -TK))));
    face.setAttribute("d", poly(beam.map(([u, v]) => W(u, v, 0))));
    place(pin, W(0, 0, 0.1));
    for (const p of pans) {
      const ex = p.s * L * c * D[0], ey = p.s * L * c * D[1], ez = Z + p.s * L * sn, top = ez - DROP;
      const ring = rrect(ex - PR, ey - PR, ex + PR, ey + PR, PR, 14), inner = rrect(ex - PR + 1.8, ey - PR + 1.8, ex + PR - 1.8, ey + PR - 1.8, PR - 1.8, 14);
      const [lt, rt] = extremes(P, ring), hook = P(ex, ey, ez);
      p.strings.setAttribute("d", seg(hook, P(lt.u, lt.v, top)) + seg(hook, P(rt.u, rt.v, top)));
      put(p.pan, prism(P, front, ring, inner, top - PT, top));
      const [x0, y0, x1, y1, r, h] = WEIGHTS[p.k];
      const [wr, wi] = rings(ex + x0, ey + y0, ex + x1, ey + y1, r, 1);
      put(p.wt, prism(P, front, wr, wi, top, top + h));
      place(hooks[p.k], hook);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    // the hand is the pointer's x; the lower side is read from the spring's target, never its position
    th.t = over == null ? REST : clamp((200 - over) / 110, -1, 1) * MAX;
    const low = th.t > 0 ? 0 : 1;
    pans.forEach((p) => p.pan.sil.classList.toggle("hi", p.k === low));
    if (over == null) read.textContent = "rest";
    else read.textContent = Math.abs(th.t) < 1 ? "im lot" : (th.t > 0 ? "links " : "rechts ") + Math.round(Math.abs(th.t)) + "°";
    B.wake();
  }
  retarget();

  bag.add(pointer(stage, { move: (p) => { over = p[0]; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { MAX = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "waage",
  means: "Eine Balkenwaage mit zwei Schalen: die Hand des Zeigers wägt ab, der Balken neigt sich zu ihr.",
  rules: [1, 3, 4, 8],
  range: [8, 14, 22],
  tour: [[110, 170], [290, 170], [200, 170], null],
  mount,
});
