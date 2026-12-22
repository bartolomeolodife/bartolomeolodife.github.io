/* Portfolio, pagina Analisi Danese Milano 2026: il libro 3D del sito /danese, inserito nella pagina
   (si ferma quando non si vede, la rotella scorre la pagina se il libro non è ingrandito).
   analisi danese 2026 — il libro in 3D.
   Ripreso da libro3d.js del portfolio (Trattato del ribelle) e adattato a un brossurato 15 × 15:
   copertina morbida lucida, carta patinata lucida, il blocco si flette quando si apre e quando le pagine atterrano. */
(function () {
  var host = document.getElementById('libro3d');
  if (!host || !window.THREE) return;
  var T3 = THREE, D = host.dataset;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lin(hex) { return new T3.Color(hex).convertSRGBToLinear(); }

  /* ---------- scena ---------- */
  var renderer = new T3.WebGLRenderer({ antialias: true, alpha: true, precision: 'highp', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));   // 19/12: più leggero, non scatta
  renderer.outputEncoding = T3.sRGBEncoding;
  // 20/12 (Barto): girando il libro la copertina passava di colpo da scura a bianca bruciata (le luci si sommano oltre il bianco): tone mapping morbido, le alte luci rientrano senza scatti
  renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.6;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T3.PCFShadowMap;   // 19/12: ombre più sfumate (con PCF il raggio conta)
  host.insertBefore(renderer.domElement, host.firstChild);
  var scene = new T3.Scene();
  var camera = new T3.PerspectiveCamera(28, 1, 0.1, 80);
  var hemi = new T3.HemisphereLight(0xffffff, 0x2a2a2a, 0.27); scene.add(hemi);   // 19/12: fondo nero, luce più forte e riflesso più netto (Barto)
  var sun = new T3.DirectionalLight(0xffffff, 0.22);
  sun.position.set(-2.2, 6, 3.2); sun.castShadow = false;
  sun.shadow.mapSize.set(2048, 2048);
  var sc = sun.shadow.camera; sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = 1; sc.far = 14;
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.003; sun.shadow.radius = 6;
  scene.add(sun);
  // una luce di taglio che fa il riflesso sulla carta lucida
  var gloss = new T3.DirectionalLight(0xffffff, 0.3); gloss.position.set(2.5, 3.2, -1.5); scene.add(gloss);
  var spot = new T3.PointLight(0xffffff, 0.2, 0, 2); spot.position.set(-1.2, 4.5, 2.6); scene.add(spot);
  var fill = new T3.DirectionalLight(0xffffff, 0.12); fill.position.set(3, 2, 3); scene.add(fill);
  /* 19/12 (Barto): un ambiente, non uno sfondo: pavimento scuro da studio fotografico che sfuma nel nero (nebbia),
     un faro dall'alto che fa la pozza di luce e l'ombra del libro sospeso, e un riflesso da softbox sulla copertina lucida */
  var ground = new T3.Mesh(new T3.PlaneGeometry(60, 60), new T3.MeshLambertMaterial({ color: 0x030303 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  scene.fog = new T3.Fog(0x000000, 6, 16);
  var pool = new T3.SpotLight(0xffffff, 0.72, 0, 0.3, 1, 1);
  pool.position.set(0, 8, 0.25); pool.target.position.set(0, -1.2, 0); pool.castShadow = false;   // 19/12: l'ombra calcolata tremolava girando il libro: al suo posto un'ombra morbida disegnata (soft)
  pool.shadow.mapSize.set(1024, 1024); pool.shadow.radius = 10; pool.shadow.bias = -0.0025; pool.shadow.normalBias = 0.03;   // 19/12: niente righe (acne) sul libro pool.shadow.camera.near = 2; pool.shadow.camera.far = 14;
  scene.add(pool); scene.add(pool.target);
  var soft = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d');
    var gr = g.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.45, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    var m = new T3.Mesh(new T3.PlaneGeometry(3.4, 3.4), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.position.z = 0.002; ground.add(m); return m;
  })();
  // il fascio di luce visibile: un cono trasparente che scende dal faro e si apre verso il pavimento
  var beam = (function () {
    var c = document.createElement('canvas'); c.width = 4; c.height = 256; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.05)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    var hh = 9.2, geo = new T3.CylinderGeometry(0.12, Math.tan(0.3) * hh + 0.3, hh, 64, 1, true);
    var m = new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, opacity: 0.05, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide, fog: false });
    var mesh = new T3.Mesh(geo, m); mesh.position.set(0, 8 - hh / 2, 0.22); mesh.renderOrder = 2; scene.add(mesh); return mesh;
  })();
  var ENV = (function () {
    function face(box) {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      var gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#0c0c0c'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      if (box) { g.filter = 'blur(6px)'; g.fillStyle = '#fff'; g.fillRect(box[0], box[1], box[2], box[3]); }
      return c;
    }
    var t = new T3.CubeTexture([face([70, 30, 40, 70]), face(null), face([24, 24, 80, 80]), face(null), face([20, 40, 30, 50]), face(null)]);
    t.needsUpdate = true; return t;
  })();
  var stackGroup = new T3.Group(); scene.add(stackGroup);
  // ombra morbida sotto il libro aperto, come nelle foto di prodotto: sul fondo bianco del sito le pagine bianche restano leggibili
  var halo = (function () {
    var c = document.createElement('canvas'); c.width = 256; c.height = 128; var g = c.getContext('2d');
    var gr = g.createRadialGradient(128, 64, 10, 128, 64, 128); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.55, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, .5, 0, 32); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    var m = new T3.Mesh(new T3.PlaneGeometry(3.9, 2.3), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 }));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.0008; m.renderOrder = -1; scene.add(m); return m;
  })();

  var imgLoader = new T3.ImageLoader(), cache = {}, maxAniso = renderer.capabilities.getMaxAnisotropy(), dirty = true, onTexReady = [];
  function mkTex(mirror) {
    var t = new T3.Texture(); t.encoding = T3.sRGBEncoding; t.anisotropy = maxAniso; t._ready = false;
    t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter;
    if (mirror) { t.wrapS = T3.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }
    return t;
  }
  function tex(url, mirror) {
    var e = cache[url];
    if (!e) {
      e = cache[url] = { a: mkTex(false), m: mkTex(true) };
      imgLoader.load(url, function (img) {
        [e.a, e.m].forEach(function (t) { t.image = img; t.needsUpdate = true; t._ready = true; });
        dirty = true; onTexReady.forEach(function (f) { f(); });
      });
    }
    return mirror ? e.m : e.a;
  }
  function ready(t) { return !t || t._ready; }
  var _edges = {};
  function foreTex(k) {
    k = k || 'taglio'; if (_edges[k]) return _edges[k];
    // 20/12: il bordo di ogni foglio è sfumato di poco (blur) e filtrato: girando il libro non compaiono più righe tremolanti (moiré) su taglio, testa e piede
    var cv = document.createElement('canvas'), t = _edges[k] = new T3.CanvasTexture(cv);
    t.encoding = T3.sRGBEncoding; t.anisotropy = 2; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipMapLinearFilter;
    var im = new Image(); im.onload = function () { cv.width = im.width * 2; cv.height = im.height * 2; var g = cv.getContext('2d'); g.filter = 'blur(7px)'; g.drawImage(im, 0, 0, cv.width, cv.height); t.needsUpdate = true; dirty = true; };
    im.src = D.base + k + '.png?v=2026-12-19b';
    return t;
  }
  function edgeTexture(r, g0, b) {
    var c = document.createElement('canvas'); c.width = 4; c.height = 512;
    var g = c.getContext('2d');
    for (var y = 0; y < 512; y++) { var v = ((y * 7919) % 7) - (y % 2 ? 6 : 0); g.fillStyle = 'rgb(' + (r + v) + ',' + (g0 + v) + ',' + (b + v) + ')'; g.fillRect(0, y, 4, 1); }
    var t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; return t;
  }

  /* ---------- il libro ---------- */
  function Book(cfg) {
    var me = this, W = cfg.w, H = cfg.h;
    var NP = cfg.pages, NL = NP / 2 + 1, LEAF = cfg.leaf, COV = cfg.cov, BLOCK = (NL - 1) * LEAF;
    var PAPER = lin(cfg.paper), EDGE = lin(cfg.edge);
    this.cfg = cfg; this.T = BLOCK + 2 * COV; this.NL = NL; this.W = W; this.H = H;
    this.root = new T3.Group(); this.pivot = new T3.Group(); this.geo = new T3.Group();
    this.root.add(this.pivot); this.pivot.add(this.geo);
    var book = this.geo;
    function pageName(p) { return p > cfg.last ? cfg.base + cfg.blank : cfg.base + cfg.dir + ('00' + p).slice(-3) + '.jpg?v=' + cfg.ver; }   // ?v: a ogni nuova versione del libro il browser riprende le pagine invece di usare quelle vecchie
    // la pagina 1 del PDF è la copertina: aperta, si vedono subito le pagine 2–3 (pagina 2 sul retro della copertina)
    function rectoOf(l) { return l === 0 ? cfg.base + cfg.cover : (l <= NP / 2 ? pageName(2 * l + 1) : (l === NL ? cfg.base + cfg.blank : null)); }
    function versoOf(l) { return l === 0 ? pageName(2) : (l <= NP / 2 ? pageName(2 * l + 2) : (l === NL ? cfg.base + cfg.back : null)); }
    this.isCover = function (l) { return l === 0 || l === NL; };
    // carta patinata lucida: un riflesso morbido; copertina plastificata lucida: un riflesso più netto
    function paperMat(o) { o.specular = new T3.Color(0x262626); o.shininess = 38; return new T3.MeshPhongMaterial(o); }
    function setGloss(m, cover) { m.specular.setHex(cover ? 0x1a1a1a : 0x141414); m.shininess = cover ? 90 : 38; var e = cover ? ENV : null; if (m.envMap !== e) { m.envMap = e; m.combine = T3.MixOperation; m.reflectivity = 0.03; m.needsUpdate = true; } }
    var WHITE = new T3.Color(0xffffff);
    function setMap(m, t) { if (t && !ready(t)) return; var w = t || null; if (m.map !== w) { m.map = w; m.needsUpdate = true; } m.color.copy(w ? WHITE : PAPER); }

    /* la piega vicino al dorso */
    var Y0 = 0.0035, CURL = 0.22, CURVE = 0, NXS = 44, curH = { l: 0, r: 0 };
    function g(s) { return s >= CURL ? 1 : 1 - Math.pow(1 - s / CURL, 2.2); }
    function gp(s) { return s >= CURL ? 0 : 2.2 * Math.pow(1 - s / CURL, 1.2) / CURL; }
    function topY(s, h) { var lo = Math.min(Y0, h); return h - CURVE * (h - lo) * (1 - g(s)); }
    function slope(s, h) { var lo = Math.min(Y0, h); return Math.atan(CURVE * (h - lo) * gp(s) / W); }
    function ao(s) { return 1 - CURVE * 0.2 * Math.pow(Math.max(0, 1 - s / 0.14), 2); }
    function sAt(i) { return Math.pow(i / NXS, 1.5); }

    /* la flessione: ogni metà del blocco è una molla. a = quanto si alza il taglio esterno (dm), v = velocità.
       La forma è un arco (s²): il libro aperto fa la mezza conca del brossurato, chiuso si piega come in mano. */
    var flex = { r: { a: 0, v: 0, t: 0 }, l: { a: 0, v: 0, t: 0 } };
    this.flex = flex;
    function lift(side, s) { return (side > 0 ? flex.r.a : flex.l.a) * s * s; }
    function liftSlope(side, s) { return Math.atan(2 * (side > 0 ? flex.r.a : flex.l.a) * s / W); }
    var K = 30, C = 2 * 0.32 * Math.sqrt(30);           // 19/12: più smorzata, dopo la scossa rimbalza poco
    this.stepFlex = function (dt) {
      var moving = false;
      ['r', 'l'].forEach(function (k) {
        var f = flex[k];
        if (me.opened) { if (f.a !== f.t || f.v) { f.a = f.t; f.v = 0; moving = true; } return; }   // libro aperto: niente oscillazioni (Barto, 9/12)
        var acc = -K * (f.a - f.t) - C * f.v;
        f.v += acc * dt; f.a += f.v * dt;
        if (me.opened && f.a < 0) { f.a = 0; if (f.v < 0) f.v = -f.v * 0.45; }    // sul tavolo non va sotto: rimbalza
        if (Math.abs(f.v) > 1e-4 || Math.abs(f.a - f.t) > 1e-4) moving = true;
      });
      if (moving) layout();
      return moving;
    };
    this.kick = function (r, l) { if (me.opened) return; flex.r.v += r || 0; flex.l.v += l || 0; };

    var WR = 0.74, WG = 0.88, WB = 1.15;
    var ec = new T3.Color(cfg.edge); var er = Math.round(ec.r * 255), eg = Math.round(ec.g * 255), eb = Math.round(ec.b * 255);
    function Stack(side) {
      this.side = side;
      this.edgeTex = edgeTexture(er, eg, eb);
      this.mTop = paperMat({ color: PAPER, vertexColors: true });
      this.mEdge = new T3.MeshLambertMaterial({ color: 0xffffff, map: this.edgeTex });
      this.mBot = paperMat({ color: PAPER }); setGloss(this.mBot, true);
      // 19/12 (Barto): il taglio esterno con le sezioni colorate come nella copia stampata (taglio.png: il bordo di ogni foglio, da strumenti/libro/taglio.py)
      this.mFore = new T3.MeshLambertMaterial({ color: 0xffffff, map: foreTex() }); this.mFore.shadowSide = T3.DoubleSide; this.rg = [-1, -1];
      // testa e piede: fatti di pagine come il taglio esterno (solo i filetti delle pagine a colore pieno)
      this.mHead = new T3.MeshLambertMaterial({ color: 0xffffff, map: foreTex('testa') }); this.mFoot = new T3.MeshLambertMaterial({ color: 0xffffff, map: foreTex('piede') }); this.mHead.shadowSide = this.mFoot.shadowSide = T3.DoubleSide;
      this.mTop.shadowSide = this.mEdge.shadowSide = this.mBot.shadowSide = T3.DoubleSide;
      this.mesh = new T3.Mesh(new T3.BufferGeometry(), [this.mTop, this.mEdge, this.mBot, this.mFore, this.mHead, this.mFoot]);
      this.mesh.castShadow = true; this.mesh.receiveShadow = true;
      this.h = -1; this.c = -1; this.a = -9;
      book.add(this.mesh);
    }
    Stack.prototype.build = function (h, A) {
      var sd = this.side, pos = [], uv = [], col = [], idx = [], n = 0, g1, g2, gq, rg = this.rg, NR = NL + 1;
      function v(x, y, z, a, b, c) { pos.push(x, y, z); uv.push(a, b); var d = 1 - c; col.push(1 - d * WR, 1 - d * WG, 1 - d * WB); return n++; }
      function yb(s) { return A * s * s; }
      // 19/12 (Barto): quando il blocco si flette i fogli scorrono e il taglio esterno si inclina, così si vedono le sezioni colorate (come nel video della copia stampata)
      var DSH = Math.max(0, A) * 2 / W * h * 1.3; function xb(s) { return sd * (s * W + DSH * Math.pow(s, 6)); }
      var rows = [];
      for (var i = 0; i <= NXS; i++) {
        var s = sAt(i), x = sd * s * W, y = topY(s, h) + yb(s), u = sd > 0 ? s : 1 - s;
        rows.push([v(x, y, -H / 2, u, 1, ao(s)), v(x, y, H / 2, u, 0, ao(s))]);
      }
      for (i = 0; i < NXS; i++) { var a = rows[i], b = rows[i + 1]; if (sd > 0) idx.push(a[0], a[1], b[0], b[0], a[1], b[1]); else idx.push(a[0], b[0], a[1], b[0], b[1], a[1]); }
      g1 = idx.length;
      // fianchi e taglio: il blocco delle pagine
      var gs = [g1], vt0 = 1 - rg[0] / NR, vb0 = 1 - (rg[1] + 1) / NR;
      [-1, 1].forEach(function (zs) {
        var z = zs * H / 2, prev = null;
        for (var i = 0; i <= NXS; i++) {
          var s = sAt(i), x = sd * s * W, y0 = yb(s), y = topY(s, h) + y0;
          var p = [v(xb(s), y0, z, s, vb0, 1), v(x, y, z, s, vt0, 1)];
          if (prev) { if ((zs > 0) === (sd > 0)) idx.push(prev[0], p[0], prev[1], p[0], p[1], prev[1]); else idx.push(prev[0], prev[1], p[0], p[0], prev[1], p[1]); }
          prev = p;
        }
        gs.push(idx.length);
      });
      gq = idx.length;
      // taglio esterno: u = dalla testa al piede della pagina, v = i fogli (riga 0 = copertina in alto nell'immagine)
      var xe = sd * W, ybe = yb(1), ye = topY(1, h) + ybe, vt = 1 - rg[0] / NR, vb = 1 - (rg[1] + 1) / NR;
      var xeb = xb(1), q = [v(xeb, ybe, -H / 2, 0, vb, 1), v(xe, ye, -H / 2, 0, vt, 1), v(xeb, ybe, H / 2, 1, vb, 1), v(xe, ye, H / 2, 1, vt, 1)];
      if (sd > 0) idx.push(q[0], q[1], q[2], q[2], q[1], q[3]); else idx.push(q[0], q[2], q[1], q[2], q[3], q[1]);
      g2 = idx.length;
      // sotto: il retro (a destra) o la copertina (a sinistra), curvi come il resto
      var bro = [];
      for (i = 0; i <= NXS; i++) {
        var s2 = sAt(i), x2 = xb(s2), u2 = sd > 0 ? 1 - s2 : s2;
        bro.push([v(x2, yb(s2) - 0.0002, -H / 2, u2, 1, 1), v(x2, yb(s2) - 0.0002, H / 2, u2, 0, 1)]);
      }
      for (i = 0; i < NXS; i++) { var c0 = bro[i], c1 = bro[i + 1]; if (sd > 0) idx.push(c0[0], c1[0], c0[1], c1[0], c1[1], c0[1]); else idx.push(c0[0], c0[1], c1[0], c1[0], c0[1], c1[1]); }
      var geo = new T3.BufferGeometry();
      geo.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
      geo.addGroup(0, g1, 0); geo.addGroup(gs[0], gs[1] - gs[0], 4); geo.addGroup(gs[1], gs[2] - gs[1], 5); geo.addGroup(gq, g2 - gq, 3); geo.addGroup(g2, idx.length - g2, 2); geo.computeVertexNormals();
      this.mesh.geometry.dispose(); this.mesh.geometry = geo;
    };
    Stack.prototype.set = function (h, A, topTex, botTex, coverTop, rg) {
      var rc = rg && (rg[0] !== this.rg[0] || rg[1] !== this.rg[1]); if (rc) this.rg = rg;
      if (rc || Math.abs(h - this.h) > 1e-7 || this.c !== CURVE || Math.abs(A - this.a) > 2e-6) { this.build(Math.max(h, 0.0001), A); this.h = h; this.c = CURVE; this.a = A; }
      setMap(this.mTop, topTex); setGloss(this.mTop, coverTop);
      setMap(this.mBot, botTex);
      this.mesh.visible = h > 0.00005;
    };
    var R = new Stack(1), Lft = new Stack(-1);
    /* 19/12 (Barto): da chiuso il blocco è fatto di fogli slegati: quando lo si scuote (o nella motion d'apertura) ogni foglio si flette
       con il suo ritardo (in alto più leggeri, più lenti), così al taglio si aprono un poco e fluttuano pagina per pagina.
       Tutti i fogli stanno in UNA sola geometria che si aggiorna in posto a ogni fotogramma (prima 26 blocchi ricostruiti: andava a scatti).
       Copertina e retro restano due lastre (Stack) con le loro immagini. Un foglio non scende mai sotto quello di sotto. */
    var NF = 56, FAN = [], SEG = 18;
    for (var fi = 0; fi < NF; fi++) { var q0 = fi / (NF - 1); FAN.push({ a: 0, v: 0, k: 34 * (1 - 0.62 * q0), c: 0.62 + 0.15 * (1 - q0) }); }   // molto smorzati: si richiudono senza rimbalzare
    var fanCov = new Stack(1), fanBack = new Stack(1); fanCov.mesh.visible = fanBack.mesh.visible = false;
    var fanMesh = (function () {
      var nv = NF * ((SEG + 1) * 2 + 4 + (SEG + 1) * 4), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [], g = [[], [], [], []], n = 0;
      function vtx(nx, ny, nz, u, v) { nor[n * 3] = nx; nor[n * 3 + 1] = ny; nor[n * 3 + 2] = nz; uv[n * 2] = u; uv[n * 2 + 1] = v; return n++; }
      var NR = NL + 1, base = [];
      for (var i = 0; i < NF; i++) {
        var lt = 1 + Math.floor((NL - 1) * (NF - 1 - i) / NF), lb = Math.max(lt, Math.floor((NL - 1) * (NF - i) / NF)), vt = 1 - lt / NR, vb = 1 - (lb + 1) / NR, b = { top: [], fore: [], head: [], foot: [] };
        var cu = i % 8, cv = Math.floor(i / 8);   // cella del foglio in fogli.jpg (8 x 7): la pagina vera, non carta bianca
        for (var k = 0; k <= SEG; k++) { var su = (cu + 0.004 + 0.992 * k / SEG) / 8; b.top.push([vtx(0, 1, 0, su, 1 - (cv + 0.004) / 7), vtx(0, 1, 0, su, 1 - (cv + 0.996) / 7)]); }
        for (k = 0; k < SEG; k++) { var a0 = b.top[k], a1 = b.top[k + 1]; g[0].push(a0[0], a0[1], a1[0], a1[0], a0[1], a1[1]); }
        b.fore = [vtx(1, 0, 0, 0, vb), vtx(1, 0, 0, 0, vt), vtx(1, 0, 0, 1, vb), vtx(1, 0, 0, 1, vt)];
        g[1].push(b.fore[0], b.fore[1], b.fore[2], b.fore[2], b.fore[1], b.fore[3]);
        [['head', -1, 2], ['foot', 1, 3]].forEach(function (d) {
          for (var k = 0; k <= SEG; k++) { var s = k / SEG; b[d[0]].push([vtx(0, 0, d[1], s, vb), vtx(0, 0, d[1], s, vt)]); }
          for (k = 0; k < SEG; k++) { var c0 = b[d[0]][k], c1 = b[d[0]][k + 1]; if (d[1] < 0) g[d[2]].push(c0[0], c0[1], c1[0], c1[0], c0[1], c1[1]); else g[d[2]].push(c0[0], c1[0], c0[1], c1[0], c1[1], c0[1]);   /* 20/12: triangoli rivolti verso l'esterno (prima verso l'interno: testa e piede diventavano grigi quando i fogli si aprivano) */ }
        });
        base.push(b);
      }
      var geo = new T3.BufferGeometry(), o = 0;
      geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T3.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T3.BufferAttribute(uv, 2));
      var all = g[0].concat(g[1], g[2], g[3]); geo.setIndex(all);
      g.forEach(function (gg, m) { geo.addGroup(o, gg.length, m); o += gg.length; });
      var atl = new T3.TextureLoader().load(D.base + 'fogli.jpg?v=2026-12-19a', function () { dirty = true; }); atl.encoding = T3.sRGBEncoding; atl.anisotropy = 8;
      var mPaper = paperMat({ color: 0xffffff, map: atl, side: T3.DoubleSide }), mF = new T3.MeshLambertMaterial({ map: foreTex('taglio') }), mH = new T3.MeshLambertMaterial({ map: foreTex('testa'), side: T3.DoubleSide }), mP = new T3.MeshLambertMaterial({ map: foreTex('piede'), side: T3.DoubleSide });
      var mesh = new T3.Mesh(geo, [mPaper, mF, mH, mP]); mesh.castShadow = true; mesh.receiveShadow = false; mesh.visible = false; mesh.frustumCulled = false; book.add(mesh);
      mesh.update = function (y0, h) {
        var hs = h / NF;
        for (var i = 0; i < NF; i++) {
          var b = base[i], A = FAN[i].a, yb = y0 + i * hs, P = function (id, x, y, z) { pos[id * 3] = x; pos[id * 3 + 1] = y; pos[id * 3 + 2] = z; };
          for (var k = 0; k <= SEG; k++) {
            var s = k / SEG, x = s * W, yl = yb + A * s * s, yt = yl + hs * 1.001;   // 20/12: niente più filo d’aria tra i fogli (faceva righe tremolanti sul taglio)
            P(b.top[k][0], x, yt, -H / 2); P(b.top[k][1], x, yt, H / 2);
            P(b.head[k][0], x, yl, -H / 2); P(b.head[k][1], x, yt, -H / 2);
            P(b.foot[k][0], x, yl, H / 2); P(b.foot[k][1], x, yt, H / 2);
          }
          var ye = yb + A, yte = ye + hs * 1.001;   // 20/12: taglio continuo, senza fessure bianche tra un foglio e l’altro
          P(b.fore[0], W, ye, -H / 2); P(b.fore[1], W, yte, -H / 2); P(b.fore[2], W, ye, H / 2); P(b.fore[3], W, yte, H / 2);
        }
        geo.attributes.position.needsUpdate = true;
      };
      return mesh;
    })();
    this.fanKick = function (e) { FAN.forEach(function (o, i) { o.v += e * (0.3 + 0.9 * i / (NF - 1)) * (0.85 + 0.3 * Math.random()); }); };
    var fanOn = false, fanH = 0, fanTop = null;
    this.stepFan = function (dt, t, lock) {
      var mov = false;
      if (lock) FAN.forEach(function (o) { o.a = t; o.v = 0; });   // 20/12: nella motion d'apertura i fogli restano uniti (niente passaggio blocco/fogli, niente righe)
      FAN.forEach(function (o, i) {
        var cc = 2 * o.c * Math.sqrt(o.k);
        o.v += (-o.k * (o.a - t) - cc * o.v) * dt; o.a += o.v * dt;
        var q = i / (NF - 1), lo = t - 0.01, hi = t + 0.003 + 0.009 * q;      // si aprono poco, non si spalancano (20/12: ancora meno)
        if (o.a > hi) { o.a = hi; if (o.v > 0) o.v *= -0.2; } if (o.a < lo) { o.a = lo; if (o.v < 0) o.v *= -0.2; }
        if (Math.abs(o.v) > 1e-4 || Math.abs(o.a - t) > 1e-4) mov = true;
      });
      for (var i = 1; i < NF; i++) if (FAN[i].a < FAN[i - 1].a) { FAN[i].a = FAN[i - 1].a; if (FAN[i].v < FAN[i - 1].v) FAN[i].v = FAN[i - 1].v; }
      // 20/12: quando i fogli sono quasi fermi si richiudono del tutto e torna il blocco unico (prima restavano aperti di un niente e il taglio faceva righe)
      var vmax = 0; FAN.forEach(function (o) { vmax = Math.max(vmax, Math.abs(o.v)); });
      if (vmax < 0.02 && FAN[NF - 1].a - FAN[0].a < 0.012) FAN.forEach(function (o) { o.a += (t - o.a) * Math.min(1, dt * 6); if (Math.abs(o.a - t) < 2e-4) { o.a = t; o.v = 0; } });
      var spread = FAN[NF - 1].a - FAN[0].a, want = fanOn ? spread > 0.0012 : spread > 0.004;   // 20/12: soglia con isteresi, il blocco non passa avanti e indietro tra fogli e blocco unico (cambiava la luce)
      if (want !== fanOn) { fanOn = want; layout(); return true; }
      if (fanOn && mov) { fanUpdate(); return true; }
      return mov;
    };
    function fanUpdate() {
      var h = fanH, hin = Math.max(0.001, h - 2 * COV);
      fanBack.set(COV, FAN[0].a, null, tex(cfg.base + cfg.back), false, [NL, NL]); fanBack.mesh.position.y = 0;
      fanCov.set(COV, FAN[NF - 1].a, fanTop ? tex(fanTop) : null, null, true, [0, 0]); fanCov.mesh.position.y = COV + hin;
      fanMesh.update(COV, hin);
    }
    function fanLayout(h, rTop) { fanH = h; fanTop = rTop; fanMesh.visible = fanCov.mesh.visible = fanBack.mesh.visible = true; fanUpdate(); }
        function fanHide() { fanMesh.visible = fanCov.mesh.visible = fanBack.mesh.visible = false; }

    /* dorso brossurato: piatto, appena arrotondato, con il titolo */
    var spine = new T3.Group(); book.add(spine);
    (function () {
      // 19/12 (Barto): dorso piatto come la copia stampata (brossura): una faccia dritta con due spigoli appena arrotondati.
      // Prima era un mezzo tubo e la scritta si deformava. u va dall'alto (piatto della copertina) al basso, in proporzione all'altezza.
      var T = BLOCK + 2 * COV, c = Math.min(0.012, T * 0.12), e = c, prof = [], segC = 6, i, j;
      for (i = 0; i <= segC; i++) { var a = Math.PI / 2 * i / segC; prof.push([-e * Math.sin(a), T - c + c * Math.cos(a)]); }
      for (i = 0; i <= segC; i++) { var a1 = Math.PI / 2 * i / segC; prof.push([-e * Math.cos(a1), c - c * Math.sin(a1)]); }
      var pos = [], uv = [], idx = [], NPf = prof.length;
      for (j = 0; j <= 1; j++) for (i = 0; i < NPf; i++) { pos.push(prof[i][0], prof[i][1], -H / 2 + H * j); uv.push((T - prof[i][1]) / T, j); }
      for (i = 0; i < NPf - 1; i++) { var a0 = i, b0 = a0 + NPf; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
      var gg = new T3.BufferGeometry();
      gg.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      var m = paperMat({ color: 0xffffff, side: T3.DoubleSide, map: tex(cfg.base + cfg.spine) }); setGloss(m, true);
      var w = new T3.Mesh(gg, m); w.castShadow = true; spine.add(w);
      // testa e piede del dorso chiusi, del colore del taglio
      var cp = [], ci = [];
      for (j = 0; j <= 1; j++) {
        var z = -H / 2 + H * j, o = cp.length / 3; cp.push(0, T / 2, z);
        for (i = 0; i < NPf; i++) cp.push(prof[i][0], prof[i][1], z);
        for (i = 0; i < NPf - 1; i++) ci.push(o, o + 1 + i, o + 2 + i);
      }
      var cg = new T3.BufferGeometry(); cg.setAttribute('position', new T3.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); cg.computeVertexNormals();
      spine.add(new T3.Mesh(cg, paperMat({ color: EDGE, side: T3.DoubleSide })));
    })();

    /* il foglio che gira */
    var SX = 46, SZ = 6, leafGeo = new T3.BufferGeometry();
    (function () {
      var pos = new Float32Array((SX + 1) * (SZ + 1) * 3), col = new Float32Array((SX + 1) * (SZ + 1) * 3), uv = [], idx = [];
      col.fill(1);
      for (var j = 0; j <= SZ; j++) for (var i = 0; i <= SX; i++) uv.push(i / SX, 1 - j / SZ);
      for (j = 0; j < SZ; j++) for (i = 0; i < SX; i++) { var a = j * (SX + 1) + i, b = a + SX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      leafGeo.setAttribute('position', new T3.BufferAttribute(pos, 3)); leafGeo.setAttribute('color', new T3.BufferAttribute(col, 3));
      leafGeo.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); leafGeo.setIndex(idx);
    })();
    var lf = paperMat({ color: PAPER, vertexColors: true }), lb = paperMat({ color: PAPER, vertexColors: true, side: T3.BackSide });
    lf.shadowSide = lb.shadowSide = T3.DoubleSide;
    var leafFront = new T3.Mesh(leafGeo, lf), leafBack = new T3.Mesh(leafGeo, lb);
    leafFront.receiveShadow = leafBack.receiveShadow = false; leafFront.castShadow = leafBack.castShadow = true;
    var leafGroup = new T3.Group(); leafGroup.add(leafFront, leafBack); leafGroup.visible = false; book.add(leafGroup);
    function surf(x, hy) { return x >= 0 ? topY(Math.min(1, x / W), curH.r) + lift(1, Math.min(1, x / W)) : topY(Math.min(1, -x / W), curH.l) + lift(-1, Math.min(1, -x / W)); }
    function bendLeaf(theta, grabZ, stiffK, hy) {
      var p = leafGeo.attributes.position.array, c = leafGeo.attributes.color.array;
      // la carta lucida è morbida: il foglio si incurva molto; la copertina un po' meno, ma si flette anche lei
      var b = Math.sin(theta) * stiffK, du = W / SX, t = theta / Math.PI, ct = Math.cos(theta), land = Math.pow(Math.abs(ct), 6), snap = Math.pow(Math.abs(ct), 14);
      for (var j = 0; j <= SZ; j++) {
        var v = j / SZ * 2 - 1, corner = grabZ * v * 0.45, x = 0, y = 0;
        for (var i = 0; i <= SX; i++) {
          var u = i / SX, k = (j * (SX + 1) + i) * 3;
          var floor = surf(x) - hy + 0.0009;
          if (y < floor) y = floor;
          var px = x, py = y;
          if (snap > 0) {
            var sx = ct > 0 ? u * W : -u * W, sy = surf(sx) - hy + 0.0009;
            px = x + (sx - x) * snap; py = y + (sy - y) * snap;
          }
          p[k] = px; p[k + 1] = py; p[k + 2] = -H / 2 + H * j / SZ;
          var dk = (1 - ao(u)) * land; c[k] = 1 - dk * WR; c[k + 1] = 1 - dk * WG; c[k + 2] = 1 - dk * WB;
          var base = theta + (1 - t) * (slope(u, curH.r) + liftSlope(1, u)) - t * (slope(u, curH.l) + liftSlope(-1, u));
          var phi = Math.min(Math.PI, Math.max(0, base + b * (u * u) * (1 + corner)));
          x += Math.cos(phi) * du; y += Math.sin(phi) * du;
        }
      }
      leafGeo.attributes.position.needsUpdate = true; leafGeo.attributes.color.needsUpdate = true;
      leafGeo.computeVertexNormals(); leafGeo.computeBoundingSphere();
    }

    /* stato */
    var L = 0; this.opened = false; this.flip = null;
    function heights(l) { if (l > NL) return { left: 2 * COV + (NL - 1) * LEAF, right: 0 }; return { left: l > 0 ? COV + (l - 1) * LEAF : 0, right: (NL - l) * LEAF + (l === 0 ? COV - LEAF : 0) + COV }; }
    this.heights = heights;
    function layout() {
      var f = me.flip, showL = f ? Math.min(L, f.leaf) : L, showR = f ? Math.max(L, f.leaf + 1) : L;
      var hl = heights(showL).left, hr = heights(showR).right;
      CURVE = me.opened && !(L > NL && !f) ? 1 : 0; curH.l = hl; curH.r = hr;
      var rTop = showR <= NL ? rectoOf(showR) : null, lTop = showL > 0 ? versoOf(showL - 1) : null;
      var useFan = fanOn && !me.opened && showR === 0 && !f;
      R.set(hr, flex.r.a, rTop ? tex(rTop) : null, tex(cfg.base + cfg.back), showR === 0, [Math.min(showR, NL), NL]);
      if (useFan) { R.mesh.visible = false; fanLayout(hr, rTop); } else fanHide();
      Lft.set(hl, flex.l.a, lTop ? tex(lTop) : null, tex(cfg.base + cfg.cover), showL === NL + 1, [Math.min(showL, NL + 1) - 1, 0]);
      spine.visible = (!me.opened && L === 0 && !f) || (L > NL && !f);
      spine.rotation.z = L > NL ? Math.PI : 0;       // richiuso sul retro: il dorso sta dall'altra parte
      spine.position.y = L > NL ? hl : 0;
      if (f) {
        leafGroup.visible = true;
        var rt = rectoOf(f.leaf), vt = versoOf(f.leaf);
        setMap(lf, rt ? tex(rt) : null); setMap(lb, vt ? tex(vt, true) : null);
        var cov = me.isCover(f.leaf); setGloss(lf, cov); setGloss(lb, cov);
        var hy = (CURVE ? Math.min(Y0, hr) * (1 - f.theta / Math.PI) + Math.min(Y0, Math.max(hl, 0.0001)) * (f.theta / Math.PI) : (hr + hl) / 2) + 0.0012;
        leafGroup.position.set(0, hy, 0);
        bendLeaf(f.theta, f.grabZ, cov ? 0.55 : 1.05, hy);
      } else leafGroup.visible = false;
      for (var l = L - 4; l <= L + 5; l++) { if (l < 0 || l > NL) continue; var a = rectoOf(l), b2 = versoOf(l); if (a) tex(a); if (b2) tex(b2); }
      var keep = {}; for (l = L - 8; l <= L + 9; l++) { if (l < 0 || l > NL) continue; keep[rectoOf(l)] = keep[versoOf(l)] = 1; }
      Object.keys(cache).forEach(function (u) {
        if (u.indexOf(cfg.dir) < 0 || keep[u] || !cache[u].a._ready) return;
        cache[u].a.dispose(); cache[u].m.dispose(); delete cache[u];
      });
      dirty = true;
    }
    this.layout = layout;
    onTexReady.push(function () { layout(); });
    this.L = function () { return L; };
    this.reset = function () { L = 0; me.flip = null; me.opened = false; flex.r.a = flex.l.a = flex.r.v = flex.l.v = 0; layout(); };
    this.animateFlip = function (target, ms, done) {
      var f = me.flip, from = f.theta, t0 = performance.now();
      f.anim = function (now) {
        var k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        f.theta = from + (target - from) * e; layout();
        if (k >= 1) {
          var leaf = f.leaf, toLeft = target >= Math.PI - 1e-3;
          me.flip = null; L = toLeft ? leaf + 1 : leaf; layout();
          if (me.onLand) me.onLand(leaf, toLeft, ms);
          done && done(); ui();
        }
      };
    };
    this.turn = function (dir, ms, done) {
      if (!me.opened || me.flip || me.wait) return false;
      if (dir > 0 && L >= me.maxL) return false; if (dir < 0 && L <= 1) return false;
      var leaf = dir > 0 ? L : L - 1;
      var need = [rectoOf(leaf), versoOf(leaf), rectoOf(leaf + 1), leaf > 0 ? versoOf(leaf - 1) : null].filter(Boolean).map(function (u) { return tex(u); });
      var t0 = performance.now(); me.wait = true;
      (function go() {
        if (need.some(function (t) { return !t._ready; }) && performance.now() - t0 < 2500) { setTimeout(go, 40); return; }
        me.wait = false;
        // la pagina si stacca: il lato da cui parte si alleggerisce e si solleva un poco
        var k = Math.min(1, (ms || 900) / 900); if (dir > 0) me.kick(0.32 * k, 0); else me.kick(0, 0.32 * k);
        me.flip = { leaf: leaf, theta: dir > 0 ? 0 : Math.PI, grabZ: 0.35 }; layout();
        me.animateFlip(dir > 0 ? Math.PI : 0, ms || 900, done);
      })();
      return true;
    };
    this.openCover = function (done) {
      me.opened = true; layout();
      me.flip = { leaf: 0, theta: 0, grabZ: 0.2 }; layout();
      me.animateFlip(Math.PI, 1250, done);
    };
    this.label = function () {
      if (!me.opened) return cfg.name;
      if (L > NL) return D.retro || cfg.name;
      var lp = L >= 1 ? 2 * L : null, rp = L <= NP / 2 ? 2 * L + 1 : null;
      if (lp > cfg.last) lp = null; if (rp > cfg.last) rp = null;
      // numeri come sono stampati: i file 001 e 002 sono prima e seconda di copertina, il file 003 è la pagina 1
      var off = cfg.off || 0; if (lp) lp -= off; if (rp) rp -= off; if (lp < 1) lp = null; if (rp < 1) rp = null;
      if (lp && rp) return D.pn + ' ' + lp + '–' + rp;
      if (lp || rp) return D.p1 + ' ' + (lp || rp);
      return cfg.name;
    };
    this.maxL = NL + 1;
    this.atEnd = function () { return L >= me.maxL; };
    this.goTo = function (l) { l = Math.max(1, Math.min(me.maxL, l | 0)); if (l === L && !me.flip) return; me.flip = null; L = l; layout(); };
    this.setCenter = function (k) { book.position.set(-W / 2 * (1 - k), -(1 - k) * me.T / 2, 0); };
    layout();
  }

  /* file 001 = prima di copertina, 002 = seconda (bianca), 003–206 = le 204 pagine interne (pagine 1–204 stampate, off = 2); terza bianca e quarta = retro.jpg. Carta 150 g ≈ 0,12 mm; copertina 350 g plastificata ≈ 0,40 mm. Si rifà tutto con strumenti/libro/aggiorna_libro.py */
  var libro = new Book({ name: D.name, base: D.base, dir: 'hd/', pages: 204, last: 206, off: 2, w: 1.5, h: 1.5,
    paper: '#ffffff', edge: '#f3f3f1', leaf: 0.00165, cov: 0.004,
    ver: '2026-12-16a', cover: 'hd/001.jpg?v=2026-12-16a', blank: 'bianca.jpg', back: 'retro.jpg', spine: 'dorso.jpg?v=2026-12-19c' });
  var books = [libro], W = libro.W, H = libro.H;
  stackGroup.add(libro.root);

  /* quando una pagina atterra il blocco fa l'onda: il lato che la riceve si schiaccia e rimbalza, l'altro si rialza */
  libro.onLand = function (leaf, toLeft, ms) {
    var k = Math.min(1, ms / 900);
    if (leaf === 0 && toLeft) { libro.kick(0.9, 1.25); return; }            // copertina aperta: il libro si apre a conca e si assesta
    if (toLeft) libro.kick(0.22 * k, -0.42 * k); else libro.kick(-0.42 * k, 0.22 * k);
  };

  /* ---------- pose ---------- */
  var mode = 'stack', active = null, busy = false;
  var S = { yaw: -0.85, pitch: 0.42, el: 0.5, az: 0, dist: 10, look: 0, read: 0, zoom: 1, px: 0, pz: 0 };
  libro.pose = { yaw: 0, pitch: 0 };
  function fitDist(wide, high) {
    var a = camera.aspect, t = Math.tan(T3.MathUtils.degToRad(camera.fov / 2));
    return Math.max(high / 2 / t, wide / 2 / (t * a));
  }
  function distFor(m) {
    if (m === 'stack') return camera.aspect < 1 ? fitDist(W * 2.1, H * 1.6) : fitDist(W * 2.4, H * 2.0);
    return camera.aspect < 1 ? fitDist(2 * W * 1.1, H * 1.5) : fitDist(2 * W * 1.35, H * 1.75);
  }
  var EL_READ = 1.18, floatY = 0, floatR = 0, lastVel = {};
  function place() {
    var tb = libro.T, r = S.read;
    libro.root.position.set(0, 0, 0);
    stackGroup.rotation.set(S.pitch * (1 - r), S.yaw * (1 - r), 0, 'YXZ');
    stackGroup.position.y = -tb / 2 * (1 - r) + floatY; stackGroup.rotation.z = floatR;
    libro.setCenter(r);
    ground.position.y = (-1.2 * (1 - r)) - 0.0005;
    soft.material.opacity = (1 - r) * Math.max(0.35, 1 - Math.max(0, floatY) * 3); soft.visible = r < 0.99;
    halo.material.opacity = 0.32 * r * r; halo.visible = r > 0.01; halo.position.x = S.read > .99 && libro.L() > libro.NL ? -W / 2 : 0;
    var d = S.dist / S.zoom, el = S.el;
    scene.fog.near = d * 0.75; scene.fog.far = d * 1.9;
    camera.position.set(S.px + Math.sin(S.az) * Math.cos(el) * d, Math.sin(el) * d, S.pz + Math.cos(S.az) * Math.cos(el) * d);
    camera.lookAt(S.px, S.look, S.look * 0.3 + S.pz);
    var nr = Math.max(0.05, d * 0.3), fr = d * 3.5;
    if (Math.abs(camera.near - nr) > 1e-4 || Math.abs(camera.far - fr) > 1e-3) { camera.near = nr; camera.far = fr; camera.updateProjectionMatrix(); }
  }
  var tweens = [];
  function tween(to, ms, done) {
    var from = {}, t0 = performance.now(); for (var key in to) from[key] = S[key];
    tweens.push(function (now) {
      var k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      for (var key in to) S[key] = from[key] + (to[key] - from[key]) * e;
      if (k >= 1) { done && done(); return true; } return false;
    });
  }
  function shortAngle(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }
  function toRead() {
    if (busy || mode !== 'stack') return;
    S.yaw = shortAngle(S.yaw); busy = true; active = libro; S.zoom = 1; S.px = S.pz = 0;
    mode = 'read'; ui();
    tween({ read: 1, el: EL_READ, az: 0, dist: distFor('read'), look: 0.18, yaw: 0, pitch: 0 }, 1150, function () {
      libro.openCover(function () { busy = false; ui(); });
    });
  }
  function closeRead() {
    if (busy || mode !== 'read' || !active || active.flip) return; busy = true;
    host.classList.add('fade');
    setTimeout(function () {
      active.reset(); S.read = 0; S.look = 0; S.zoom = 1; S.px = S.pz = 0; S.az = 0;
      mode = 'stack'; S.yaw = -0.85; S.pitch = 0.42; S.el = 0.5; S.dist = distFor('stack'); active = null;
      host.classList.remove('fade'); busy = false; ui(); dirty = true;
    }, 320);
  }

  /* ---------- ingrandimento ---------- */
  var ZMAX = 4.5;
  function clampPan() {
    if (!active) return; var k = 1 - 1 / S.zoom, mx = W * 1.05 * k, mz = H / 2 * 1.05 * k;
    S.px = Math.max(-mx, Math.min(mx, S.px)); S.pz = Math.max(-mz, Math.min(mz, S.pz));
  }
  function zoomAt(cx, cy, nz) {
    nz = Math.max(1, Math.min(ZMAX, nz));
    var p = planeHit({ clientX: cx, clientY: cy });
    if (p) { var k = 1 - S.zoom / nz; S.px += (p.x - S.px) * k; S.pz += (p.z - S.pz) * k; }
    S.zoom = nz; if (nz <= 1.001) { S.zoom = 1; S.px = S.pz = 0; }
    clampPan(); host.classList.toggle('is-zoom', S.zoom > 1.02); dirty = true;
  }
  function zoomed() { return mode === 'read' && S.zoom > 1.02; }

  /* ---------- puntatore ---------- */
  var ray = new T3.Raycaster(), ndc = new T3.Vector2(), plane = new T3.Plane(new T3.Vector3(0, 1, 0), 0), hit = new T3.Vector3();
  function setRay(e) { var r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
  function planeHit(e) {
    setRay(e); plane.constant = -(libro.heights(libro.L()).right * 0.6);
    return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
  }
  var drag = null, cv = renderer.domElement, idle = 0, vel = { yaw: 0, pitch: 0 };
  cv.style.touchAction = 'pan-y';
  var ptrs = {}, pinch = null, clickT = 0;
  function pinchState() { var k = Object.keys(ptrs); if (k.length < 2) return null; var a = ptrs[k[0]], b = ptrs[k[1]]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  cv.addEventListener('pointerdown', function (e) {
    intro = null;                                        // se lo si tocca, la motion d'apertura si ferma
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (mode === 'read' && !busy && Object.keys(ptrs).length === 2) {
      pinch = pinchState(); pinch.z = S.zoom;
      if (active && active.flip && !active.flip.anim) { active.flip = null; active.layout(); }
      drag = null; return;
    }
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    if (zoomed()) { drag.pan = true; cv.setPointerCapture(e.pointerId); return; }
    if (mode === 'read' && !busy && active && !active.flip) {
      var p = planeHit(e), L = active.L();
      if (p && Math.abs(p.z) < H / 2 && Math.abs(p.x) < W * 1.02) {
        if (p.x > W * 0.06 && L < active.maxL) drag.leaf = { leaf: L, dir: 1, gz: p.z / (H / 2) };
        else if (p.x < -W * 0.06 && L > 1) drag.leaf = { leaf: L - 1, dir: -1, gz: p.z / (H / 2) };
      } else drag.orbit = true;                          // fuori dalle pagine: si gira attorno al libro aperto
    }
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', function (e) {
    if (ptrs[e.pointerId]) { ptrs[e.pointerId].x = e.clientX; ptrs[e.pointerId].y = e.clientY; }
    if (pinch) { var ps = pinchState(); if (ps && pinch.d > 0) zoomAt(ps.x, ps.y, pinch.z * ps.d / pinch.d); return; }
    if (!drag) return;
    if (drag.pan) {
      var r = cv.getBoundingClientRect(), wpp = 2 * Math.tan(T3.MathUtils.degToRad(camera.fov / 2)) * (S.dist / S.zoom) / r.height;
      drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      S.px -= (e.clientX - drag.x) * wpp; S.pz -= (e.clientY - drag.y) * wpp / Math.sin(S.el);
      clampPan(); drag.x = e.clientX; drag.y = e.clientY; dirty = true; return;
    }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'stack' && !busy) {
      S.yaw += dx * 0.009; S.pitch = Math.max(-1.35, Math.min(1.45, S.pitch + dy * 0.007)); vel.yaw = dx * 0.009; vel.pitch = dy * 0.007;
    } else if (mode === 'read' && drag.orbit && !busy && drag.moved > 3) {
      S.az -= dx * 0.008; S.el = Math.max(0.12, Math.min(1.45, S.el + dy * 0.006));
    } else if (mode === 'read' && drag.leaf && drag.moved > 6 && active) {
      if (!active.flip) active.flip = { leaf: drag.leaf.leaf, theta: drag.leaf.dir > 0 ? 0 : Math.PI, grabZ: drag.leaf.gz };
      var p = planeHit(e);
      if (p && active.flip && !active.flip.anim) { active.flip.theta = Math.acos(Math.max(-1, Math.min(1, p.x / W))); active.flip.grabZ = drag.leaf.gz; active.layout(); }
    }
    idle = performance.now(); dirty = true; drag.x = e.clientX; drag.y = e.clientY;
  });
  function up(e) {
    delete ptrs[e.pointerId]; if (pinch) { if (Object.keys(ptrs).length < 2) pinch = null; return; }
    if (!drag) return; var d = drag; drag = null;
    if (d.pan && d.moved >= 6) return;
    if (d.moved < 6) {
      if (mode === 'stack') { toRead(); return; }
      if (mode === 'read' && active && !d.orbit) {
        if (active.flip && !active.flip.anim) { active.flip = null; active.layout(); }
        var p = planeHit(e); if (!p) return;
        if (clickT && e.timeStamp - clickT.t < 260) { clearTimeout(clickT.h); clickT = 0; dblZoom(e); return; }
        var me2 = { t: e.timeStamp, h: 0 };
        me2.h = setTimeout(function () { if (clickT === me2) clickT = 0; step(p.x >= 0 ? 1 : -1); }, 230); clickT = me2;
      }
      return;
    }
    if (mode === 'read' && active && active.flip && !active.flip.anim) active.animateFlip(active.flip.theta > Math.PI / 2 ? Math.PI : 0, 560);
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('dblclick', function (e) { e.preventDefault(); });
  function dblZoom(e) {
    if (mode !== 'read' || busy) return;
    var from = { zoom: S.zoom, px: S.px, pz: S.pz };
    zoomAt(e.clientX, e.clientY, S.zoom > 1.5 ? 1 : 2.6);
    var to = { zoom: S.zoom, px: S.px, pz: S.pz }; S.zoom = from.zoom; S.px = from.px; S.pz = from.pz;
    tween(to, 450);
  }
  cv.addEventListener('wheel', function (e) {
    if (mode === 'read' && S.zoom <= 1.001 && !e.ctrlKey) return;   // portfolio: la rotella scorre la pagina; si ingrandisce col doppio clic o con due dita
    if (busy) return; e.preventDefault();
    if (mode === 'read') { zoomAt(e.clientX, e.clientY, S.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002))); return; }
    var base = distFor(mode); S.dist = Math.max(base * 0.35, Math.min(base * 1.5, S.dist * (1 + e.deltaY * 0.0012))); idle = performance.now(); dirty = true;
  }, { passive: false });
  var queued = 0;
  function step(dir) {
    if (mode !== 'read' || !active || busy) return;
    if (dir < 0 && active.L() <= 1) { closeRead(); return; }
    if (active.flip || active.wait) { queued = dir; return; }
    var b = active, wasEnd = b.L() > b.NL;
    if (wasEnd && dir < 0 && S.zoom <= 1.001) tween({ px: 0 }, 600);
    active.turn(dir, 820, function () {
      if (b === active && b.L() > b.NL && S.zoom <= 1.001) tween({ px: -W / 2 }, 600);
      if (queued) { var q = queued; queued = 0; requestAnimationFrame(function () { step(q); }); } });
  }

  /* ---------- controlli ---------- */
  var ctl = document.querySelector('.libro-ctl');
  var bp = ctl.querySelector('.libro-prev'), bn = ctl.querySelector('.libro-next'), lab = ctl.querySelector('.libro-n'), bo = ctl.querySelector('.libro-open'), bv = ctl.querySelector('.libro-vista');
  var hint = document.querySelector('.libro-hint');
  var sl = document.querySelector('.libro-scrub');
  var scrubTo = null, scrubbing = false;
  function pump() {
    if (mode !== 'read' || !active || busy || scrubTo === null) { scrubbing = false; return; }
    if (active.flip || active.wait) return;
    var L = active.L(), d = scrubTo - L;
    if (!d) { scrubbing = false; scrubTo = null; ui(); return; }
    var dir = d > 0 ? 1 : -1, n = Math.abs(d);
    if (n > 7) { active.goTo(scrubTo - dir * 7); ui(); n = 7; }
    scrubbing = true;
    if (!active.turn(dir, n > 3 ? 190 : (n > 1 ? 280 : 450), function () { requestAnimationFrame(pump); })) { scrubbing = false; scrubTo = null; }
  }
  sl.addEventListener('input', function () {
    if (mode !== 'read' || !active || busy) return;
    scrubTo = Math.max(1, Math.min(active.maxL, +sl.value)); lab.textContent = active.label();
    if (!scrubbing) pump();
  });
  function ui() {
    var reading = mode === 'read';
    lab.textContent = reading && active ? active.label() : D.name;
    bp.hidden = bn.hidden = bv.hidden = !reading;
    bp.disabled = !reading || busy; bn.disabled = !reading || (active && active.atEnd());
    bo.textContent = reading ? D.close : D.open;
    host.classList.toggle('is-open', reading); cv.style.touchAction = reading ? 'none' : 'pan-y';
    if (hint) { var hh = reading ? D.hintRead : D.hintStack; if (matchMedia('(pointer:coarse)').matches) hh = hh.split(' · ').filter(function (x) { return !/rotella|scroll|molette/i.test(x); }).join(' · '); hint.textContent = hh; }
    sl.hidden = !reading; if (reading && active) { sl.max = active.maxL; if (document.activeElement !== sl) sl.value = active.L(); }
  }
  bp.addEventListener('click', function () { step(-1); });
  bn.addEventListener('click', function () { step(1); });
  bo.addEventListener('click', function () { if (mode === 'stack') toRead(); else closeRead(); });
  bv.addEventListener('click', function () { if (mode === 'read') tween({ az: 0, el: EL_READ, zoom: 1, px: 0, pz: 0 }, 700, function () { host.classList.remove('is-zoom'); }); });
  addEventListener('keydown', function (e) {
    if (!vis || mode !== 'read') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Escape') closeRead();
  });
  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!tweens.length) S.dist = distFor(mode);
    dirty = true;
  }
  new ResizeObserver(resize).observe(host);
  var vis = true;
  new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) { dirty = true; last = performance.now(); } }, { threshold: 0.02 }).observe(host);

  /* ---------- ciclo ---------- */
  var last = performance.now();
  var lightK = 0;
  requestAnimationFrame(function frame(now) {
    if (!vis) { requestAnimationFrame(frame); return; }
    var dt = Math.min(0.04, (now - last) / 1000); last = now;
    // da aperto la luce cala (somma sotto 1) e il riflesso quasi sparisce: i colori chiari delle pagine non si bruciano in bianco
    var lt = mode === 'read' ? 1 : 0;
    if (Math.abs(lt - lightK) > 0.002) {
      lightK += (lt - lightK) * Math.min(1, dt * 2.2);   // 20/12: passaggio di luce più lento, senza scatti
      /* 20/12 (Barto): da aperto niente faro né riflessi, luce piana e senza tone mapping: le pagine si vedono con i loro colori veri (prima grigie e slavate) */
      var openTM = lightK > 0.5;
      if (openTM !== (renderer.toneMapping === T3.NoToneMapping)) { renderer.toneMapping = openTM ? T3.NoToneMapping : T3.ACESFilmicToneMapping; scene.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; }); }); }
      var kk = lightK;
      hemi.intensity = 0.27 + (0.94 - 0.27) * kk; renderer.toneMappingExposure = 1.6; ground.material.color.setScalar(0.0012 * (1 - kk));
      pool.intensity = 0.72 * (1 - kk); sun.intensity = 0.22 + (0.16 - 0.22) * kk; sun.castShadow = kk > 0.5; beam.material.opacity = 0.05 * (1 - kk);
      gloss.intensity = 0.3 * (1 - kk); spot.intensity = 0.2 * (1 - kk); fill.intensity = 0.12 - 0.08 * kk;
      if (openTM) { var sc = 0.66 + 0.34 * Math.min(1, (kk - 0.5) / 0.5); hemi.intensity *= sc; sun.intensity *= sc; fill.intensity *= sc; }   // al cambio di tone mapping la luminosità resta uguale, poi sale piano
      dirty = true;
    }
    if (tweens.length) { tweens = tweens.filter(function (f) { return !f(now); }); dirty = true; }
    if (libro.flip && libro.flip.anim) { libro.flip.anim(now); dirty = true; }
    // obiettivi della flessione: aperto sul tavolo il brossurato non sta mai del tutto piatto; chiuso si piega se lo si muove
    var fx = libro.flex;
    if (mode === 'read') {
      var rest = 0.028, end = libro.L() > libro.NL; fx.r.t = end ? 0 : rest; fx.l.t = end ? 0 : rest;
      var lf2 = libro.flip;

    }
    else {
      var bend = Math.max(-0.09, Math.min(0.09, -vel.pitch * 2.2 + Math.abs(vel.yaw) * 0.9));
      fx.r.t = 0.004 + bend; fx.l.t = 0;
      // scossa: quanto cambia la velocità tra un fotogramma e l'altro spinge i fasci di fogli
      var jerk = Math.abs(vel.yaw - (lastVel.yaw || 0)) + Math.abs(vel.pitch - (lastVel.pitch || 0)), spd = Math.abs(vel.yaw) + Math.abs(vel.pitch);
      if (spd > 0.05 && jerk > 0.02) libro.fanKick(Math.min(0.09, jerk * 1.4));   // 20/12: solo una scossa vera, non il semplice girare il libro
      lastVel.yaw = vel.yaw; lastVel.pitch = vel.pitch;
      if (intro) {                                       // apertura della pagina: il brossurato si flette ad arco e torna, come il libro di ss16studio
        var it2 = Math.max(0, (now - intro.t0) / 1000);
        if (it2 >= intro.K[intro.K.length - 1][0]) { intro = null; idle = now; }
        else {
          var K = intro.K, a = K[0], b = K[1];
          for (var ki = 0; ki < K.length - 1; ki++) if (it2 >= K[ki][0] && it2 < K[ki + 1][0]) { a = K[ki]; b = K[ki + 1]; }
          var u = (it2 - a[0]) / (b[0] - a[0]), e2 = 0.5 - 0.5 * Math.cos(Math.PI * u);
          fx.r.t = a[1] + (b[1] - a[1]) * e2;
          var w = Math.min(1, it2 / 2.6), ew = 1 - Math.pow(1 - w, 3);
          S.yaw = intro.y0 + (-0.85 - intro.y0) * ew; S.pitch = intro.p0 + (0.42 - intro.p0) * ew; S.dist = intro.d0 + (distFor('stack') - intro.d0) * ew;
        }
      }
    }
    // 19/12 (Barto): il libro arriva dal basso fluttuando e poi resta sospeso, con un'oscillazione lenta
    if (mode === 'stack' && !still) {
      var ft = (now - floatT0) / 1000, rise = Math.min(1, Math.max(0, ft / 1.8)), er = 1 - Math.pow(1 - rise, 3);
      floatY = -2.4 * (1 - er) + 0.045 * Math.sin(ft * 1.5) * er; floatR = 0.02 * Math.sin(ft * 1.1) * er; dirty = true;
    } else if (floatY !== 0 || floatR !== 0) { floatY *= 1 - Math.min(1, dt * 6); floatR *= 1 - Math.min(1, dt * 6); if (Math.abs(floatY) < 1e-4) { floatY = 0; floatR = 0; } dirty = true; }
    if (libro.stepFlex(dt)) dirty = true;
    if (mode !== 'read' && libro.stepFan(dt, fx.r.a, !!intro)) dirty = true;
    if (!drag && !tweens.length && mode !== 'read') {
      vel.yaw *= 0.92; vel.pitch *= 0.92;
      S.yaw += vel.yaw; S.pitch = Math.max(-1.35, Math.min(1.45, S.pitch + vel.pitch));
      if (!still && now - idle > 2500) S.yaw += 0.0018;
      dirty = true;
    }
    if (dirty) { place(); renderer.render(scene, camera); dirty = false; }
    requestAnimationFrame(frame);
  });
  resize(); S.dist = distFor('stack'); place(); ui();
  // la motion d'apertura: tempi in secondi e quanto si alza il taglio esterno (dm): su, giù, ancora su, poi la molla lo lascia andare
  var intro = null, floatT0 = performance.now();
  function startIntro() {
    floatT0 = performance.now();
    if (still || mode !== 'stack') return;
    // 19/12 (Barto): parte guardando il taglio esterno, si flette di più (si vedono le sezioni colorate) e finisce di tre quarti sul taglio
    intro = { t0: performance.now() + 250, y0: -2.1, p0: 0.16, d0: distFor('stack') * 0.9,
      K: [[0, 0], [0.7, 0.15], [1.4, -0.045], [2.05, 0.065], [2.65, -0.012], [3.2, 0.004]] };   // 20/12 (Barto): flessione meno accentuata e più lenta
    S.yaw = intro.y0; S.pitch = intro.p0; S.dist = intro.d0; dirty = true;
  }
  startIntro();
  window.__libro = { intro: startIntro, S: S, b: libro, read: toRead, close: closeRead, turn: step, mode: function () { return mode; }, state: function () { return { mode: mode, L: libro.L(), busy: busy, flex: libro.flex }; } };
})();
