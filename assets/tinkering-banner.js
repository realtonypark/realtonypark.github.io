const width = 1320;
const height = 528;

const mix = (a, b, amount) => a + (b - a) * amount;
const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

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
  wash(766, 230, 416, '#fff5d7', 0.93);
  wash(163, 390, 265, '#d9d9be', 0.65);
  wash(1228, 325, 279, '#f8eddb', 0.85);

  // Let the brush marks wind around the bulb, as if the room had been painted in oils.
  const oils = ['#fffef4', '#fff9e7', '#fdf1d5', '#b6a481', '#bfb39c', '#ad9785'];
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 11200; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const angle = Math.atan2((y - 235) * 1.25, x - 766) + 1.48 + Math.sin(x / 157) * 0.26;
    const length = 12 + rand() * 62;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    line(`M${x},${y} q${dx * 0.49 - dy * 0.15},${dy * 0.49 + dx * 0.15} ${dx},${dy}`,
      oils[Math.floor(rand() * oils.length)], 0.4 + rand() * 2.65);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(671, 457);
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
  const outline = `M${corners.join(' L')}Z`;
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
  const { ctx, fill, line, ellipse, wash } = paint;
  const walnut = [[0, '#432418'], [0.48, '#763a22'], [0.77, '#66361e'], [1, '#421d12']];
  const dark = [[0, '#331d16'], [0.56, '#5d3424'], [1, '#3d2418']];
  const top = [[0, '#542c1d'], [0.36, '#783617'], [0.66, '#a55125'], [1, '#743517']];

  wood(paint, [[913, 245], [1068, 323], [1070, 501], [919, 421]], dark, 17, 660);
  wood(paint, [[1068, 323], [1176, 306], [1144, 465], [1070, 501]], walnut, 23, 530);
  wood(paint, [[154, 313], [248, 417], [251, 555], [186, 499]], dark, 46, 480);
  wood(paint, [[248, 412], [426, 377], [439, 512], [251, 555]], walnut, 9, 530);
  line('M278 443 L411 412 418 498 281 532Z M1095 352 L1159 334 1138 451 1092 472Z',
    '#2d120bd9', 2.7);
  line('M281 446 L408 417 M1098 355 L1156 339', '#d17c454a', 1.3);
  ellipse(351, 466, 5.1, 2.9, '#452515', -0.22);
  ellipse(350, 464, 4.6, 2.3, '#dda64c', -0.22);
  ellipse(1121, 399, 4.8, 2.8, '#482311', -0.24);
  ellipse(1120, 397, 4.1, 2.2, '#edb859', -0.24);

  wood(paint, [[149, 313], [978, 180], [1202, 301], [244, 426]], top, 31, 2830);
  ctx.save();
  ctx.translate(748, 309);
  ctx.scale(1, 0.38);
  wash(0, 0, 358, '#ef931c', 0.29);
  ctx.restore();

  fill('M244 424 L1202 298 1198 310 248 443Z',
    paint.gradient([246, 428], [1090, 319], [[0, '#673921'], [0.5, '#98502b'], [1, '#a5582b']]));
  fill('M149 312 L244 423 248 443 151 324Z', '#54301e');
  line('M151 314 L245 425 1200 299', '#f4af656f', 1.8);
  line('M249 440 L1197 309', '#3d1909', 2.3);
}

function loosePapers(paint) {
  const { ctx, fill, line, ellipse, gradient, clipped } = paint;
  const rand = random(19);
  ellipse(398, 388, 65, 11, '#32180657', -0.15);
  for (let i = 12; i >= 0; i--) {
    const y = i * 0.9;
    fill(`M${353 + i % 3},${340 + y} L${454 + i % 4},${333 + y} 442,${378 + y} 333,${389 + y}Z`,
      i % 2 ? '#dac69c' : '#e9d8ad');
    line(`M333,${389 + y} L442,${378 + y}`, '#7c624d50', 0.7);
  }
  const sheet = 'M350 340 L456 327 438 376 328 388Z';
  fill(sheet, gradient([342, 346], [455, 384], [[0, '#f5e8bf'], [1, '#e2cc98']]));
  clipped(sheet, () => {
    ctx.globalAlpha = 0.63;
    for (let row = 0; row < 8; row++) {
      let x = 352 + rand() * 9;
      const y = 354 + row * 3.6;
      for (let i = 0; i < 11; i++) {
        const end = x + 1.4 + rand() * 5.6;
        line(`M${x},${y - (x - 352) * 0.109} L${end},${y - (end - 352) * 0.109}`, '#685849', 0.52);
        x = end + rand() * 3.4 + 1.4;
      }
    }
    ctx.globalAlpha = 1;
  });
}

function pictureFrame(paint, photo) {
  const { ctx, fill, line, ellipse, gradient } = paint;
  ellipse(981, 239, 95, 9, '#32190b66', -0.16);
  fill('M1013 182 L1043 169 1062 224 1044 237 1022 230Z', '#462616');
  line('M1043 170 L1062 224 1045 235', '#af7c45', 2.3);

  ctx.save();
  ctx.transform(1, -0.134, 0.105, 1, 885, 155);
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
  ctx.translate(1110, 279);
  ellipse(8, 4, 33, 6.5, '#31180775', -0.14);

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
  ellipse(589, 362, 87, 19, '#34160daa', -0.22);
  fill('M488 358 L611 325 680 348 573 396Z', '#2b1f17');
  fill('M498 339 L574 364 673 340 677 351 574 388 488 359Z', '#31271e');
  fill('M488 356 L573 385 679 345 681 351 572 395 487 364Z',
    gradient([495, 369], [652, 347], [[0, '#4d3c30'], [0.55, '#261e17'], [1, '#5e4030']]));
  fill('M498 341 L510 303 593 284 630 299 669 346 574 383Z',
    gradient([502, 305], [632, 372], [[0, '#49362a'], [0.48, '#231e18'], [1, '#51402d']]));
  line('M500 342 L573 373 662 343 M491 358 L573 386 676 350', '#a289649c', 1.2);

  fill('M512 307 L586 290 614 304 596 319 545 330Z', '#251c15');
  ellipse(553, 314, 27, 9, '#827053', -0.20);
  ellipse(553, 312, 25, 8, '#352b20', -0.20);
  ellipse(553, 310, 19.5, 5.2, '#918270', -0.20);
  ellipse(562, 308, 20, 5.5, '#352c20', -0.20);
  line('M527 317 Q548 325 578 312 M506 309 L491 318', '#c2ae8996', 1.6);

  for (let row = 0; row < 4; row++) {
    const x = 545 + row * 7.2;
    const y = 335 + row * 8.3;
    line(`M${x - 7},${y + 4} l79,-18`, '#564637', 4);
    for (let key = 0; key < 10 - (row === 3 ? 2 : 0); key++) {
      const keyX = x + key * 8.25;
      const keyY = y - key * 1.91;
      ellipse(keyX, keyY + 1.7, 4.2, 3.2, '#211810', -0.22);
      ellipse(keyX, keyY, 3.95, 2.3, '#b29a6e', -0.23);
      ellipse(keyX, keyY - 0.12, 3.0, 1.66, '#403328', -0.23);
      line(`M${keyX - .66},${keyY + .34} l1.3,-.55`, '#e1cba390', 0.59);
    }
  }
  line('M581 365 Q602 362 633 353', '#a08155', 3.5);
  line('M581 365 Q602 362 633 353', '#34291e', 2.1);
}

function paperInCarriage(paint, lift, typed) {
  const { fill, line, ellipse, gradient, clipped } = paint;
  const rand = random(76);
  const y = 305 - lift * 84;
  const x = 526 - lift * 16;
  const top = `M518 313 L${x},${y} Q${x + 28},${y - 3} ${x + 66},${y - 12} L590 291Z`;
  fill(top, gradient([520, y], [590, 310], [[0, '#fbebbc'], [0.53, '#f0dca6'], [1, '#c5a16a']]));
  line(`M${x},${y} Q${x + 28},${y - 3} ${x + 66},${y - 12}`, '#fff3c6', 0.8);

  clipped(top, () => {
    for (let row = 0; row < 7; row++) {
      const rowY = y + (row + 1) * mix(2.7, 4.1, lift);
      for (let syllable = 0; syllable < 11; syllable++) {
        const px = x + 9 + syllable * 4;
        const length = 1 + rand() * 2.6;
        if ((row < 4 || row < 4 + typed * 3) && rand() > 0.21) {
          line(`M${px},${rowY - syllable * 0.58} l${length},-${length * 0.14}`, '#78634f89', 0.6);
        }
      }
    }
  });

  line('M506 309 L601 286', '#291e16', 10.8);
  line('M506 306 L601 283', '#64513c', 4.4);
  ellipse(506, 307, 4.3, 7.8, '#33281d', -0.35);
  ellipse(601, 283, 4.6, 7.9, '#35281d', -0.35);
  line('M505 305 Q497 298 491 303', '#b6a581', 1.8);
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

function writer(paint, fabric, reach, punch, lift, intensity) {
  const { ctx, fill, line, ellipse, gradient } = paint;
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

  // The right hand is visible through the gap between the two sleeves.
  const tap = 6 * punch;
  fill(`M721 345 Q691 332 666 328 Q647 326 636 330 L633 ${336 + tap} Q655 349 678 354 L724 363Z`,
    gradient([637, 330], [724, 362], [[0, '#936e41'], [0.45, '#866235'], [1, '#684c2a']]));
  fill(`M643 333 Q633 ${329 + tap} 626 ${331 + tap} L615 ${338 + tap} Q613 ${342 + tap} 619 ${343 + tap} L628 ${339 + tap} Q626 ${347 + tap} 632 ${347 + tap} L645 340Z`,
    gradient([616, 328], [642, 344], [[0, '#f7bb72'], [0.57, '#d0985a'], [1, '#925629']]));
  line(`M619 ${339 + tap} l8,-4 M628 ${345 + tap} l7,-6`, '#7d542e9c', 0.82);
  line('M645 330 L642 340 M650 331 L647 342', '#473523', 1.6);

  const wristX = mix(490, 602, reach) + lift * 38;
  const wristY = mix(270, 337, reach) + tap - lift * 64;
  const elbowX = mix(641, 673, reach);
  const elbowY = mix(334, 349, reach);
  const cuffAngle = Math.atan2(elbowY - wristY, elbowX - wristX);
  const sleeve = `M750 307 C736 296 713 305 692 311 L${elbowX},${elbowY - 18}
    Q${wristX + 51},${wristY + 11} ${wristX + 3},${wristY - 11}
    L${wristX - 12},${wristY + 9}
    Q${elbowX - 42},${elbowY + 8} ${elbowX - 8},${elbowY + 16}
    Q704 360 739 353 C765 348 768 319 750 307Z`;
  fill(sleeve, gradient([681, 303], [697, 355], [
    [0, '#b99c65'], [0.44, '#a48650'], [0.73, '#8e7042'], [1, '#745733'],
  ]));
  fill(sleeve, fabric);
  line(sleeve, '#6a502d9f', 1.2);
  line(`M${wristX + 23},${wristY + 7} Q${elbowX - 43},${elbowY - 4} ${elbowX - 14},${elbowY + 8}
    Q${elbowX + 3},${elbowY + 17} ${elbowX + 10},${elbowY - 3} M698 338 Q716 334 727 327`,
    '#684e2d9d', 1.48);
  line('M710 313 Q743 301 751 318', '#dfbc807d', 1.2);

  ctx.save();
  ctx.translate(wristX, wristY);
  ctx.rotate(cuffAngle);
  fill('M1 -11 L-9 -10 -10 10 1 12Z', '#443123');
  line('M-7 -9 L-7 10', '#9c743f', 1.1);
  fill('M-10 -9 Q-22 -14 -28 -5 Q-30 2 -23 9 L-13 10 Q-5 5 -10 -9Z',
    gradient([-25, -9], [-8, 9], [[0, '#d7ad6b'], [0.55, '#b78d56'], [1, '#785433']]));
  line('M-25 -5 Q-19 -7 -16 -4 M-26 -1 Q-20 -3 -17 1 M-23 4 Q-18 2 -15 5', '#77573c9a', 0.9);
  ellipse(8, -1, 2.05, 1.75, '#3a2b20');
  ctx.restore();

  bulb(paint, -0.30 + 0.095 * reach - 0.018 * punch, intensity);
}

function edgeLight(paint) {
  const { ctx, gradient } = paint;
  ctx.fillStyle = gradient([0, 0], [0, height], [
    [0, '#f8f4e6dc'], [0.13, '#f6f1e000'], [0.79, '#f4ecda00'], [0.91, '#f5edda60'], [1, '#f3ecdbec'],
  ]);
  ctx.fillRect(0, 0, width, height);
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
    const reach = ease((seconds - 0.3) / 0.76) * (1 - ease((seconds - 2.7) / 0.84));
    const lift = ease((seconds - 0.38) / 0.94);
    const typed = ease((seconds - 1.05) / 1.6);
    const punch = reach * Math.sin(seconds * 26) ** 4;
    const intensity = 0.7 + 0.23 * ease((seconds - 0.15) / 1.05) - 0.1 * punch;

    art.ctx.drawImage(backdrop, 0, 0, width, height);
    paperInCarriage(art, lift, typed);
    chair(art);
    writer(art, fabric, reach, punch, lift * (1 - reach), intensity);
    chair(art, true);
    edgeLight(art);
  };
}

const banner = document.querySelector('.tinkering-banner canvas');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 3.6;

// The index's other themes and the phone layout hide this canvas in CSS.
const visibility = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  visibility.disconnect();
  const photo = new Image();
  photo.src = banner.dataset.moneyball;
  // Keep the illustration available if the photo cannot be loaded.
  await photo.decode().catch(() => {});

  const paint = prepareScene(banner, photo);
  if (motion.matches) {
    paint(duration);
    return;
  }

  const start = performance.now();
  function tick(now) {
    const seconds = motion.matches ? duration : Math.min((now - start) / 1000, duration);
    paint(seconds);
    if (seconds < duration) requestAnimationFrame(tick);
  }
  paint(0);
  requestAnimationFrame(tick);
});
visibility.observe(banner);
