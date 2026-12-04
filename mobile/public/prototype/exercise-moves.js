/* Key poses for every exercise in the library. Coordinates: 200 × 170 box, floor at y = 150,
   x grows to the right (the figure faces right in a side view), y grows down.
   hip, hN/hF (hands, near and far) and fN/fF (feet) are named; elbows and knees are solved. */
(function () {
  const M = window.ExerciseMotion;
  if (!M) return;
  const S = M.STAND, F = M.FRONT, p = M.pose, def = M.define;
  const G = M.GROUND;

  // furniture and machines
  const chair = x => [{ t: "rect", x: x, y: 117, w: 30, h: 5, back: true }, { t: "rect", x: x, y: 82, w: 4, h: 68, back: true }, { t: "rect", x: x + 26, y: 122, w: 3, h: 28, back: true }];
  const box = (x, w, h) => [{ t: "rect", x: x, y: G - h, w: w, h: h, back: true }];
  const bench = (x, w, y) => [{ t: "rect", x: x, y: y, w: w, h: 6, back: true }, { t: "rect", x: x + 6, y: y + 6, w: 4, h: G - y - 6, back: true }, { t: "rect", x: x + w - 10, y: y + 6, w: 4, h: G - y - 6, back: true }];
  const wall = x => [{ t: "rect", x: x, y: 18, w: 6, h: 132, soft: true, back: true }];
  const mat = [{ t: "rect", x: 26, y: 148, w: 148, h: 4, r: 2, soft: true, back: true }];

  // torso angle from where the hip and the neck are
  const lie = (hip, neck) => ({ hip: hip, torso: Math.atan2(neck[0] - hip[0], -(neck[1] - hip[1])) * 180 / Math.PI });
  const dbN = { t: "db", at: "hN" }, dbF = { t: "db", at: "hF", back: true };
  const band = (a, b) => ({ t: "line", a: a, b: b, kind: "band" });
  const cable = (a, b) => ({ t: "line", a: a, b: b, kind: "cable" });
  const post = (x, top) => ({ t: "rect", x: x, y: top, w: 6, h: G - top, back: true, soft: true });
  const seat = (x, y) => [{ t: "rect", x: x, y: y, w: 28, h: 5, back: true }, { t: "rect", x: x + 11, y: y + 5, w: 5, h: G - y - 5, back: true, soft: true }];
  const backrest = (x, y, h) => ({ t: "rect", x: x, y: y, w: 5, h: h, back: true });
  /* A straight body: the support point (ankles, or knees when len is 30), the hips and the shoulders
     stay on one line. deg is the angle of that line to the floor. Used wherever the technique is
     "body in one line", so the figure cannot sag or pike. */
  const straight = (from, deg, len) => { const a = deg * Math.PI / 180, l = len == null ? 59.95 : len; return { hip: [from[0] + Math.cos(a) * l, from[1] - Math.sin(a) * l], torso: 90 - deg, pivot: from }; };
  const TOES = { toeN: 90, toeF: 90 };

  /* ---------- legs and glutes ---------- */
  def("squat", { tempo: 3.4, focus: ["legN", "legF"], props: chair(54),
    frames: [p(S, { hN: [118, 70], hF: [114, 72] }), p(S, { hip: [84, 112], torso: 30, hN: [128, 86], hF: [124, 88] })] });
  def("sit", { tempo: 3.6, focus: ["legN", "legF"], props: chair(54),
    frames: [p(S, { hip: [78, 112], torso: 4, hN: [100, 110], hF: [96, 110], fN: [104, 150], fF: [98, 150] }), p(S, { hip: [88, 104], torso: 34, hN: [118, 104], hF: [114, 104], fN: [104, 150], fF: [98, 150] }), p(S, { fN: [104, 150], fF: [98, 150] })] });
  def("goblet", { tempo: 3.4, focus: ["legN", "legF"], props: [{ t: "db", at: "hN", up: true }],
    frames: [p(S, { hN: [110, 60], hF: [108, 62] }), p(S, { hip: [80, 116], torso: 30, hN: [108, 88], hF: [106, 90] })] });
  def("backsquat", { tempo: 3.6, focus: ["legN", "legF"], props: [{ t: "plate", at: "neck", r: 12 }],
    frames: [p(S, { hN: [106, 46], hF: [104, 46], en: 1, ef: 1 }), p(S, { hip: [80, 116], torso: 34, hN: [116, 80], hF: [114, 80] })] });
  def("smithsit", { tempo: 3.6, focus: ["legN", "legF"], props: [post(124, 14), { t: "plate", at: "neck", r: 10 }].concat(chair(50)),
    frames: [p(S, { hip: [99, 91], hN: [105, 47], hF: [103, 47], fN: [108, 150], fF: [102, 150] }), p(S, { hip: [82, 112], torso: 14, hN: [98, 70], hF: [96, 70], fN: [108, 150], fF: [102, 150] })] });
  def("wallsit", { tempo: 4, focus: ["legN", "legF"], props: wall(60), note: "Тримай позицію",
    frames: [p(S, { hip: [74, 119.5], torso: 0, hN: [88, 92], hF: [86, 94], fN: [104, 150], fF: [100, 150] }), p(S, { hip: [74, 120], torso: 0, hN: [88, 92.5], hF: [86, 94.5], fN: [104, 150], fF: [100, 150] })] });
  def("legpress", { tempo: 3.2, focus: ["legN", "legF"], props: [{ t: "line", a: [48, 96], b: [64, 134], kind: "frame", back: true }, { t: "line", a: [60, 136], b: [86, 136], kind: "frame", back: true }, { t: "line", a: [104, 122], b: [166, 78], kind: "cable", back: true }, { t: "pad", at: "feet", r: 8 }],
    frames: [p(S, Object.assign(lie([72, 128], [52, 86]), { hN: [86, 130], hF: [84, 132], fN: [116, 106], fF: [114, 110], toeN: -60, toeF: -60 })), p(S, Object.assign(lie([72, 128], [52, 86]), { hN: [86, 130], hF: [84, 132], fN: [128, 100], fF: [126, 104], toeN: -60, toeF: -60 }))] });
  def("split", { tempo: 3.4, focus: ["legN", "legF"], props: [post(126, 82)],
    frames: [p(S, { hN: [124, 86], fN: [108, 150], fF: [98, 150] }), p(S, { hip: [82, 113], torso: 6, hN: [124, 88], fN: [108, 150], fF: [53, 141], toeF: 60 })] });
  def("reverse", { tempo: 3.4, focus: ["legN", "legF"], props: [post(126, 82)],
    frames: [p(S, { hN: [124, 86], fN: [108, 150], fF: [98, 150] }), p(S, { hip: [90, 104], torso: 2, hN: [124, 88], fN: [108, 150], fF: [60, 141], toeF: 60 })] });
  def("lunge", { tempo: 3.4, focus: ["legN", "legF"],
    frames: [p(S, { hN: [104, 76], hF: [98, 76] }), p(S, { hip: [104, 113], torso: 2, hN: [108, 98], hF: [102, 98], fN: [133, 150], fF: [75, 141], toeF: 60 })] });
  def("sidelunge", { view: "front", tempo: 3.4, focus: ["legN", "legF"],
    frames: [p(F, { hN: [108, 66], hF: [92, 66] }), p(F, { hip: [116, 108], torso: 0, hN: [118, 84], hF: [106, 84], fN: [136, 150], fF: [72, 150] })] });
  def("step", { tempo: 3, focus: ["legN", "legF"], props: box(104, 46, 16),
    frames: [p(S, { hip: [96, 92], torso: 10, fN: [118, 134], fF: [86, 150], hN: [92, 90], hF: [108, 84] }), p(S, { hip: [120, 74], fN: [120, 134], fF: [126, 134], hN: [124, 74], hF: [116, 76] })] });
  def("dbstep", { tempo: 3, focus: ["legN", "legF"], props: box(104, 46, 16).concat([dbN, dbF]),
    frames: [p(S, { hip: [96, 92], torso: 8, fN: [118, 134], fF: [86, 150], hN: [100, 132], hF: [94, 132] }), p(S, { hip: [120, 74], fN: [120, 134], fF: [126, 134], hN: [122, 115], hF: [118, 115] })] });
  def("calf", { tempo: 2.4, focus: ["legN", "legF"], props: [post(126, 82)],
    frames: [p(S, { hN: [124, 86] }), p(S, { hip: [100, 83], hN: [124, 84], fN: [103, 143], fF: [97, 143], toeN: 38, toeF: 38 })] });
  def("stretchcalf", { tempo: 4, focus: ["legF"], props: wall(134),
    frames: [p(S, { hip: [94, 92], torso: 8, hN: [132, 60], hF: [132, 64], fN: [112, 150], fF: [70, 150] }), p(S, { hip: [102, 94], torso: 14, hN: [132, 62], hF: [132, 66], fN: [112, 150], fF: [70, 150] })] });
  def("hinge", { tempo: 3.6, focus: ["legN", "legF", "core"], props: [dbN, dbF],
    frames: [p(S, { hN: [104, 91], hF: [100, 91] }), p(S, { hip: [86, 94], torso: 74, hN: [113, 124], hF: [109, 124], fN: [103, 150], fF: [97, 150] })] });
  def("bandhinge", { tempo: 3.6, focus: ["legN", "legF", "core"], props: [band("feet", "hN")],
    frames: [p(S, { hN: [104, 91], hF: [100, 91] }), p(S, { hip: [86, 94], torso: 70, hN: [113, 120], hF: [109, 120] })] });
  def("deadlift", { tempo: 3.8, focus: ["legN", "legF", "core"], props: [{ t: "plate", at: "hN", r: 13 }],
    frames: [p(S, { hip: [82, 116], torso: 58, hN: [110, 136], hF: [108, 136], fN: [104, 150], fF: [98, 150] }), p(S, { hN: [106, 91], hF: [104, 91], fN: [104, 150], fF: [98, 150] })] });
  def("hamcurl", { tempo: 3, focus: ["legN", "legF"], props: bench(56, 100, 118).concat([{ t: "pad", at: "fN", r: 5 }]),
    frames: [p(S, Object.assign(lie([98, 112], [144, 112]), { head: -18, hN: [150, 126], hF: [146, 126], fN: [40, 113], fF: [40, 114], toeN: 180, toeF: 180 })), p(S, Object.assign(lie([98, 112], [144, 112]), { head: -18, hN: [150, 126], hF: [146, 126], fN: [74, 82], fF: [72, 84], toeN: -120, toeF: -120 }))] });
  def("extension", { tempo: 3, focus: ["legN", "legF"], props: seat(72, 116).concat([backrest(66, 70, 48), { t: "pad", at: "fN", r: 5 }]),
    frames: [p(S, { hip: [82, 112], torso: -6, hN: [84, 118], hF: [82, 118], fN: [114, 142], fF: [112, 142] }), p(S, { hip: [82, 112], torso: -6, hN: [84, 118], hF: [82, 118], fN: [141, 114], fF: [139, 116], toeN: -70, toeF: -70 })] });
  def("hipabduct", { view: "front", tempo: 3, focus: ["legN", "legF"], props: [{ t: "rect", x: 84, y: 114, w: 32, h: 6, back: true }, { t: "pad", at: "kN", r: 5 }, { t: "pad", at: "kF", r: 5 }],
    frames: [p(F, { hip: [100, 110], hN: [114, 112], hF: [86, 112], fN: [108, 150], fF: [92, 150] }), p(F, { hip: [100, 110], hN: [114, 112], hF: [86, 112], fN: [130, 150], fF: [70, 150] })] });
  def("hipadduct", { view: "front", tempo: 3, focus: ["legN", "legF"], props: [{ t: "rect", x: 84, y: 114, w: 32, h: 6, back: true }, { t: "pad", at: "kN", r: 5 }, { t: "pad", at: "kF", r: 5 }],
    frames: [p(F, { hip: [100, 110], hN: [114, 112], hF: [86, 112], fN: [132, 150], fF: [68, 150] }), p(F, { hip: [100, 110], hN: [114, 112], hF: [86, 112], fN: [107, 150], fF: [93, 150] })] });
  def("glute", { tempo: 3, focus: ["legF"], props: [post(126, 82)],
    frames: [p(S, { arc: ["fF"], hN: [124, 86], hF: [122, 88] }), p(S, { arc: ["fF"], torso: 3, hN: [124, 86], hF: [122, 88], fF: [75, 144.5], toeF: 25 })] });
  def("kickback", { tempo: 3, focus: ["legF"], props: mat,
    frames: [p(S, Object.assign(lie([78, 116], [124, 108]), { head: -12, hN: [119, 149], hF: [116, 149], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 })), p(S, Object.assign(lie([78, 116], [124, 108]), { head: -12, hN: [119, 149], hF: [116, 149], fN: [48, 146], fF: [48, 87], toeN: 180, toeF: -90 }))] });
  def("lateralband", { view: "front", tempo: 2.6, focus: ["legN", "legF"], props: [band("kN", "kF")],
    frames: [p(F, { hip: [100, 100], hN: [112, 76], hF: [88, 76], fN: [112, 150], fF: [88, 150] }), p(F, { hip: [108, 100], hN: [120, 76], hF: [96, 76], fN: [132, 150], fF: [90, 150] })] });
  def("sidewalk", { view: "front", tempo: 2.2, focus: ["legN", "legF"],
    frames: [p(F, { hip: [94, 94], hN: [108, 74], hF: [80, 74], fN: [104, 150], fF: [84, 150] }), p(F, { hip: [106, 94], hN: [122, 74], hF: [92, 74], fN: [128, 150], fF: [90, 150] })] });
  def("clamshell", { tempo: 3, focus: ["legN"], props: mat,
    frames: [p(S, Object.assign(lie([104, 136], [58, 138]), { head: 0, hN: [86, 146], hF: [34, 140], en: -1, ef: -1, fN: [148, 145], fF: [146, 147] })), p(S, Object.assign(lie([104, 136], [58, 138]), { head: 0, hN: [86, 146], hF: [34, 140], en: -1, ef: -1, fN: [146, 132], fF: [146, 147] }))] });
  /* Top of the bridge: shoulders, hips and knees on one line, shins upright. The hips never go above that line. */
  def("bridge", { tempo: 3.2, focus: ["legN", "legF", "core"], props: mat,
    frames: [p(S, Object.assign(lie([98, 142], [52, 142]), { hN: [98, 147], hF: [96, 147], fN: [126, 150], fF: [123, 150] })), p(S, Object.assign(lie([97, 128.2], [52, 141]), { head: 16, hN: [98, 147], hF: [96, 147], fN: [126, 150], fF: [123, 150] }))] });
  def("hipthrust", { tempo: 3.2, focus: ["legN", "legF", "core"], props: bench(22, 44, 112).concat([{ t: "plate", at: "hip", r: 10 }]),
    frames: [p(S, Object.assign(lie([88, 136], [56.6, 102.3]), { hN: [92, 130], hF: [90, 130], fN: [130, 150], fF: [127, 150] })), p(S, Object.assign(lie([100.2, 114], [55.1, 105]), { hN: [104, 108], hF: [102, 108], fN: [130, 150], fF: [127, 150] }))] });

  /* ---------- core, floor ---------- */
  def("deadbug", { tempo: 3.6, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([100, 142], [54, 142]), { hN: [60, 101], hF: [58, 101], fN: [130, 112], fF: [128, 112], toeN: -90, toeF: -90 })), p(S, Object.assign(lie([100, 142], [54, 142]), { hN: [60, 101], hF: [18, 136], fN: [158, 136], fF: [128, 112], toeN: -40, toeF: -90 }))] });
  def("bird", { tempo: 3.6, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([78, 116], [124, 108]), { head: -12, hN: [119, 149], hF: [116, 149], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 })), p(S, Object.assign(lie([78, 116], [124, 108]), { head: -12, hN: [160, 106], hF: [116, 149], fN: [48, 146], fF: [19, 116], toeN: 180, toeF: 110 }))] });
  def("plank", { tempo: 4, focus: ["core"], props: mat, note: "Тримай позицію",
    frames: [p(S, Object.assign(straight([36, 140], 8), TOES, { head: 6, hN: [156, 148], hF: [153, 148], fN: [36, 140], fF: [36, 140] })), p(S, Object.assign(straight([36, 140], 8.4), TOES, { head: 6, hN: [156, 148], hF: [153, 148], fN: [36, 140], fF: [36, 140] }))] });
  def("sideplank", { tempo: 3.6, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([99, 141.5], [138, 127]), { head: 4, hN: [158, 148], hF: [104, 134], fN: [40, 146], fF: [40, 146], toeN: 180, toeF: 180 })), p(S, Object.assign(straight([70, 146], 16.4, 30), { head: 4, hN: [158, 148], hF: [104, 128], fN: [40, 146], fF: [40, 146], toeN: 180, toeF: 180 }))] });
  def("crunch", { tempo: 2.8, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([100, 142], [54, 142]), { hN: [72, 136], hF: [70, 136], en: -1, ef: -1, fN: [136, 150], fF: [132, 150] })), p(S, Object.assign(lie([100, 142], [57, 130]), { head: 14, hN: [74, 127], hF: [72, 127], en: -1, ef: -1, fN: [136, 150], fF: [132, 150] }))] });
  def("legraise", { tempo: 3.4, focus: ["core", "legN", "legF"], props: mat,
    frames: [p(S, Object.assign(lie([96, 142], [50, 142]), { arc: ["fN", "fF"], hN: [96, 146], hF: [94, 146], fN: [155.8, 138], fF: [155.6, 139], toeN: -60, toeF: -60 })), p(S, Object.assign(lie([96, 142], [50, 142]), { arc: ["fN", "fF"], hN: [96, 146], hF: [94, 146], fN: [99, 82.2], fF: [98, 82.4], toeN: -160, toeF: -160 }))] });
  def("superman", { tempo: 3.2, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([96, 143], [142, 143]), { head: 0, hN: [182, 145], hF: [180, 145], fN: [36.6, 145], fF: [37, 145], kn: 1, kf: 1, toeN: 180, toeF: 180 })), p(S, Object.assign(lie([96, 143], [141, 134]), { head: 4, hN: [180, 124], hF: [178, 126], fN: [37.4, 133], fF: [38, 135], kn: 1, kf: 1, toeN: 180, toeF: 180 }))] });
  def("mountain", { tempo: 1.2, loop: "cycle", smooth: false, focus: ["core", "legN", "legF"], props: mat,
    frames: [p(S, Object.assign(straight([26, 140], 18.5), TOES, { head: 0, hN: [122, 149], hF: [119, 149], fN: [98, 138], fF: [26, 140] })), p(S, Object.assign(straight([26, 140], 18.5), TOES, { head: 0, hN: [122, 149], hF: [119, 149], fN: [26, 140], fF: [98, 138] }))] });
  def("mobility", { tempo: 4, focus: ["core"], props: mat,
    frames: [p(S, Object.assign(lie([78, 116], [124, 108]), { head: -12, hN: [119, 149], hF: [116, 149], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 })), p(S, Object.assign(lie([51, 134], [96, 142]), { head: 0, hN: [134, 148], hF: [131, 148], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 }))] });
  def("childpose", { tempo: 5, focus: ["core"], props: mat, note: "Спокійне дихання",
    frames: [p(S, Object.assign(lie([51, 134], [96, 142]), { head: 0, hN: [134, 148], hF: [131, 148], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 })), p(S, Object.assign(lie([51, 133.4], [96, 141.6]), { head: 0, hN: [134, 148], hF: [131, 148], fN: [48, 146], fF: [50, 146], toeN: 180, toeF: 180 }))] });
  def("forwardfold", { tempo: 4.5, focus: ["legN", "legF"], props: mat,
    frames: [p(S, { hip: [70, 142], torso: 8, hN: [100, 126], hF: [98, 128], fN: [128, 142], fF: [126, 144], toeN: -80, toeF: -80 }), p(S, { hip: [70, 142], torso: 52, hN: [124, 130], hF: [122, 132], fN: [128, 142], fF: [126, 144], toeN: -80, toeF: -80 })] });
  def("hipflexor", { tempo: 4.5, focus: ["legF"], props: mat,
    frames: [p(S, { hip: [96, 118], torso: 0, hN: [104, 100], hF: [100, 100], fN: [126, 150], fF: [58, 146], toeF: 180 }), p(S, { hip: [103, 120], torso: 0, hN: [111, 102], hF: [107, 102], fN: [126, 150], fF: [58, 146], toeF: 180 })] });
  def("posture", { view: "front", tempo: 4, focus: ["armN", "armF"],
    frames: [p(F, { hN: [106, 58], hF: [94, 58], en: 1, ef: -1 }), p(F, { hN: [146, 50], hF: [54, 50], en: 1, ef: -1 })] });
  def("breathing", { tempo: 5, focus: ["core"], props: mat, note: "Вдих і видих",
    frames: [p(S, Object.assign(lie([98, 142], [52, 142]), { head: 16, hN: [92, 137], hF: [98, 147], en: -1, fN: [126, 150], fF: [123, 150] })), p(S, Object.assign(lie([98, 142], [52, 142]), { head: 16, hN: [92, 133.5], hF: [98, 147], en: -1, fN: [126, 150], fF: [123, 150] }))] });

  /* ---------- push ---------- */
  def("wallpush", { tempo: 3, focus: ["armN", "armF"], props: wall(150),
    frames: [p(S, Object.assign(straight([78, 150], 72), { hN: [148, 64], hF: [148, 67], fN: [78, 150], fF: [78, 150] })), p(S, Object.assign(straight([78, 150], 58), { hN: [148, 64], hF: [148, 67], fN: [78, 150], fF: [78, 150] }))] });
  def("inclinepush", { tempo: 3, focus: ["armN", "armF"], props: box(128, 36, 34),
    frames: [p(S, Object.assign(straight([30, 140], 35), TOES, { hN: [136, 116], hF: [133, 116], fN: [30, 140], fF: [30, 140] })), p(S, Object.assign(straight([30, 140], 22), TOES, { hN: [136, 116], hF: [133, 116], fN: [30, 140], fF: [30, 140] }))] });
  def("pushup", { tempo: 2.8, focus: ["armN", "armF"], props: mat,
    frames: [p(S, Object.assign(straight([26, 140], 18.5), TOES, { hN: [124, 149], hF: [121, 149], fN: [26, 140], fF: [26, 140] })), p(S, Object.assign(straight([26, 140], 1.7), TOES, { hN: [124, 149], hF: [121, 149], fN: [26, 140], fF: [26, 140] }))] });
  def("kneepush", { tempo: 2.8, focus: ["armN", "armF"], props: mat,
    frames: [p(S, Object.assign(straight([62, 146], 32.4, 30), { hN: [127, 149], hF: [124, 149], fN: [36, 132], fF: [38, 134], toeN: -90, toeF: -90 })), p(S, Object.assign(straight([62, 146], 6.5, 30), { hN: [127, 149], hF: [124, 149], fN: [36, 132], fF: [38, 134], toeN: -90, toeF: -90 }))] });
  def("dips", { tempo: 3, focus: ["armN", "armF"], props: chair(54),
    frames: [p(S, { hip: [96, 114], torso: -2, hN: [84, 116], hF: [86, 116], fN: [142, 150], fF: [138, 150] }), p(S, { hip: [98, 133], torso: -4, hN: [84, 116], hF: [86, 116], fN: [142, 150], fF: [138, 150] })] });
  def("bandpress", { tempo: 2.8, focus: ["armN", "armF"], props: [post(30, 40), band([34, 60], "hN")],
    frames: [p(S, { hN: [110, 58], hF: [108, 60], fN: [112, 150], fF: [88, 150] }), p(S, { torso: 0, hN: [140, 54], hF: [138, 56], fN: [112, 150], fF: [88, 150] })] });
  def("dbfloor", { tempo: 3, focus: ["armN", "armF"], props: mat.concat([dbN]),
    frames: [p(S, Object.assign(lie([112, 142], [66, 142]), { hN: [80, 122], hF: [78, 122], fN: [148, 150], fF: [144, 150] })), p(S, Object.assign(lie([112, 142], [66, 142]), { hN: [72, 101], hF: [70, 101], fN: [148, 150], fF: [144, 150] }))] });
  def("benchpress", { tempo: 3, focus: ["armN", "armF"], props: bench(46, 84, 122).concat([{ t: "plate", at: "hN", r: 12 }]),
    frames: [p(S, Object.assign(lie([114, 116], [68, 116]), { hN: [78, 98], hF: [76, 98], fN: [142, 150], fF: [138, 150] })), p(S, Object.assign(lie([114, 116], [68, 116]), { hN: [74, 75], hF: [72, 75], fN: [142, 150], fF: [138, 150] }))] });
  def("press", { tempo: 3, focus: ["armN", "armF"], props: chair(52).concat([dbN]),
    frames: [p(S, { hip: [78, 112], hN: [90, 58], hF: [88, 58], fN: [106, 150], fF: [100, 150] }), p(S, { hip: [78, 112], hN: [82, 25], hF: [80, 25], fN: [106, 150], fF: [100, 150] })] });
  def("seatedpress", { tempo: 3, focus: ["armN", "armF"], props: seat(68, 116).concat([backrest(62, 58, 60), { t: "line", a: "hN", b: [64, 40], kind: "frame", back: true }]),
    frames: [p(S, { hip: [80, 112], hN: [92, 58], hF: [90, 58], fN: [108, 150], fF: [102, 150] }), p(S, { hip: [80, 112], hN: [86, 26], hF: [84, 26], fN: [108, 150], fF: [102, 150] })] });
  def("bandshoulder", { tempo: 3, focus: ["armN", "armF"], props: [band("feet", "hN")],
    frames: [p(S, { hN: [110, 50], hF: [108, 50] }), p(S, { hN: [104, 8], hF: [102, 8] })] });
  def("ohp", { view: "front", tempo: 3.2, focus: ["armN", "armF"], props: [{ t: "barbell" }],
    frames: [p(F, { hN: [118, 54], hF: [82, 54], en: 1, ef: -1 }), p(F, { hN: [114, 10], hF: [86, 10], en: 1, ef: -1 })] });
  def("chest", { tempo: 3, focus: ["armN", "armF"], props: seat(66, 116).concat([backrest(60, 62, 56), { t: "line", a: "hN", b: [118, 30], kind: "frame", back: true }]),
    frames: [p(S, { hip: [78, 112], hN: [96, 74], hF: [94, 76], fN: [106, 150], fF: [100, 150] }), p(S, { hip: [78, 112], hN: [119, 70], hF: [117, 72], fN: [106, 150], fF: [100, 150] })] });
  def("pecdeck", { view: "front", tempo: 3, focus: ["armN", "armF"], props: [{ t: "rect", x: 84, y: 114, w: 32, h: 6, back: true }, { t: "pad", at: "hN", r: 5 }, { t: "pad", at: "hF", r: 5 }],
    frames: [p(F, { hip: [100, 110], hN: [142, 62], hF: [58, 62], en: 1, ef: -1, fN: [112, 150], fF: [88, 150] }), p(F, { hip: [100, 110], hN: [106, 66], hF: [94, 66], en: 1, ef: -1, fN: [112, 150], fF: [88, 150] })] });
  def("dblateral", { view: "front", tempo: 3, focus: ["armN", "armF"], props: [{ t: "db", at: "hN", w: 5 }, { t: "db", at: "hF", w: 5 }],
    frames: [p(F, { hN: [118, 90], hF: [82, 90] }), p(F, { hN: [152, 52], hF: [48, 52] })] });
  def("dbtriceps", { tempo: 3, focus: ["armN"], props: chair(54).concat([{ t: "db", at: "hN", up: true }]),
    frames: [p(S, { hip: [78, 112], torso: 2, hN: [66, 42], hF: [100, 110], en: 1, fN: [104, 150], fF: [98, 150] }), p(S, { hip: [78, 112], torso: 2, hN: [81, 29.5], hF: [100, 110], en: 1, fN: [104, 150], fF: [98, 150] })] });
  def("cabletriceps", { tempo: 2.8, focus: ["armN", "armF"], props: [post(136, 8), cable([138, 12], "hN")],
    frames: [p(S, { torso: 6, hN: [118, 62], hF: [116, 64] }), p(S, { torso: 6, hN: [112, 90], hF: [110, 92] })] });

  /* ---------- pull ---------- */
  def("rowband", { tempo: 2.8, focus: ["armN", "armF"], props: [post(168, 40), band([170, 66], "hN")],
    frames: [p(S, { hN: [140, 66], hF: [138, 68], fN: [110, 150], fF: [92, 150] }), p(S, { torso: 0, hN: [102, 76], hF: [100, 78], fN: [110, 150], fF: [92, 150] })] });
  def("pullapart", { view: "front", tempo: 2.8, focus: ["armN", "armF"], props: [band("hN", "hF")],
    frames: [p(F, { hN: [110, 56], hF: [90, 56], en: 1, ef: -1 }), p(F, { hN: [148, 54], hF: [52, 54], en: 1, ef: -1 })] });
  def("dbrow", { tempo: 2.8, focus: ["armN"], props: bench(112, 56, 118).concat([dbN]),
    frames: [p(S, { hip: [84, 96], torso: 70, head: -20, hN: [116, 124], hF: [132, 117], fN: [92, 150], fF: [74, 150] }), p(S, { hip: [84, 96], torso: 70, head: -20, hN: [106, 98], hF: [132, 117], fN: [92, 150], fF: [74, 150] })] });
  def("dbreverse", { tempo: 3, focus: ["armN", "armF"], props: [dbN, dbF],
    frames: [p(S, { hip: [90, 94], torso: 62, head: -20, hN: [120, 126], hF: [116, 126] }), p(S, { hip: [90, 94], torso: 62, head: -20, hN: [132, 84], hF: [124, 88], en: -1, ef: -1 })] });
  def("curl", { tempo: 2.8, focus: ["armN", "armF"], props: [dbN, dbF],
    frames: [p(S, { hN: [104, 91], hF: [100, 91] }), p(S, { hN: [112, 56], hF: [108, 58] })] });
  M.alias("dbcurl", "curl");
  M.alias("airsquat", "squat");
  M.alias("warmup", "mobility");
  def("bandcurl", { tempo: 2.8, focus: ["armN", "armF"], props: [band("feet", "hN")],
    frames: [p(S, { hN: [104, 91], hF: [100, 91] }), p(S, { hN: [112, 56], hF: [108, 58] })] });
  def("cablecurl", { tempo: 2.8, focus: ["armN", "armF"], props: [post(150, 110), cable([152, 144], "hN")],
    frames: [p(S, { hN: [108, 91], hF: [104, 91] }), p(S, { hN: [114, 58], hF: [110, 60] })] });
  def("lat", { tempo: 3.2, focus: ["armN", "armF"], props: seat(72, 116).concat([post(126, 4), cable([104, 6], "hN"), { t: "circle", at: "hN", r: 3.4, kind: "weight" }]),
    frames: [p(S, { hip: [84, 112], torso: 4, hN: [100, 22], hF: [98, 22], fN: [110, 150], fF: [104, 150] }), p(S, { hip: [84, 112], torso: -10, hN: [96, 66], hF: [94, 66], fN: [110, 150], fF: [104, 150] })] });
  def("pullup", { tempo: 3.4, focus: ["armN", "armF"], props: [{ t: "rect", x: 60, y: 12, w: 80, h: 4, back: true }, post(60, 12), post(134, 12)],
    frames: [p(S, { hip: [100, 100], hN: [102, 16], hF: [98, 16], fN: [90, 148], fF: [86, 146], toeN: 30, toeF: 30 }), p(S, { hip: [102, 72], hN: [102, 16], hF: [98, 16], fN: [92, 122], fF: [88, 120], toeN: 30, toeF: 30 })] });
  def("cable", { tempo: 3, focus: ["armN", "armF"], props: [{ t: "rect", x: 52, y: 132, w: 40, h: 6, back: true }, post(160, 80), cable([162, 104], "hN"), { t: "rect", x: 124, y: 122, w: 5, h: 28, back: true }],
    frames: [p(S, { hip: [72, 128], torso: 12, hN: [116, 100], hF: [114, 102], fN: [122, 132], fF: [120, 134], toeN: -80, toeF: -80 }), p(S, { hip: [72, 128], torso: -8, hN: [84, 104], hF: [82, 106], fN: [122, 132], fF: [120, 134], toeN: -80, toeF: -80 })] });
  def("seatedrow", { tempo: 3, focus: ["armN", "armF"], props: seat(66, 116).concat([{ t: "rect", x: 96, y: 62, w: 5, h: 56, back: true }, cable([150, 76], "hN"), post(150, 60)]),
    frames: [p(S, { hip: [78, 112], torso: 6, hN: [124, 74], hF: [122, 76], fN: [112, 150], fF: [106, 150] }), p(S, { hip: [78, 112], torso: 2, hN: [100, 80], hF: [98, 82], fN: [112, 150], fF: [106, 150] })] });
  def("cableface", { tempo: 3, focus: ["armN", "armF"], props: [post(164, 20), cable([166, 38], "hN")],
    frames: [p(S, { hN: [138, 46], hF: [136, 48], en: -1, ef: -1, fN: [110, 150], fF: [92, 150] }), p(S, { torso: 0, hN: [112, 38], hF: [110, 40], en: -1, ef: -1, fN: [110, 150], fF: [92, 150] })] });
  def("backext", { tempo: 3.4, focus: ["core"], props: [{ t: "rect", x: 86, y: 104, w: 26, h: 7, back: true }, { t: "line", a: [98, 111], b: [84, 150], kind: "frame", back: true }, { t: "line", a: [98, 111], b: [118, 150], kind: "frame", back: true }, { t: "pad", at: "fN", r: 4 }],
    frames: [p(S, Object.assign(straight([58, 140], 45), { torso: 122, head: 0, hN: [112, 118], hF: [110, 120], fN: [58, 140], fF: [58, 140], toeN: 150, toeF: 150 })), p(S, Object.assign(straight([58, 140], 45), { head: 0, hN: [118, 92], hF: [116, 94], fN: [58, 140], fF: [58, 140], toeN: 150, toeF: 150 }))] });

  /* ---------- cardio and whole body ---------- */
  const stride = (step, lift, swing) => [
    p(S, { hip: [100, 91], hN: [100 - swing, 88], hF: [100 + swing, 86], fN: [100 + step, 150], fF: [100 - step, 148], toeF: 40 }),
    p(S, { hip: [100, 89], hN: [100, 91], hF: [100, 91], fN: [102, 150], fF: [100, 150 - lift], toeF: 20 }),
    p(S, { hip: [100, 91], hN: [100 + swing, 86], hF: [100 - swing, 88], fN: [100 - step, 148], fF: [100 + step, 150], toeN: 40 }),
    p(S, { hip: [100, 89], hN: [100, 91], hF: [100, 91], fN: [100, 150 - lift], fF: [102, 150], toeN: 20 })
  ];
  def("walk", { tempo: 1.7, loop: "cycle", focus: ["legN", "legF"], frames: stride(17, 9, 12) });
  def("treadmill", { tempo: 1.7, loop: "cycle", focus: ["legN", "legF"], props: [{ t: "rect", x: 52, y: 150, w: 104, h: 7, r: 3, back: true }, { t: "line", a: [150, 152], b: [158, 84], kind: "frame", back: true }, { t: "rect", x: 146, y: 78, w: 22, h: 8, back: true }], frames: stride(15, 8, 10) });
  def("farmer", { tempo: 1.9, loop: "cycle", focus: ["core", "armN", "armF"], props: [{ t: "db", at: "hN" }, { t: "db", at: "hF", back: true }], frames: stride(14, 7, 0) });
  def("runwalk", { tempo: 1.05, loop: "cycle", focus: ["legN", "legF"],
    frames: [
      p(S, { hip: [100, 88], torso: 8, hN: [90, 74], hF: [118, 62], fN: [122, 146], fF: [72, 128], toeF: 70 }),
      p(S, { hip: [100, 85], torso: 8, hN: [104, 72], hF: [106, 72], fN: [104, 148], fF: [96, 116], toeF: 60 }),
      p(S, { hip: [100, 88], torso: 8, hN: [118, 62], hF: [90, 74], fN: [72, 128], fF: [122, 146], toeN: 70 }),
      p(S, { hip: [100, 85], torso: 8, hN: [106, 72], hF: [104, 72], fN: [96, 116], fF: [104, 148], toeN: 60 })
    ] });
  def("highknees", { tempo: 0.9, loop: "cycle", focus: ["legN", "legF", "core"],
    frames: [
      p(S, { hip: [100, 88], hN: [92, 78], hF: [114, 64], fN: [118, 104], fF: [98, 150], toeN: 30 }),
      p(S, { hip: [100, 86], hN: [102, 74], hF: [104, 74], fN: [108, 134], fF: [100, 140] }),
      p(S, { hip: [100, 88], hN: [114, 64], hF: [92, 78], fN: [98, 150], fF: [118, 104], toeF: 30 }),
      p(S, { hip: [100, 86], hN: [104, 74], hF: [102, 74], fN: [100, 140], fF: [108, 134] })
    ] });
  const pedal = (cx, cy, r, hipAt, lean, hands) => [0, 1, 2, 3].map(index => {
    const a = index * Math.PI / 2;
    return p(S, { hip: hipAt, torso: lean, hN: hands, hF: [hands[0] - 2, hands[1] + 2], fN: [cx + Math.cos(a) * r, cy + Math.sin(a) * r], fF: [cx - Math.cos(a) * r, cy - Math.sin(a) * r] });
  });
  def("bike", { tempo: 1.6, loop: "cycle", focus: ["legN", "legF"], props: [{ t: "circle", at: [112, 128], r: 15, back: true }, { t: "line", a: [84, 100], b: [100, 150], kind: "frame", back: true }, { t: "line", a: [112, 128], b: [136, 90], kind: "frame", back: true }, { t: "rect", x: 74, y: 97, w: 20, h: 5, back: true }, { t: "rect", x: 70, y: 148, w: 76, h: 5, r: 2, back: true }, { t: "rect", x: 128, y: 82, w: 16, h: 6, back: true }],
    frames: pedal(112, 128, 11, [84, 94], 34, [132, 84]) });
  def("cycle", { tempo: 1.5, loop: "cycle", focus: ["legN", "legF"], props: [{ t: "circle", at: [58, 126], r: 24, back: true, kind: "soft" }, { t: "circle", at: [150, 126], r: 24, back: true, kind: "soft" }, { t: "line", a: [58, 126], b: [84, 100], kind: "frame", back: true }, { t: "line", a: [84, 100], b: [106, 128], kind: "frame", back: true }, { t: "line", a: [106, 128], b: [58, 126], kind: "frame", back: true }, { t: "line", a: [106, 128], b: [138, 88], kind: "frame", back: true }, { t: "line", a: [138, 88], b: [150, 126], kind: "frame", back: true }, { t: "rect", x: 74, y: 96, w: 20, h: 5, back: true }],
    frames: pedal(106, 128, 11, [84, 93], 40, [138, 84]) });
  def("ellip", { tempo: 1.8, loop: "cycle", focus: ["legN", "legF", "armN", "armF"], props: [{ t: "rect", x: 60, y: 150, w: 90, h: 6, r: 3, back: true }, { t: "line", a: [134, 152], b: [138, 60], kind: "frame", back: true }],
    frames: [
      p(S, { hip: [100, 88], torso: 6, hN: [122, 66], hF: [112, 80], fN: [116, 146], fF: [84, 140] }),
      p(S, { hip: [100, 87], torso: 6, hN: [118, 72], hF: [118, 72], fN: [100, 148], fF: [100, 136] }),
      p(S, { hip: [100, 88], torso: 6, hN: [112, 80], hF: [122, 66], fN: [84, 140], fF: [116, 146] }),
      p(S, { hip: [100, 87], torso: 6, hN: [118, 72], hF: [118, 72], fN: [100, 136], fF: [100, 148] })
    ] });
  def("stair", { tempo: 1.6, loop: "cycle", focus: ["legN", "legF"], props: [{ t: "rect", x: 92, y: 134, w: 34, h: 16, back: true }, { t: "rect", x: 126, y: 118, w: 30, h: 32, back: true }, { t: "line", a: [150, 118], b: [154, 62], kind: "frame", back: true }],
    frames: [
      p(S, { hip: [102, 80], torso: 10, hN: [128, 70], hF: [126, 72], fN: [114, 134], fF: [100, 134] }),
      p(S, { hip: [104, 76], torso: 10, hN: [128, 70], hF: [126, 72], fN: [118, 116], fF: [102, 134] }),
      p(S, { hip: [102, 80], torso: 10, hN: [128, 70], hF: [126, 72], fN: [100, 134], fF: [114, 134] }),
      p(S, { hip: [104, 76], torso: 10, hN: [128, 70], hF: [126, 72], fN: [102, 134], fF: [118, 116] })
    ] });
  def("rower", { tempo: 2.8, focus: ["legN", "legF", "armN", "armF"], props: [{ t: "line", a: [36, 138], b: [150, 138], kind: "frame", back: true }, { t: "circle", at: [156, 118], r: 16, back: true, kind: "soft" }, cable([150, 112], "hN"), { t: "rect", x: 126, y: 128, w: 5, h: 12, back: true }],
    frames: [p(S, { hip: [86, 128], torso: 18, hN: [126, 104], hF: [124, 106], fN: [126, 132], fF: [124, 134], toeN: -70, toeF: -70 }), p(S, { hip: [62, 128], torso: -16, hN: [76, 104], hF: [74, 106], fN: [126, 132], fF: [124, 134], toeN: -70, toeF: -70 })] });
  def("dance", { view: "front", tempo: 1.6, loop: "cycle", focus: ["legN", "legF", "armN", "armF"],
    frames: [
      p(F, { hip: [92, 92], torso: -6, hN: [124, 46], hF: [66, 84], fN: [102, 150], fF: [80, 150] }),
      p(F, { hip: [100, 88], torso: 0, hN: [126, 66], hF: [74, 66], fN: [108, 150], fF: [92, 146] }),
      p(F, { hip: [108, 92], torso: 6, hN: [134, 84], hF: [76, 46], fN: [120, 150], fF: [98, 150] }),
      p(F, { hip: [100, 88], torso: 0, hN: [126, 66], hF: [74, 66], fN: [108, 146], fF: [92, 150] })
    ] });
  def("jack", { view: "front", tempo: 1.1, focus: ["legN", "legF", "armN", "armF"],
    frames: [p(F, { hN: [116, 90], hF: [84, 90], fN: [106, 150], fF: [94, 150] }), p(F, { hip: [100, 94], hN: [128, 14], hF: [72, 14], en: 1, ef: -1, fN: [128, 150], fF: [72, 150] })] });
  def("burpee", { tempo: 4.2, focus: ["legN", "legF", "core", "armN", "armF"], props: mat,
    frames: [
      p(S, { hN: [104, 16], hF: [100, 16], hip: [100, 84], fN: [103, 144], fF: [97, 144], toeN: 30, toeF: 30 }),
      p(S, { hip: [84, 128], torso: 60, head: -10, hN: [124, 149], hF: [121, 149], fN: [98, 150], fF: [92, 150] }),
      p(S, Object.assign(straight([26, 140], 18.5), TOES, { hN: [124, 149], hF: [121, 149], fN: [26, 140], fF: [26, 140] }))
    ] });
  /* ---------- harder movements for trained people ---------- */
  const hbar = y => [{ t: "rect", x: 60, y: y, w: 80, h: 4, back: true }, post(60, y), post(134, y)];
  def("bulgarian", { tempo: 3.6, focus: ["legN", "legF"], props: bench(36, 44, 112),
    frames: [p(S, { hip: [94, 93], torso: 4, hN: [100, 62], hF: [96, 64], en: -1, ef: -1, fN: [112, 150], fF: [66, 108], toeF: 120 }), p(S, { hip: [90, 115], torso: 10, hN: [106, 86], hF: [102, 88], en: -1, ef: -1, fN: [112, 150], fF: [66, 108], toeF: 120 })] });
  def("pistol", { tempo: 4.2, focus: ["legN", "core"],
    frames: [p(S, { arc: ["fF"], hN: [126, 60], hF: [124, 62], fF: [114, 147], toeF: -20 }), p(S, { arc: ["fF"], hip: [80, 126], torso: 32, hN: [140, 104], hF: [138, 106], fF: [139, 137], kf: 1, toeF: -70 })] });
  def("jumpsquat", { tempo: 2.2, focus: ["legN", "legF"],
    frames: [p(S, { hip: [80, 116], torso: 34, hN: [98, 96], hF: [96, 98], en: -1, ef: -1 }), p(S, { hip: [100, 70], hN: [96, 74], hF: [92, 74], fN: [103, 130], fF: [97, 130], toeN: 50, toeF: 50 })] });
  def("boxjump", { tempo: 3.4, focus: ["legN", "legF"], props: box(118, 46, 22),
    frames: [
      p(S, { hip: [64, 114], torso: 36, hN: [52, 112], hF: [50, 114], fN: [84, 150], fF: [78, 150] }),
      p(S, { hip: [100, 76], torso: 24, hN: [128, 58], hF: [126, 60], fN: [112, 116], fF: [106, 118], toeN: 20, toeF: 20 }),
      p(S, { hip: [136, 68], torso: 0, hN: [138, 69], hF: [134, 69], fN: [139, 128], fF: [133, 128] })
    ] });
  def("frontsquat", { tempo: 3.6, focus: ["legN", "legF", "core"], props: [{ t: "plate", at: "hN", r: 12 }],
    frames: [p(S, { hN: [107, 52], hF: [105, 52], en: -1, ef: -1 }), p(S, { hip: [80, 116], torso: 22, hN: [104, 80], hF: [102, 80], en: -1, ef: -1 })] });
  def("barrow", { tempo: 3.2, focus: ["armN", "armF"], props: [{ t: "plate", at: "hN", r: 11 }],
    frames: [p(S, { hip: [86, 97], torso: 62, hN: [122, 118], hF: [120, 118], fN: [104, 150], fF: [98, 150] }), p(S, { hip: [86, 97], torso: 62, hN: [106, 100], hF: [104, 100], en: -1, ef: -1, fN: [104, 150], fF: [98, 150] })] });
  def("declinepush", { tempo: 3, focus: ["armN", "armF"], props: box(12, 30, 32),
    frames: [p(S, Object.assign(straight([30, 110], 0), TOES, { hN: [130, 149], hF: [127, 149], fN: [30, 110], fF: [30, 110] })), p(S, Object.assign(straight([30, 110], -13), TOES, { hN: [130, 149], hF: [127, 149], fN: [30, 110], fF: [30, 110] }))] });
  def("clappush", { tempo: 2.4, focus: ["armN", "armF"], props: mat,
    frames: [p(S, Object.assign(straight([26, 140], 1.7), TOES, { hN: [124, 149], hF: [121, 149], fN: [26, 140], fF: [26, 140] })), p(S, Object.assign(straight([26, 140], 24), TOES, { hN: [122, 128], hF: [121, 128], fN: [26, 140], fF: [26, 140] }))] });
  def("handstand", { tempo: 3.6, focus: ["armN", "armF", "core"], props: wall(150),
    frames: [p(S, { hip: [132, 66], torso: 180, hN: [130, 149], hF: [127, 149], fN: [145, 8], fF: [144, 9], toeN: 180, toeF: 180 }), p(S, { hip: [132, 84], torso: 180, hN: [130, 149], hF: [127, 149], fN: [145, 26], fF: [144, 27], toeN: 180, toeF: 180 })] });
  def("bardips", { tempo: 3.2, focus: ["armN", "armF"], props: [{ t: "rect", x: 78, y: 92, w: 44, h: 4, back: true }, post(82, 96), post(112, 96)],
    frames: [p(S, { hip: [100, 91], torso: 0, hN: [100, 92], hF: [98, 92], fN: [82, 134], fF: [80, 132], toeN: 60, toeF: 60 }), p(S, { hip: [92, 116], torso: 16, hN: [100, 92], hF: [98, 92], en: -1, ef: -1, fN: [74, 146], fF: [72, 144], toeN: 60, toeF: 60 })] });
  def("hangraise", { tempo: 3.6, focus: ["core", "legN", "legF"], props: hbar(4),
    frames: [p(S, { arc: ["fN", "fF"], hip: [100, 91], hN: [102, 8], hF: [98, 8], fN: [110, 149], fF: [109, 149], toeN: 20, toeF: 20 }), p(S, { arc: ["fN", "fF"], hip: [98, 91], torso: 2, hN: [102, 8], hF: [98, 8], fN: [157, 88], fF: [156, 89], toeN: -80, toeF: -80 })] });
})();
