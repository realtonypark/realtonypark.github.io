const width = 1188;
const height = 528;
const deskLength = 804;
const deskDepth = 188;
const tabletopDepth = [0.78, 0.596];
const deskSlope = -0.164;
const writerOffset = -54;
const stillLifeScale = 1.05;
const paperWidth = 76;
const paperLength = 90;
const paperGrip = [paperWidth - 6, 9];
const paperUpright = [0.12, 0.94];
const duration = 7.65;
const keybed = { back: 42, front: 101, high: 27, low: 8 };

const mix = (a, b, amount) => a + (b - a) * amount;
const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const between = (a, b, amount) => [mix(a[0], b[0], amount), mix(a[1], b[1], amount)];
const polygon = (...points) => `M${points.join(' L')}Z`;

// All objects on the desk share its width, depth, and height axes.
function deskPoint(u, v, z = 0) {
  return [128 + u + v * tabletopDepth[0], 303 + u * deskSlope + v * tabletopDepth[1] - z];
}

function machinePoint(u, v, z = 0) {
  return deskPoint(298 + u, 72 + v, z);
}

function paperPoint(origin, down, [u, v]) {
  return [origin[0] + u + v * down[0], origin[1] + u * deskSlope + v * down[1]];
}

const pileTop = deskPoint(130, 91, 8);
const paperFeed = machinePoint(29, 25, 32);

function keyPoint(u, depth) {
  const part = (depth - keybed.back) / (keybed.front - keybed.back);
  return machinePoint(u, depth, mix(keybed.high, keybed.low, part) + 1.6);
}

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function brush(ctx) {
  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }

  function line(path, color, weight = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(path));
  }

  function ellipse(x, y, rx, ry, color, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function gradient(start, end, colors) {
    const paint = ctx.createLinearGradient(...start, ...end);
    for (const [point, color] of colors) paint.addColorStop(point, color);
    return paint;
  }

  function wash(x, y, radius, color, opacity = 1) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function clipped(path, draw) {
    ctx.save();
    ctx.clip(new Path2D(path));
    draw();
    ctx.restore();
  }

  return { ctx, fill, line, ellipse, gradient, wash, clipped };
}

function room(paint) {
  const { ctx, gradient, wash, line, ellipse } = paint;
  const rand = random(107);
  ctx.fillStyle = gradient([0, 0], [1120, 470], [
    [0, '#e8e2d2'], [0.32, '#f4efe1'], [0.64, '#eee5cf'], [1, '#e2d6c3'],
  ]);
  ctx.fillRect(0, 0, width, height);
  wash(700, 230, 416, '#fff5d7', 0.93);
  wash(163, 390, 265, '#d9d9be', 0.65);
  wash(1110, 325, 279, '#f8eddb', 0.85);

  // Let the brush marks wind around the bulb, as if the room had been painted in oils.
  const oils = ['#fffef4', '#fff9e7', '#fdf1d5', '#b6a481', '#bfb39c', '#ad9785'];
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 11200; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const angle = Math.atan2((y - 235) * 1.25, x - 700) + 1.48 + Math.sin(x / 157) * 0.26;
    const length = 12 + rand() * 62;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    line(`M${x},${y} q${dx * 0.49 - dy * 0.15},${dy * 0.49 + dx * 0.15} ${dx},${dy}`,
      oils[Math.floor(rand() * oils.length)], 0.4 + rand() * 2.65);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(610, 457);
  ctx.scale(1, 0.2);
  wash(0, 0, 586, '#644420', 0.31);
  ctx.restore();

  for (let i = 0; i < 161; i++) {
    const x = rand() * 246 - 49;
    const y = 439 + rand() * 37 + x * 0.08;
    const green = ['#a3a36e69', '#55734c56', '#85925b8a', '#f1edcf66'][i % 4];
    ellipse(x, y, 1 + rand() * 11, 0.4 + rand() * 2.8, green, 0.08);
    if (i % 3 === 0) line(`M${x},${y} q-2,-7 -4,-10`, green, 1 + rand());
  }
}

function willow(paint) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  const rand = random(524);
  const crown = 'M-73 124 Q-35 51 15 62 C41 47 76 47 106 56 C141 54 197 63 228 90 C265 106 286 158 295 229 Q308 294 295 337 Q291 350 283 337 Q278 324 272 347 Q261 366 250 344 Q247 360 234 365 Q226 338 217 353 Q210 373 196 358 Q188 382 175 366 Q163 393 146 378 Q136 358 127 376 Q110 392 100 368 Q84 389 66 374 Q55 401 44 389 Q35 367 20 379 Q7 385 -52 382Z';
  fill(crown, gradient([26, 62], [273, 346], [
    [0, '#58654b'], [0.43, '#304d37'], [0.72, '#3d5b40'], [1, '#5b6945'],
  ]));
  const trunk = 'M10 447 C38 413 41 346 46 288 Q50 246 65 200 C72 176 65 134 39 109 Q67 115 79 168 C100 94 128 70 160 66 Q125 79 108 134 C92 179 87 228 77 262 C66 330 64 403 77 444 Q61 437 49 450 L41 445 19 452Z';
  fill(trunk, gradient([16, 212], [106, 231], [
    [0, '#393b28'], [0.4, '#62503a'], [0.68, '#3b3823'], [1, '#796a48'],
  ]));
  clipped(trunk, () => {
    for (let i = 0; i < 360; i++) {
      const x = 16 + rand() * 134;
      const y = 90 + rand() * 369;
      line(`M${x},${y} q10,-15 ${rand() * 21},${-8 - rand() * 78}`,
        i % 2 ? '#ac8c5261' : '#24221277', 0.4 + rand() * 1.2);
    }
  });

  const foliage = ['#526641', '#647b50', '#7b854e', '#3f593a', '#233f31', '#8b9662', '#607d57'];
  for (let i = 0; i < 235; i++) {
    const x = -56 + rand() * 314;
    const y = 54 + Math.pow((x - 60) / 147, 2) * 19 + rand() * 50;
    const reach = 8 + rand() * 74;
    const drop = 170 + rand() * 135 + Math.sin(x * 0.048) * 22;
    ctx.globalAlpha = 0.40 + rand() * 0.46;
    const color = foliage[i % foliage.length];
    line(`M${x},${y} c${reach * 0.7},${drop * 0.03} ${reach * 0.67},${drop * 0.63} ${reach},${drop}`,
      color, 0.55 + rand() * 2.35);
    for (let j = 0; j < 27; j++) {
      const t = rand();
      const side = j % 2 ? 1 : -1;
      const leafX = x + reach * (0.75 * Math.sin(t * 1.8) + t * 0.27);
      const leafY = y + drop * t;
      ellipse(leafX + side * 2, leafY, 0.65 + rand() * 1.9, 2 + rand() * 5.6,
        foliage[(i + j) % foliage.length], side * (0.15 + rand() * 0.54));
    }
  }
  ctx.globalAlpha = 1;
  line('M55 275 C68 213 75 125 128 81 Q149 66 166 69 M72 209 Q54 120 28 107 Q5 81 -36 125',
    '#272b1eb0', 4);
  line('M51 283 Q75 219 102 198 T173 147 M55 258 Q33 213 12 205', '#4b482ccd', 3.1);
}

function wood(paint, corners, colors, seed, grainCount) {
  const { ctx, fill, line, gradient, clipped } = paint;
  const [backLeft, backRight, frontRight, frontLeft] = corners;
  const outline = polygon(...corners);
  fill(outline, gradient(backLeft, frontRight, colors));
  const rand = random(seed);

  function project(u, v) {
    return backLeft.map((coordinate, axis) => mix(
      mix(coordinate, backRight[axis], u),
      mix(frontLeft[axis], frontRight[axis], u), v,
    ));
  }

  clipped(outline, () => {
    const grain = ['#220e08', '#46190c', '#5e2714', '#964e26', '#bf723b', '#e8a761'];
    for (let i = 0; i < grainCount; i++) {
      const u = rand() * 1.19 - 0.16;
      const v = rand();
      const length = 0.019 + rand() ** 2 * 0.55;
      const wobble = Math.sin(v * 150 + u * 12) * 0.009;
      ctx.globalAlpha = 0.07 + rand() * 0.34;
      line(`M${project(u, v)} Q${project(u + length * 0.46, v + wobble)} ${project(u + length, v + wobble * 0.35)}`,
        grain[i % grain.length], 0.25 + rand() ** 2 * 2.6);
    }
    ctx.globalAlpha = 1;
    for (const v of [0.16, 0.36, 0.56, 0.79]) {
      line(`M${project(0, v)} L${project(1, v)}`, '#3e180c6e', 1.3);
      line(`M${project(0, v + 0.005)} L${project(1, v + 0.005)}`, '#df925137', 0.8);
    }
  });
}

function desk(paint) {
  const { ctx, clipped, fill, line, ellipse, gradient, wash } = paint;
  const walnut = [[0, '#432418'], [0.48, '#763a22'], [0.77, '#66361e'], [1, '#421d12']];
  const dark = [[0, '#331d16'], [0.56, '#5d3424'], [1, '#3d2418']];
  const top = [[0, '#542c1d'], [0.36, '#783617'], [0.66, '#a55125'], [1, '#743517']];

  const cabinetFront = deskDepth - 10;
  const pedestalHeight = 164;
  for (const [left, right, seed] of [[14, 163, 17], [deskLength - 160, deskLength - 14, 46]]) {
    const front = (u, z) => deskPoint(u, cabinetFront, z);
    const frontTop = front(left, -9);
    const frontBottom = front(left, -pedestalHeight);
    wood(paint, [deskPoint(left, 12, -9), frontTop, frontBottom,
      deskPoint(left, 12, -pedestalHeight)], dark, seed, 570);
    wood(paint, [frontTop, front(right, -9), front(right, -pedestalHeight), frontBottom],
      walnut, seed + 4, 490);
    line(`M${frontTop} L${frontBottom}`, '#b0663a73', 1.1);

    for (const [top, bottom] of [[-28, -65], [-71, -151]]) {
      const inset = 11;
      const outline = polygon(front(left + inset, top), front(right - inset, top),
        front(right - inset, bottom), front(left + inset, bottom));
      line(outline, '#2d120bbf', 1.9);
      line(`M${front(left + inset + 1, top - 2)} L${front(right - inset - 1, top - 2)}`,
        '#d17c4561', 0.85);
      const [x, y] = front((left + right) / 2, top - 14);
      ellipse(x, y + 1.8, 6, 3, '#3b2115', deskSlope);
      ellipse(x, y, 5.3, 2.35, '#c19558', deskSlope);
      line(`M${x - 3},${y - 1} l5,-0.8`, '#f2ce84c0', 0.7);
    }
  }

  const corners = [deskPoint(0, 0), deskPoint(deskLength, 0),
    deskPoint(deskLength, deskDepth), deskPoint(0, deskDepth)];
  wood(paint, corners, top, 31, 2830);
  clipped(polygon(...corners), () => {
    ctx.save();
    ctx.translate(688, 281);
    ctx.scale(1, 0.38);
    wash(0, 0, 320, '#ef931c', 0.27);
    ctx.restore();
  });

  const [backLeft, , nearRight, nearLeft] = corners;
  const apronLeft = deskPoint(0, deskDepth, -13);
  const apronRight = deskPoint(deskLength, deskDepth, -13);
  fill(polygon(nearLeft, nearRight, apronRight, apronLeft),
    gradient(nearLeft, apronRight, [[0, '#66371f'], [0.52, '#96502b'], [1, '#a5582b']]));
  fill(polygon(backLeft, nearLeft, apronLeft, deskPoint(0, 0, -13)), '#57301e');
  line(`M${backLeft} L${nearLeft} L${nearRight}`, '#efaa678c', 1.5);
  line(`M${apronLeft} L${apronRight}`, '#3d1909', 2);
}

function paper(paint, origin, down, length, ink, curl = 0) {
  const { ctx, fill, line, gradient, clipped } = paint;
  const rand = random(19);
  ctx.save();
  ctx.transform(1, deskSlope, down[0], down[1], ...origin);
  const sheet = `M0 0 H${paperWidth} Q${paperWidth + curl * 0.25},${length * 0.55} ${paperWidth},${length}
    Q${paperWidth * 0.55},${length + curl * 2} 0,${length} Q${-curl * 0.3},${length * 0.5} 0,0Z`;
  fill(sheet, gradient([0, 2], [paperWidth, length], [
    [0, '#f8eac6'], [0.54, '#ecdbad'], [1, '#d8bf8d'],
  ]));
  clipped(sheet, () => {
    for (let row = 0; row < 9; row++) {
      let x = 9;
      const y = 12 + row * 5.8;
      for (let i = 0; i < 13; i++) {
        const end = x + 1.15 + rand() * 3.75;
        const coverage = clamp(ink * 117 - (row * 13 + i));
        if (coverage > 0 && end < paperWidth - 9) {
          ctx.globalAlpha = 0.68 * coverage;
          line(`M${x},${y} H${end}`, '#675340', 0.62);
        }
        x = end + rand() * 1.9 + 0.55;
      }
    }
  });
  line(`M0 0 H${paperWidth}`, '#fff4d2', 0.7);
  ctx.restore();
}

function loosePapers(paint) {
  const { fill, line, ellipse } = paint;
  const [x, y] = paperPoint(pileTop, tabletopDepth, [paperWidth / 2, paperLength / 2]);
  ellipse(x + 3, y + 8, 68, 19, '#30140650', deskSlope);
  for (let i = 11; i >= 1; i--) {
    const origin = [pileTop[0] + (i % 3) * 0.72, pileTop[1] + i * 0.68];
    const corner = (u, v) => paperPoint(origin, tabletopDepth, [u, v]);
    const frontLeft = corner(0, paperLength);
    const frontRight = corner(paperWidth, paperLength);
    fill(polygon(origin, corner(paperWidth, 0), frontRight, frontLeft), i % 2 ? '#d9c49d' : '#e7d4aa');
    line(`M${frontLeft} L${frontRight}`, '#80654777', 0.46);
  }
  paper(paint, pileTop, tabletopDepth, paperLength, 1);
}

function pictureFrame(paint, photo) {
  const { ctx, fill, line, ellipse, gradient } = paint;
  const base = deskPoint(595, 65);
  ellipse(base[0] + 77, base[1] - 11, 92, 8.5, '#32190b66', deskSlope);

  ctx.save();
  // Stand the frame on the desk with its top leaning away from the viewer.
  ctx.transform(1, deskSlope, 0.14, 1, ...base);
  ctx.scale(stillLifeScale, stillLifeScale);
  ctx.translate(0, -91);
  fill('M152 2 L158 2 163 4 163 90 158 91 152 87Z', '#4f3021');
  line('M162 4 V88 L158 91', '#ae7648', 1.2);
  fill('M0 0 H158 V91 H0Z', gradient([0, 0], [155, 94], [
    [0, '#e2a96d'], [0.08, '#845331'], [0.32, '#422618'], [0.72, '#855134'], [1, '#4d3020'],
  ]));
  line('M0.7 90 V0.7 H157 M157 0 V90 H0.7', '#3f2618', 1.4);
  line('M3 88 V3 H155', '#ecc696b0', 1.25);
  line('M6 84 V6 H152 V85Z', '#321d13', 1.4);
  fill('M8 8 H150 V83 H8Z', '#dfcfac');
  fill('M11 15 H147 V76 H11Z', '#eee2bf');
  line('M11 15 H147 V76 H11Z', '#a39072', 0.62);
  fill('M13 19 H145 V72 H13Z', '#503a29');
  if (photo.naturalWidth) ctx.drawImage(photo, 13, 19, 132, 53);
  fill('M13 19 H94 L52 72 H13Z', gradient([13, 19], [104, 73], [
    [0, '#fff1ce2a'], [0.76, '#ffeed005'], [1, '#ffeac500'],
  ]));
  ctx.restore();
}

function bouquet(paint) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  const rand = random(8);
  const stems = [
    [-42, -88, '#668344'], [-29, -125, '#69814f'], [-9, -117, '#56734e'],
    [11, -147, '#687e4e'], [25, -119, '#567b3d'], [43, -94, '#436e43'],
    [-43, -66, '#647d45'], [-16, -82, '#557a42'], [18, -78, '#5f8646'],
  ];
  ctx.save();
  ctx.translate(...deskPoint(743, 155));
  ctx.scale(stillLifeScale, stillLifeScale);
  ellipse(8, 4, 33, 6.5, '#31180775', deskSlope);

  // The stems show through both the glass and water.
  for (const [x, y, color] of stems) {
    line(`M${x * -0.27},-7 Q${x * 0.2},-61 ${x},${y}`, '#37472a6b', 2.7);
    line(`M${x * -0.27 + 0.7},-7 Q${x * 0.2 + 0.7},-61 ${x + 0.7},${y}`, color, 1.5);
  }

  const leaves = [
    [-5, -52, -2.24, 24, 6], [1, -52, -0.62, 32, 9], [-13, -64, -2.52, 39, 10],
    [7, -71, -0.68, 43, 12], [14, -87, -0.3, 30, 8], [-18, -90, -2.27, 32, 8],
    [-30, -99, -2.86, 22, 6], [13, -66, 0.2, 29, 8], [-4, -79, -1.77, 26, 9],
    [26, -90, -0.45, 24, 6], [-7, -53, 1.09, 17, 5],
  ];
  for (const [x, y, angle, length, breadth] of leaves) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    fill(`M0 0 C${length * 0.34} ${-breadth} ${length * 0.7} ${-breadth} ${length} 0
      C${length * 0.79} ${breadth * 0.63} ${length * 0.35} ${breadth} 0 0Z`,
      gradient([length * 0.15, -breadth], [length * 0.66, breadth], [
        [0, '#8f9c62'], [0.29, '#547441'], [0.63, '#33532b'], [1, '#283e22'],
      ]));
    line(`M1 0 Q${length * 0.46} -2 ${length - 1} 0`, '#a4b57482', 0.7);
    for (let i = 1; i <= 3; i++) {
      const t = i * length / 5;
      line(`M${t} -1 l${length * 0.16} ${-breadth * 0.57} M${t} -1 l${length * 0.2} ${breadth * 0.53}`,
        '#a6aa7359', 0.48);
    }
    ctx.restore();
  }

  function blossom(x, y, size, colors, layers) {
    const [shade, middle, edge, center] = colors;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.9);
    for (let ring = 0; ring < layers; ring++) {
      const petals = layers < 3 ? 5 : 8 - ring;
      const reach = size * (1 - ring * 0.22);
      ctx.save();
      ctx.rotate(rand() * 2);
      for (let i = 0; i < petals; i++) {
        ctx.rotate(Math.PI * 2 / petals);
        const tip = reach * (1 + rand() * 0.22);
        const breadth = reach * (0.36 + rand() * 0.18);
        const path = `M0 2 C${-breadth} ${-tip * 0.29} ${-breadth * 1.36} ${-tip} ${-breadth * 0.47} ${-tip}
          Q${-breadth * 0.17} ${-tip * 1.15} 0 ${-tip * 1.02}
          Q${breadth * 0.72} ${-tip * 1.14} ${breadth} ${-tip * 0.84}
          C${breadth * 0.96} ${-tip * 0.53} ${breadth * 0.45} ${-tip * 0.26} 0 2Z`;
        fill(path, gradient([0, 0], [-breadth, -tip], [
          [0, shade], [0.48, middle], [0.85, edge], [1, middle],
        ]));
        line(`M0 -1 Q${-breadth * 0.57} ${-tip * 0.57} ${-breadth * 0.4} ${-tip * 0.88}`,
          '#fff9e939', 0.6);
      }
      ctx.restore();
    }
    ellipse(0, 0, size * 0.14, size * 0.13, center);
    ctx.restore();
  }

  const lavender = ['#674776', '#a58aba', '#dfc9ed', '#d5c191'];
  const softPurple = ['#896d9a', '#bc9ece', '#f1d6f0', '#c4a5c2'];
  const ivory = ['#929274', '#e9e0c4', '#fff9e5', '#cbad69'];
  const flowers = [
    [13, -144, 5.4, lavender, 2], [7, -131, 5.5, softPurple, 2], [17, -129, 6.1, lavender, 2],
    [25, -124, 7.1, softPurple, 2], [10, -120, 7.4, lavender, 2], [17, -113, 9.6, softPurple, 2],
    [-25, -110, 9, ivory, 3], [-34, -89, 14.5, lavender, 3], [-44, -83, 8, softPurple, 2],
    [26, -92, 12, softPurple, 3], [40, -88, 7.5, lavender, 2],
    [10, -81, 13.1, ivory, 3], [-21, -72, 12.5, ivory, 3], [-32, -61, 6, ivory, 2],
    [-9, -94, 12, softPurple, 3], [2, -105, 8.4, ivory, 2],
  ];
  for (const flower of flowers) blossom(...flower);

  const jar = 'M-12 -61 C-10 -54 -11 -49 -17 -44 Q-23 -39 -23 -29 L-23 -11 C-22 -2 -16 2 -5 3 H9 C21 2 24 -4 24 -14 V-29 Q24 -39 17 -45 Q10 -52 12 -61Z';
  fill(jar, gradient([-23, -27], [24, -23], [
    [0, '#d3ded5a0'], [0.12, '#faf9e984'], [0.25, '#89956830'], [0.48, '#dbe7c417'],
    [0.77, '#ebf3d745'], [0.91, '#e3efdfb0'], [1, '#8a9c7bad'],
  ]));
  clipped(jar, () => {
    fill('M-27 -30 Q0 -23 28 -31 V8 H-27Z', gradient([0, -28], [0, 5], [
      [0, '#c8ddb54a'], [0.37, '#d1dbac38'], [1, '#e4dfb87b'],
    ]));
    line('M-24 -29 Q-3 -23 22 -29', '#fff6d28d', 0.95);
    line('M-17 -38 Q-23 -21 -18 -8 Q-11 -1 9 -2 M18 -36 Q22 -20 18 -7',
      '#fcf8dfad', 2.2);
    line('M-12 -48 Q-18 -31 -16 -17 M14 -42 Q19 -25 16 -15 M-16 -2 Q-12 2 7 2',
      '#fffbe8a3', 0.9);
  });
  line(jar, '#859074a6', 0.85);
  ellipse(0, -61, 13, 2.1, '#fff0c973', -0.02);
  line('M-12 -60 Q0 -55 12 -60', '#eef4d9ac', 0.92);
  ctx.restore();
}

function typewriter(paint) {
  const { fill, line, ellipse, gradient } = paint;
  const left = 0;
  const right = 133;
  const back = 0;
  const { front, back: ramp, high: top, low: lip } = keybed;
  const baseLeft = machinePoint(left, front);
  const baseRight = machinePoint(right, front);
  const frontLeft = machinePoint(left, front, lip);
  const frontRight = machinePoint(right, front, lip);
  const rampLeft = machinePoint(left, ramp, top);
  const rampRight = machinePoint(right, ramp, top);
  const backLeft = machinePoint(left, back, top + 5);
  const backRight = machinePoint(right, back, top + 5);
  const [x, y] = machinePoint(66, 49);
  ellipse(x + 1, y + 4, 96, 42, '#31190e46', deskSlope);

  fill(polygon(machinePoint(left, back), backLeft, rampLeft, frontLeft, baseLeft),
    gradient(backLeft, baseLeft, [[0, '#30291f'], [0.55, '#514337'], [1, '#221b15']]));
  fill(polygon(frontLeft, frontRight, baseRight, baseLeft),
    gradient(frontLeft, baseRight, [[0, '#382f23'], [0.6, '#2b231b'], [1, '#574333']]));
  fill(polygon(backLeft, backRight, rampRight, rampLeft),
    gradient(backLeft, rampRight, [[0, '#55493b'], [0.5, '#322920'], [1, '#4b3d2d']]));
  fill(polygon(rampLeft, rampRight, frontRight, frontLeft),
    gradient(rampLeft, frontRight, [[0, '#392e23'], [0.48, '#45382a'], [1, '#221b14']]));
  line(`M${backLeft} L${rampLeft} L${frontLeft} L${frontRight}`, '#b7a2829f', 1);
  line(`M${baseLeft} L${baseRight}`, '#302217', 1.2);

  for (const u of [37, 94]) {
    const [spoolX, spoolY] = machinePoint(u, 34, 27);
    ellipse(spoolX, spoolY + 1, 19, 6.4, '#201912', deskSlope);
    ellipse(spoolX, spoolY - 1, 16.7, 5.3, '#6c5b45', deskSlope);
    ellipse(spoolX, spoolY - 1.1, 14.5, 4.2, '#332820', deskSlope);
    ellipse(spoolX, spoolY - 1.4, 3.1, 1.8, '#8e7858', deskSlope);
  }

  for (let row = 0; row < 4; row++) {
    const depth = 49 + row * 11.8;
    line(`M${keyPoint(9, depth + 4)} L${keyPoint(124, depth + 4)}`,
      '#241b14', 2.25);
    for (let key = 0; key < 11; key++) {
      const across = 15 + row * 1.85 + key * 9.6;
      const [keyX, keyY] = keyPoint(across, depth);
      ellipse(keyX, keyY + 1.6, 4, 2.6, '#221911', deskSlope);
      ellipse(keyX, keyY, 3.8, 2.45, '#b6a079', deskSlope);
      ellipse(keyX, keyY - 0.1, 3, 1.7, '#4d3c2b', deskSlope);
      line(`M${keyX - 0.8},${keyY + 0.2} l1.3,-0.45`, '#dfc59cbb', 0.51);
    }
  }
  const bar = `M${machinePoint(40, 94, 12)} L${machinePoint(98, 94, 12)}`;
  line(bar, '#211910', 5.2);
  line(bar, '#958061', 3.1);
  line(bar, '#453829', 1.65);
  line(`M${machinePoint(13, 97, 10)} L${machinePoint(122, 97, 10)}`, '#ae957268', 0.7);
}

function carriage(paint) {
  const { line, ellipse } = paint;
  const left = machinePoint(5, 25, 31);
  const right = machinePoint(127, 25, 31);
  const roller = `M${left} L${right}`;
  line(roller, '#271d15', 10);
  line(`M${left[0]},${left[1] - 2.6} L${right[0]},${right[1] - 2.6}`, '#6b5944', 3);
  for (const [x, y] of [left, right]) {
    ellipse(x, y, 4.25, 7.1, '#392a20', deskSlope);
    ellipse(x - 1.9, y, 1.8, 4.1, '#b9a58487', deskSlope);
  }
  line(`M${left} q-6,-12 -22,-8`, '#bca583', 1.7);
}

function twill(ctx) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 176;
  const cloth = brush(sample.getContext('2d'));
  const rand = random(733);
  for (let i = 0; i < 1900; i++) {
    const x = rand() * sample.width;
    const y = rand() * sample.height;
    const length = 0.9 + rand() * 2.5;
    cloth.line(`M${x},${y} l${length},${i % 3 ? -length * 0.44 : length * 0.94}`,
      ['#e5bc7b5c', '#4b391f5c', '#fff0a36e', '#31251b48', '#9476536d'][i % 5],
      0.35 + rand() * 0.7);
  }
  return ctx.createPattern(sample, 'repeat');
}

function chair(paint, front = false) {
  const { fill, line, ellipse, gradient } = paint;
  const varnish = gradient([719, 416], [880, 449], [
    [0, '#38291f'], [0.38, '#5b3c29'], [0.64, '#97633f'], [1, '#aa6e43'],
  ]);
  if (!front) {
    ellipse(804, 513, 105, 11, '#5b41255b', -0.04);
    fill('M751 439 Q757 421 801 415 Q840 412 872 421 Q894 435 852 455 Q793 475 751 439Z', varnish);
    line('M766 453 L759 532 M840 458 L830 532 M863 444 L861 523', '#573a2b', 9.1);
    line('M764 455 L757 532 M837 466 L828 532 M861 447 L860 525', '#bc835494', 1.5);
    return;
  }
  line('M854 399 C882 409 899 431 873 447 Q844 467 821 464', '#4a2b1c', 15);
  line('M854 397 C881 408 894 432 869 446 Q845 461 822 460', '#a76b41', 10);
  line('M855 394 C883 411 886 431 869 442 Q847 459 822 456', '#dead70', 3);
  line('M871 446 L863 518 M831 463 L824 529', '#814d2e', 6);
  line('M873 448 L865 519 M833 465 L826 529', '#bd885ca8', 1.6);
}

function bulb(paint, tilt, intensity) {
  const { ctx, fill, line, ellipse, gradient, wash, clipped } = paint;
  ctx.save();
  ctx.translate(741, 281);
  ctx.rotate(tilt);

  wash(8, -62, 119, '#ffb54e', 0.40 + intensity * 0.20);
  wash(16, -56, 75, '#fff2ab', 0.29 * intensity);
  const shade = 'M-39 -28 L-41 -108 C-41 -133 -24 -152 1 -153 C27 -154 43 -135 43 -111 L42 -29 Q3 -11 -39 -28Z';
  fill(shade, gradient([-45, -89], [47, -77], [
    [0, '#774424'], [0.1, '#b37332'], [0.23, '#d28d46'], [0.37, '#93541e'],
    [0.52, '#d28d3b'], [0.76, '#b27331'], [0.92, '#8b4b1e'], [1, '#663917'],
  ]));
  clipped(shade, () => {
    fill('M-45 -147 H46 V-15 H-45Z', gradient([0, -154], [0, -15], [
      [0, '#f7dfa17a'], [0.23, '#6b3b246e'], [0.47, '#53290f08'], [0.91, '#ffd8876e'], [1, '#fde7a3ba'],
    ]));
    const rand = random(69);
    for (let i = 0; i < 105; i++) {
      const x = -44 + rand() * 90;
      const y = -153 + rand() * 57;
      line(`M${x},${y} q4,0 ${2 + rand() * 11},${-1 - rand() * 4}`,
        i % 2 ? '#fff3c825' : '#28180a24', 0.6 + rand());
    }
    fill('M-34 -111 Q4 -100 35 -112 L35 -41 Q3 -27 -33 -38Z',
      gradient([-32, -70], [38, -70], [
        [0, '#ffe1a5bb'], [0.08, '#ad602493'], [0.37, '#673517b5'], [0.57, '#de833a53'],
        [0.88, '#995523a5'], [1, '#ffda8c89'],
      ]));
    line('M-34 -110 Q5 -100 35 -113 M-34 -38 Q1 -28 35 -41', '#fff2ba95', 1.4);
    line('M-33 -109 L-32 -42 M34 -111 L34 -44', '#ffefb8d4', 1.8);
    line('M-24 -102 L-23 -47 M25 -104 L25 -48', '#ffc6687f', 0.94);
    line('M-38 -111 Q-38 -132 -24 -142 M-25 -138 L-22 -140', '#fff5c89d', 2.4);
    line('M-35 -105 L-35 -46 M38 -108 L38 -45', '#ffdf9ebc', 1.3);

    wash(5, -76, 47, '#ff9f26', intensity * 0.96);
    wash(5, -73, 29, '#ffdc83', intensity * 0.91);
    ctx.save();
    ctx.shadowColor = '#ff951e';
    ctx.shadowBlur = 17;
    line('M-3 -110 V-101 L10 -96 -6 -90 10 -84 -6 -78 10 -73 -6 -67 10 -61 -5 -55 9 -49 V-42',
      intensity > 0.65 ? '#fffdbf' : '#ffcd74', 2.25);
    ctx.restore();
    line('M-5 -111 L-5 -100 M9 -43 L9 -35', '#fff3ae', 1.6);
  });
  line(shade, '#603b225c', 1.0);
  fill('M-40 -32 Q0 -22 43 -36 L41 -6 Q3 10 -36 0Z',
    gradient([-41, -16], [42, -14], [
      [0, '#775638'], [0.15, '#b89464'], [0.38, '#88603a'], [0.66, '#6a482d'], [1, '#45301e'],
    ]));
  line('M-39 -30 Q2 -21 42 -34 M-38 -25 Q4 -16 42 -29', '#f4ca8e88', 1.55);
  line('M-36 -16 Q4 -8 40 -20 M-36 -10 Q4 -1 41 -14 M-35 -4 Q4 4 41 -8', '#4b311a82', 1.1);
  ellipse(4, 0, 36, 5, '#dbb47d', -0.13);
  line('M-24 0 l-2,-6 M-10 3 l-1,-7 M8 2 v-7 M23 -1 v-6 M33 -4 v-5', '#fff0b4bc', 2.0);
  ctx.restore();
}

function glove(paint, x, y, angle, pinch) {
  const { ctx, fill, line, ellipse, gradient } = paint;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fill('M19 -9 L27 -11 29 11 19 9Z', '#463326');
  line('M25 -9 L26 9', '#a48254', 0.9);
  ellipse(30, -1, 1.7, 1.35, '#4b3525');
  const grip = pinch
    ? 'M19 -8 Q12 -10 8 -7 L1 -4 Q-3 -2 0 1 L6 0 Q1 4 3 6 L9 8 Q14 11 19 8Z'
    : 'M19 -8 Q13 -10 7 -6 L0 -3 Q-4 0 0 2 L8 1 Q4 4 6 6 Q13 11 19 8Z';
  fill(grip, gradient([1, -6], [19, 9], [[0, '#e5bd85'], [0.53, '#bc925d'], [1, '#855b37']]));
  line('M1 -1 Q5 -1 9 -3 M7 3 l5,-2 M9 6 l4,-2', '#7653369b', 0.82);
  ctx.restore();
}

function writer(paint, fabric, pose) {
  const { fill, line, ellipse, gradient } = paint;
  const trousers = 'M749 414 Q730 407 697 406 661 399 655 430 L642 523 693 539 704 461 Q766 480 813 470 L843 447Z';
  fill(trousers, gradient([676, 415], [783, 505], [
    [0, '#67543d'], [0.42, '#4c4030'], [1, '#28261e'],
  ]));
  fill(trousers, fabric);
  line('M664 428 Q691 424 720 438 Q763 462 804 452 M671 452 L653 512',
    '#a0906892', 1.4);
  line('M678 406 Q711 398 737 419 T792 445', '#a088565b', 2.4);

  const coat = 'M716 309 C717 287 735 274 769 268 C794 264 807 272 821 288 Q839 313 847 356 L861 432 Q869 454 850 464 Q815 483 771 477 Q744 467 739 444 L716 376 Q704 337 716 309Z';
  fill(coat, gradient([702, 310], [874, 439], [
    [0, '#a5894d'], [0.28, '#a98a50'], [0.43, '#b69a62'], [0.64, '#907240'],
    [0.86, '#655033'], [1, '#54442d'],
  ]));
  fill(coat, fabric);
  line('M722 315 Q710 357 734 395 L754 454 Q765 475 793 477', '#5e482d9d', 1.7);
  line('M764 287 Q817 278 835 332 L853 414 Q858 434 851 446', '#ddb8768f', 1.0);
  line('M746 360 Q758 387 764 411 Q778 442 785 468 M754 355 Q772 391 783 433',
    '#624b3187', 1.3);
  fill('M718 294 Q747 279 780 269 C786 268 801 277 784 287 Q759 304 729 304Z', '#76582f');
  fill('M725 289 Q750 276 778 271 Q794 274 779 283 Q749 302 725 297Z', '#513b23');
  line('M722 297 Q747 305 784 283 M723 291 Q747 279 777 271', '#c4a567b8', 1.15);
  ellipse(754, 278, 29, 12, '#b69a61', -0.22);

  const rightX = pose.right[0] - writerOffset;
  const rightY = pose.right[1];
  const farSleeve = `M729 325 Q708 311 ${rightX + 23},${rightY - 4}
    L${rightX + 18},${rightY + 12} Q695 338 722 352Z`;
  fill(farSleeve, gradient([647, 300], [728, 352], [[0, '#977649'], [0.45, '#866235'], [1, '#684c2a']]));
  fill(farSleeve, fabric);
  glove(paint, rightX, rightY, 0.37, false);

  const handX = pose.left[0] - writerOffset;
  const handY = pose.left[1];
  const raisedForearm = clamp((335 - handY) / 145);
  const elbowX = mix(623, 678, ease((pose.left[0] - 405) / 200)) + 17 * raisedForearm;
  const elbowY = 349 - raisedForearm * 26;
  const cuffAngle = Math.atan2(elbowY - handY, elbowX - handX);
  const along = [Math.cos(cuffAngle), Math.sin(cuffAngle)];
  const wrist = [handX + along[0] * 25, handY + along[1] * 25];
  const cuff = (amount) => [wrist[0] - along[1] * amount, wrist[1] + along[0] * amount];
  const sleeve = `M750 307 C736 296 713 305 692 311 L${elbowX},${elbowY - 18}
    Q${elbowX - 27},${elbowY - 17} ${cuff(-10)}
    L${cuff(10)}
    Q${elbowX - 36},${elbowY + 14} ${elbowX - 6},${elbowY + 16}
    Q704 360 739 353 C765 348 768 319 750 307Z`;
  fill(sleeve, gradient([681, 303], [697, 355], [
    [0, '#b99c65'], [0.44, '#a48650'], [0.73, '#8e7042'], [1, '#745733'],
  ]));
  fill(sleeve, fabric);
  line(sleeve, '#6a502d9f', 1.2);
  line(`M${cuff(4)} Q${elbowX - 43},${elbowY - 4} ${elbowX - 14},${elbowY + 8}
    Q${elbowX + 3},${elbowY + 17} ${elbowX + 10},${elbowY - 3} M698 338 Q716 334 727 327`,
    '#684e2d9d', 1.48);
  line('M710 313 Q743 301 751 318', '#dfbc807d', 1.2);

  glove(paint, handX, handY, cuffAngle, pose.holding);
  bulb(paint, pose.tilt, pose.light);
}

function edgeLight(paint) {
  const { ctx, gradient } = paint;
  ctx.fillStyle = gradient([0, 0], [0, height], [
    [0, '#f8f4e6dc'], [0.13, '#f6f1e000'], [0.79, '#f4ecda00'], [0.91, '#f5edda60'], [1, '#f3ecdbec'],
  ]);
  ctx.fillRect(0, 0, width, height);
}

function writerAction(seconds) {
  const phase = (from, to) => ease((seconds - from) / (to - from));
  const typing = phase(0.06, 0.38) * (1 - phase(2.38, 2.72));
  const pickUp = phase(2.65, 3.41);
  const extract = phase(3.49, 4.13);
  const across = phase(4.13, 5.26);
  const lower = phase(5.26, 5.69);
  const returnToKeys = phase(5.75, 6.61);
  const holding = seconds >= 3.41 && seconds < 5.74;

  const leftTap = Math.sin(seconds * 17) ** 4 * typing;
  const rightTap = Math.sin(seconds * 19 + 1.3) ** 4 * typing;
  const [leftX, leftY] = keyPoint(45 - 5 * leftTap, 72.6);
  const [rightX, rightY] = keyPoint(88 + 4 * rightTap, 60.8);
  const nearKeys = [leftX, leftY - 3 + leftTap * 3.4];
  const right = [rightX, rightY - 3 + rightTap * 2.9];

  const advances = [0.24, 0.87, 1.47, 2.13];
  const feed = advances.reduce((total, mark) => total + phase(mark, mark + 0.37), 0) / advances.length;
  const next = seconds >= 6.25;
  const length = next ? 18 * phase(6.25, 7.04) : mix(18, paperLength, feed);
  const threaded = paperPoint(paperFeed, paperUpright, [0, -length]);
  const ink = next ? 0 : clamp((seconds - 0.21) / 2.33);

  const top = paperPoint(paperFeed, paperUpright, [0, -paperLength]);
  const gripped = paperPoint(top, paperUpright, paperGrip);
  const stacked = paperPoint(pileTop, tabletopDepth, paperGrip);
  const raised = [gripped[0] - 7 * extract, gripped[1] - 47 * extract];
  const overPile = between(raised, [stacked[0] + 5, stacked[1] - 21], across);
  overPile[1] -= Math.sin(Math.PI * across) * 17;
  const grip = between(overPile, stacked, lower);
  const down = between(paperUpright, tabletopDepth, across);
  const carryOrigin = paperPoint(grip, down, [-paperGrip[0], -paperGrip[1]]);

  return {
    left: between(between(nearKeys, grip, pickUp), nearKeys, returnToKeys),
    right,
    holding,
    tilt: -0.28 + 0.06 * typing - 0.087 * pickUp * (1 - returnToKeys),
    light: 0.88 + (leftTap + rightTap) * 0.02,
    threaded,
    length,
    ink,
    across,
    lower,
    carryOrigin,
    down,
    inCarriage: seconds < 3.49 || next,
    carrying: seconds >= 3.49 && seconds < 5.69,
  };
}

function prepareScene(canvas, photo) {
  const backdrop = document.createElement('canvas');
  backdrop.width = canvas.width;
  backdrop.height = canvas.height;
  const background = brush(backdrop.getContext('2d'));
  const art = brush(canvas.getContext('2d'));

  for (const painter of [background, art]) {
    painter.ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  room(background);
  willow(background);
  desk(background);
  loosePapers(background);
  pictureFrame(background, photo);
  bouquet(background);
  typewriter(background);
  const fabric = twill(art.ctx);

  return (seconds) => {
    const pose = writerAction(seconds);
    art.ctx.drawImage(backdrop, 0, 0, width, height);
    if (pose.inCarriage && pose.length > 0) {
      paper(art, pose.threaded, paperUpright, pose.length, pose.ink);
    }
    carriage(art);
    if (pose.carrying) {
      const [x, y] = between(machinePoint(28, 76), deskPoint(171, 142), pose.across);
      art.ctx.save();
      art.ctx.globalAlpha = (1 - pose.lower) * 0.48;
      art.ellipse(x, y, 35, 8, '#3f251e65', deskSlope);
      art.ctx.restore();
      paper(art, pose.carryOrigin, pose.down, paperLength, 1,
        (1 - pose.lower) * Math.sin(pose.across * Math.PI) * 7);
    }
    art.ctx.save();
    art.ctx.translate(writerOffset, 0);
    chair(art);
    writer(art, fabric, pose);
    chair(art, true);
    art.ctx.restore();
    edgeLight(art);
  };
}

const banner = document.querySelector('.tinkering-banner canvas');
const playback = document.querySelector('.tinkering-playback');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paint;
let loading = false;
let inView = false;
let paused = false;
let frame = 0;
let previousTime;
let elapsed = 0;

function tick(now) {
  previousTime ??= now;
  const delta = now - previousTime;
  if (delta >= 32) {
    elapsed = (elapsed + delta / 1000) % duration;
    paint(elapsed);
    previousTime = now;
  }
  frame = requestAnimationFrame(tick);
}

function syncPlayback() {
  if (!paint) return;
  playback.hidden = motion.matches;
  if (inView && !document.hidden && !paused && !motion.matches) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
  }
}

playback.addEventListener('click', () => {
  paused = !paused;
  playback.textContent = paused ? 'Play' : 'Pause';
  playback.setAttribute('aria-label', paused ? 'Play banner animation' : 'Pause banner animation');
  syncPlayback();
});
document.addEventListener('visibilitychange', syncPlayback);
motion.addEventListener('change', () => {
  if (paint) paint(motion.matches ? 7.25 : elapsed);
  syncPlayback();
});

// A hidden phone banner or an inactive theme never fetches the photo.
const visibility = new IntersectionObserver(async ([entry]) => {
  inView = entry.isIntersecting;
  if (inView && !loading) {
    loading = true;
    const photo = new Image();
    photo.src = banner.dataset.moneyball;
    // Keep the illustration available if the photo cannot be loaded.
    await photo.decode().catch(() => {});
    paint = prepareScene(banner, photo);
    paint(motion.matches ? 7.25 : elapsed);
  }
  syncPlayback();
});
visibility.observe(banner);
