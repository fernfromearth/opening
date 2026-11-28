/* DIVIZTY — Opening Animation (15s) | Vanilla JS + Canvas 2D */
(() => {
  'use strict';

  const canvas = document.getElementById('scene');
  const button = document.getElementById('play');
  const ctx = canvas.getContext('2d');

  /* ---------- ค่าคงที่ ---------- */

  const TIMELINE = {
    errorStart: 4,
    errorEnd: 5.5,
    shakeStart: 5.5,    // สั่นแรงขึ้นต่อเนื่องจนถึงจังหวะระเบิด
    explode: 10,        // ระเบิดขณะยังสั่นอยู่
    logoStart: 12.25,   // โลโก้เริ่มก่อตัวหลังระเบิดแล้ว 2.25 วินาที
    end: 15
  };

  const COLOR = {
    bg: '#050609',
    pink: [241, 124, 203],
    cyan: [85, 221, 245],
    green: [57, 255, 136],
    purple: [169, 139, 255],
    red: [255, 0, 51],
    white: [234, 245, 255],
    calmOcean: [62, 138, 170]
  };

  const NEON = [COLOR.pink, COLOR.cyan, COLOR.purple, COLOR.green];

  const LAND_GLYPHS = '@#%&80';
  const OCEAN_GLYPHS = ':-+=';
  const GLYPHS = LAND_GLYPHS + OCEAN_GLYPHS;

  const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
  const DISPLAY = '"Arial Black", "Segoe UI Black", "Helvetica Neue", system-ui, sans-serif';

  const TILT = 0.36;
  const ROLL = -0.18;
  const COS_T = Math.cos(TILT), SIN_T = Math.sin(TILT);
  const COS_R = Math.cos(ROLL), SIN_R = Math.sin(ROLL);

  const DISCO_LEVELS = 20;
  const HUE_STEPS = 13;
  const MAX_DELTA = 1 / 15;   // เฟรมสะดุดจะไม่ทำให้ภาพกระโดด

  /* ---------- คณิตศาสตร์ ---------- */

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  // ease ที่ความเร็วและความเร่งเป็นศูนย์ทั้งหัวและท้าย
  const smoother = (v) => {
    const t = clamp(v);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;

  // ตัวสุ่มแบบกำหนด seed: เล่นกี่รอบก็ได้ภาพเดียวกัน
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash3(x, y, z) {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Value noise 3 มิติ สำหรับกระจายสีบนแผ่นดินแบบไม่เป็นแถบ
  function noise3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi), w = smooth(0, 1, z - zi);
    const h = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
    return lerp(
      lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
      lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v),
      w
    );
  }

  /* ---------- แผนที่โลกอย่างย่อ [ลองจิจูด, ละติจูด] ---------- */

  const LAND = [
    // อเมริกาเหนือและกลาง
    [[-168,66],[-156,71],[-125,70],[-95,69],[-82,73],[-80,63],[-94,59],[-82,52],[-78,62],[-64,60],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-84,30],[-97,28],[-97,20],[-87,21],[-88,16],[-83,10],[-78,9],[-83,8],[-92,15],[-105,20],[-114,31],[-110,23],[-117,33],[-124,40],[-124,48],[-135,58],[-152,60],[-166,55],[-158,58],[-165,61]],
    // อเมริกาใต้
    [[-78,9],[-62,11],[-50,1],[-35,-6],[-39,-17],[-48,-26],[-58,-35],[-65,-42],[-68,-52],[-72,-54],[-75,-47],[-71,-30],[-70,-18],[-81,-5],[-78,2]],
    // กรีนแลนด์
    [[-54,60],[-42,60],[-22,70],[-18,77],[-30,83],[-60,82],[-72,78],[-54,70]],
    // แอฟริกา
    [[-17,15],[-17,22],[-10,32],[-6,36],[10,37],[20,31],[32,31],[37,22],[43,12],[51,12],[40,-3],[40,-16],[33,-26],[27,-34],[18,-35],[12,-18],[14,-5],[9,4],[-8,4],[-13,9]],
    // ยูเรเชีย
    [[-10,36],[-9,43],[-2,44],[-5,48],[4,52],[8,57],[6,62],[16,69],[28,71],[42,66],[60,69],[73,73],[105,77],[130,72],[160,70],[180,68],[180,65],[163,60],[156,51],[155,59],[142,59],[135,44],[129,35],[122,39],[122,30],[110,20],[106,18],[109,12],[105,9],[100,13],[104,1],[98,8],[94,17],[87,22],[80,13],[77,8],[72,21],[62,25],[56,27],[48,30],[51,24],[59,22],[52,17],[43,13],[39,21],[34,28],[36,36],[27,37],[26,40],[23,36],[19,42],[13,45],[18,40],[16,38],[10,44],[3,43],[-1,37]],
    // ชูคอตกาส่วนที่ข้ามเส้น 180
    [[-180,65],[-170,66],[-180,69]],
    // อังกฤษ ไอร์แลนด์ ไอซ์แลนด์
    [[-5,50],[1,51],[-2,56],[-5,58],[-6,54]],
    [[-10,52],[-6,52],[-6,55],[-10,54]],
    [[-24,64],[-14,64],[-14,66],[-22,66]],
    // มาดากัสการ์
    [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
    // ญี่ปุ่น
    [[130,31],[136,34],[141,35],[142,40],[145,44],[141,45],[139,38],[132,35]],
    // อินโดนีเซีย ฟิลิปปินส์ นิวกินี
    [[95,5],[106,-6],[102,-5]],
    [[105,-6],[115,-8],[114,-7],[106,-6]],
    [[109,1],[117,7],[119,1],[116,-4],[110,-3]],
    [[119,1],[125,1],[121,-1],[122,-5],[119,-5]],
    [[120,18],[123,18],[126,7],[122,7]],
    [[131,-1],[141,-3],[150,-10],[141,-9],[132,-4]],
    // ออสเตรเลีย
    [[113,-22],[122,-17],[131,-12],[137,-12],[136,-16],[142,-11],[146,-19],[153,-27],[150,-37],[140,-38],[132,-32],[115,-35]],
    // นิวซีแลนด์
    [[173,-35],[178,-38],[174,-41]],
    [[172,-41],[174,-42],[167,-46]]
  ];

  function insidePolygon(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  const isLand = (lon, lat) => lat < -70 || LAND.some((p) => insidePolygon(lon, lat, p));

  /* ---------- การหมุนและการสั่น ---------- */

  // ความเร็วเพิ่มอย่างต่อเนื่อง ไม่มีช่วงชะลอหรือหยุด
  const spinSpeed = (t) =>
    0.32 + 0.78 * smooth(0, 4.5, t) + 1.1 * smooth(TIMELINE.shakeStart, TIMELINE.explode, t);

  const STEP = 1 / 240;
  const ANGLES = (() => {
    const table = [0];
    for (let i = 1; i <= Math.ceil((TIMELINE.explode + 1) / STEP); i++) {
      table.push(table[i - 1] + spinSpeed((i - 0.5) * STEP) * STEP);
    }
    return table;
  })();

  // ให้ด้านแอฟริกา-เอเชียหันเข้าหาผู้ชมตอนระเบิด
  const ANGLE_OFFSET = (-55 * Math.PI) / 180 - ANGLES[Math.round(TIMELINE.explode / STEP)];

  function spinAngle(t) {
    const f = clamp(t / STEP, 0, ANGLES.length - 1);
    const i = Math.floor(f);
    const next = ANGLES[Math.min(i + 1, ANGLES.length - 1)];
    return ANGLE_OFFSET + lerp(ANGLES[i], next, f - i);
  }

  // แรงสั่น: ไต่ขึ้นจนสูงสุดตอนระเบิด แล้วส่งต่อเป็นแรงกระเพื่อมที่จางลง
  function shakeAmp(t) {
    const build = clamp((t - TIMELINE.shakeStart) / (TIMELINE.explode - TIMELINE.shakeStart));
    const decay = t > TIMELINE.explode ? Math.exp(-5 * (t - TIMELINE.explode)) : 1;
    return view.R * 0.058 * Math.pow(build, 1.8) * decay;
  }
  const shakeX = (t) => shakeAmp(t) * (Math.sin(t * 38) * 0.65 + Math.sin(t * 23 + 1.7) * 0.35);
  const shakeY = (t) => shakeAmp(t) * (Math.sin(t * 31 + 0.6) * 0.6 + Math.sin(t * 43 + 2.9) * 0.3);

  // ขนาดโลก: ปรากฏขึ้น แล้วบีบตัวเล็กน้อยก่อนระเบิด
  const globeScale = (t) =>
    lerp(0.9, 1, easeOut(t / 3)) - 0.045 * Math.pow(clamp((t - 8.8) / (TIMELINE.explode - 8.8)), 2);

  const discoAt = (t) => smooth(TIMELINE.shakeStart, 7.2, t);

  /* ---------- สถานะ ---------- */

  const view = { w: 0, h: 0, dpr: 1, cx: 0, cy: 0, R: 0, compact: false };
  let points = [];
  let shards = [];
  let sparks = [];
  let rays = [];
  let landStrips = [];
  let oceanStrips = [];
  let glow = null;
  let errorSprite = null;
  let logo = null;
  let glyphCell = 0;
  let glyphDraw = 0;

  let rafId = null;
  let clock = 0;
  let lastNow = null;
  let phase = 'idle';   // idle | playing | done

  /* ---------- สร้างทรัพยากร (ครั้งเดียวต่อขนาดจอ) ---------- */

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function makeGlow(color, stops) {
    const c = makeCanvas(256, 256);
    const g = c.getContext('2d');
    const gradient = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([at, alpha]) => gradient.addColorStop(at, rgba(color, alpha)));
    g.fillStyle = gradient;
    g.fillRect(0, 0, 256, 256);
    return c;
  }

  function buildGlows() {
    const soft = [[0, 1], [0.45, 0.4], [1, 0]];
    const halo = [[0, 0], [0.54, 0], [0.68, 1], [0.78, 0.34], [1, 0]];
    const body = [[0, 0.25], [0.7, 0.5], [0.95, 1], [1, 0]];
    glow = {
      pink: makeGlow(COLOR.pink, soft),
      cyan: makeGlow(COLOR.cyan, soft),
      purple: makeGlow(COLOR.purple, soft),
      white: makeGlow(COLOR.white, soft),
      dark: makeGlow([5, 6, 9], soft),
      haloCalm: makeGlow(COLOR.cyan, halo),
      haloNeon: makeGlow(COLOR.pink, halo),
      bodyCalm: makeGlow(COLOR.calmOcean, body),
      bodyNeon: makeGlow(COLOR.pink, body),
      dot: makeGlow(COLOR.white, [[0, 1], [0.55, 0.9], [1, 0]])
    };
  }

  // แถบตัวอักษรสีเดียว วาดไว้ล่วงหน้าทั้งหมด จึงไม่สร้างอะไรเพิ่มระหว่างเล่น
  function makeStrip(color) {
    const strip = makeCanvas(glyphCell * GLYPHS.length, glyphCell);
    const g = strip.getContext('2d');
    g.font = `700 ${glyphCell / 1.35}px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = rgba(color);
    for (let i = 0; i < GLYPHS.length; i++) {
      g.fillText(GLYPHS[i], glyphCell * (i + 0.5), glyphCell / 2);
    }
    return strip;
  }

  function landNeon(h) {
    return h < 0.5
      ? mix(COLOR.green, COLOR.cyan, smooth(0.12, 0.5, h))
      : mix(COLOR.cyan, COLOR.purple, smooth(0.5, 0.88, h));
  }

  function buildStrips() {
    landStrips = [];
    oceanStrips = [];
    for (let l = 0; l < DISCO_LEVELS; l++) {
      const disco = l / (DISCO_LEVELS - 1);
      oceanStrips.push(makeStrip(mix(COLOR.calmOcean, COLOR.pink, disco)));
      const row = [];
      for (let h = 0; h < HUE_STEPS; h++) {
        row.push(makeStrip(mix(COLOR.white, landNeon(h / (HUE_STEPS - 1)), disco)));
      }
      landStrips.push(row);
    }
  }

  function buildGlobe() {
    const spacing = Math.max(view.R / 22, 7);
    const rows = Math.round((Math.PI * view.R) / spacing);
    const random = seeded(7);
    points = [];

    for (let r = 0; r < rows; r++) {
      const lat = -Math.PI / 2 + ((r + 0.5) / rows) * Math.PI;
      const cosLat = Math.cos(lat);
      const count = Math.max(1, Math.round((2 * Math.PI * view.R * cosLat) / spacing));

      for (let c = 0; c < count; c++) {
        const lon = -Math.PI + ((c + (r % 2) * 0.5) / count) * 2 * Math.PI;
        const x = cosLat * Math.sin(lon);
        const y = Math.sin(lat);
        const z = cosLat * Math.cos(lon);
        const lonDeg = ((((lon * 180) / Math.PI + 540) % 360) - 180);
        const land = isLand(lonDeg, (lat * 180) / Math.PI);
        const glyph = land
          ? Math.floor(random() * LAND_GLYPHS.length)
          : LAND_GLYPHS.length + Math.floor(random() * OCEAN_GLYPHS.length);
        const hue = clamp((noise3(x * 2.2 + 4, y * 2.2 + 9, z * 2.2 + 2) - 0.5) * 1.9 + 0.5);
        const drift = noise3(x * 3 + 11, y * 3 + 3, z * 3 + 7) * Math.PI * 2;

        points.push({ x, y, z, land, glyph, hue, drift });
      }
    }

    glyphCell = Math.ceil(spacing * 1.08 * view.dpr * 1.35);
    glyphDraw = glyphCell / view.dpr;
  }

  function stripFor(p, t, level) {
    if (!p.land) return oceanStrips[level];
    const h = clamp(p.hue + Math.sin(t * 0.9 + p.drift) * 0.12);
    return landStrips[level][Math.round(h * (HUE_STEPS - 1))];
  }

  function buildErrorSprite() {
    const size = clamp(view.R * 0.46, 38, 140);
    const w = size * 4.8, h = size * 1.7;
    const sprite = makeCanvas(w * view.dpr, h * view.dpr);
    const g = sprite.getContext('2d');
    g.scale(view.dpr, view.dpr);
    g.font = `900 ${size}px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = rgba(COLOR.red, 0.8);
    g.shadowBlur = size * 0.2 * view.dpr;
    g.fillStyle = rgba(COLOR.red);
    g.fillText('ERROR', w / 2, h / 2, w * 0.86);
    errorSprite = { canvas: sprite, w, h, size };
  }

  // โลโก้แยกเป็นสองชั้น: ชั้นหน้า และชั้นมิติ+แสง ซึ่งจะเลื่อนออกมาจากด้านหลัง
  function buildLogo() {
    const word = 'DIVIZTY';
    const probe = makeCanvas(1, 1).getContext('2d');
    probe.font = `900 100px ${DISPLAY}`;
    const gap = 0.09;
    const widths = [...word].map((ch) => probe.measureText(ch).width / 100);
    const total = widths.reduce((s, v) => s + v, 0) + gap * (word.length - 1);
    const size = Math.min((view.w * 0.84) / total, view.h * 0.24, 170);
    const w = total * size + size * 1.2;
    const h = size * 2.2;

    const layer = () => {
      const c = makeCanvas(w * view.dpr, h * view.dpr);
      const g = c.getContext('2d');
      g.scale(view.dpr, view.dpr);
      g.font = `900 ${size}px ${DISPLAY}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      return { c, g };
    };
    const eachLetter = (draw) => {
      let cursor = (w - total * size) / 2;
      [...word].forEach((ch, i) => {
        draw(ch, cursor + (widths[i] * size) / 2, h / 2);
        cursor += (widths[i] + gap) * size;
      });
    };

    const face = layer();
    const gradient = face.g.createLinearGradient(0, h / 2 - size / 2, 0, h / 2 + size / 2);
    gradient.addColorStop(0, '#FFFFFF');
    gradient.addColorStop(0.55, '#EAF5FF');
    gradient.addColorStop(1, '#C9D8FF');
    face.g.fillStyle = gradient;
    eachLetter((ch, x, y) => face.g.fillText(ch, x, y));

    const halo = layer();
    [[COLOR.purple, 0.36], [COLOR.pink, 0.2], [COLOR.cyan, 0.1]].forEach(([color, blur]) => {
      halo.g.shadowColor = rgba(color, 0.75);
      halo.g.shadowBlur = size * blur * view.dpr;
      halo.g.fillStyle = rgba(color, 0.4);
      eachLetter((ch, x, y) => halo.g.fillText(ch, x, y));
    });

    const depth = [COLOR.purple, COLOR.purple, COLOR.pink, COLOR.pink, COLOR.cyan];
    const sides = depth.map((color, n) => {
      const side = layer();
      side.g.lineWidth = Math.max(1, size * 0.012);
      side.g.fillStyle = COLOR.bg;
      side.g.strokeStyle = rgba(color, 0.45 + n * 0.12);
      eachLetter((ch, x, y) => {
        side.g.fillText(ch, x, y);
        side.g.strokeText(ch, x, y);
      });
      return { canvas: side.c, offset: (depth.length - n) * size * 0.017 };
    });

    logo = { face: face.c, halo: halo.c, sides, w, h, size, width: total * size };
  }

  // สุ่มตำแหน่งภายในตัวอักษร เพื่อใช้เป็นจุดหมายของเศษจากโลก
  function logoTargets(count, random) {
    const c = makeCanvas(logo.w, logo.h);
    const g = c.getContext('2d');
    g.drawImage(logo.face, 0, 0, c.width, c.height);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const inside = [];
    for (let y = 0; y < c.height; y += 2) {
      for (let x = 0; x < c.width; x += 2) {
        if (data[(y * c.width + x) * 4 + 3] > 128) {
          inside.push({ x: x - logo.w / 2, y: y - logo.h / 2 });
        }
      }
    }
    if (!inside.length) inside.push({ x: 0, y: 0 });
    // กระจายให้ทั่วตัวอักษรอย่างสม่ำเสมอ
    const stride = inside.length / count;
    const targets = [];
    for (let i = 0; i < count; i++) {
      targets.push(inside[Math.floor((i + random() * 0.9) * stride) % inside.length]);
    }
    return targets;
  }

  function buildExplosion() {
    const random = seeded(2024);
    const t = TIMELINE.explode;
    const angle = spinAngle(t);
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const R = view.R * globeScale(t);
    const level = DISCO_LEVELS - 1;

    // เศษมาจากตำแหน่งจริงของตัวอักษรด้านหน้าโลก ณ จังหวะระเบิด
    const front = [];
    points.forEach((p) => {
      const z1 = -p.x * sinA + p.z * cosA;
      const z = p.y * SIN_T + z1 * COS_T;
      if (z <= 0.05) return;
      const x1 = p.x * cosA + p.z * sinA;
      const y2 = p.y * COS_T - z1 * SIN_T;
      front.push({ p, x: (x1 * COS_R - y2 * SIN_R) * R, y: -(x1 * SIN_R + y2 * COS_R) * R });
    });

    const count = Math.min(front.length, view.compact ? 520 : 950);
    const reachX = Math.max(view.w * 0.46, view.R * 1.5);
    const reachY = Math.max(view.h * 0.46, view.R * 1.5);

    shards = [];
    for (let i = 0; i < count; i++) {
      const f = front[Math.floor((i * front.length) / count)];
      const a = Math.atan2(f.y, f.x) + (random() - 0.5) * 0.3;
      const force = 0.28 + random() * 0.72;
      shards.push({
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * reachX * force,
        vy: Math.sin(a) * reachY * force,
        glyph: f.p.glyph,
        strip: stripFor(f.p, t, level),
        delay: random() * 0.5,
        tx: 0,
        ty: 0
      });
    }

    // จับคู่ซ้ายไปซ้าย ขวาไปขวา เส้นทางจึงไม่ตัดกันมั่ว
    const targets = logoTargets(count, random).sort((a, b) => a.x - b.x);
    shards
      .slice()
      .sort((a, b) => (a.x + a.vx) - (b.x + b.vx))
      .forEach((s, i) => {
        s.tx = targets[i].x;
        s.ty = targets[i].y;
      });

    sparks = [];
    const sparkCount = view.compact ? 70 : 120;
    for (let i = 0; i < sparkCount; i++) {
      const a = random() * Math.PI * 2;
      sparks.push({
        dx: Math.cos(a),
        dy: Math.sin(a),
        speed: 0.15 + random() * 0.6,
        life: 0.9 + random() * 0.8,
        width: 0.7 + random() * 1.3,
        color: rgba(NEON[i % NEON.length])
      });
    }

    rays = [];
    const rayCount = view.compact ? 16 : 24;
    for (let i = 0; i < rayCount; i++) {
      rays.push({
        angle: ((i + random() * 0.7) / rayCount) * Math.PI * 2,
        length: 0.25 + random() * 0.35,
        width: 0.004 + random() * 0.01,
        color: rgba(NEON[i % NEON.length])
      });
    }
  }

  /* ---------- วาดแต่ละองค์ประกอบ ---------- */

  function drawSprite(sprite, x, y, rx, ry, alpha) {
    if (alpha <= 0.003 || rx <= 0 || ry <= 0) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalAlpha = 1;
  }

  function drawGlobe(t, alpha, scale) {
    if (alpha <= 0.003) return;

    const disco = discoAt(t);
    const level = Math.round(disco * (DISCO_LEVELS - 1));
    const cx = view.cx + shakeX(t);
    const cy = view.cy + shakeY(t);
    const R = view.R * scale;
    const tension = smooth(8, TIMELINE.explode, t);

    // รัศมีบาง ๆ และพื้นทรงกลม ช่วยให้เห็นรูปทรงชัดจากระยะไกล
    const halo = alpha * (0.2 + 0.14 * tension);
    drawSprite(glow.haloCalm, cx, cy, R * 1.45, R * 1.45, halo * (1 - disco));
    drawSprite(glow.haloNeon, cx, cy, R * 1.45, R * 1.45, halo * disco);
    drawSprite(glow.bodyCalm, cx, cy, R * 1.02, R * 1.02, 0.17 * alpha * (1 - disco));
    drawSprite(glow.bodyNeon, cx, cy, R * 1.02, R * 1.02, 0.19 * alpha * disco);

    const angle = spinAngle(t);
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const base = glyphDraw * scale;
    const oceanAlpha = lerp(0.55, 0.78, disco);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const z1 = -p.x * sinA + p.z * cosA;
      const z = p.y * SIN_T + z1 * COS_T;
      if (z <= 0) continue;
      const x1 = p.x * cosA + p.z * sinA;
      const y2 = p.y * COS_T - z1 * SIN_T;
      const sx = cx + (x1 * COS_R - y2 * SIN_R) * R;
      const sy = cy - (x1 * SIN_R + y2 * COS_R) * R;

      // ค่อย ๆ จางและเล็กลงที่ขอบ ตัวอักษรจึงไม่โผล่หรือหายแบบกระพริบ
      const size = base * (0.68 + 0.32 * z);
      ctx.globalAlpha = alpha * smooth(0, 0.28, z) * (0.45 + 0.55 * z) * (p.land ? 1 : oceanAlpha);
      ctx.drawImage(stripFor(p, t, level),
        p.glyph * glyphCell, 0, glyphCell, glyphCell,
        sx - size / 2, sy - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function drawError(t) {
    const { errorStart, errorEnd } = TIMELINE;
    if (t < errorStart || t > errorEnd) return;

    const alpha = smooth(errorStart, errorStart + 0.35, t) * (1 - smooth(errorEnd - 0.45, errorEnd, t));
    const { canvas: sprite, w, h, size } = errorSprite;
    const left = view.cx - w / 2;
    const top = view.cy - h / 2;

    drawSprite(glow.dark, view.cx, view.cy, w * 0.6, w * 0.25, 0.95 * alpha);

    // Glitch เบา ๆ เป็นช่วงสั้น ๆ
    const tick = Math.floor(t * 10);
    const slices = 10;
    const slice = sprite.height / slices;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < slices; i++) {
      const shift = hash3(tick, i, 3) > 0.87 ? (hash3(i, tick, 9) - 0.5) * size * 0.2 : 0;
      ctx.drawImage(sprite, 0, i * slice, sprite.width, slice,
        left + shift, top + (i * h) / slices, w, h / slices + 0.5);
    }
    ctx.globalAlpha = 1;
  }

  // แสงวาบ ลำแสง คลื่นกระแทก และประกายไฟ ใช้สีชุดเดียวกับโลก
  function drawBlast(t) {
    const tau = t - TIMELINE.explode;
    if (tau < 0 || tau > 1.8) return;

    const { cx, cy, R } = view;
    const reach = Math.hypot(view.w, view.h);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const flash = smooth(0, 0.1, tau) * Math.exp(-3.2 * tau);
    drawSprite(glow.pink, cx, cy, R * (0.9 + tau * 2), R * (0.9 + tau * 2), 0.75 * flash);
    drawSprite(glow.white, cx, cy, R * (0.45 + tau * 0.6), R * (0.45 + tau * 0.6), 0.9 * flash);

    const rayAlpha = smooth(0, 0.08, tau) * (1 - smooth(0.3, 1.3, tau)) * 0.6;
    if (rayAlpha > 0.003) {
      ctx.globalAlpha = rayAlpha;
      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];
        const outer = easeOut(tau / 0.9) * reach * ray.length;
        const inner = outer * smooth(0.05, 1.2, tau) * 0.9;
        ctx.fillStyle = ray.color;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ray.angle) * inner, cy + Math.sin(ray.angle) * inner);
        ctx.lineTo(cx + Math.cos(ray.angle - ray.width) * outer, cy + Math.sin(ray.angle - ray.width) * outer);
        ctx.lineTo(cx + Math.cos(ray.angle + ray.width) * outer, cy + Math.sin(ray.angle + ray.width) * outer);
        ctx.fill();
      }
    }

    if (tau < 1.2) {
      ctx.globalAlpha = (1 - tau / 1.2) * smooth(0, 0.06, tau) * 0.7;
      ctx.strokeStyle = rgba(COLOR.pink);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.9 + easeOut(tau / 1.2) * reach * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    const head = 1 - Math.exp(-2.4 * tau);
    const tail = 1 - Math.exp(-2.4 * Math.max(0, tau - 0.12));
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const alpha = smooth(0, 0.08, tau) * (1 - smooth(s.life * 0.4, s.life, tau));
      if (alpha <= 0.003) continue;
      const from = R * 0.5 + tail * reach * s.speed;
      const to = R * 0.5 + head * reach * s.speed;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(cx + s.dx * from, cy + s.dy * from);
      ctx.lineTo(cx + s.dx * to, cy + s.dy * to);
      ctx.stroke();
    }

    ctx.restore();
  }

  // เศษจากโลก: พุ่งออก → ชะลอ → หมุนวนกลับ → เรียงตัวเป็น DIVIZTY
  function drawShards(t) {
    const tau = t - TIMELINE.explode;
    if (tau < 0) return;
    const vanish = 1 - smooth(3.0, 4.2, tau);
    if (vanish <= 0.003) return;

    const burst = 1 - Math.exp(-2.6 * tau) + 0.035 * tau;
    const ox = view.cx + shakeX(t);
    const oy = view.cy + shakeY(t);
    const appear = smooth(0, 0.18, tau);
    const dot = Math.max(1.6, logo.size * 0.028);

    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const g = smoother((tau - 0.7 - s.delay) / 1.7);
      const bx = s.x + s.vx * burst;
      const by = s.y + s.vy * burst;
      const swirl = Math.sin(Math.PI * g) * 0.22;
      const x = ox + lerp(bx, s.tx, g) - (by - s.ty) * swirl;
      const y = oy + lerp(by, s.ty, g) + (bx - s.tx) * swirl;

      const white = smooth(0.68, 1, g);
      if (white < 0.99) {
        const size = lerp(glyphDraw, glyphDraw * 0.6, g);
        ctx.globalAlpha = appear * (1 - white) * vanish;
        ctx.drawImage(s.strip,
          s.glyph * glyphCell, 0, glyphCell, glyphCell,
          x - size / 2, y - size / 2, size, size);
      }
      if (white > 0.01) {
        ctx.globalAlpha = white * vanish * 0.9;
        ctx.drawImage(glow.dot, x - dot, y - dot, dot * 2, dot * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // โลโก้ก่อตัวจากกลางออกด้านข้าง ตรงตำแหน่งที่เศษเรียงตัวไว้แล้ว
  function drawLogo(t) {
    const local = t - TIMELINE.logoStart;
    if (local <= 0) return;

    const { face, halo, sides, w, h, size, width } = logo;
    const left = view.cx - w / 2;
    const top = view.cy - h / 2;

    const light = smoother(local / 2.2);
    drawSprite(glow.purple, view.cx, view.cy, width * 0.75, width * 0.28, 0.18 * light);
    drawSprite(glow.pink, view.cx - width * 0.22, view.cy, width * 0.42, width * 0.16, 0.1 * light);
    drawSprite(glow.cyan, view.cx + width * 0.22, view.cy, width * 0.42, width * 0.16, 0.08 * light);

    // แสงเรืองและความลึกค่อย ๆ ยืดออกจากด้านหลังตัวอักษร
    const rise = smoother((local - 0.8) / 1.5);
    if (rise > 0) {
      ctx.globalAlpha = rise;
      ctx.drawImage(halo, left, top, w, h);
      for (let i = 0; i < sides.length; i++) {
        const side = sides[i];
        ctx.drawImage(side.canvas, left + side.offset * rise, top + side.offset * rise, w, h);
      }
    }

    // ชั้นหน้า: คลื่นแสงขอบนุ่มกวาดจากกลางออกสองข้าง
    const front = smoother(local / 1.7) * 1.45;
    const slices = 72;
    const sw = face.width / slices;
    const dw = w / slices;
    for (let i = 0; i < slices; i++) {
      const distance = Math.abs((i + 0.5) / slices - 0.5) * 2;
      const alpha = clamp((front - distance) / 0.45);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha);
      const sx = Math.round(i * sw);
      const x0 = Math.round((left + i * dw) * view.dpr) / view.dpr;
      const x1 = Math.round((left + (i + 1) * dw) * view.dpr) / view.dpr;
      ctx.drawImage(face, sx, 0, Math.round((i + 1) * sw) - sx, face.height, x0, top, x1 - x0, h);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- เฟรมและตัวควบคุม ---------- */

  function render(t) {
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(0, 0, view.w, view.h);

    const tau = t - TIMELINE.explode;
    if (tau < 0) {
      drawGlobe(t, smooth(0.15, 2.4, t), globeScale(t));
      drawError(t);
    } else if (tau < 0.4) {
      // โลกพองและสลายต่อเนื่องจากแรงสั่น
      drawGlobe(t, 1 - smooth(0, 0.4, tau), globeScale(TIMELINE.explode) + easeOut(tau / 0.4) * 0.3);
    }
    drawBlast(t);
    drawLogo(t);
    drawShards(t);
  }

  function frame(now) {
    if (lastNow !== null) clock += clamp((now - lastNow) / 1000, 0, MAX_DELTA);
    lastNow = now;
    const t = Math.min(clock, TIMELINE.end);
    render(t);

    if (t < TIMELINE.end) {
      rafId = requestAnimationFrame(frame);
    } else {
      finish();
    }
  }

  function play() {
    if (phase === 'playing') return;           // ป้องกัน loop ซ้อน
    if (rafId !== null) cancelAnimationFrame(rafId);
    phase = 'playing';
    clock = 0;
    lastNow = null;
    button.classList.add('is-hidden');
    button.blur();
    rafId = requestAnimationFrame(frame);
  }

  function finish() {
    phase = 'done';
    rafId = null;
    button.classList.add('is-replay');
    button.classList.remove('is-hidden');
  }

  function redraw() {
    if (phase === 'done') {
      render(TIMELINE.end);
    } else if (phase === 'playing') {
      render(clock);
    } else {
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(0, 0, view.w, view.h);
    }
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === view.w && h === view.h && dpr === view.dpr) return;

    // ขนาดตัวอักษรไม่เปลี่ยน (เช่น แถบที่อยู่บนมือถือหุบ) ไม่ต้องสร้างแถบสีใหม่
    const previousCell = glyphCell;

    view.w = w;
    view.h = h;
    view.dpr = dpr;
    view.cx = w / 2;
    view.cy = h / 2;
    view.R = Math.min(w * 0.38, h * 0.3, 360);
    view.compact = Math.min(w, h) < 600;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildGlobe();
    if (glyphCell !== previousCell) buildStrips();
    buildErrorSprite();
    buildLogo();
    buildExplosion();
    redraw();
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  button.addEventListener('click', play);
  buildGlows();
  resize();
})();
