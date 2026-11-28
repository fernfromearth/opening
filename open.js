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
    shakeStart: 5.5,
    slowStart: 8,
    spinStop: 9.4,      // 9.4–10 = หยุดนิ่งก่อนระเบิด
    explode: 10,
    explodeEnd: 13,
    reveal: 11.5,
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
    calmOcean: [48, 112, 150]
  };

  const NEON = [COLOR.pink, COLOR.green, COLOR.cyan, COLOR.purple];

  const LAND_GLYPHS = '@#%&8BWM$0';
  const OCEAN_GLYPHS = ':-~+=*';
  const GLYPHS = LAND_GLYPHS + OCEAN_GLYPHS;

  const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
  const DISPLAY = '"Arial Black", "Segoe UI Black", "Helvetica Neue", system-ui, sans-serif';

  const TILT = 0.36;
  const ROLL = -0.18;

  /* ---------- คณิตศาสตร์ ---------- */

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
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

  /* ---------- ตารางมุมหมุน (อินทิเกรตความเร็ว) ---------- */

  const STEP = 1 / 240;

  function spinSpeed(t) {
    if (t < 4) return lerp(0.3, 1.7, smooth(0, 4, t));
    if (t < TIMELINE.slowStart) return lerp(1.7, 2.4, smooth(4, TIMELINE.slowStart, t));
    return 2.4 * (1 - smooth(TIMELINE.slowStart, TIMELINE.spinStop, t));
  }

  const ANGLES = (() => {
    const table = [0];
    for (let i = 1; i <= Math.ceil(TIMELINE.spinStop / STEP); i++) {
      table.push(table[i - 1] + spinSpeed((i - 0.5) * STEP) * STEP);
    }
    return table;
  })();

  // ให้โลกหยุดโดยหันด้านแอฟริกา-เอเชียเข้าหาผู้ชม
  const ANGLE_OFFSET = (-55 * Math.PI) / 180 - ANGLES[ANGLES.length - 1];

  function spinAngle(t) {
    const f = clamp(t / STEP, 0, ANGLES.length - 1);
    const i = Math.floor(f);
    const next = ANGLES[Math.min(i + 1, ANGLES.length - 1)];
    return ANGLE_OFFSET + lerp(ANGLES[i], next, f - i);
  }

  /* ---------- สถานะ ---------- */

  const view = { w: 0, h: 0, dpr: 1, cx: 0, cy: 0, R: 0, diag: 0, compact: false };
  let points = [];
  let debris = [];
  let sparks = [];
  let rays = [];
  let errorSprite = null;
  let logo = null;
  let glyphCache = new Map();
  let glyphCell = 0;
  let glyphDraw = 0;

  let rafId = null;
  let startTime = null;
  let hiddenAt = null;
  let phase = 'idle';   // idle | playing | done

  /* ---------- สร้างทรัพยากร ---------- */

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function buildGlobe() {
    const spacing = Math.max(view.R / 31, 5.6);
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
        const hue = clamp((noise3(x * 2.6 + 4, y * 2.6 + 9, z * 2.6 + 2) - 0.5) * 1.9 + 0.5);
        const drift = noise3(x * 4 + 11, y * 4 + 3, z * 4 + 7) * Math.PI * 2;

        points.push({ x, y, z, land, glyph, hue, drift });
      }
    }

    const fontPx = spacing * (view.R < 160 ? 1.2 : 1.12);
    glyphCell = Math.ceil(fontPx * view.dpr * 1.35);
    glyphDraw = glyphCell / view.dpr;
    glyphCache = new Map();
  }

  // แถบตัวอักษรสีเดียวที่วาดไว้ล่วงหน้า (เร็วกว่า fillText ทีละตัวมาก)
  function glyphStrip(color) {
    const q = color.map((v) => Math.min(255, Math.round(v / 16) * 16));
    const key = (q[0] << 18) | (q[1] << 9) | q[2];
    let strip = glyphCache.get(key);
    if (strip) return strip;

    strip = makeCanvas(glyphCell * GLYPHS.length, glyphCell);
    const g = strip.getContext('2d');
    g.font = `700 ${glyphCell / 1.35}px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = rgba(q);
    for (let i = 0; i < GLYPHS.length; i++) {
      g.fillText(GLYPHS[i], glyphCell * (i + 0.5), glyphCell / 2);
    }
    glyphCache.set(key, strip);
    return strip;
  }

  function rotate(p, cosA, sinA) {
    const x1 = p.x * cosA + p.z * sinA;
    const z1 = -p.x * sinA + p.z * cosA;
    const y2 = p.y * Math.cos(TILT) - z1 * Math.sin(TILT);
    const z2 = p.y * Math.sin(TILT) + z1 * Math.cos(TILT);
    return {
      x: x1 * Math.cos(ROLL) - y2 * Math.sin(ROLL),
      y: x1 * Math.sin(ROLL) + y2 * Math.cos(ROLL),
      z: z2
    };
  }

  function pointColor(p, t, disco) {
    const calm = p.land ? COLOR.white : COLOR.calmOcean;
    if (disco <= 0) return calm;

    let neon = COLOR.pink;
    if (p.land) {
      // สีไหลช้า ๆ ระหว่างเขียว → ฟ้า → ม่วง แล้วนิ่งเมื่อโลกหยุด
      const flowTime = Math.min(t, TIMELINE.spinStop);
      const settle = 1 - smooth(TIMELINE.slowStart, TIMELINE.spinStop, t);
      const h = clamp(p.hue + Math.sin(flowTime * 2.2 + p.drift) * 0.16 * (0.4 + 0.6 * settle));
      neon = h < 0.5
        ? mix(COLOR.green, COLOR.cyan, smooth(0.12, 0.5, h))
        : mix(COLOR.cyan, COLOR.purple, smooth(0.5, 0.88, h));
    }
    return mix(calm, neon, disco);
  }

  function buildExplosion() {
    const random = seeded(2024);
    const angle = spinAngle(TIMELINE.explode);
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const maxDebris = view.compact ? 650 : 1300;
    const stride = Math.max(1, Math.ceil(points.length / maxDebris));

    debris = [];
    for (let i = 0; i < points.length; i += stride) {
      const p = points[i];
      const r = rotate(p, cosA, sinA);
      const spread = Math.atan2(r.y, r.x) + (random() - 0.5) * 0.35;
      debris.push({
        x: r.x * view.R,
        y: -r.y * view.R,
        dx: Math.cos(spread),
        dy: -Math.sin(spread),
        speed: 0.06 + random() * 0.62,
        size: 0.8 + random() * 0.7,
        life: 2 + random() * 1,
        glyph: p.glyph,
        color: pointColor(p, TIMELINE.explode, 1),
        front: r.z
      });
    }

    sparks = [];
    const sparkCount = view.compact ? 240 : 460;
    for (let i = 0; i < sparkCount; i++) {
      const a = random() * Math.PI * 2;
      sparks.push({
        dx: Math.cos(a),
        dy: Math.sin(a),
        origin: random() * 0.7,
        speed: 0.04 + random() * 0.76,
        life: 1.8 + random() * 1.2,
        width: 0.6 + random() * 1.8,
        color: i % NEON.length
      });
    }

    rays = [];
    const rayCount = view.compact ? 40 : 68;
    for (let i = 0; i < rayCount; i++) {
      rays.push({
        angle: ((i + random() * 0.8) / rayCount) * Math.PI * 2,
        length: 0.3 + random() * 0.55,
        width: 0.004 + random() * 0.012,
        delay: random() * 0.18,
        color: i % NEON.length
      });
    }
  }

  function buildErrorSprite() {
    const size = clamp(view.R * 0.5, 40, 150);
    const w = size * 4.8, h = size * 1.7;
    const sprite = makeCanvas(w * view.dpr, h * view.dpr);
    const g = sprite.getContext('2d');
    g.scale(view.dpr, view.dpr);
    g.font = `900 ${size}px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = rgba(COLOR.red, 0.9);
    g.shadowBlur = size * 0.28 * view.dpr;
    g.fillStyle = rgba(COLOR.red);
    g.fillText('ERROR', w / 2, h / 2, w * 0.86);
    errorSprite = { canvas: sprite, w, h, size };
  }

  // โลโก้: วาดแต่ละตัวอักษรเป็นชั้นซ้อนกันไว้ล่วงหน้า
  function buildLogo() {
    const word = 'DIVIZTY';
    const probe = makeCanvas(1, 1).getContext('2d');
    const base = 100;
    probe.font = `900 ${base}px ${DISPLAY}`;
    const gap = 0.09;
    const widths = [...word].map((ch) => probe.measureText(ch).width / base);
    const total = widths.reduce((s, v) => s + v, 0) + gap * (word.length - 1);
    const size = Math.min((view.w * 0.84) / total, view.h * 0.24, 170);
    const pad = size * 0.55;

    let cursor = (-total * size) / 2;
    const letters = [...word].map((ch, i) => {
      const advance = widths[i] * size;
      const w = advance + pad * 2;
      const h = size + pad * 2;
      const sprite = makeCanvas(w * view.dpr, h * view.dpr);
      const g = sprite.getContext('2d');
      g.scale(view.dpr, view.dpr);
      g.font = `900 ${size}px ${DISPLAY}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      const x = w / 2, y = h / 2;

      // ชั้นแสงเรืองรอง ชมพู ฟ้า ม่วง
      [[COLOR.purple, 0.42], [COLOR.pink, 0.26], [COLOR.cyan, 0.12]].forEach(([color, blur]) => {
        g.shadowColor = rgba(color, 0.9);
        g.shadowBlur = size * blur * view.dpr;
        g.fillStyle = rgba(color, 0.55);
        g.fillText(ch, x, y);
      });
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;

      // ชั้นมิติด้านหลัง
      const depth = [COLOR.purple, COLOR.purple, COLOR.pink, COLOR.pink, COLOR.cyan];
      depth.forEach((color, n) => {
        const off = (depth.length - n) * size * 0.017;
        g.lineWidth = Math.max(1, size * 0.012);
        g.fillStyle = '#050609';
        g.fillText(ch, x + off, y + off);
        g.strokeStyle = rgba(color, 0.45 + n * 0.12);
        g.strokeText(ch, x + off, y + off);
      });

      // ชั้นหน้า
      const face = g.createLinearGradient(0, y - size / 2, 0, y + size / 2);
      face.addColorStop(0, '#FFFFFF');
      face.addColorStop(0.55, '#EAF5FF');
      face.addColorStop(1, '#C9D8FF');
      g.fillStyle = face;
      g.fillText(ch, x, y);

      const letter = { canvas: sprite, x: cursor + advance / 2, w, h };
      cursor += advance + gap * size;
      return letter;
    });

    logo = { letters, size, width: total * size };
  }

  /* ---------- วาดแต่ละองค์ประกอบ ---------- */

  function drawGlow(x, y, radius, color, alpha) {
    if (alpha <= 0.003 || radius <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.45, rgba(color, alpha * 0.4));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawGlobe(t, alpha, scale) {
    if (alpha <= 0.003) return;

    const disco = smooth(TIMELINE.shakeStart, 6.9, t);
    const amp = view.R * 0.042
      * smooth(TIMELINE.shakeStart, 7.9, t)
      * (1 - smooth(TIMELINE.slowStart, TIMELINE.spinStop, t));
    // ผลรวมคลื่นไซน์: สั่นแรงแต่ต่อเนื่อง ไม่กระโดด
    const cx = view.cx + amp * (Math.sin(t * 38) * 0.65 + Math.sin(t * 23 + 1.7) * 0.35);
    const cy = view.cy + amp * (Math.sin(t * 31 + 0.6) * 0.55 + Math.sin(t * 47 + 2.9) * 0.3);
    const R = view.R * scale;

    // แสงรอบโลก
    const halo = mix(COLOR.cyan, COLOR.pink, disco);
    const g = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.42);
    g.addColorStop(0, rgba(halo, 0));
    g.addColorStop(0.3, rgba(halo, 0.17 * alpha));
    g.addColorStop(0.55, rgba(mix(halo, COLOR.purple, 0.6), 0.07 * alpha));
    g.addColorStop(1, rgba(halo, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - R * 1.5, cy - R * 1.5, R * 3, R * 3);
    drawGlow(cx, cy, R, halo, (0.07 + 0.09 * disco) * alpha);

    const angle = spinAngle(t);
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const cosT = Math.cos(TILT), sinT = Math.sin(TILT);
    const cosR = Math.cos(ROLL), sinR = Math.sin(ROLL);
    const size = glyphDraw * scale;
    const half = size / 2;

    // เขียนการหมุนไว้ในลูปเพื่อไม่ต้องสร้าง object ใหม่ทุกเฟรม
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const z1 = -p.x * sinA + p.z * cosA;
      const z = p.y * sinT + z1 * cosT;
      if (z <= 0.02) continue;
      const x1 = p.x * cosA + p.z * sinA;
      const y2 = p.y * cosT - z1 * sinT;
      const sx = cx + (x1 * cosR - y2 * sinR) * R;
      const sy = cy - (x1 * sinR + y2 * cosR) * R;

      const depth = 0.25 + 0.75 * Math.sqrt(z);
      ctx.globalAlpha = alpha * depth * (p.land ? 1 : lerp(0.7, 1, disco));
      ctx.drawImage(glyphStrip(pointColor(p, t, disco)),
        p.glyph * glyphCell, 0, glyphCell, glyphCell,
        sx - half, sy - half, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function drawError(t) {
    const { errorStart, errorEnd } = TIMELINE;
    if (t < errorStart || t > errorEnd) return;

    const alpha = smooth(errorStart, errorStart + 0.3, t) * (1 - smooth(errorEnd - 0.4, errorEnd, t));
    const { canvas: sprite, w, h, size } = errorSprite;
    const left = view.cx - w / 2;
    const top = view.cy - h / 2;

    // เงามืดด้านหลังให้อ่านง่ายบนตัวอักษรของโลก
    ctx.save();
    ctx.translate(view.cx, view.cy);
    ctx.scale(1, 0.42);
    drawGlow(0, 0, w * 0.6, [5, 6, 9], 0.95 * alpha);
    ctx.restore();

    const tick = Math.floor(t * 14);
    const slices = 14;
    const slice = sprite.height / slices;
    for (let i = 0; i < slices; i++) {
      const n = hash3(tick, i, 3);
      const shift = n > 0.74 ? (hash3(i, tick, 9) - 0.5) * size * 0.3 : 0;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, 0, i * slice, sprite.width, slice,
        left + shift, top + (i * h) / slices, w, h / slices + 0.5);
      if (shift !== 0) {
        ctx.globalAlpha = alpha * 0.35;
        ctx.drawImage(sprite, 0, i * slice, sprite.width, slice,
          left - shift * 1.4, top + (i * h) / slices, w, h / slices);
      }
    }

    // เส้นสแกน
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = rgba(COLOR.red);
    const lineY = view.cy + (hash3(tick, 1, 1) - 0.5) * size;
    ctx.fillRect(view.cx - w * 0.38, lineY, w * 0.76, 1.5);
    ctx.globalAlpha = 1;
  }

  function drawExplosion(t) {
    const tau = t - TIMELINE.explode;
    if (tau < 0 || t >= TIMELINE.explodeEnd) return;

    const fade = 1 - smooth(TIMELINE.explodeEnd - 0.7, TIMELINE.explodeEnd, t);
    const reach = view.diag;
    const { cx, cy, R } = view;
    const travel = (time) => 1 - Math.exp(-1.15 * Math.max(0, time));

    // โลกขยายตัวและสลาย (เชื่อมต่อจากเฟรมก่อนระเบิดอย่างต่อเนื่อง)
    if (tau < 0.35) drawGlobe(t, 1 - smooth(0, 0.35, tau), 1 + easeOut(tau / 0.35) * 0.22);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // แกนกลางสว่าง
    const flash = smooth(0, 0.14, tau) * Math.exp(-2.3 * tau) * fade;
    drawGlow(cx, cy, R * (0.8 + tau * 2.2), COLOR.pink, 0.9 * flash);
    drawGlow(cx, cy, R * (0.35 + tau * 0.7), COLOR.white, 0.95 * flash);

    // ลำแสงรัศมี
    rays.forEach((ray) => {
      const local = tau - ray.delay;
      if (local <= 0) return;
      const alpha = smooth(0, 0.12, local) * (1 - smooth(0.6, 2.6, local)) * fade;
      if (alpha <= 0.003) return;
      const outer = easeOut(local / 1.1) * reach * ray.length;
      const inner = outer * smooth(0.1, 1.5, local) * 0.85;
      ctx.fillStyle = rgba(NEON[ray.color], alpha * 0.75);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ray.angle) * inner, cy + Math.sin(ray.angle) * inner);
      ctx.lineTo(cx + Math.cos(ray.angle - ray.width) * outer, cy + Math.sin(ray.angle - ray.width) * outer);
      ctx.lineTo(cx + Math.cos(ray.angle + ray.width) * outer, cy + Math.sin(ray.angle + ray.width) * outer);
      ctx.fill();
    });

    // คลื่นกระแทก
    [[0, COLOR.cyan], [0.16, COLOR.pink], [0.36, COLOR.purple]].forEach(([delay, color]) => {
      const local = tau - delay;
      if (local <= 0 || local >= 1.5) return;
      const radius = R * 0.3 + easeOut(local / 1.5) * reach * 0.6;
      const alpha = (1 - local / 1.5) * smooth(0, 0.08, local);
      ctx.strokeStyle = rgba(color, alpha * 0.2);
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(color, alpha * 0.8);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // อนุภาคเส้นแสง
    ctx.lineCap = 'round';
    sparks.forEach((s) => {
      const alpha = smooth(0, 0.1, tau) * (1 - smooth(s.life * 0.6, s.life, tau)) * fade;
      if (alpha <= 0.003) return;
      const head = s.origin * R + travel(tau) * reach * s.speed;
      const tail = s.origin * R + travel(tau - 0.13) * reach * s.speed;
      ctx.strokeStyle = rgba(NEON[s.color], alpha);
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(cx + s.dx * tail, cy + s.dy * tail);
      ctx.lineTo(cx + s.dx * head, cy + s.dy * head);
      ctx.stroke();
    });

    // เศษตัวอักษร ASCII จากผิวโลก
    debris.forEach((d) => {
      const alpha = smooth(0, 0.2, tau) * (1 - smooth(d.life * 0.6, d.life, tau)) * fade;
      if (alpha <= 0.003) return;
      const dist = travel(tau) * reach * d.speed;
      const size = glyphDraw * d.size;
      ctx.globalAlpha = alpha * (d.front > 0 ? 1 : 0.55);
      ctx.drawImage(glyphStrip(d.color),
        d.glyph * glyphCell, 0, glyphCell, glyphCell,
        cx + d.x + d.dx * dist - size / 2, cy + d.y + d.dy * dist - size / 2, size, size);
    });

    ctx.restore();
  }

  function drawLogo(t) {
    if (t < TIMELINE.reveal) return;

    const progress = clamp((t - TIMELINE.reveal) / 2.8);
    const appear = smooth(0, 1, progress);
    const scale = lerp(0.84, 1, easeOut(progress));
    const { letters, size, width } = logo;

    ctx.save();
    ctx.translate(view.cx, view.cy);

    ctx.save();
    ctx.scale(1, 0.38);
    drawGlow(0, 0, width * 0.75, COLOR.purple, 0.2 * appear);
    drawGlow(-width * 0.22, 0, width * 0.42, COLOR.pink, 0.12 * appear);
    drawGlow(width * 0.22, 0, width * 0.42, COLOR.cyan, 0.1 * appear);
    ctx.restore();

    ctx.scale(scale, scale);
    const middle = (letters.length - 1) / 2;
    letters.forEach((letter, i) => {
      // เผยจากตัวกลางออกสู่ด้านข้าง
      const delay = Math.abs(i - middle) * 0.16;
      const local = smooth(0, 1, (t - TIMELINE.reveal - delay) / 1.7);
      if (local <= 0) return;
      ctx.globalAlpha = local;
      ctx.drawImage(letter.canvas,
        letter.x - letter.w / 2, -letter.h / 2 + (1 - local) * size * 0.18,
        letter.w, letter.h);
    });
    ctx.restore();
  }

  /* ---------- เฟรมและตัวควบคุม ---------- */

  function render(t) {
    ctx.fillStyle = COLOR.bg;
    ctx.fillRect(0, 0, view.w, view.h);

    if (t < TIMELINE.explode) {
      const appear = smooth(0.15, 2.4, t);
      drawGlobe(t, appear, lerp(0.9, 1, easeOut(t / 3)));
      drawError(t);
    }
    drawExplosion(t);
    drawLogo(t);
  }

  function frame(now) {
    if (startTime === null) startTime = now;
    const t = Math.min((now - startTime) / 1000, TIMELINE.end);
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
    startTime = null;
    hiddenAt = null;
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
    } else if (phase === 'idle') {
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(0, 0, view.w, view.h);
    }
    // ระหว่างเล่น เฟรมถัดไปจะวาดให้เอง
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === view.w && h === view.h && dpr === view.dpr) return;

    view.w = w;
    view.h = h;
    view.dpr = dpr;
    view.cx = w / 2;
    view.cy = h / 2;
    view.R = Math.min(w * 0.38, h * 0.3, 360);
    view.diag = Math.hypot(w, h);
    view.compact = Math.min(w, h) < 600;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildGlobe();
    buildExplosion();
    buildErrorSprite();
    buildLogo();
    redraw();
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  // สลับแท็บแล้วกลับมา ให้เล่นต่อจากจุดเดิม
  document.addEventListener('visibilitychange', () => {
    if (phase !== 'playing') return;
    if (document.hidden) {
      hiddenAt = performance.now();
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (rafId === null) {
      if (startTime !== null && hiddenAt !== null) startTime += performance.now() - hiddenAt;
      hiddenAt = null;
      rafId = requestAnimationFrame(frame);
    }
  });

  button.addEventListener('click', play);
  resize();
})();
