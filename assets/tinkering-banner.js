const width = 1188;
const height = 528;
const deskLength = 804;
const deskDepth = 188;
const tabletopDepth = [0.78, 0.596];
const deskSlope = -0.164;
const writerOffset = -54;
const bulbSocket = [741, 281];
const filament = [5, -76];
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
const frameBase = deskPoint(595, 65);
const photoFrame = { width: 158, height: 91, lean: 0.14, thickness: 5 };
const latteBase = deskPoint(133, 45);
const vaseBase = deskPoint(743, 155);
const labBase = [293, 121];

function keyPoint(u, depth) {
  const part = (depth - keybed.back) / (keybed.front - keybed.back);
  return machinePoint(u, depth, mix(keybed.high, keybed.low, part) + 1.6);
}

const keyboard = ['234567890-=', 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,./'].flatMap((row, index) =>
  Array.from(row, (legend, column) => ({
    legend,
    point: keyPoint(15 + index * 1.85 + column * 9.6, 49 + index * 11.8),
    hand: column < 5 ? 'left' : 'right',
  })),
);
const spaceBar = { legend: ' ', point: machinePoint(69, 94, 12), hand: 'left' };
const typingLine = 'KEEP TINKERING';
const keystrokes = [0.16, 0.31, 0.47, 0.68, 0.82, 0.98, 1.12, 1.27, 1.44, 1.59, 1.74, 1.93, 2.11, 2.31]
  .map((at, index) => ({ at, key: keyboard.find(({ legend }) => legend === typingLine[index]) ?? spaceBar }));

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function brush(ctx) {
  // Every stroke in the scene wants round caps; set once instead of per line.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const shape = (path) => (path instanceof Path2D ? path : new Path2D(path));

  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(shape(path));
  }

  function line(path, color, weight = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke(shape(path));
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
    ctx.clip(shape(path));
    draw();
    ctx.restore();
  }

  return { ctx, fill, line, ellipse, gradient, wash, clipped };
}

function space(paint) {
  const { ctx, gradient, wash, ellipse } = paint;
  ctx.fillStyle = gradient([40, 0], [1010, height], [
    [0, '#090a0d'], [0.45, '#111116'], [0.72, '#0d0e12'], [1, '#08090c'],
  ]);
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(621, 245);
  ctx.rotate(-0.27);
  ctx.scale(1, 0.28);
  wash(0, 0, 710, '#3e3942', 0.14);
  ctx.restore();

  const rand = random(270);
  const light = ['#dae3ff', '#f2ddb1', '#a4b8df'];
  for (let i = 0; i < 59; i++) {
    const x = 11 + rand() * (width - 22);
    const y = 8 + rand() * (height - 16);
    const radius = 0.35 + rand() ** 2 * 1.04;
    ctx.globalAlpha = 0.29 + rand() * 0.55;
    if (radius > 1.12) wash(x, y, 4.6, light[i % light.length], 0.31);
    ellipse(x, y, radius, radius, light[i % light.length]);
  }
  ctx.globalAlpha = 1;
}

function shootingStar(paint, seconds) {
  const time = (seconds - 1) % 16;
  if (time <= 0 || time >= 0.92) return;

  const { ctx, ellipse, gradient, line, wash } = paint;
  const progress = time / 0.92;
  const head = [mix(920, 690, progress), mix(35, 91, progress)];
  const length = ease(progress * 4);
  const tail = [head[0] + 71 * length, head[1] - 17.3 * length];
  const trail = gradient(tail, head, [[0, '#a9c8ff00'], [0.62, '#a9c8ff72'], [1, '#fff4d5']]);
  ctx.save();
  ctx.globalAlpha = ease(progress * 9) * (1 - ease((progress - 0.6) / 0.4));
  line(`M${tail} L${head}`, trail, 1.1);
  wash(...head, 7, '#b8d6ff', 0.44);
  ellipse(...head, 1.3, 1.05, '#fff4d5', -0.24);
  ctx.restore();
}

function layer(w, h, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / h);
  return brush(ctx);
}

function placed(paint, origin, scale, draw, ...args) {
  const { ctx } = paint;
  ctx.save();
  ctx.translate(...origin);
  ctx.scale(scale, scale);
  draw(paint, ...args);
  ctx.restore();
}

// Caches a static region once, then blits it 1:1 each frame. Regions are in
// room coordinates (after placed() shifts); edges must land on whole device
// pixels at scales 1 and 1.5 (desktop/mobile), or the blit would resample.
function sprite(scale, region, draw) {
  const [x, y, w, h] = region;
  const part = layer(w, h, scale);
  part.ctx.translate(-x, -y);
  draw(part);
  return part.ctx.canvas;
}
const idleKeys = [510, 260, 190, 96];
const noKeysPressed = new Map();
const torsoRegion = [584, 258, 234, 284];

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
  const walnut = [[0, '#382017'], [0.48, '#66331d'], [0.77, '#542c1b'], [1, '#361911']];
  const dark = [[0, '#241713'], [0.56, '#47291c'], [1, '#301c14']];
  const top = [[0, '#542c1d'], [0.36, '#783617'], [0.66, '#b9612a'], [1, '#743517']];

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
    ctx.translate(bulbSocket[0] + writerOffset, bulbSocket[1] + 7);
    ctx.scale(1, 0.38);
    ctx.globalCompositeOperation = 'screen';
    wash(0, 0, 290, '#f37d28', 0.32);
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
  ctx.save();
  ctx.transform(1, deskSlope, down[0], down[1], ...origin);
  const sheet = `M0 0 H${paperWidth} Q${paperWidth + curl * 0.25},${length * 0.55} ${paperWidth},${length}
    Q${paperWidth * 0.55},${length + curl * 2} 0,${length} Q${-curl * 0.3},${length * 0.5} 0,0Z`;
  fill(sheet, gradient([0, 2], [paperWidth, length], [
    [0, '#f8eac6'], [0.54, '#ecdbad'], [1, '#d8bf8d'],
  ]));
  clipped(sheet, () => {
    ctx.font = '4.1px "Courier New", monospace';
    ctx.fillStyle = '#715744b5';
    const notes = ['SHOP NOTES', 'Check the fit.', 'Try the real part.', 'Watch what moves.'];
    notes.forEach((note, row) => ctx.fillText(note, 9, 14 + row * 8));
    ctx.fillStyle = '#51392a';
    ctx.fillText(typingLine.slice(0, ink), 9, 52);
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
  paper(paint, pileTop, tabletopDepth, paperLength, typingLine.length);
}

function pictureFrame(paint, photo) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  const { width, height, lean, thickness } = photoFrame;
  ellipse(frameBase[0] + 77, frameBase[1] - 11, 92, 8.5, '#32190b66', deskSlope);

  ctx.save();
  // Stand the frame on the desk with its top leaning away from the viewer.
  ctx.transform(1, deskSlope, lean, 1, ...frameBase);
  ctx.scale(stillLifeScale, stillLifeScale);
  ctx.translate(0, -height);
  fill(`M152 2 L${width} 2 ${width + thickness} 4 V90 L${width} ${height} 152 87Z`, '#4f3021');
  line('M162 4 V88 L158 91', '#ae7648', 1.2);
  const front = `M0 0 H${width} V${height} H0Z`;
  fill(front, gradient([0, 0], [155, 94], [
    [0, '#e2a96d'], [0.08, '#845331'], [0.32, '#422618'], [0.72, '#855134'], [1, '#4d3020'],
  ]));
  clipped(front, () => {
    const rand = random(53);
    for (let i = 0; i < 120; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const color = i % 2 ? '#df9e6651' : '#3d211866';
      const mark = y < 8 || y > 83 ? `h${8 + rand() * 32}` : `v${7 + rand() * 26}`;
      line(`M${x},${y} ${mark}`, color, 0.3 + rand() * 0.51);
    }
  });
  line('M1 1 L8 8 M157 1 L150 8 M1 90 L8 83 M157 90 L150 83', '#eaba7d73', 0.65);
  line('M0.7 90 V0.7 H157 M157 0 V90 H0.7', '#3f2618', 1.4);
  line('M3 88 V3 H155', '#ecc696b0', 1.25);
  line('M6 84 V6 H152 V85Z', '#321d13', 1.4);
  fill('M8 8 H150 V83 H8Z', '#dfcfac');
  fill('M11 15 H147 V76 H11Z', '#eee2bf');
  line('M11 15 H147 V76 H11Z', '#a39072', 0.62);
  fill('M13 19 H145 V72 H13Z', '#503a29');
  ctx.imageSmoothingQuality = 'high';
  if (photo.naturalWidth) ctx.drawImage(photo, 13, 19, 132, 53);
  fill('M13 19 H94 L52 72 H13Z', gradient([13, 19], [104, 73], [
    [0, '#fff1ce2a'], [0.76, '#ffeed005'], [1, '#ffeac500'],
  ]));
  ctx.restore();
}

const bouquetStems = [
  [-42, -88, '#668344'], [-29, -125, '#69814f'], [-9, -117, '#56734e'],
  [11, -147, '#687e4e'], [25, -119, '#567b3d'], [43, -94, '#436e43'],
  [-43, -66, '#647d45'], [-16, -82, '#557a42'], [18, -78, '#5f8646'],
];
// Stem curves never change (the breeze only rotates the context), so parse
// each path once and pre-split the body/sprig membership test.
const stemCurves = bouquetStems.map(([x, y]) =>
  new Path2D(`M${x * 0.044},-61 Q${x * 0.34},${mix(-61, y, 0.58)} ${x},${y}`));
const bodyStems = [];
const sprigStems = [];
bouquetStems.forEach(([x, y], index) =>
  (x > 0 && y <= -113 ? sprigStems : bodyStems).push(index));

function prepareBouquet(scale) {
  const body = layer(156, 169, scale);
  const sprig = layer(156, 169, scale);
  for (const part of [body, sprig]) part.ctx.translate(78, 169);
  const { ctx, fill, line, gradient } = body;
  const rand = random(8);
  const tall = ([x, y]) => x > 0 && y <= -113;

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

  function blossom({ ctx, fill, line, ellipse, gradient }, x, y, size, colors, layers) {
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
  for (const flower of flowers) blossom(tall(flower) ? sprig : body, ...flower);

  const bottle = layer(94, 81, scale);
  bottle.ctx.translate(45, 67);
  vase(bottle);
  return (paint, seconds, breeze) => {
    const ctx = paint.ctx;
    paint.ellipse(8, 4, 33, 6.5, '#31180775', deskSlope);
    paint.ellipse(4, 4, 14, 2.5, '#f5e4b66b', deskSlope);
    for (const [part, stems, angle] of [
      [body, bodyStems, breeze * 0.026],
      [sprig, sprigStems, breeze * 0.035 + Math.sin(seconds * 1.73 - 0.8) * 0.012],
    ]) {
      ctx.save();
      ctx.translate(0, -61);
      ctx.rotate(angle);
      ctx.translate(0, 61);
      for (const index of stems) {
        paint.line(stemCurves[index], '#37472a8c', 2.45);
        paint.line(stemCurves[index], bouquetStems[index][2], 1.25);
      }
      ctx.drawImage(part.ctx.canvas, -78, -169, 156, 169);
      ctx.restore();
    }
    ctx.drawImage(bottle.ctx.canvas, -45, -67, 94, 81);
  };
}

function vase(paint) {
  const { fill, line, ellipse, gradient, clipped } = paint;
  for (const [x, , color] of bouquetStems) {
    const curve = `M${x * -0.27},-7 Q${x * 0.13},-37 ${x * 0.044},-61`;
    line(curve, '#34442b82', 2.45);
    line(curve, color, 1.35);
  }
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
    line('M-21 -28 L-20 -12 M13 -8 Q18 -11 19 -17', '#fffbee91', 0.62);
  });
  line(jar, '#859074a6', 0.85);
  ellipse(0, -61, 13, 2.1, '#fff0c973', -0.02);
  line('M-12 -60 Q0 -55 12 -60', '#eef4d9ac', 0.92);
}

function iceCube(paint, x, y, size, angle, opacity) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.globalAlpha *= opacity;

  const outline = 'M-7 -3.8 Q-7.1 -4.4 -6.3 -4.8 L-1.9 -7.1 Q-1.4 -7.4 -0.7 -7.2 L5.2 -5.8 Q6.8 -5.5 7.4 -4.6 L7.8 -0.7 6.7 4.4 2.5 7.3 -4.5 5.5 -7.4 2.2Z';
  fill(outline, gradient([-7, -6], [6, 7], [
    [0, '#fbf7dc9f'], [0.28, '#dee4dd58'], [0.59, '#ccbaa960'], [0.76, '#77574493'], [1, '#e8cb9f96'],
  ]));
  fill('M-6.8 -4.2 L-1.5 -7.1 5.5 -5.5 7.4 -4.4 2.6 -1.4 -3.9 -1.9Z',
    gradient([-2, -8], [1, -1], [[0, '#f2fbecb5'], [0.38, '#e8edda55'], [0.76, '#c8d0c24a'], [1, '#fbf2d39c']]));
  fill('M2.6 -1.4 L7.4 -4.4 7.6 -0.7 6.7 4.4 2.5 7.3Z',
    gradient([3, -2], [6, 6], [[0, '#fff4cdbd'], [0.44, '#ba9e8063'], [0.81, '#46362758'], [1, '#e0c6a08a']]));
  clipped(outline, () => {
    fill('M-5 -4 L2 -6 5 -4 2.5 -2.5 -2.6 -2.8Z', '#e8f1e367');
    fill('M-4.3 -2.2 L-0.1 -1.6 -2.4 3.5 -4.9 1.1Z', '#f8e8c34f');
    line('M-4 -2 L-2.2 -0.6 -2.8 1.8 M-1.8 -6 L1.9 -5.4 3.4 -4.5', '#fffdf6ab', 0.34);
    ellipse(-2.8, 2.1, 0.39, 0.75, '#fbf8dbc2', 0.5);
    ellipse(0.7, 2.9, 0.28, 0.35, '#fffce6c5');
    ellipse(4.3, 0.3, 0.36, 0.43, '#f9efdab8');
  });
  line('M-6.1 -4.7 L-1.5 -7 3.1 -6 M-6.1 -3.9 L-3.8 -2 2.6 -1.4 6.1 -3.7 M2.6 -1.1 L2.5 6.1',
    '#fff8debe', 0.44);
  line('M-7.1 1.9 L-4.5 5.3 1.8 6.9 M6.8 0.4 L6 4.6', '#f3d5ab81', 0.41);
  ctx.restore();
}

function icedLatte(paint) {
  const { ctx, fill, line, ellipse, gradient, clipped, wash } = paint;
  const rand = random(172);
  const glass = 'M-22 -53 C-21 -59 -6 -62 5 -61.2 C15 -61 21.4 -58.2 22 -55 C21.8 -39 19.2 -15 17.3 -5.4 C16.4 1.9 -15.8 3 -17.4 -4.5 C-20 -17 -21.7 -37 -22 -53Z';
  const drink = 'M-20.4 -45 C-20 -33 -18 -15 -15.8 -7 Q-1 -0.2 15.8 -7 C17.7 -18 19.3 -33 20.3 -46 C13.5 -40 -11 -38 -20.4 -45Z';

  ctx.save();
  ctx.translate(8, 4);
  ctx.rotate(deskSlope);
  ctx.scale(1, 0.24);
  wash(0, 0, 29, '#190e0c', 0.65);
  wash(4, 0, 19, '#dbac78', 0.29);
  ctx.restore();

  fill(glass, gradient([-23, -52], [23, -42], [
    [0, '#c6d3db77'], [0.11, '#e1e1cf35'], [0.31, '#cad3da21'], [0.63, '#a8a8b91f'],
    [0.84, '#e9d6aa35'], [1, '#fff0ce9c'],
  ]));
  clipped(glass, () => {
    clipped(drink, () => {
      ctx.fillStyle = gradient([2, -46], [-3, -5], [
        [0, '#68361f'], [0.12, '#945332'], [0.26, '#a6623b'], [0.47, '#bf8257'],
        [0.69, '#d9ab81'], [0.87, '#e7c59c'], [1, '#edcfac'],
      ]);
      ctx.fillRect(-23, -49, 46, 51);
      fill('M-22 -39 C-13 -45 -20 -31 -10 -29 C-4 -27 -3 -38 5 -36 C11 -34 10 -30 15 -27 C18 -25 21 -28 23 -30 V-17 C18 -14 12 -22 7 -21 C-2 -20 2 -10 -7 -11 C-12 -12 -11 -23 -16 -21 L-22 -20Z',
        gradient([-4, -38], [3, -14], [[0, '#af663c14'], [0.38, '#e5ae7d76'], [0.75, '#f3d1a66f'], [1, '#f0d0a200']]));
      fill('M-22 -23 C-14 -31 -15 -15 -6 -16 C1 -17 -3 -28 9 -25 C16 -23 14 -16 23 -17 V-5 H-22Z',
        gradient([1, -27], [1, -7], [[0, '#e5ba8b03'], [0.48, '#f5d5a784'], [1, '#ffe4ad95']]));
      line('M-18.5 -27 Q-14 -30 -11 -25 C-7 -19 -4 -24 -2 -27 M1 -24 C6 -28 11 -27 14 -22 Q17 -17 19 -19',
        '#f6cfa97a', 0.68);
      line('M-15 -17 Q-13 -15 -10 -15 M7 -28 Q10 -30 13 -27', '#fce3b576', 0.36);
      ctx.fillStyle = gradient([-22, -24], [22, -24], [
        [0, '#51271969'], [0.12, '#f6d8a42e'], [0.3, '#fff6d01e'], [0.73, '#a1633021'], [1, '#5a302e6b'],
      ]);
      ctx.fillRect(-23, -49, 46, 51);
    });

    ellipse(0, -45.6, 20.2, 5.8, gradient([-19, -47], [18, -42], [
      [0, '#a56f4d'], [0.33, '#5e3224'], [0.68, '#864522'], [1, '#b88150'],
    ]), deskSlope);
    line('M-20 -44.9 C-15 -40.7 12 -41 19.6 -46.6', '#eaaf777e', 0.66);
    iceCube(paint, -1.8, -34.8, 0.84, 0.36, 0.57);
    iceCube(paint, 11.2, -47.2, 0.91, -0.49, 0.88);
    iceCube(paint, -10.7, -45.6, 1.12, -0.16, 0.97);
    iceCube(paint, 2.2, -42.1, 1.03, 0.11, 0.93);

    fill('M-21 -48 C-20.9 -33 -19.6 -17 -16.2 -7 L-14.4 -6.3 C-17 -24 -17.3 -35 -18.2 -48Z',
      gradient([-21, -24], [-15, -24], [[0, '#fff8decf'], [0.26, '#f7efce7d'], [1, '#fff5d900']]));
    fill('M14.6 -48 C14.7 -35 13.8 -19 12.3 -9 L16.4 -8 C17.8 -19 19.3 -33 19.7 -50Z',
      gradient([13, -25], [20, -25], [[0, '#fff5d900'], [0.55, '#fff0c27e'], [1, '#ffe5b90f']]));
    line('M-20 -47 Q-19.3 -28 -17.4 -13 M17.5 -43 Q16.9 -33 16 -28', '#fff4daac', 0.57);
    line('M-16.2 -9 C-10 -4 9 -4 16.2 -9 M-16 -3.7 Q-1 2.8 16 -5', '#fff2d2ab', 0.67);

    for (let i = 0; i < 57; i++) {
      const x = -19 + rand() * 38;
      const y = -46 + rand() * 39;
      const radius = 0.16 + rand() ** 3 * 0.98;
      ellipse(x + 0.12, y + radius * 0.36, radius, radius * 1.15, '#552f2863');
      ellipse(x, y, radius * 0.85, radius * 0.97, '#f9ead24b');
      ellipse(x - radius * 0.22, y - radius * 0.47, radius * 0.44, radius * 0.23, '#fff8e8e0');
    }
    line('M-15.9 -29.4 q.4 1.7 .4 3.3 M14.4 -24.8 q-.1 2.2 -.5 3.6 M-9.3 -12.1 q.3 1.6 .2 2.6',
      '#fbeece7f', 0.34);
  });

  line(glass, '#fbeed4a8', 0.58);
  line('M-21.9 -53 C-18.3 -58.9 -3.6 -62.3 8.5 -60.4 C15.1 -59.5 19.2 -57.5 21.4 -55.6',
    '#eceddbbd', 0.74);
  line('M-21.8 -52.6 C-15.4 -46.4 10 -47.5 21.8 -54.6', '#fff4d5e0', 0.96);
  line('M-18.8 -53.3 C-12 -48.8 10 -49.8 18.6 -54.6', '#fff4db73', 0.43);
  line('M-15 -4 Q-1 .4 13 -4.5 M-11.5 -1.5 Q.4 .7 10.2 -2.5', '#f4e2babc', 0.75);
}

function freeFlier(paint) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  const panel = [[5, -4], [36, -11], [62, -82], [31, -75]];
  const cell = (u, v) => between(between(panel[0], panel[1], u), between(panel[3], panel[2], u), v);
  const solar = polygon(...panel);
  line('M-1 9 L18 3 25 -8', '#263442', 5.2);
  line('M-2 8 L16 1 23 -8', '#adb8bc', 1.35);
  line('M20 -3 L24 -2 M21 -5 L25 -4', '#c09a6e', 0.65);
  fill(polygon(panel[2], [64, -81.4], [38.2, -10.1], [36.1, -9.6], panel[1]),
    gradient(panel[2], panel[1], [[0, '#a9b6ba'], [0.45, '#475967'], [1, '#222d39']]));
  fill(solar, gradient(panel[3], panel[1], [
    [0, '#425b79'], [0.29, '#283f61'], [0.52, '#1d2b47'], [0.74, '#12203b'], [1, '#1c2b46'],
  ]));
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      const v = row / 4;
      const u = column / 6;
      const tile = polygon(cell(u + 0.009, v + 0.01), cell(u + 0.157, v + 0.01),
        cell(u + 0.157, v + 0.237), cell(u + 0.009, v + 0.237));
      const colors = ['#284e748c', '#48658f49', '#152c4a9a', '#26375893'];
      fill(tile, colors[(row * row + column * 3 + row * column) % colors.length]);
      line(`M${cell(u + 0.022, v + 0.025)} L${cell(u + 0.14, v + 0.025)}`, '#8296b25e', 0.34);
      for (const trace of [0.038, 0.075, 0.112]) {
        line(`M${cell(u + trace, v + 0.028)} L${cell(u + trace, v + 0.219)}`, '#88a1c74b', 0.18);
      }
      line(`M${cell(u + 0.025, v + 0.121)} L${cell(u + 0.139, v + 0.121)}`, '#b9c8d65a', 0.21);
    }
  }
  line(solar, '#a5adb6', 1.2);
  line(`M${panel[3]} L${panel[2]} L${panel[1]}`, '#c2c4b8', 0.74);
  for (const v of [0.25, 0.5, 0.75]) line(`M${cell(0, v)} L${cell(1, v)}`, '#aeb8c693', 0.57);

  const front = [[-44, 12], [3, 8], [3, 50], [-44, 55]];
  const side = [front[1], [34, -1], [34, 40], front[2]];
  const top = [front[0], [-13, 3], side[1], front[1]];
  const chassis = polygon(...front);
  fill(polygon([-37, 55], [0, 50], [25, 43], [27, 51], [2, 60], [-36, 63]),
    gradient([-35, 54], [25, 60], [[0, '#788389'], [0.45, '#3d4a57'], [1, '#222a31']]));
  fill('M-34 57 L-2 53 V58 L-34 61Z M4 54 L24 47 24 49 4 56Z', '#222a33');
  line('M-36 58 L2 54 26 47 M-31 56 V62 M-14 54 V60 M3 53 V58', '#a1a391', 0.92);
  for (const x of [-30, -24, -18, -9]) line(`M${x},${59 - (x + 30) * 0.12} l4,-0.45`, '#656e73', 0.5);
  fill(polygon(...top), gradient(top[0], top[2], [[0, '#dedbcb'], [0.52, '#a4aba7'], [1, '#646f78']]));
  fill('M-33 11 L-9 4 5 3 -18 10Z', '#e7dbbe7d');
  fill('M11 7 L22 3 30 2 19 5Z', '#7c8990');
  fill(polygon(...side), gradient(side[0], side[2], [[0, '#819098'], [0.45, '#505d68'], [1, '#252f3b']]));
  fill(chassis, gradient(front[0], front[2], [
    [0, '#d4d3bf'], [0.15, '#b9c0b5'], [0.52, '#9ba9ac'], [0.79, '#82919a'], [1, '#6d7e8a'],
  ]));
  clipped(chassis, () => {
    const rand = random(426);
    for (let i = 0; i < 127; i++) {
      const x = -44 + rand() * 47;
      const y = 8 + rand() * 48;
      line(`M${x},${y} l${0.45 + rand() * 4},-0.25`, i % 2 ? '#eeead84f' : '#43556346', 0.37);
    }
  });
  fill('M-44 12 L3 8 1.8 11 -42 15Z', '#ece1c685');
  fill('M-44 53 L3 48 V50 L-44 55Z', '#465461c7');
  fill('M3 8 L5 9 5 49 3 50Z', '#404d5c');
  line(chassis, '#d1d0bf', 0.88);
  line('M3 9 L34 0 V40 L3 50 M-42 13 L2 9', '#cad1c28e', 0.68);
  fill('M-39 19 L-2 15 -1 44 -37 49 -39 47Z', '#4b5962');
  fill('M-38 20 L-3 16 V44 L-38 48Z', '#93a09d');
  fill('M-37 21 L-4 17 V43 L-37 47Z',
    gradient([-37, 21], [-3, 46], [[0, '#c2c9ba'], [0.48, '#929fa1'], [1, '#6c7e8b']]));
  line('M-37 46 V21 L-4 17 M-36 47 L-4 43 V18', '#dfe0cd99', 0.62);
  line('M-32 43 L-23 42 M-18 20 L-11 19 M-32 24 L-26 23', '#e5dfbf80', 0.35);
  fill('M7.5 12 L22 8 24 10 V25 L9 30 7.5 27Z', '#292f38');
  fill('M7.5 12 L22 8 23 9.3 8.3 13.2Z', '#a7afb0');
  fill('M8.3 13 L22.6 9.3 V23.8 L8.3 27.9Z', '#596b79');
  fill('M9.4 14.1 L21.5 10.9 V22.2 L9.4 25.7Z', '#283744');
  for (let i = 0; i < 6; i++) {
    const y = 15 + i * 1.51;
    line(`M10,${y} l10.8,-2.9`, '#a2b2b6b0', 0.46);
    line(`M10,${y + 0.48} l10.8,-2.9`, '#263541', 0.44);
  }
  fill('M12 32 L27 27 30 26.5 V39 L14 44 12 42Z', '#263644');
  fill('M12 32 L27 27 V39 L12 44Z',
    gradient([12, 32], [26, 38], [[0, '#8499a4'], [0.6, '#60727f'], [1, '#384959']]));
  line('M13.3 33 L25.8 28.6 V38 L13.3 42.2Z', '#c1beb58c', 0.52);
  line('M15 35 L24 32 M15 37 L22 34.7 M15 39 L20 37.3', '#272d3888', 0.33);
  line('M29 6 l1 11 q5 1 5 7', '#292f3b', 2.25);
  line('M29 6 l1 11 q5 1 5 7', '#b88053', 1.02);
  line('M29 6 l1 11 q3 0.5 4 4', '#e8aa6eab', 0.45);

  for (const [x, y] of [[-40, 16], [-1, 12], [-40, 50], [-1, 46], [7, 11], [31, 4], [30, 38]]) {
    ellipse(x + 0.16, y + 0.31, 1.51, 1.47, '#29374696');
    ellipse(x, y, 1.17, 1.24, '#667580');
    line(`M${x - 0.52},${y + 0.44} l1.15,-0.94`, '#c4c5af', 0.38);
  }
  line('M-30 7 V-3 M-32 -3 H-28', '#9aabae', 1.17);
  ellipse(-30, -3.9, 2.25, 0.92, '#c9cec4');
  line('M-30 6.4 V-3.6', '#e1dec9', 0.51);
  ctx.save();
  ctx.translate(-33, 29);
  ctx.rotate(-0.1);
  ctx.font = '600 4.95px system-ui, sans-serif';
  ctx.fillStyle = '#283a47';
  ctx.fillText('TARS', 0, 0);
  ctx.restore();
  ellipse(-11.6, 34.85, 5.4, 4.94, '#394b5a8f', -0.15);
  ellipse(-12, 34, 5.02, 4.61, gradient([-16, 30], [-8, 38], [[0, '#c0ceca'], [0.37, '#738e9b'], [1, '#344451']]), -0.16);
  ellipse(-12, 34, 4.03, 3.54, '#21303c', -0.16);
  ellipse(-12, 34, 2.65, 2.33, gradient([-14, 32], [-10, 37], [[0, '#526f87'], [0.55, '#1a314d'], [1, '#162331']]), -0.15);
  ellipse(-12.9, 33.03, 1.1, 0.43, '#acd2dbbe', -0.36);
  ellipse(-11.2, 34.95, 0.35, 0.27, '#83a6c5b6');
  ellipse(-29, 39, 0.88, 0.81, '#d2b882');
}

function typewriter(paint) {
  const { fill, line, ellipse, gradient, clipped } = paint;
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
  const enamel = polygon(backLeft, backRight, rampRight, rampLeft);
  fill(enamel,
    gradient(backLeft, rampRight, [[0, '#55493b'], [0.5, '#322920'], [1, '#4b3d2d']]));
  clipped(enamel, () => {
    const rand = random(42);
    for (let i = 0; i < 100; i++) {
      const [x, y] = machinePoint(rand() * right, rand() * ramp, top + 1);
      ellipse(x, y, 0.34 + rand() * 0.45, 0.22, i % 2 ? '#dfc49a29' : '#20160da1', deskSlope);
    }
  });
  fill(polygon(rampLeft, rampRight, frontRight, frontLeft),
    gradient(rampLeft, frontRight, [[0, '#392e23'], [0.48, '#45382a'], [1, '#221b14']]));
  line(`M${backLeft} L${rampLeft} L${frontLeft} L${frontRight}`, '#b7a2829f', 1);
  line(`M${baseLeft} L${baseRight}`, '#302217', 1.2);
  line(`M${machinePoint(11, 101, 4)} L${machinePoint(120, 101, 4)}`, '#876c508f', 0.6);

  for (const u of [37, 94]) {
    const [spoolX, spoolY] = machinePoint(u, 34, 27);
    ellipse(spoolX, spoolY + 1, 19, 6.4, '#201912', deskSlope);
    ellipse(spoolX, spoolY - 1, 16.7, 5.3, '#6c5b45', deskSlope);
    ellipse(spoolX, spoolY - 1.1, 14.5, 4.2, '#332820', deskSlope);
    ellipse(spoolX, spoolY - 1.4, 3.1, 1.8, '#8e7858', deskSlope);
    for (const side of [-1, 1]) {
      ellipse(spoolX + side * 8.3, spoolY - side * 1.4 - 1, 2.75, 1.18, '#201914', deskSlope);
    }
  }
  line(`M${machinePoint(48, 35, 28)} L${machinePoint(67, 30, 29)} L${machinePoint(83, 35, 28)}`,
    '#4e2323', 1.45);
  for (const u of [6, 127]) {
    const [x, y] = machinePoint(u, 38, 27);
    ellipse(x, y, 2.05, 1.26, '#b19b7c', deskSlope);
    line(`M${x - 1.3},${y + 0.4} l2.5,-0.65`, '#433124', 0.57);
  }

  for (let row = 0; row < 4; row++) {
    const depth = 49 + row * 11.8;
    line(`M${keyPoint(9, depth + 4)} L${keyPoint(124, depth + 4)}`,
      '#241b14', 2.25);
  }
  line(`M${machinePoint(13, 97, 10)} L${machinePoint(122, 97, 10)}`, '#ae957268', 0.7);
}

function drawKeyboard(paint, pressed) {
  const { ctx, line, ellipse } = paint;
  ctx.save();
  ctx.font = '3.1px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const key of keyboard) {
    const [x, y] = key.point;
    const drop = pressed.get(key) * 2.15 || 0;
    ellipse(x, y + 2.3, 4.15, 2.8, '#241b13', deskSlope);
    ellipse(x, y + drop, 3.72, 2.57, '#c9aa79', deskSlope);
    ellipse(x, y - 0.13 + drop, 3.05, 1.88, '#42352b', deskSlope);
    ctx.fillStyle = '#f0d8af';
    ctx.fillText(key.legend, x, y + drop, 4.4);
  }
  const [x, y] = spaceBar.point;
  const depth = pressed.get(spaceBar) * 2 || 0;
  const bar = (offset) => `M${x - 29},${y - 29 * deskSlope + offset} l58,${58 * deskSlope}`;
  line(bar(1.4), '#211910', 5.2);
  line(bar(depth), '#b39b74', 3.5);
  line(bar(depth), '#4e3b2d', 1.8);
  ctx.restore();
}

function returnLever(slide, pressed) {
  const [x, y] = machinePoint(5 + slide, 25, 31);
  return [x - 22 + pressed * 3, y - 8 + pressed * 5];
}

function carriage(paint, slide, lever) {
  const { line, ellipse } = paint;
  const left = machinePoint(5 + slide, 25, 31);
  const right = machinePoint(127 + slide, 25, 31);
  const roller = `M${left} L${right}`;
  line(roller, '#271d15', 10);
  line(`M${left[0]},${left[1] - 2.6} L${right[0]},${right[1] - 2.6}`, '#6b5944', 3);
  for (const [x, y] of [left, right]) {
    ellipse(x, y, 4.6, 7.2, '#37291d', deskSlope);
    ellipse(x - 1.7, y, 2.2, 5.4, '#78604a', deskSlope);
    line(`M${x - 1.9},${y - 3.3} v6.6 M${x + 0.5},${y - 4.2} v7.9`, '#c0a37a92', 0.52);
  }
  const tip = returnLever(slide, lever);
  line(`M${left} Q${left[0] - 6},${left[1] - 12 + lever * 4} ${tip}`, '#bca583', 1.9);
  ellipse(...tip, 3.6, 1.55, '#d0b38d', -0.4);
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
  const { fill, line, gradient } = paint;
  const varnish = gradient([719, 416], [880, 449], [
    [0, '#38291f'], [0.38, '#5b3c29'], [0.64, '#97633f'], [1, '#aa6e43'],
  ]);
  if (!front) {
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

// The bulb texture is seeded, so replay the RNG once and reuse the marks.
const bulbMarks = (() => {
  const rand = random(69);
  const marks = [];
  for (let i = 0; i < 105; i++) {
    marks.push([-44 + rand() * 90, -153 + rand() * 57, 2 + rand() * 11,
      -1 - rand() * 4, i % 2 ? '#fff3c825' : '#28180a24', 0.6 + rand()]);
  }
  return marks;
})();
const bulbShade = new Path2D('M-39 -28 L-41 -108 C-41 -133 -24 -152 1 -153 C27 -154 43 -135 43 -111 L42 -29 Q3 -11 -39 -28Z');

function bulb(paint, tilt, intensity) {
  const { ctx, fill, line, ellipse, gradient, wash, clipped } = paint;
  ctx.save();
  ctx.translate(...bulbSocket);
  ctx.rotate(tilt);

  const shade = bulbShade;
  fill(shade, gradient([-45, -89], [47, -77], [
    [0, '#774424'], [0.1, '#b37332'], [0.23, '#d28d46'], [0.37, '#93541e'],
    [0.52, '#d28d3b'], [0.76, '#b27331'], [0.92, '#8b4b1e'], [1, '#663917'],
  ]));
  clipped(shade, () => {
    fill('M-45 -147 H46 V-15 H-45Z', gradient([0, -154], [0, -15], [
      [0, '#f7dfa17a'], [0.23, '#6b3b246e'], [0.47, '#53290f08'], [0.91, '#ffd8876e'], [1, '#fde7a3ba'],
    ]));
    for (const [x, y, dx, dy, color, weight] of bulbMarks) {
      line(`M${x},${y} q4,0 ${dx},${dy}`, color, weight);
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

    wash(...filament, 50, '#ff9a21', intensity);
    wash(...filament, 32, '#ffd575', intensity);
    wash(...filament, 17, '#fff5c9', intensity * 0.74);
    ctx.save();
    ctx.shadowColor = '#ffbf44';
    ctx.shadowBlur = 19;
    line('M-3 -110 V-101 L10 -96 -6 -90 10 -84 -6 -78 10 -73 -6 -67 10 -61 -5 -55 9 -49 V-42',
      '#fffce1', 2.6);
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

function glove(paint, x, y, angle, pinch, press = 0) {
  const { ctx, fill, line, ellipse, gradient } = paint;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fill('M19 -9 L27 -11 29 11 19 9Z', '#463326');
  line('M25 -9 L26 9', '#a48254', 0.9);
  ellipse(30, -1, 1.7, 1.35, '#4b3525');
  const grip = pinch
    ? 'M19 -8 Q12 -10 8 -7 L1 -4 Q-3 -2 0 1 L6 0 Q1 4 3 6 L9 8 Q14 11 19 8Z'
    : `M19 -8 Q13 -10 8 -7 L2 -5 Q-3 -5 ${-4 * press},${-2 + 3 * press}
      Q0 4 5 1 Q1 6 5 6.5 Q6 9 10 8 Q13 11 19 8Z`;
  fill(grip, gradient([1, -6], [19, 9], [[0, '#e5bd85'], [0.53, '#bc925d'], [1, '#855b37']]));
  line(`M${1 - 2 * press},${1 + 1.8 * press} Q5 0 9 -3 M5 4 q3,-.8 6,-3 M9 7 l4,-2`, '#765336a9', 0.75);
  line('M5 -5 Q10 -7 14 -7 M12 4 l3,-2', '#fae0ae83', 0.65);
  ctx.restore();
}

function writerStatic(paint, fabric) {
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
}

// Vector helpers work in 2D and 3D alike.
const add = (a, b) => a.map((value, i) => value + b[i]);
const sub = (a, b) => a.map((value, i) => value - b[i]);
const scaled = (a, k) => a.map((value) => value * k);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const unit = (a) => scaled(a, 1 / (Math.hypot(...a) || 1));
const normal = (from, to) => { const [x, y] = unit(sub(to, from)); return [-y, x]; };

// The near arm, in writer coordinates plus depth into the scene. Bones keep
// their length in 3D and the drawing drops depth, so an arm reaching into the
// scene foreshortens instead of stretching. A far target rolls the shoulder
// forward a little, then gets a straight arm, never a longer one.
const leftShoulder = [738, 322, 0];
// Elbows hang down and tuck back beside the body.
const elbowPole = [0.3, 1, 0.5];
const keysDepth = 120;
const upperArm = 98;
const forearm = 82;
const palm = 25;
const shoulderRoll = 24;
const sleeveWidth = { shoulder: 20, elbow: 14, cuff: 11 };

function reachFor(target, depth) {
  const lower = forearm + palm;
  const goal = [...target, depth];
  const toward = sub(goal, leftShoulder);
  const roll = Math.min(shoulderRoll, Math.max(0, Math.hypot(...toward) - upperArm - lower));
  const shoulder = add(leftShoulder, scaled(unit(toward), roll));
  const offset = sub(goal, shoulder);
  const distance = Math.max(Math.abs(upperArm - lower) + 1,
    Math.min(Math.hypot(...offset), upperArm + lower - 0.5));
  const aim = unit(offset);
  const bendTo = unit(sub(elbowPole, scaled(aim, dot(elbowPole, aim))));
  // Law of cosines: how far along the reach line the elbow sits, and how far off it.
  const along = (upperArm ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const elbow = add(add(shoulder, scaled(aim, along)), scaled(bendTo, Math.sqrt(upperArm ** 2 - along ** 2)));
  const hand = add(shoulder, scaled(aim, distance));
  const wrist = add(elbow, scaled(unit(sub(hand, elbow)), forearm));
  const flat = (point) => point.slice(0, 2);
  return { shoulder: flat(shoulder), elbow: flat(elbow), hand: flat(hand), wrist: flat(wrist) };
}

// Where the line through a (along da) meets the line through b (along db).
function meet(a, da, b, db) {
  const cross = da[0] * db[1] - da[1] * db[0];
  if (Math.abs(cross) < 1e-3) return null;
  const t = ((b[0] - a[0]) * db[1] - (b[1] - a[1]) * db[0]) / cross;
  return add(a, scaled(da, t));
}

// One edge of the sleeve: round over the outside of the elbow, crease inside it.
function sleeveEdge({ shoulder: root, elbow, wrist }, side) {
  const { shoulder, elbow: bendWidth, cuff } = sleeveWidth;
  const upper = unit(sub(elbow, root));
  const lower = unit(sub(wrist, elbow));
  const n1 = scaled(normal(root, elbow), side);
  const n2 = scaled(normal(elbow, wrist), side);
  const start = add(root, scaled(n1, shoulder));
  const end = add(wrist, scaled(n2, cuff));
  const corner = meet(start, unit(sub(add(elbow, scaled(n1, bendWidth)), start)),
    end, unit(sub(add(elbow, scaled(n2, bendWidth)), end)));
  const fallback = add(elbow, scaled(unit(add(n1, n2)), bendWidth));
  if (!corner || Math.hypot(...sub(corner, elbow)) > bendWidth * 2.4) return { start, end, via: `L${fallback}` };
  if (dot(sub(corner, elbow), sub(upper, lower)) <= 0) return { start, end, via: `L${corner}`, crease: corner };
  const round = bendWidth * 1.3;
  return {
    start, end,
    via: `L${add(corner, scaled(upper, -round))} Q${corner} ${add(corner, scaled(lower, round))}`,
  };
}

// The sleeve's outline is open at the shoulder so the arm grows out of the coat.
function sleevePath(arm) {
  const top = sleeveEdge(arm, 1);
  const bottom = sleeveEdge(arm, -1);
  // The bottom edge runs wrist to shoulder, so walk its rounded elbow backward.
  const reverse = bottom.via.replace(/^L(\S+) Q(\S+) (\S+)$/, 'L$3 Q$2 $1');
  const outline = `M${top.start} ${top.via} L${top.end} L${bottom.end} ${reverse} L${bottom.start}`;
  return {
    outline,
    crease: top.crease ?? bottom.crease,
    shape: new Path2D(`${outline} A${sleeveWidth.shoulder},${sleeveWidth.shoulder} 0 0,0 ${top.start}Z`),
  };
}

function sleeveFolds(paint, { shoulder, elbow, wrist }, inner) {
  const { line } = paint;
  const upper = unit(sub(elbow, shoulder));
  const lower = unit(sub(wrist, elbow));
  const folded = clamp((1 - dot(upper, lower)) * 1.6);
  const n2 = normal(elbow, wrist);
  const band = add(wrist, scaled(lower, -5));
  line(`M${add(band, scaled(n2, sleeveWidth.cuff - 1))} L${add(band, scaled(n2, 1 - sleeveWidth.cuff))}`,
    '#5e462a9d', 1.3);
  if (inner && folded > 0.05) {
    // Cloth bunches on the inside of a bent elbow.
    const { ctx } = paint;
    ctx.save();
    ctx.globalAlpha *= folded;
    line(`M${add(inner, scaled(lower, 16))} Q${add(inner, scaled(lower, 4))} ${add(elbow, scaled(sub(inner, elbow), 0.2))}
      M${add(inner, scaled(upper, -18))} Q${add(inner, scaled(upper, -6))} ${add(elbow, scaled(sub(inner, elbow), 0.35))}`,
      '#5e462aa8', 1.3);
    ctx.restore();
  }
}

function writerArms(paint, fabric, pose) {
  const { fill, line, gradient, clipped } = paint;
  const rightX = pose.right[0] - writerOffset;
  const rightY = pose.right[1];
  const farSleeve = `M729 325 Q708 311 ${rightX + 23},${rightY - 4}
    L${rightX + 18},${rightY + 12} Q695 338 722 352Z`;
  fill(farSleeve, gradient([647, 300], [728, 352], [[0, '#977649'], [0.45, '#866235'], [1, '#684c2a']]));
  fill(farSleeve, fabric);
  glove(paint, rightX, rightY, 0.37, false, pose.rightPress);

  const arm = reachFor([pose.left[0] - writerOffset, pose.left[1]], pose.leftDepth);
  const { shoulder, elbow, wrist, hand } = arm;
  const { shape: sleeve, outline, crease } = sleevePath(arm);
  // Shade each segment as a cylinder across its own width (symmetric, so it
  // never flips as the arm swings); the halves meet where the elbow angle splits.
  const [tx, ty] = unit(add(unit(sub(elbow, shoulder)), unit(sub(wrist, elbow))));
  const at = (x, y) => [elbow[0] + tx * x - ty * y, elbow[1] + ty * x + tx * y];
  clipped(sleeve, () => {
    const { shoulder: root, elbow: bend, cuff } = sleeveWidth;
    for (const [from, to, side, half] of [[shoulder, elbow, -1, (root + bend) / 2], [elbow, wrist, 1, (bend + cuff) / 2]]) {
      const [nx, ny] = normal(from, to);
      const [mx, my] = between(from, to, 0.5);
      fill(polygon(at(0, -300), at(0, 300), at(300 * side, 300), at(300 * side, -300)),
        gradient([mx + nx * half, my + ny * half], [mx - nx * half, my - ny * half], [
          [0, '#6e5230'], [0.28, '#987a47'], [0.5, '#b29560'], [0.72, '#987a47'], [1, '#6e5230'],
        ]));
    }
    fill(sleeve, fabric);
  });
  line(outline, '#6a502d9f', 1.2);
  sleeveFolds(paint, arm, crease);
  glove(paint, ...hand, Math.atan2(elbow[1] - hand[1], elbow[0] - hand[0]), pose.holding, pose.leftPress);
}

function shadeRoom(paint, x, y) {
  const { ctx } = paint;
  const shadow = ctx.createRadialGradient(x, y, 12, x, y, 512);
  shadow.addColorStop(0, '#20170e00');
  shadow.addColorStop(0.2, '#19120c0a');
  shadow.addColorStop(0.48, '#15101443');
  shadow.addColorStop(0.76, '#0e0c108c');
  shadow.addColorStop(1, '#09090bc5');
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function edgeFade(paint) {
  const { ctx } = paint;
  ctx.save();
  ctx.scale(width, height);
  const vignette = ctx.createRadialGradient(0.52, 0.44, 0.13, 0.52, 0.44, 0.76);
  vignette.addColorStop(0, '#04040600');
  vignette.addColorStop(0.38, '#04040614');
  vignette.addColorStop(0.75, '#04040674');
  vignette.addColorStop(1, '#040406b8');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 1, 1);
  ctx.restore();
}

function writerAction(seconds) {
  const phase = (from, to) => ease((seconds - from) / (to - from));
  const leverReach = phase(2.39, 2.63);
  const lineReturn = phase(2.63, 2.89);
  const pickUp = phase(2.9, 3.41);
  const gripsLever = seconds >= 2.63 && seconds < 2.9;
  const extract = phase(3.49, 4.13);
  const across = phase(4.13, 5.26);
  const lower = phase(5.26, 5.69);
  // The pile is out of arm's reach: the hand lets go at full stretch and the
  // sheet glides the rest of the way while the hand returns to the keys.
  const letGo = 4.62;
  const returnToKeys = phase(letGo + 0.08, letGo + 0.95);
  const holding = seconds >= 3.41 && seconds < letGo;

  const pressed = new Map();
  const hands = {
    left: { home: keyPoint(45, 72.6), reach: 0, press: 0 },
    right: { home: keyPoint(88, 60.8), reach: 0, press: 0 },
  };
  for (const hand of Object.values(hands)) {
    hand.home[1] -= 4;
    hand.point = hand.home;
  }
  let typed = 0;
  let travel = 0;
  for (const { at, key } of keystrokes) {
    if (seconds >= at) typed++;
    travel += phase(at + 0.015, at + 0.07);
    const pressure = phase(at - 0.028, at + 0.019) * (1 - phase(at + 0.025, at + 0.093));
    const reach = phase(at - 0.083, at) * (1 - phase(at + 0.034, at + 0.115));
    if (pressure) pressed.set(key, pressure);
    const hand = hands[key.hand];
    if (reach > hand.reach) {
      const [x, y] = key.point;
      hand.reach = reach;
      hand.press = pressure;
      hand.point = between(hand.home, [x + 1, y - 3 + pressure * 5.15], reach);
    }
  }

  const slide = -travel * 1.65 * (1 - lineReturn);
  const lever = Math.sin(lineReturn * Math.PI);
  const next = seconds >= 6.25;
  const length = next ? 62 * phase(6.25, 7.04) : mix(62, paperLength, lineReturn);
  const threaded = paperPoint(paperFeed, paperUpright, [slide, -length]);
  const ink = next ? 0 : typed;

  const top = paperPoint(paperFeed, paperUpright, [0, -paperLength]);
  const gripped = paperPoint(top, paperUpright, paperGrip);
  const stacked = paperPoint(pileTop, tabletopDepth, paperGrip);
  const raised = [gripped[0] - 7 * extract, gripped[1] - 47 * extract];
  const overPile = between(raised, [stacked[0] + 5, stacked[1] - 21], across);
  overPile[1] -= Math.sin(Math.PI * across) * 17;
  const grip = between(overPile, stacked, lower);
  const down = between(paperUpright, tabletopDepth, across);
  const carryOrigin = paperPoint(grip, down, [-paperGrip[0], -paperGrip[1]]);
  const nearKeys = hands.left.point;
  // Hands travel in shallow arcs, lifting clear of the keys, not in straight lines.
  const lift = (amount, height) => [0, -Math.sin(Math.PI * amount) * height];
  const atLever = add(between(nearKeys, returnLever(slide, lever), leverReach), lift(leverReach, 10));
  const left = add(between(between(atLever, grip, pickUp), nearKeys, returnToKeys), lift(returnToKeys, 18));

  return {
    left,
    // Typing reaches into the scene; the lever, sheet, and pile sit beside the writer.
    leftDepth: keysDepth * (1 - leverReach * (1 - returnToKeys)),
    right: hands.right.point,
    leftPress: hands.left.press,
    rightPress: hands.right.press,
    pressed,
    slide,
    lever,
    holding,
    // The hand must be on the lever or the sheet, so the arm has to reach it.
    touching: holding || gripsLever,
    tilt: -0.28 + 0.036 * (hands.left.reach + hands.right.reach) - 0.087 * pickUp * (1 - returnToKeys),
    light: 0.88,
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

function prepareScene(canvas, photo, labOffset) {
  const scale = canvas.width / width;
  const background = layer(width, height, scale);
  const foreground = layer(width, height, scale);
  const room = layer(width, height, scale);
  const art = brush(canvas.getContext('2d'));
  art.ctx.scale(scale, canvas.height / height);

  space(background);
  desk(foreground);
  loosePapers(foreground);
  placed(foreground, latteBase, 1, icedLatte);
  pictureFrame(foreground, photo);
  typewriter(foreground);
  const fabric = twill(room.ctx);
  const keyboardIdle = sprite(scale, idleKeys, (part) => drawKeyboard(part, noKeysPressed));
  const torso = sprite(scale, torsoRegion, (part) =>
    placed(part, [writerOffset, 0], 1, (paint) => writerStatic(paint, fabric)));
  const flowers = prepareBouquet(scale);
  const labX = labBase[0] + labOffset;
  const lab = layer(124, 153, scale);
  lab.ctx.save();
  lab.ctx.translate(54, 85);
  freeFlier(lab);
  lab.ctx.restore();
  lab.ctx.globalCompositeOperation = 'source-atop';
  lab.ctx.fillStyle = '#0b0d143d';
  lab.ctx.fillRect(0, 0, 124, 153);

  return (seconds, animate = true) => {
    const pose = writerAction(seconds % duration);
    const breeze = Math.sin(seconds * 0.88) * 0.63 + Math.sin(seconds * 1.57 - 0.9) * 0.34;
    const cos = Math.cos(pose.tilt);
    const sin = Math.sin(pose.tilt);
    const [u, v] = filament;
    const lightX = bulbSocket[0] + writerOffset + u * cos - v * sin;
    const lightY = bulbSocket[1] + u * sin + v * cos;
    art.ctx.drawImage(background.ctx.canvas, 0, 0, width, height);
    art.wash(lightX, lightY, 236, '#d67823', 0.3 * pose.light);
    if (animate) shootingStar(art, seconds);
    placed(art, [labX + Math.sin(seconds * 0.47) * 4, labBase[1] + Math.sin(seconds * 0.7) * 3], 0.82, (paint) => {
      paint.ctx.rotate(Math.sin(seconds * 0.53 - 0.2) * 0.048);
      paint.ctx.drawImage(lab.ctx.canvas, -54, -85, 124, 153);
    });
    room.ctx.globalCompositeOperation = 'copy';
    room.ctx.drawImage(foreground.ctx.canvas, 0, 0, width, height);
    room.ctx.globalCompositeOperation = 'source-over';
    placed(room, vaseBase, stillLifeScale, flowers, seconds, breeze);
    if (pose.pressed.size) drawKeyboard(room, pose.pressed);
    else room.ctx.drawImage(keyboardIdle, ...idleKeys);
    if (pose.inCarriage && pose.length > 0) {
      paper(room, pose.threaded, paperUpright, pose.length, pose.ink);
    }
    carriage(room, pose.slide, pose.lever);
    if (pose.carrying) {
      const [x, y] = between(machinePoint(28, 76), deskPoint(171, 142), pose.across);
      room.ctx.save();
      room.ctx.globalAlpha = (1 - pose.lower) * 0.48;
      room.ellipse(x, y, 35, 8, '#3f251e65', deskSlope);
      room.ctx.restore();
      paper(room, pose.carryOrigin, pose.down, paperLength, typingLine.length,
        (1 - pose.lower) * Math.sin(pose.across * Math.PI) * 7);
    }
    placed(room, [writerOffset, 0], 1, (paint) => {
      chair(paint);
    });
    room.ctx.drawImage(torso, ...torsoRegion);
    placed(room, [writerOffset, 0], 1, (paint) => {
      writerArms(paint, fabric, pose);
    });
    placed(room, [writerOffset, 0], 1, (paint) => {
      chair(paint, true);
    });
    shadeRoom(room, lightX, lightY);
    art.ctx.drawImage(room.ctx.canvas, 0, 0, width, height);
    art.wash(lightX, lightY, 86, '#ffc46b', 0.33 * pose.light);
    placed(art, [writerOffset, 0], 1, bulb, pose.tilt, pose.light);
    edgeFade(art);
  };
}

function writingList() {
  const list = document.createElement('ul');
  list.className = 'tinkering-writing-list';
  const posts = document.querySelectorAll('.home > .post-list > .post-list-item');
  for (const post of posts) {
    const source = post.querySelector('.post-link');
    const entry = document.createElement('li');
    const link = document.createElement('a');
    link.href = source.href;
    link.textContent = source.textContent.trim();
    entry.append(link);
    const date = post.querySelector('time');
    if (date) {
      const time = document.createElement('time');
      time.dateTime = date.dateTime;
      time.textContent = date.textContent.trim().replace(/\s+/g, ' ');
      entry.append(time);
    }
    list.append(entry);
  }
  return list;
}

function objectCloseUp(key) {
  const scale = Math.min(devicePixelRatio, 2);
  const paint = layer(320, 244, scale);
  const { ctx, gradient, wash } = paint;
  ctx.fillStyle = gradient([30, 5], [291, 242], [[0, '#27283b'], [0.56, '#181d2c'], [1, '#0e1220']]);
  ctx.fillRect(0, 0, 320, 244);
  wash(156, 85, 151, '#8b776d', 0.55);
  const descriptions = {
    latte: 'A clear glass with espresso, milk, and ice',
    flowers: 'White and purple flowers in a clear glass vase',
    tars: 'A Tars Discovery free-flier with a metal enclosure and a blue solar array',
  };
  if (key === 'tars') {
    for (const [x, y] of [[30, 46], [270, 30], [64, 181], [287, 151], [239, 209], [116, 44]]) {
      paint.ellipse(x, y, 0.55, 0.55, '#e3e7ff83');
    }
    placed(paint, [153, 138], 1.43, freeFlier);
  } else {
    ctx.save();
    ctx.translate(160, 203);
    ctx.scale(1, 0.18);
    wash(0, 0, 124, '#5d4d45', 0.53);
    ctx.restore();
    if (key === 'latte') placed(paint, [160, 204], 2.85, icedLatte);
    else placed(paint, [160, 204], 1.13, prepareBouquet(scale * 1.13), 0, 0);
  }
  ctx.canvas.setAttribute('role', 'img');
  ctx.canvas.setAttribute('aria-label', descriptions[key]);
  return ctx.canvas;
}

const hotspots = {
  space: { bounds: [0, 0, width, height] },
  tars: {
    bounds: [labBase[0] - 47, labBase[1] - 74, 107, 133],
    clip: 'polygon(4% 51%, 39% 43%, 64% 5%, 100% 0%, 78% 53%, 78% 84%, 39% 98%, 2% 97%)',
  },
  latte: { bounds: [latteBase[0] - 28, latteBase[1] - 64, 56, 68] },
  writing: {
    bounds: [...pileTop, paperWidth, paperLength + 8],
    transform: `matrix(1, ${deskSlope}, ${tabletopDepth[0]}, ${tabletopDepth[1]}, 0, 0)`,
  },
  writer: {
    bounds: [595, 112, 225, 407],
    clip: 'polygon(3% 11%, 10% 3%, 34% 1%, 45% 11%, 49% 34%, 63% 41%, 80% 55%, 95% 76%, 97% 93%, 57% 96%, 31% 98%, 8% 96%, 15% 76%, 38% 75%, 25% 52%, 25% 39%, 11% 38%)',
  },
  photo: {
    bounds: [
      frameBase[0] - photoFrame.height * photoFrame.lean * stillLifeScale,
      frameBase[1] - photoFrame.height * stillLifeScale,
      (photoFrame.width + photoFrame.thickness) * stillLifeScale,
      photoFrame.height * stillLifeScale,
    ],
    transform: `matrix(1, ${deskSlope}, ${photoFrame.lean}, 1, 0, 0)`,
  },
  flowers: {
    bounds: [vaseBase[0] - 57, vaseBase[1] - 166, 114, 172],
    clip: 'polygon(28% 5%, 70% 0%, 99% 38%, 96% 56%, 64% 71%, 73% 85%, 75% 100%, 26% 100%, 25% 84%, 37% 73%, 6% 61%, 0% 36%)',
  },
};

const banner = document.querySelector('.tinkering-banner canvas');
const figure = banner.closest('figure');
const desktopAnchor = figure.nextElementSibling;
const home = document.getElementById('home-index');
const desktopSize = [banner.width, banner.height];
const mobile = matchMedia('(max-width: 768px)');
const objects = document.querySelectorAll('.tinkering-object');
const detail = document.getElementById('tinkering-detail');
const detailTitle = document.getElementById('tinkering-detail-title');
const detailBody = detail.querySelector('.tinkering-detail-content');
const detailCache = new Map();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paint;
let photo;
let inView = false;
let frame = 0;
let previousTime;
let elapsed = 0;
let opener;

function tick(now) {
  previousTime ??= now;
  const delta = now - previousTime;
  if (delta >= 32) {
    elapsed += delta / 1000;
    paint(elapsed);
    previousTime = now;
  }
  frame = requestAnimationFrame(tick);
}

function syncPlayback() {
  if (!paint) return;
  if (inView && !document.hidden && !motion.matches && !detail.open) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
  }
}

function placeBanner() {
  // Move the existing scene so visual order and keyboard order stay aligned.
  (mobile.matches ? home : desktopAnchor).before(figure);
  [banner.width, banner.height] = mobile.matches ? [width, height] : desktopSize;
  figure.hidden = false;
  objects.forEach(positionObject);
  if (paint) renderScene();
}

function renderScene() {
  paint = prepareScene(banner, photo, labHorizontalOffset());
  paint(motion.matches ? 7.25 : elapsed, !motion.matches);
}

function labHorizontalOffset() {
  return mobile.matches ? 34 : 0;
}

function positionObject(button) {
  const key = button.dataset.object;
  const { bounds: [x, y, w, h], transform, clip } = hotspots[key];
  const offset = key === 'tars' ? labHorizontalOffset() : 0;
  Object.assign(button.style, {
    left: `${(x + offset) / width * 100}%`,
    top: `${y / height * 100}%`,
    width: `${w / width * 100}%`,
    height: `${h / height * 100}%`,
    transform: transform || '',
    clipPath: clip || '',
  });
}

function getDetail(key) {
  if (detailCache.has(key)) return detailCache.get(key);
  let element;
  const template = document.getElementById(`tinkering-${key}-template`);
  if (template) {
    element = template.content.firstElementChild.cloneNode(true);
    if (key === 'tars') element.prepend(objectCloseUp(key));
  } else if (key === 'writing') {
    element = writingList();
  } else {
    element = objectCloseUp(key);
  }
  detailCache.set(key, element);
  return element;
}

function openDetail(button) {
  const origin = button.getBoundingClientRect();
  const key = button.dataset.object;
  const content = getDetail(key);
  opener = button;
  detail.dataset.object = key;
  detailTitle.textContent = button.dataset.title || '';
  detailTitle.hidden = key === 'space';
  detail.setAttribute('aria-labelledby', key === 'space' ? content.id : detailTitle.id);
  detailBody.replaceChildren(content);
  detail.showModal();
  syncPlayback();
  if (key === 'photo' && !content.srcset) {
    // Show the framed photo immediately, then upgrade it for a high-density display.
    content.decode().then(() => { content.srcset = content.dataset.srcset; }).catch(() => {});
  }
  if (!motion.matches && key !== 'space') {
    const destination = detail.getBoundingClientRect();
    const x = origin.x + origin.width / 2 - destination.x - destination.width / 2;
    const y = origin.y + origin.height / 2 - destination.y - destination.height / 2;
    const scale = Math.min(origin.width / destination.width, origin.height / destination.height);
    detail.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0.8 }, { transform: 'none', opacity: 1 }],
      { duration: 280, easing: 'cubic-bezier(.22,.72,.26,1)' },
    );
  }
}

for (const button of objects) {
  button.addEventListener('pointermove', (event) => {
    if (button.dataset.object === 'space' || motion.matches || event.pointerType !== 'mouse') return;
    const bounds = button.getBoundingClientRect();
    const across = clamp((event.clientX - bounds.left) / bounds.width);
    button.style.setProperty('--tinkering-glare', `${(1 - across) * 100}%`);
  });
  button.addEventListener('click', () => openDetail(button));
}

// The phone banner's down-arrow glides to the homepage instead of jumping.
const nextLink = figure.querySelector('.tinkering-next');
let scrollAnimation = 0;

function stopScrollGlide() {
  if (scrollAnimation) cancelAnimationFrame(scrollAnimation);
  scrollAnimation = 0;
  window.removeEventListener('wheel', stopScrollGlide);
  window.removeEventListener('touchstart', stopScrollGlide);
  window.removeEventListener('keydown', cancelGlideOnScrollKeys);
}

function cancelGlideOnScrollKeys(event) {
  if ([' ', 'Spacebar', 'PageUp', 'PageDown', 'Home', 'End',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    stopScrollGlide();
  }
}

nextLink?.addEventListener('click', (event) => {
  // Honor reduced motion: keep the instant fragment jump.
  if (motion.matches) return;
  // Leave modified and non-primary clicks to the anchor (open in new tab).
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  stopScrollGlide();
  const from = window.scrollY;
  const to = home.getBoundingClientRect().top + from;
  const start = performance.now();
  const glideMs = 1400;
  const glide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  // A swipe, tap, wheel, or scroll key mid-glide hands control back.
  window.addEventListener('wheel', stopScrollGlide, { passive: true });
  window.addEventListener('touchstart', stopScrollGlide, { passive: true });
  window.addEventListener('keydown', cancelGlideOnScrollKeys);
  let lastY = from;
  const step = (now) => {
    const progress = Math.min((now - start) / glideMs, 1);
    // Abort if the reader scrolled by another path (scrollbar drag, etc.).
    if (Math.abs(window.scrollY - lastY) > 2) {
      stopScrollGlide();
      return;
    }
    window.scrollTo(0, from + (to - from) * glide(progress));
    lastY = window.scrollY;
    if (progress < 1) {
      scrollAnimation = requestAnimationFrame(step);
    } else {
      stopScrollGlide();
      history.replaceState(null, '', '#home-index');
      home.focus({ preventScroll: true });
    }
  };
  scrollAnimation = requestAnimationFrame(step);
});
detail.addEventListener('click', (event) => {
  if (event.target === detail) detail.close();
});
detail.addEventListener('close', () => {
  if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
  // Close-ups re-render deterministically in milliseconds; don't retain them.
  // (The closed dialog keeps its DOM, so drop the nodes too, not just the map.)
  detailCache.clear();
  detailBody.replaceChildren();
  syncPlayback();
});

document.addEventListener('visibilitychange', syncPlayback);
motion.addEventListener('change', () => {
  if (paint) paint(motion.matches ? 7.25 : elapsed, !motion.matches);
  syncPlayback();
});

placeBanner();
mobile.addEventListener('change', placeBanner);

// Invisible banners never fetch the photo or start the animation.
const visibility = new IntersectionObserver(async ([entry]) => {
  inView = entry.isIntersecting;
  if (!inView && detail.open && !banner.offsetWidth) detail.close();
  if (inView && !photo) {
    photo = new Image();
    photo.src = banner.dataset.moneyball;
    // Keep the illustration available if the photo cannot be loaded.
    await photo.decode().catch(() => {});
    renderScene();
    if (typeof detail.showModal === 'function') {
      for (const button of objects) {
        if (button.dataset.object === 'photo' && !photo.naturalWidth) continue;
        button.hidden = false;
      }
    }
  }
  syncPlayback();
});
visibility.observe(banner);
