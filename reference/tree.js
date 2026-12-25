/* Based on Octy-10/xmas (MIT). See LICENSE.txt. */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // .parity-work/src/scene/math.js
  var TAU = Math.PI * 2;
  var GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  function seededRandom(seed) {
    return () => {
      seed = seed + 1831565813 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var clamp01 = (value) => Math.min(1, Math.max(0, value));
  var smooth = (t) => t * t * (3 - 2 * t);
  var lerp = (from, to, t) => from + (to - from) * t;
  var approach = (value, target, rate, seconds) => value + (target - value) * (1 - Math.exp(-rate * seconds));
  var burstEase = (t) => 1 - (1 - t) ** 3 * (1 - 3.2 * t);
  var gatherEase = (t) => t ** 3 * (2.6 - 1.6 * t);
  var add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  var subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  var scale = (v, by) => [v[0] * by, v[1] * by, v[2] * by];
  var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  var mix = (a, b, t) => add(a, scale(subtract(b, a), t));
  var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function normalize(v, fallback = [0, 1, 0]) {
    const length = Math.hypot(...v);
    return length < 1e-6 ? fallback : scale(v, 1 / length);
  }
  function rotateY([x, y, z], angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [cos * x + sin * z, y, -sin * x + cos * z];
  }
  function rotateAround(v, axis, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return add(add(scale(v, cos), scale(cross(axis, v), sin)), scale(axis, dot(axis, v) * (1 - cos)));
  }
  function perspective(out, fov, aspect, near, far) {
    const focal = 1 / Math.tan(fov / 2);
    out.fill(0);
    out[0] = focal / aspect;
    out[5] = focal;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = 2 * far * near / (near - far);
  }
  function lookAt(out, eye, target, up) {
    const back = normalize(subtract(eye, target));
    const right = normalize(cross(up, back), [1, 0, 0]);
    const top = cross(back, right);
    out.set([right[0], top[0], back[0], 0, right[1], top[1], back[1], 0, right[2], top[2], back[2], 0, -dot(right, eye), -dot(top, eye), -dot(back, eye), 1]);
  }
  function multiply(out, a, b) {
    for (let column = 0; column < 4; column++)
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[column * 4 + k];
        out[column * 4 + row] = sum;
      }
  }
  function project(matrix, [x, y, z], width, height) {
    const row = (i) => matrix[i] * x + matrix[4 + i] * y + matrix[8 + i] * z + matrix[12 + i];
    const w = row(3);
    if (w <= 0) return null;
    return [(row(0) / w * 0.5 + 0.5) * width, (0.5 - row(1) / w * 0.5) * height, w];
  }
  var fract = (x) => x - Math.floor(x);
  function hash(x, y) {
    const a = fract(x * 0.1031);
    const b = fract(y * 0.1031);
    const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
    return fract((a + b + 2 * d) * (a + d));
  }

  // .parity-work/src/photos/card-face.js
  var FACE = { width: 384, height: 480 };
  var FOCUS_FACE = { width: 1152, height: 1440 };
  var FONT = {
    label: 'Archivo, "Oct Han", sans-serif',
    hanzi: '"Oct Han", Archivo, sans-serif',
    script: '"Pinyon Script", cursive',
    hand: '"Long Cang", "Pinyon Script", cursive'
  };
  var GREETINGS = [
    { glyph: "光", caption: "Light" },
    { glyph: "Noël", caption: "圣诞快乐" },
    { glyph: "雪", caption: "Snow" },
    { glyph: "12.25", caption: "Merry Christmas" },
    { glyph: "暖", caption: "Warmth" },
    { glyph: "Joy", caption: "平安喜乐" },
    { glyph: "愿", caption: "Wish" },
    { glyph: "", caption: "Silent Night" }
  ];
  var PAPER = { sheet: ["#f4efe6", "#e9e2d6"], pen: "#4a3f45", rim: "rgb(60 40 50 / 0.22)" };
  var colors;
  var setCardColors = (card) => colors = card;
  var WINDOW = { x: 6, y: 6, width: 88, height: 89 };
  var CAPTION_Y = (WINDOW.y + WINDOW.height + 125) / 2;
  var loadHandwriting = (text) => document.fonts.load(`400 64px ${FONT.hand}`, text).catch(() => []);
  var loadCardFonts = () => Promise.all([
    document.fonts.load(`300 64px ${FONT.hanzi}`, GREETINGS.map(({ glyph }) => glyph).join("")),
    document.fonts.load(`500 64px ${FONT.label}`, "Merry Christmas"),
    document.fonts.load(`400 64px ${FONT.script}`, "Noël Joy 12.25 Merry Christmas"),
    loadHandwriting(GREETINGS.map(({ caption }) => caption).join(""))
  ]);
  function gradient(pen, [x0, y0, x1, y1], stops) {
    const fill = pen.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
    return fill;
  }
  function drawCard(canvas, face) {
    const pen = canvas.getContext("2d");
    if (!pen) return;
    const { width, height } = canvas;
    const unit = width / 100;
    const frame = { x: WINDOW.x * unit, y: WINDOW.y * unit, width: WINDOW.width * unit, height: WINDOW.height * unit };
    pen.save();
    pen.textBaseline = "middle";
    pen.fillStyle = gradient(pen, [0, 0, 0, height], PAPER.sheet);
    pen.fillRect(0, 0, width, height);
    pen.save();
    pen.beginPath();
    pen.rect(frame.x, frame.y, frame.width, frame.height);
    pen.clip();
    pen.translate(frame.x, frame.y);
    if (face.kind === "photo") drawPhoto(pen, face, frame.width, frame.height);
    else drawGreeting(pen, face.index, frame.width, frame.height);
    pen.restore();
    pen.strokeStyle = PAPER.rim;
    pen.lineWidth = 0.3 * unit;
    pen.strokeRect(frame.x, frame.y, frame.width, frame.height);
    pen.fillStyle = PAPER.pen;
    const caption = face.kind === "photo" ? face.caption : GREETINGS[face.index].caption;
    pen.font = `400 ${9 * unit}px ${FONT.hand}`;
    const fit = Math.min(1, (frame.width - 11 * unit) / Math.max(pen.measureText(caption).width, 1));
    pen.font = `400 ${9 * unit * fit}px ${FONT.hand}`;
    pen.fillText(caption, frame.x + 1.5 * unit, CAPTION_Y * unit);
    const mark = [frame.x + frame.width - 4 * unit, CAPTION_Y * unit];
    if (face.video) drawPlay(pen, ...mark, 3 * unit);
    else drawStar(pen, ...mark, 3.4 * unit);
    pen.restore();
  }
  function drawPhoto(pen, { image, width, height }, frameWidth, frameHeight) {
    const zoom = Math.max(frameWidth / width, frameHeight / height);
    const cropWidth = frameWidth / zoom;
    const cropHeight = frameHeight / zoom;
    pen.drawImage(image, (width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, frameWidth, frameHeight);
  }
  function drawGreeting(pen, index, width, height) {
    const unit = width / 100;
    const { glyph } = GREETINGS[index];
    pen.fillStyle = gradient(pen, [0, 0, 0, height], colors.paper);
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = colors.frame;
    pen.lineWidth = 0.25 * unit;
    pen.strokeRect(6 * unit, 6 * unit, width - 12 * unit, height - 12 * unit);
    const x = width / 2;
    const y = height * 0.46;
    pen.textAlign = "center";
    pen.save();
    pen.fillStyle = gradient(pen, [x - 30 * unit, 0, x + 30 * unit, 0], [colors.gold, colors.ink, colors.gold]);
    pen.shadowColor = colors.glow;
    pen.shadowBlur = 5 * unit;
    if (!glyph) drawStar(pen, x, y, 20 * unit);
    else {
      if (/^[\u0000-ɏ]+$/.test(glyph)) {
        pen.font = `400 ${30 * unit}px ${FONT.script}`;
        const fit = Math.min(1, 70 * unit / pen.measureText(glyph).width);
        pen.font = `400 ${30 * unit * fit}px ${FONT.script}`;
      } else pen.font = `300 ${40 * unit}px ${FONT.hanzi}`;
      pen.fillText(glyph, x, y);
    }
    pen.restore();
    pen.fillStyle = colors.gold;
    pen.fillRect(x - 5 * unit, height * 0.74, 10 * unit, 0.3 * unit);
    pen.fillStyle = colors.soft;
    pen.letterSpacing = `${0.4 * unit}px`;
    pen.font = `500 ${3.2 * unit}px ${FONT.label}`;
    const number = (value) => String(value).padStart(2, "0");
    pen.fillText(`${number(index + 1)} / ${number(GREETINGS.length)}`, x, height - 13 * unit);
  }
  function drawStar(pen, x, y, radius) {
    const tips = [0.8, 0.4, 1, 0.4, 0.8, 0.4, 1, 0.4];
    pen.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * TAU;
      const reach2 = radius * (i % 2 ? 0.07 : tips[i / 2]);
      pen.lineTo(x + Math.cos(angle) * reach2, y + Math.sin(angle) * reach2);
    }
    pen.closePath();
    pen.fill();
  }
  function drawPlay(pen, x, y, size) {
    pen.beginPath();
    pen.moveTo(x - size * 0.6, y - size * 0.8);
    pen.lineTo(x + size * 0.8, y);
    pen.lineTo(x - size * 0.6, y + size * 0.8);
    pen.closePath();
    pen.fill();
  }

  // .parity-work/src/scene/layout.js
  var TREE = { base: -4.1, height: 9.8, radius: 3.8, tiers: 6, trunk: 1.8 };
  var FLOOR = TREE.base - TREE.trunk;
  var STAR = [0, TREE.base + TREE.height + 0.35, 0];
  var GALAXY = { center: -0.6, radius: 8.2, far: 12.5 };
  function treeRadius(e) {
    const tier = e * TREE.tiers % 1;
    return TREE.radius * Math.max(0, 1 - e) * (1 - 0.17 * Math.sqrt(tier));
  }
  var onTree = (e, angle, radius) => [Math.cos(angle) * radius, TREE.base + e * TREE.height - 0.3 * (radius / TREE.radius), Math.sin(angle) * radius];
  var SHORE = 15;
  var snowMound = (radius) => 0.5 * Math.exp(-((radius / 0.78) ** 2));
  var onFloor = (angle, radius, height = 0) => [Math.cos(angle) * radius, FLOOR + height, Math.sin(angle) * radius];
  var STAGGER = 0.12;
  var FOV = 40 * Math.PI / 180;
  var HALF_FOV = Math.tan(FOV / 2);
  var MAX_CARDS = 34;
  var CARD_STRIDE = 13;
  var THREAD_STRIDE = 8;

  // .parity-work/src/photos/storage.js
  var MAX_EDGE = 512;
  var { loadPhotos, savePhoto, deletePhoto, loadTrack, saveTrack, deleteTrack } = globalThis.christmasShelf;
  async function shrink(file) {
    const image = await createImageBitmap(file);
    const zoom = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * zoom), height: Math.round(image.height * zoom) });
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise((resolve2) => canvas.toBlob(resolve2, "image/png"));
    if (!blob) throw new Error("照片压缩失败");
    return blob;
  }
  var dateOf = (time) => {
    const date = new Date(time);
    const two = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}.${two(date.getMonth() + 1)}.${two(date.getDate())}`;
  };
  async function toPhoto(file) {
    const kind = file.type.startsWith("video/") ? "video" : "photo";
    return {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      kind,
      blob: file,
      // 原始文件，用于大图、播放及导出。
      thumbnailBlob: kind === "photo" ? await shrink(file) : void 0,
      // 挂件的小图。
      caption: dateOf(file.lastModified || Date.now()),
      added: Date.now()
    };
  }

  // .parity-work/src/photos/videos.js
  var FRAME_RATE = 30;
  var Videos = class {
    #videos = /* @__PURE__ */ new Map();
    /** 树上最多同时播几个，拿起来的那个不算 */
    #limit;
    #focused = null;
    #suspended = false;
    constructor(limit) {
      this.#limit = limit;
    }
    /** 拿起来的是不是视频，是的话它在出声 */
    get audible() {
      return this.#focused !== null && this.#videos.has(this.#focused);
    }
    get(layer) {
      return this.#videos.get(layer)?.video;
    }
    async add(layer, blob, caption) {
      const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", src: URL.createObjectURL(blob) });
      try {
        await new Promise((resolve2, reject) => {
          video.addEventListener("loadeddata", resolve2, { once: true });
          video.addEventListener("error", () => reject(new Error("视频读不出来")), { once: true });
        });
      } catch (error) {
        URL.revokeObjectURL(video.src);
        throw error;
      }
      this.#videos.set(layer, { video, caption, shown: video.currentTime, painted: 0 });
      this.#schedule();
    }
    remove(layer) {
      const entry = this.#videos.get(layer);
      if (!entry) return;
      entry.video.pause();
      URL.revokeObjectURL(entry.video.src);
      entry.video.removeAttribute("src");
      entry.video.load();
      this.#videos.delete(layer);
      if (this.#focused === layer) this.#focused = null;
      this.#schedule();
    }
    clear() {
      for (const layer of [...this.#videos.keys()]) this.remove(layer);
    }
    focus(layer) {
      this.#focused = layer;
      this.#videos.forEach((entry, key) => entry.video.muted = key !== layer);
      this.#schedule();
    }
    suspend(suspended) {
      this.#suspended = suspended;
      this.#schedule();
    }
    caption(layer, text) {
      const entry = this.#videos.get(layer);
      if (entry) entry.caption = text;
    }
    /** 每帧调用。budget 是这一帧最多重画几个，拿起来的那个总是重画 */
    refresh(time, budget, paint) {
      for (const [layer, entry] of this.#videos) {
        const { video } = entry;
        if (video.currentTime === entry.shown) continue;
        if (layer !== this.#focused) {
          if (budget <= 0 || time - entry.painted < 1e3 / FRAME_RATE) continue;
          budget--;
        }
        entry.shown = video.currentTime;
        entry.painted = time;
        paint(layer, video, entry.caption);
      }
    }
    #schedule() {
      let left = this.#limit;
      this.#videos.forEach(({ video }, layer) => {
        const play = !this.#suspended && (layer === this.#focused || left-- > 0);
        if (play && video.paused) video.play().catch(() => {
        });
        else if (!play && !video.paused) video.pause();
      });
    }
  };

  // .parity-work/src/photos/gallery.js
  var REPAINTS_PER_FRAME = 2;
  var videoFace = (video, caption) => ({ kind: "photo", image: video, width: video.videoWidth, height: video.videoHeight, caption, video: true });
  var discard = (face) => {
    if (face.image instanceof ImageBitmap) face.image.close();
  };
  var Gallery = class {
    #stage;
    #renderer;
    #videos;
    #small = Object.assign(document.createElement("canvas"), FACE);
    #large = Object.assign(document.createElement("canvas"), FOCUS_FACE);
    /** 与舞台上的顺序一致。layer 是贴图数组里的第几层 */
    #cards = [];
    #queue = Promise.resolve();
    /** 拿起放下会让还在准备的大图作废 */
    #ticket = 0;
    /** 最近三张高清图的加载任务和位图，共享同一张照片的下载与解码。 */
    #details = new Map();
    /** 有照片正在预取时跳过其他预取，给用户点击留出带宽。 */
    #warming = false;
    /** 当前悬停的照片索引。 */
    #hovered = -1;
    /** 确认指针停留后才发起预取的计时器。 */
    #hoverTimer = 0;
    constructor(stage, renderer, videoLimit) {
      this.#stage = stage;
      this.#renderer = renderer;
      this.#videos = new Videos(videoLimit);
    }
    get audible() {
      return this.#videos.audible;
    }
    /** 还能挂几张 */
    get room() {
      return MAX_CARDS - (this.#hasPhotos() ? this.#cards.length : 0);
    }
    kindAt(index) {
      return this.#cards[index]?.kind;
    }
    captionAt(index) {
      return this.#cards[index]?.media?.caption;
    }
    /** 增删改按顺序一件件来 */
    enqueue(task) {
      this.#queue = this.#queue.then(task).catch((error) => console.error(error));
    }
    async setCaption(layer, caption) {
      const index = this.#cards.findIndex((card2) => card2.layer === layer);
      const card = this.#cards[index];
      if (!card?.media) return;
      card.media.caption = caption;
      this.#videos.caption(layer, caption);
      savePhoto(card.media).catch(() => {
      });
      const face = await this.#faceOf(card);
      this.#paintSmall(layer, face);
      if (this.#stage.focused === index) this.focus(index).catch(() => {
      });
      discard(face);
    }
    /** 换主题后，贺词的配色要重画 */
    retheme() {
      this.enqueue(async () => {
        if (this.#hasPhotos()) return;
        this.#clear();
        await this.#hangGreetings();
      });
    }
    /** 依次挂上已解码的图片，小批并行取缩略图。 */
    async restore(fonts) {
      const photos = await loadPhotos().catch(() => []);
      const fitting = photos.slice(0, MAX_CARDS);
      for (let start = 0; start < fitting.length; start += 4) {
        const group = fitting.slice(start, start + 4);
        const faces = await Promise.all(group.map((media) => media.kind === "photo" ? this.#faceOf({ kind: media.kind, media }).catch(() => null) : null));
        for (const [index, media] of group.entries()) {
          await this.#hang({ kind: media.kind, media }, faces[index]).catch(() => {
          });
        }
      }
      if (!this.#cards.length) {
        await fonts;
        await this.#hangGreetings();
      }
      // 挂件加载完再低优先级预取两张预置大图，触屏端也能利用这份缓存。
      const warm = async () => {
        const presets = this.#cards.filter(({ media }) => media?.src?.startsWith("photos/wedding/")).slice(0, 2);
        for (const card of presets) await this.#warmPhoto(card);
      };
      if (globalThis.requestIdleCallback) requestIdleCallback(warm, { timeout: 1500 });
      else setTimeout(warm, 500);
    }
    /** 返回挂上了几张 */
    async add(photos) {
      const accepted = photos.slice(0, this.room);
      if (!this.#hasPhotos()) this.#clear();
      let hung = 0;
      for (const media of accepted) {
        try {
          await this.#hang({ kind: media.kind, media });
        } catch {
          continue;
        }
        hung++;
        savePhoto(media).catch(() => {
        });
      }
      if (!this.#cards.length) await this.#hangGreetings();
      return hung;
    }
    async remove(layer) {
      const index = this.#cards.findIndex((card2) => card2.layer === layer);
      const card = this.#cards[index];
      if (!card?.media) return;
      this.#cards.splice(index, 1);
      this.#forgetDetail(card.media);
      this.#stage.remove(index);
      this.#videos.remove(layer);
      deletePhoto(card.media.id).catch(() => {
      });
      if (this.#hasPhotos()) return;
      this.#clear();
      await this.#hangGreetings();
    }
    async focus(index) {
      const card = this.#cards[index];
      if (!card) return;
      this.#stage.focus(index);
      this.#videos.focus(card.kind === "video" ? card.layer : null);
      const ticket = ++this.#ticket;
      const photo = card.kind === "photo";
      const face = await (photo ? this.#photoDetail(card, "high") : this.#faceOf(card, true)).catch(() => null);
      if (!face) return;
      if (ticket === this.#ticket) {
        this.#paintLarge(photo ? { ...face, caption: card.media.caption } : face);
        this.#stage.sharpFace = true;
      }
      if (!photo) discard(face);
    }
    /** 悬停稳定后才预取，快速划过时不会触发新下载。 */
    prefetch(index) {
      if (index === this.#hovered) return;
      this.#hovered = index;
      clearTimeout(this.#hoverTimer);
      const card = this.#cards[index];
      if (card?.kind === "photo") this.#hoverTimer = setTimeout(() => this.#warmPhoto(card), 150);
    }
    /** 网络预取尊重省流量设置，本机导入的照片也可提前解码。 */
    async #warmPhoto(card) {
      const connection = navigator.connection;
      if (this.#warming || document.hidden || !this.#cards.includes(card) || this.#details.has(card.media)) return;
      const remote = card.media.src && !card.media.src.startsWith("data:");
      if (remote && (connection?.saveData || /[23]g$/.test(connection?.effectiveType ?? ""))) return;
      this.#warming = true;
      try {
        await this.#photoDetail(card, "low");
      } catch {
      } finally {
        this.#warming = false;
      }
    }
    /** 缓存高清位图，点击时立即使用缓存或接续已开始的请求。 */
    #photoDetail(card, priority) {
      const media = card.media;
      let task = this.#details.get(media);
      if (!task) {
        task = this.#faceOf(card, true, priority).catch((error) => {
          if (this.#details.get(media) === task) this.#details.delete(media);
          throw error;
        });
      }
      this.#details.delete(media);
      this.#details.set(media, task);
      if (this.#details.size > 3) this.#forgetDetail(this.#details.keys().next().value);
      return task;
    }
    /** 淘汰照片后释放其解码内存，即使该图还在下载。 */
    #forgetDetail(media) {
      const task = this.#details.get(media);
      this.#details.delete(media);
      task?.then(discard, () => {});
    }
    release() {
      this.#ticket++;
      this.#stage.release();
      this.#videos.focus(null);
    }
    /** 每帧调用，让视频动起来 */
    refresh(time) {
      this.#videos.refresh(time, REPAINTS_PER_FRAME, (layer, video, caption) => {
        const face = videoFace(video, caption);
        if (this.#stage.sharpFace && this.#cards[this.#stage.focused]?.layer === layer) this.#paintLarge(face);
        else this.#paintSmall(layer, face);
      });
    }
    suspend(suspended) {
      if (suspended) this.prefetch(-1);
      this.#videos.suspend(suspended);
    }
    #hasPhotos() {
      return this.#cards.some((card) => card.media);
    }
    #paintSmall(layer, face) {
      drawCard(this.#small, face);
      this.#renderer.setFace(layer, this.#small);
    }
    #paintLarge(face) {
      drawCard(this.#large, face);
      this.#renderer.setFocusFace(this.#large);
    }
    /** 根据景深选择原图或小图，视频直接复用其播放节点。 */
    async #faceOf(card, detail = false, priority = "auto") {
      if (!card.media) return card;
      const { blob, caption, src, thumbnail, thumbnailBlob } = card.media;
      const video = card.kind === "video" && this.#videos.get(card.layer);
      if (video) {
        await loadHandwriting(caption);
        return videoFace(video, caption);
      }
      // 挂件绘制前会加载字形，高清图直接复用，避免字体请求拖延原图。
      const handwriting = detail ? undefined : loadHandwriting(caption);
      const uri = detail ? src : thumbnail ?? src;
      const imageBlob = !detail && thumbnailBlob || (uri ? await fetch(uri, { priority }).then((response) => {
        if (!response.ok) throw new Error("照片加载失败 " + response.status);
        return response.blob();
      }) : blob);
      // 高清贴图的长边以上限画布为准，保留原始文件用于分享。
      const resize = detail ? Math.max(FOCUS_FACE.width, FOCUS_FACE.height) : FACE.width * 2;
      const image = await createImageBitmap(imageBlob);
      if (handwriting) await handwriting;
      if (Math.max(image.width, image.height) > resize) {
        const option = image.width >= image.height ? { resizeWidth: resize } : { resizeHeight: resize };
        try {
          const scaled = await createImageBitmap(image, option);
          image.close();
          return { kind: "photo", image: scaled, width: scaled.width, height: scaled.height, caption, video: false };
        } catch {
        }
      }
      return { kind: "photo", image, width: image.width, height: image.height, caption, video: false };
    }
    /** 使用准备好的缩略图或读取新素材，再把相纸上传到显存。 */
    async #hang(content, prepared) {
      const taken = new Set(this.#cards.map((card2) => card2.layer));
      const layer = Array.from({ length: MAX_CARDS }, (_, i) => i).find((i) => !taken.has(i));
      if (layer === void 0) return;
      if (content.kind === "video") await this.#videos.add(layer, content.media.blob, content.media.caption);
      const card = { ...content, layer };
      const face = prepared ?? await this.#faceOf(card);
      this.#paintSmall(layer, face);
      discard(face);
      this.#cards.push(card);
      this.#stage.add(layer);
    }
    async #hangGreetings() {
      for (const index of GREETINGS.keys()) await this.#hang({ kind: "greeting", index });
    }
    #clear() {
      this.release();
      this.prefetch(-1);
      for (const media of this.#details.keys()) this.#forgetDetail(media);
      this.#videos.clear();
      this.#stage.clear();
      this.#cards = [];
    }
  };

  // .parity-work/src/scene/themes.js
  var MATERIALS = {
    lacquer: [0.012, 0.011, 0.01, 0.9, 0, 0],
    blush: [0.86, 0.4, 0.48, 0.4, 0, 0],
    ivory: [0.6, 0.53, 0.43, 0.3, 0, 0],
    champagne: [0.72, 0.55, 0.34, 0.65, 0.35, 0],
    gold: [0.95, 0.66, 0.32, 0.8, 1, 0],
    rose: [0.55, 0.07, 0.16, 0.55, 0, 0.5],
    plush: [0.36, 0.24, 0.14, 0.05, 0, 1],
    suede: [0.55, 0.42, 0.29, 0.05, 0, 1],
    onyx: [4e-3, 4e-3, 4e-3, 1, 0, 0],
    porcelain: [0.66, 0.56, 0.46, 0.55, 0, 0],
    fleece: [0.7, 0.68, 0.64, 0.05, 0, 1],
    snow: [0.8, 0.8, 0.84, 0.05, 0, 0],
    glow: [1, 0.8, 0.5, 0, 0, 0]
  };
  var FUR = { plush: 0.036, suede: 0.013, fleece: 0.022 };
  var MATERIAL = Object.fromEntries(Object.keys(MATERIALS).map((name, i) => [name, i]));
  var FURRY = new Set(Object.keys(FUR).map((name) => MATERIAL[name]));
  var THEMES = {
    rose: {
      colors: {
        gold: [1, 0.56, 0.18],
        champagne: [1, 0.8, 0.48],
        ivory: [1, 0.95, 0.86],
        platinum: [0.82, 0.88, 1],
        sapphire: [0.08, 0.34, 0.96],
        aurora: [0.16, 0.66, 1],
        rose: [0.94, 0.24, 0.6],
        blush: [1, 0.5, 0.62],
        nebula: [0.46, 0.16, 0.86],
        bauble: [0.94, 0.24, 0.6],
        baubleSoft: [1, 0.5, 0.62],
        bulbA: [1, 0.5, 0.62],
        bulbB: [0.94, 0.24, 0.6],
        nightLow: [22e-4, 1e-3, 4e-3],
        nightHigh: [3e-4, 4e-4, 2e-3],
        gradeLow: [0.9, 0.92, 1.12],
        gradeHigh: [1.04, 1, 0.95]
      },
      surfaces: {},
      card: {
        ink: "#f4ead8",
        soft: "rgb(244 234 216 / 0.6)",
        gold: "#d9b77e",
        glow: "rgb(230 190 120 / 0.45)",
        paper: ["#4a1d33", "#210d19"],
        frame: "rgb(217 183 126 / 0.5)"
      }
    },
    polar: {
      colors: {
        gold: [1, 0.84, 0.66],
        champagne: [1, 0.93, 0.84],
        ivory: [0.97, 0.99, 1],
        platinum: [0.84, 0.95, 1],
        sapphire: [0.05, 0.36, 0.62],
        aurora: [0.2, 0.86, 0.86],
        rose: [0.14, 0.6, 0.7],
        blush: [0.6, 0.92, 0.94],
        nebula: [0.5, 0.42, 0.9],
        bauble: [1, 0.5, 0.36],
        baubleSoft: [1, 0.8, 0.7],
        bulbA: [1, 0.72, 0.58],
        bulbB: [0.72, 0.92, 1],
        nightLow: [12e-4, 26e-4, 34e-4],
        nightHigh: [9e-4, 8e-4, 28e-4],
        gradeLow: [0.92, 1, 1.08],
        gradeHigh: [1.02, 1, 0.98]
      },
      surfaces: { blush: [0.96, 0.66, 0.54], rose: [0.1, 0.42, 0.46], gold: [0.9, 0.8, 0.66], champagne: [0.76, 0.78, 0.78], porcelain: [0.72, 0.7, 0.68] },
      card: {
        ink: "#eefafa",
        soft: "rgb(238 250 250 / 0.6)",
        gold: "#e6d2b8",
        glow: "rgb(190 235 235 / 0.42)",
        paper: ["#15424c", "#07181f"],
        frame: "rgb(230 210 184 / 0.5)"
      }
    },
    frost: {
      colors: {
        gold: [0.78, 0.86, 1],
        champagne: [0.86, 0.92, 1],
        ivory: [0.96, 0.98, 1],
        platinum: [0.86, 0.92, 1],
        sapphire: [0.08, 0.28, 0.9],
        aurora: [0.3, 0.82, 1],
        rose: [0.28, 0.54, 1],
        blush: [0.64, 0.82, 1],
        nebula: [0.4, 0.34, 0.96],
        bauble: [0.32, 0.6, 1],
        baubleSoft: [0.86, 0.92, 1],
        bulbA: [0.62, 0.84, 1],
        bulbB: [0.76, 0.66, 1],
        nightLow: [7e-4, 14e-4, 36e-4],
        nightHigh: [2e-4, 5e-4, 22e-4],
        gradeLow: [0.92, 0.96, 1.12],
        gradeHigh: [0.98, 1, 1.04]
      },
      surfaces: { blush: [0.68, 0.78, 0.92], rose: [0.14, 0.24, 0.52], gold: [0.8, 0.83, 0.88], champagne: [0.74, 0.78, 0.86], ivory: [0.7, 0.74, 0.8], porcelain: [0.72, 0.76, 0.82] },
      card: {
        ink: "#eef3fb",
        soft: "rgb(238 243 251 / 0.6)",
        gold: "#c5d3e8",
        glow: "rgb(180 205 240 / 0.45)",
        paper: ["#1d2c4a", "#0a1022"],
        frame: "rgb(197 211 232 / 0.5)"
      }
    },
    dream: {
      colors: {
        gold: [0.86, 0.7, 1],
        champagne: [0.92, 0.84, 1],
        ivory: [0.98, 0.95, 1],
        platinum: [0.86, 0.88, 1],
        sapphire: [0.22, 0.18, 0.96],
        aurora: [0.42, 0.62, 1],
        rose: [0.52, 0.22, 0.95],
        blush: [0.8, 0.62, 1],
        nebula: [0.74, 0.22, 0.92],
        bauble: [0.36, 0.42, 1],
        baubleSoft: [0.94, 0.74, 1],
        bulbA: [0.5, 0.86, 1],
        bulbB: [1, 0.52, 0.88],
        nightLow: [18e-4, 1e-3, 42e-4],
        nightHigh: [4e-4, 4e-4, 26e-4],
        gradeLow: [0.96, 0.9, 1.14],
        gradeHigh: [1.02, 0.98, 1.02]
      },
      surfaces: { blush: [0.66, 0.56, 0.9], rose: [0.26, 0.16, 0.56], gold: [0.8, 0.74, 0.92], champagne: [0.76, 0.7, 0.88], ivory: [0.74, 0.7, 0.82], porcelain: [0.72, 0.68, 0.82] },
      card: {
        ink: "#f1edfb",
        soft: "rgb(241 237 251 / 0.6)",
        gold: "#cbb8f0",
        glow: "rgb(190 165 245 / 0.45)",
        paper: ["#2c1f55", "#110a26"],
        frame: "rgb(203 184 240 / 0.5)"
      }
    },
    blossom: {
      colors: {
        gold: [1, 0.72, 0.64],
        champagne: [1, 0.86, 0.84],
        ivory: [1, 0.96, 0.95],
        platinum: [1, 0.9, 0.97],
        sapphire: [0.62, 0.3, 0.86],
        aurora: [0.74, 0.62, 1],
        rose: [1, 0.42, 0.66],
        blush: [1, 0.7, 0.82],
        nebula: [0.8, 0.46, 0.92],
        bauble: [1, 0.46, 0.68],
        baubleSoft: [1, 0.84, 0.92],
        bulbA: [1, 0.78, 0.88],
        bulbB: [0.86, 0.72, 1],
        nightLow: [46e-4, 18e-4, 42e-4],
        nightHigh: [16e-4, 7e-4, 26e-4],
        gradeLow: [1.04, 0.93, 1.06],
        gradeHigh: [1.04, 0.98, 1]
      },
      surfaces: { blush: [0.95, 0.66, 0.76], rose: [0.92, 0.34, 0.54], gold: [0.95, 0.7, 0.66], champagne: [0.9, 0.78, 0.84], ivory: [0.86, 0.8, 0.8], porcelain: [0.78, 0.66, 0.64] },
      card: {
        ink: "#fff1f5",
        soft: "rgb(255 241 245 / 0.65)",
        gold: "#f0b8c4",
        glow: "rgb(255 170 200 / 0.45)",
        paper: ["#7a3658", "#3a1730"],
        frame: "rgb(240 184 196 / 0.5)"
      }
    }
  };
  var DEFAULT = "rose";
  var COLORS = Object.keys(THEMES[DEFAULT].colors).length;
  var WHITE = [1, 1, 1];
  var blend = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  var dim = (color, by) => color.map((value) => value * by);
  var squared = (color) => color.map((value) => value * value);
  var vivid = (color) => {
    const peak = Math.max(...color, 0.02);
    return color.map((value) => value / peak);
  };
  var tint = (color, amount) => {
    const mean = (color[0] + color[1] + color[2]) / 3;
    return color.map((value) => 1 + (value - mean) * amount);
  };
  var hex = (color) => "#" + color.map(
    (value) => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, "0")
  ).join("");
  var css = (color, alpha) => `rgb(${color.map((value) => Math.round(value)).join(" ")} / ${alpha})`;
  function customTheme(palette) {
    const keys = String(palette ?? "").split(",");
    if (keys.length !== 4 || !keys.every((key) => /^#[0-9a-f]{6}$/i.test(key))) return null;
    const [tree, light, accent, sky] = keys.map((key) => [1, 3, 5].map((at) => parseInt(key.slice(at, at + 2), 16) / 255));
    const [treeHue, lightHue, accentHue, skyHue] = [tree, light, accent, sky].map(vivid);
    const champagne = blend(lightHue, WHITE, 0.35);
    const ivory = blend(lightHue, WHITE, 0.8);
    const warmWhite = blend(WHITE, lightHue, 0.08);
    const paleGold = blend(lightHue, WHITE, 0.45);
    return {
      colors: {
        gold: lightHue,
        champagne,
        ivory,
        platinum: blend(skyHue, WHITE, 0.75),
        sapphire: squared(skyHue),
        aurora: skyHue,
        rose: blend(tree, treeHue, 0.45),
        blush: blend(treeHue, WHITE, 0.3),
        nebula: dim(vivid(blend(squared(skyHue), squared(treeHue), 0.5)), 0.86),
        bauble: accent,
        baubleSoft: blend(accentHue, champagne, 0.45),
        bulbA: blend(accentHue, WHITE, 0.15),
        bulbB: blend(accentHue, lightHue, 0.5),
        nightLow: vivid(blend(squared(treeHue), squared(skyHue), 0.5)).map((value) => 6e-4 + value * 34e-4),
        nightHigh: vivid(squared(skyHue)).map((value) => 2e-4 + value * 18e-4),
        gradeLow: tint(skyHue, 0.3),
        gradeHigh: tint(lightHue, 0.1)
      },
      surfaces: {
        blush: dim(blend(treeHue, WHITE, 0.25), 0.8),
        rose: dim(tree, 0.55),
        gold: dim(lightHue, 0.95),
        champagne: dim(champagne, 0.72),
        ivory: dim(ivory, 0.62)
      },
      card: {
        ink: hex(warmWhite),
        soft: css(dim(warmWhite, 255), 0.6),
        gold: hex(dim(paleGold, 0.86)),
        glow: css(dim(blend(lightHue, WHITE, 0.3), 255), 0.45),
        paper: [hex(dim(tree, 0.3)), hex(dim(tree, 0.1))],
        frame: css(dim(paleGold, 220), 0.5)
      },
      css: { "--gold": hex(dim(paleGold, 0.88)), "--sky-a": `${hex(skyHue)}24`, "--sky-b": `${hex(treeHue)}1a` }
    };
  }
  function themeOf(name, palette) {
    const theme = name === "custom" && customTheme(palette) || THEMES[name] || THEMES[DEFAULT];
    const data2 = new Float32Array((COLORS + Object.keys(MATERIALS).length) * 4);
    Object.values(theme.colors).forEach((color, i) => data2.set(color, i * 4));
    Object.entries(MATERIALS).forEach(([material, [r, g, b, gloss]], i) => data2.set([...theme.surfaces[material] ?? [r, g, b], gloss], (COLORS + i) * 4));
    return { data: data2, card: theme.card, css: theme.css };
  }
  var names = Object.keys(MATERIALS);
  var glslArray = (type, name, values) => `const ${type} ${name}[${values.length}] = ${type}[](${values.join(", ")});`;
  var materialGlsl = {
    finish: [
      glslArray(
        "vec2",
        "FINISH",
        names.map((name) => `vec2(${MATERIALS[name].slice(4).map((value) => value.toFixed(3)).join(", ")})`)
      ),
      `const int MATERIAL_SNOW = ${MATERIAL.snow};`,
      `const int MATERIAL_GLOW = ${MATERIAL.glow};`
    ].join("\n"),
    fur: glslArray("float", "FUR", names.map((name) => (FUR[name] ?? 0).toFixed(3)))
  };

  // .parity-work/src/scene/mesh.js
  var VERTEX = 7;
  var UP = [0, 1, 0];
  var keep = (v) => v;
  var steps = (count) => Array.from({ length: count + 1 }, (_, i) => i / count);
  var Mesh = class {
    data = [];
    indices = [];
    #origin = [0, 0, 0];
    #turn = 0;
    /** 接下来的零件都以 origin 为原点，绕竖轴转 turn */
    place(origin, turn) {
      this.#origin = origin;
      this.#turn = turn;
    }
    /** 在 us × vs 的格子上铺一张面，point 返回 [位置, 法线] */
    #surface(us, vs, point, material) {
      const id = MATERIAL[material];
      const first = this.data.length / VERTEX;
      for (const u of us)
        for (const v of vs) {
          const [position, normal] = point(u, v);
          this.data.push(...add(rotateY(position, this.#turn), this.#origin), ...rotateY(normal, this.#turn), id);
        }
      for (let i = 0; i < us.length - 1; i++)
        for (let j = 0; j < vs.length - 1; j++) {
          const a = first + i * vs.length + j;
          const b = a + vs.length;
          this.indices.push(a, b, b + 1, a, b + 1, a + 1);
        }
    }
    #patch(columns, rows, point, material) {
      this.#surface(steps(columns), steps(rows), point, material);
    }
    ellipsoid(center, [rx, ry, rz], material, bend = keep) {
      this.#patch(
        24,
        14,
        (u, v) => {
          const around = u * TAU;
          const up = v * Math.PI;
          const [x, y, z] = [Math.sin(up) * Math.cos(around), -Math.cos(up), Math.sin(up) * Math.sin(around)];
          return [add(center, bend([x * rx, y * ry, z * rz])), bend(normalize([x / rx, y / ry, z / rz]))];
        },
        material
      );
    }
    /** base 是底面圆心 */
    cylinder(base, radius, height, material) {
      this.#patch(
        28,
        1,
        (u, v) => {
          const normal = [Math.cos(u * TAU), 0, Math.sin(u * TAU)];
          return [add(base, [normal[0] * radius, v * height, normal[2] * radius]), normal];
        },
        material
      );
      for (const [y, facing] of [
        [height, 1],
        [0, -1]
      ])
        this.#patch(28, 1, (u, v) => [add(base, [Math.cos(u * TAU) * radius * v, y, Math.sin(u * TAU) * radius * v]), [0, facing, 0]], material);
    }
    /** half 是三个方向的半边长，bevel 是圆角 */
    box(center, half, bevel, material) {
      const core = half.map((h) => h - bevel);
      const cuts = (h) => [-h, -h + bevel * 0.3, -h + bevel * 0.7, -h + bevel, h - bevel, h - bevel * 0.7, h - bevel * 0.3, h];
      for (const axis of [0, 1, 2]) {
        const [s, t] = [(axis + 1) % 3, (axis + 2) % 3];
        for (const side of [-1, 1])
          this.#surface(
            cuts(half[s]),
            cuts(half[t]),
            (u, v) => {
              const corner = [0, 0, 0];
              corner[axis] = side * half[axis];
              corner[s] = u;
              corner[t] = v;
              const inner = corner.map((value, i) => Math.max(-core[i], Math.min(core[i], value)));
              const normal = normalize(subtract(corner, inner));
              return [add(center, add(inner, scale(normal, bevel))), normal];
            },
            material
          );
      }
    }
    /** 把轮廓 [半径, 高度, 横向偏移] 绕竖轴转一圈 */
    lathe(center, profile, material, bend = keep, segments = 32) {
      this.#surface(
        steps(segments),
        profile.map((_, i) => i),
        (u, i) => {
          const [radius, y, shift = 0] = profile[i];
          const before = profile[Math.max(0, i - 1)];
          const after = profile[Math.min(profile.length - 1, i + 1)];
          const cos = Math.cos(u * TAU);
          const sin = Math.sin(u * TAU);
          const rise = after[1] - before[1];
          const taper = before[0] - after[0];
          return [add(center, bend([cos * radius + shift, y, sin * radius])), bend(normalize([cos * rise, taper, sin * rise]))];
        },
        material
      );
    }
    /** 在 right、up 平面里的一圈椭圆环带，width 是带宽，thickness 是带厚 */
    band(center, right, up, [rx, ry], width, thickness, material) {
      const axis = normalize(cross(right, up));
      this.#patch(
        36,
        8,
        (u, v) => {
          const around = u * TAU;
          const across = v * TAU;
          const outward = normalize(add(scale(right, Math.cos(around) / rx), scale(up, Math.sin(around) / ry)));
          return [
            add(
              add(center, add(scale(right, rx * Math.cos(around)), scale(up, ry * Math.sin(around)))),
              add(scale(outward, thickness * Math.cos(across)), scale(axis, width * Math.sin(across)))
            ),
            normalize(add(scale(outward, Math.cos(across) / thickness), scale(axis, Math.sin(across) / width)))
          ];
        },
        material
      );
    }
    /** 沿着 XY 平面里的折线弯一根管子，materialAt 给每一段的材质 */
    tube(path, radius, materialAt) {
      const along = (i) => normalize(subtract(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      for (let i = 0; i < path.length - 1; i++)
        this.#surface(
          [1, 0],
          steps(12),
          (end, v) => {
            const [x, y] = along(i + end);
            const normal = add(scale([-y, x, 0], Math.cos(v * TAU)), [0, 0, Math.sin(v * TAU)]);
            return [add(path[i + end], scale(normal, radius)), normal];
          },
          materialAt(i)
        );
    }
    /** 蝴蝶结：两个圈加一个结，right 是展开的方向 */
    bow(center, right, extent, material) {
      for (const side of [-1, 1]) {
        const out = normalize(add(scale(right, side), scale(UP, 0.55)));
        const up = normalize(subtract(UP, scale(out, dot(UP, out))));
        this.band(add(center, scale(out, extent * 0.95)), out, up, [extent, extent * 0.55], extent * 0.36, extent * 0.06, material);
      }
      this.ellipsoid(center, [extent * 0.4, extent * 0.32, extent * 0.36], material);
    }
  };

  // .parity-work/src/scene/toys.js
  function bear(mesh) {
    const tilt = (angle) => (v) => rotateAround(v, [0, 0, 1], angle);
    mesh.ellipsoid([0, 0.38, 0], [0.28, 0.33, 0.25], "plush");
    mesh.ellipsoid([0, 0.36, 0.09], [0.19, 0.22, 0.175], "suede");
    mesh.ellipsoid([0, 0.88, 0.03], [0.25, 0.225, 0.22], "plush");
    mesh.ellipsoid([0, 0.815, 0.2], [0.108, 0.08, 0.09], "suede");
    mesh.ellipsoid([0, 0.858, 0.292], [0.04, 0.027, 0.024], "onyx");
    mesh.ellipsoid([0, 0.815, 0.302], [5e-3, 0.024, 6e-3], "onyx");
    for (const side of [-1, 1]) {
      mesh.ellipsoid([side * 0.1, 0.82, 0.12], [0.1, 0.085, 0.1], "plush");
      mesh.ellipsoid([side * 0.022, 0.79, 0.298], [0.026, 5e-3, 6e-3], "onyx", tilt(side * 0.5));
      mesh.ellipsoid([side * 0.09, 0.915, 0.243], [0.03, 0.032, 0.024], "onyx");
      mesh.ellipsoid([side * 0.09 - 8e-3, 0.927, 0.264], [9e-3, 9e-3, 6e-3], "ivory");
      mesh.ellipsoid([side * 0.19, 1.05, 0], [0.085, 0.085, 0.045], "plush");
      mesh.ellipsoid([side * 0.19, 1.05, 0.03], [0.05, 0.05, 0.024], "suede");
      mesh.ellipsoid([side * 0.27, 0.5, 0.1], [0.085, 0.19, 0.09], "plush", (v) => rotateAround(rotateAround(v, [0, 0, 1], side * 0.3), [1, 0, 0], -0.75));
      mesh.ellipsoid([side * 0.17, 0.4, 0.27], [0.078, 0.07, 0.085], "plush");
      mesh.ellipsoid([side * 0.18, 0.12, 0.22], [0.115, 0.115, 0.2], "plush");
      mesh.ellipsoid([side * 0.18, 0.125, 0.41], [0.088, 0.092, 0.025], "suede");
      mesh.ellipsoid([side * 0.18, 0.105, 0.436], [0.038, 0.032, 0.012], "blush");
      for (const toe of [-1, 0, 1])
        mesh.ellipsoid([side * 0.18 + toe * 0.036, 0.165 - Math.abs(toe) * 0.012, 0.436], [0.014, 0.015, 0.01], "blush");
    }
    mesh.box([0, 0.4, 0.33], [0.095, 0.085, 0.075], 0.012, "ivory");
    mesh.box([0, 0.4, 0.33], [0.016, 0.089, 0.079], 4e-3, "gold");
    mesh.box([0, 0.4, 0.33], [0.099, 0.016, 0.079], 4e-3, "gold");
    mesh.bow([0, 0.495, 0.33], [1, 0, 0], 0.05, "gold");
    mesh.band([0, 0.675, 0.03], [1, 0, 0], [0, 0, 1], [0.225, 0.205], 0.05, 0.034, "rose");
    mesh.ellipsoid([0.13, 0.575, 0.225], [0.05, 0.12, 0.022], "rose", tilt(0.18));
    mesh.ellipsoid([0.152, 0.478, 0.235], [0.05, 0.014, 0.024], "gold", tilt(0.18));
    const cap = tilt(0.14);
    mesh.lathe([-0.02, 1.06, 0.01], [[0.165, 0], [0.16, 0.05], [0.135, 0.12, 0.01], [0.105, 0.185, 0.035], [0.074, 0.235, 0.08], [0.045, 0.262, 0.135], [0.02, 0.262, 0.18], [0, 0.258, 0.195]], "rose", cap);
    mesh.ellipsoid([-0.02, 1.075, 0.01], [0.185, 0.042, 0.175], "fleece", cap);
    mesh.ellipsoid([0.15, 1.33, 0.01], [0.05, 0.05, 0.05], "fleece");
  }
  function nutcracker(mesh) {
    const tilt = (angle) => (v) => rotateAround(v, [0, 0, 1], angle);
    mesh.lathe([0, 0, 0], [[0.25, 0], [0.262, 0.015], [0.255, 0.04], [0.225, 0.05], [0.215, 0.072], [0, 0.075]], "gold");
    for (const side of [-1, 1]) {
      mesh.lathe([side * 0.082, 0.07, 0], [[0.07, 0], [0.074, 0.02], [0.06, 0.06], [0.056, 0.15], [0.068, 0.205], [0.066, 0.216], [0.05, 0.218]], "lacquer");
      mesh.ellipsoid([side * 0.082, 0.1, 0.05], [0.056, 0.034, 0.088], "lacquer");
      mesh.cylinder([side * 0.082, 0.272, 0], 0.071, 0.014, "gold");
      mesh.lathe([side * 0.078, 0, 0], [[0.052, 0.27], [0.06, 0.32], [0.07, 0.4], [0.07, 0.47]], "ivory");
      mesh.lathe([side * 0.215, 0, 0], [[0.044, 0.56], [0.05, 0.62], [0.048, 0.7], [0.06, 0.81], [0.052, 0.87], [0, 0.9]], "rose");
      mesh.cylinder([side * 0.215, 0.555, 0], 0.056, 0.05, "gold");
      mesh.ellipsoid([side * 0.215, 0.53, 0.012], [0.043, 0.048, 0.046], "ivory");
      mesh.ellipsoid([side * 0.195, 0.89, 0], [0.08, 0.026, 0.084], "gold");
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * Math.PI;
        mesh.cylinder([side * (0.2 + 0.068 * Math.cos(a)), 0.835, 0.074 * Math.sin(a)], 8e-3, 0.05, "gold");
      }
      mesh.ellipsoid([side * 0.048, 1.105, 0.12], [0.025, 0.023, 0.016], "ivory");
      mesh.ellipsoid([side * 0.046, 1.104, 0.134], [0.012, 0.014, 7e-3], "onyx");
      mesh.ellipsoid([side * 0.05, 1.137, 0.127], [0.03, 7e-3, 0.01], "onyx", tilt(side * -0.18));
      mesh.ellipsoid([side * 0.078, 1.058, 0.11], [0.026, 0.022, 0.018], "blush");
      mesh.ellipsoid([side * 0.046, 1.043, 0.138], [0.05, 0.016, 0.02], "fleece", tilt(side * 0.3));
    }
    mesh.lathe([0, 0, 0], [[0.185, 0.435], [0.186, 0.45], [0.155, 0.56], [0.148, 0.6], [0.165, 0.7], [0.18, 0.82], [0.17, 0.89], [0.125, 0.935], [0.07, 0.95]], "rose");
    mesh.cylinder([0, 0.434, 0], 0.189, 0.016, "gold");
    mesh.cylinder([0, 0.555, 0], 0.16, 0.046, "lacquer");
    mesh.box([0, 0.578, 0.158], [0.034, 0.03, 0.01], 5e-3, "gold");
    for (const [y, z] of [[0.665, 0.153], [0.74, 0.164], [0.815, 0.173]]) {
      mesh.box([0, y, z], [0.055, 6e-3, 8e-3], 3e-3, "gold");
      for (const side of [-1, 1]) mesh.ellipsoid([side * 0.058, y, z - 4e-3], [0.015, 0.015, 0.012], "gold");
    }
    mesh.lathe([0, 0, 0], [[0.095, 0.93], [0.122, 0.965], [0.134, 1.04], [0.132, 1.12], [0.126, 1.16]], "porcelain");
    mesh.ellipsoid([0, 1.08, 0.148], [0.02, 0.03, 0.03], "porcelain");
    mesh.box([0, 1.012, 0.126], [0.044, 0.014, 0.012], 4e-3, "ivory");
    mesh.ellipsoid([0, 0.945, 0.1], [0.088, 0.075, 0.05], "fleece");
    mesh.ellipsoid([0, 1.04, -0.045], [0.155, 0.105, 0.105], "fleece");
    mesh.lathe([0, 0, 0], [[0.146, 1.135], [0.15, 1.15], [0.142, 1.28], [0.158, 1.44], [0.16, 1.455], [0.15, 1.465], [0, 1.468]], "lacquer");
    mesh.cylinder([0, 1.14, 0], 0.154, 0.036, "gold");
    mesh.cylinder([0, 1.43, 0], 0.164, 0.02, "gold");
    mesh.ellipsoid([0, 1.143, 0.12], [0.112, 0.012, 0.075], "lacquer");
    mesh.ellipsoid([0, 1.3, 0.14], [0.036, 0.048, 0.014], "gold");
    mesh.ellipsoid([0, 1.3, 0.152], [0.018, 0.025, 8e-3], "rose");
    mesh.ellipsoid([0, 1.545, 0.09], [0.038, 0.105, 0.038], "fleece");
    mesh.cylinder([0.215, 0.07, 0.062], 0.012, 0.98, "gold");
    mesh.ellipsoid([0.215, 1.08, 0.062], [0.036, 0.036, 0.036], "rose");
    mesh.ellipsoid([0.215, 1.045, 0.062], [0.026, 0.01, 0.026], "gold");
  }
  function lantern(mesh) {
    mesh.box([0, 0.03, 0], [0.15, 0.03, 0.15], 0.012, "gold");
    for (const x of [-1, 1]) for (const z of [-1, 1]) mesh.cylinder([x * 0.12, 0.05, z * 0.12], 0.011, 0.36, "gold");
    mesh.box([0, 0.415, 0], [0.145, 0.014, 0.145], 8e-3, "gold");
    mesh.lathe([0, 0.425, 0], [[0.16, 0], [0.1, 0.07], [0.05, 0.11], [0.03, 0.14], [0, 0.145]], "gold");
    mesh.band([0, 0.62, 0], [1, 0, 0], [0, 1, 0], [0.055, 0.055], 7e-3, 7e-3, "gold");
    candle(mesh, 0, 0, 0.06, 0.055, 0.15);
  }
  function candle(mesh, x, z, base, radius, height) {
    mesh.cylinder([x, base, z], radius, height, "ivory");
    mesh.ellipsoid([x, base + height + 0.045, z], [0.024, 0.055, 0.024], "glow");
  }
  function candles(mesh) {
    candle(mesh, 0, 0, 0, 0.07, 0.34);
    candle(mesh, 0.17, 0.06, 0, 0.06, 0.2);
    candle(mesh, -0.05, 0.17, 0, 0.055, 0.12);
  }
  function candyCane(mesh) {
    const path = Array.from({ length: 13 }, (_, i) => [0, i * 0.05, 0]);
    for (let i = 1; i <= 9; i++) {
      const turn = i / 9 * Math.PI * 1.08;
      path.push([0.1 - 0.1 * Math.cos(turn), 0.6 + 0.1 * Math.sin(turn), 0]);
    }
    mesh.tube(path, 0.033, (part) => part % 4 < 2 ? "rose" : "ivory");
  }
  function pinecone(mesh) {
    const lying = (v) => rotateAround(v, [0, 0, 1], 1.25);
    const rows = Array.from({ length: 19 }, (_, i) => {
      const up = i / 18;
      return [0.085 * Math.sin(Math.PI * Math.min(1, 0.12 + up * 0.88)) ** 0.7 * (i % 2 ? 1 : 0.74), up * 0.21 - 0.1];
    });
    mesh.lathe([0, 0.075, 0], rows, "suede", lying);
  }
  function carriage(mesh, cargo) {
    for (const x of [-0.13, 0.13]) for (const z of [-0.105, 0.105]) mesh.band([x, 0.075, z], [1, 0, 0], [0, 1, 0], [0.045, 0.045], 0.014, 0.018, "onyx");
    mesh.box([0, 0.125, 0], [0.225, 0.022, 0.115], 0.01, "gold");
    if (cargo === "engine") {
      const along = (v) => [v[1], v[0], v[2]];
      mesh.lathe([0.02, 0.235, 0], [[0, -0.02], [0.088, -0.02], [0.088, 0.17], [0.07, 0.195], [0, 0.2]].reverse(), "rose", along);
      mesh.box([-0.12, 0.27, 0], [0.09, 0.13, 0.11], 0.015, "rose");
      mesh.box([-0.12, 0.412, 0], [0.112, 0.014, 0.13], 0.01, "gold");
      for (const z of [-0.113, 0.113]) mesh.box([-0.12, 0.31, z], [0.045, 0.04, 4e-3], 3e-3, "glow");
      mesh.lathe([0.15, 0.31, 0], [[0.026, 0], [0.026, 0.06], [0.048, 0.1], [0.036, 0.105], [0, 0.105]], "gold");
      mesh.ellipsoid([0.232, 0.245, 0], [0.018, 0.034, 0.034], "glow");
      return;
    }
    mesh.box([0, 0.2, 0], [0.2, 0.062, 0.105], 0.012, cargo === "gifts" ? "champagne" : "rose");
    mesh.box([0, 0.262, 0], [0.208, 0.01, 0.112], 6e-3, "gold");
    if (cargo === "gifts") {
      mesh.box([-0.09, 0.31, 0], [0.07, 0.05, 0.07], 0.01, "blush");
      mesh.box([-0.09, 0.31, 0], [0.013, 0.053, 0.073], 3e-3, "gold");
      mesh.box([0.075, 0.33, 5e-3], [0.06, 0.07, 0.06], 0.01, "ivory");
      mesh.box([0.075, 0.33, 5e-3], [0.012, 0.073, 0.063], 3e-3, "rose");
    } else {
      for (const [x, z, hue] of [[-0.12, 0, "gold"], [-0.02, 0.03, "blush"], [0.08, -0.02, "ivory"], [0.14, 0.035, "gold"], [0.02, -0.05, "champagne"]]) mesh.ellipsoid([x, 0.295, z], [0.05, 0.05, 0.05], hue);
    }
  }

  // .parity-work/src/scene/decor.js
  var BEAR = { angle: 1.85, radius: 3.15, turn: -0.25 };
  var NUTCRACKER = { angle: 3.95, radius: 3.2, turn: 0.2 };
  var BOXES = [
    { angle: 1.02, radius: 2.5, turn: 0.25, size: [0.42, 0.28, 0.34], paper: "blush", ribbon: "gold", topper: [0.25, 0.19, 0.22] },
    { angle: 1.32, radius: 2.92, turn: -0.4, size: [0.21, 0.16, 0.2], paper: "champagne", ribbon: "rose" },
    { angle: 0.76, radius: 2.98, turn: 0.5, size: [0.19, 0.25, 0.19], paper: "ivory", ribbon: "rose" },
    { angle: 2.75, radius: 2.6, turn: -0.2, size: [0.32, 0.38, 0.3], paper: "champagne", ribbon: "rose" },
    { angle: 3.04, radius: 3, turn: 0.35, size: [0.3, 0.16, 0.23], paper: "blush", ribbon: "gold", topper: [0.16, 0.12, 0.15] },
    { angle: 2.48, radius: 3.02, turn: 0.6, size: [0.18, 0.19, 0.18], paper: "ivory", ribbon: "gold" },
    { angle: 5.25, radius: 2.5, turn: 0.15, size: [0.4, 0.22, 0.32], paper: "ivory", ribbon: "rose", topper: [0.23, 0.2, 0.21] },
    { angle: 5.55, radius: 2.95, turn: -0.5, size: [0.19, 0.28, 0.19], paper: "blush", ribbon: "gold" },
    { angle: 4.94, radius: 3, turn: 0.4, size: [0.24, 0.14, 0.21], paper: "champagne", ribbon: "gold" },
    { angle: 6.2, radius: 2.05, turn: 0.9, size: [0.25, 0.2, 0.25], paper: "champagne", ribbon: "gold" }
  ];
  var TINS = [
    { angle: 0.32, radius: 2.72, turn: 0, size: [0.24, 0.34], paper: "ivory", ribbon: "rose" },
    { angle: 4.58, radius: 2.7, turn: 0, size: [0.2, 0.46], paper: "blush", ribbon: "gold" }
  ];
  var LAMPS = [
    { build: lantern, flame: 0.27, angle: 1.55, radius: 3.28, turn: 0.3 },
    { build: lantern, flame: 0.27, angle: 3.42, radius: 2.75, turn: -0.4 },
    { build: lantern, flame: 0.27, angle: 5.92, radius: 3.1, turn: 0.5 },
    { build: candles, flame: 0.44, angle: 4.27, radius: 3.12, turn: 0.4 },
    { build: candles, flame: 0.44, angle: 2.18, radius: 2.8, turn: 2.2 }
  ];
  var TRINKETS = [
    { build: candyCane, angle: 1.56, radius: 2.3, turn: 0.4 },
    { build: candyCane, angle: 1.62, radius: 2.42, turn: 2.6 },
    { build: candyCane, angle: 3.62, radius: 3.3, turn: 1 },
    { build: candyCane, angle: 5.88, radius: 2.42, turn: -0.4 },
    { build: candyCane, angle: 0.55, radius: 3.35, turn: 2.4 },
    { build: pinecone, angle: 2.12, radius: 3.4, turn: 0.5 },
    { build: pinecone, angle: 2.2, radius: 3.25, turn: 2.4 },
    { build: pinecone, angle: 4.28, radius: 2.5, turn: 1.2 },
    { build: pinecone, angle: 0.98, radius: 3.42, turn: 0.2 },
    { build: pinecone, angle: 5.72, radius: 3.45, turn: 2 },
    { build: pinecone, angle: 3.3, radius: 3.3, turn: 0.9 }
  ];
  var TRAIN = { radius: 3.95, gap: 0.128, cars: ["engine", "gifts", "baubles", "gifts"] };
  var FLAMES = LAMPS.map(({ angle, radius, flame }) => onFloor(angle, radius, flame));
  var stand = (mesh, { angle, radius, turn }) => mesh.place(onFloor(angle, radius), Math.PI / 2 - angle + turn);
  function giftBox(mesh, base, [width, height, depth], paper, ribbon, bow = true) {
    const top = base + height * 2 + 0.02;
    const strap = 0.032;
    mesh.box([0, base + height, 0], [width, height, depth], 0.02, paper);
    mesh.box([0, top - 0.04, 0], [width + 0.012, 0.04, depth + 0.012], 0.015, paper);
    const middle = (base + top) / 2;
    const half = (top - base) / 2 + 4e-3;
    mesh.box([0, middle, 0], [width + 0.016, half, strap], 4e-3, ribbon);
    mesh.box([0, middle, 0], [strap, half, depth + 0.016], 4e-3, ribbon);
    if (bow) mesh.bow([0, top + 0.03, 0], normalize([1, 0, 0.6]), Math.min(width, depth) * 0.4, ribbon);
    return top + 4e-3;
  }
  function giftTin(mesh, [radius, height], paper, ribbon) {
    const lid = 0.07;
    mesh.cylinder([0, 0, 0], radius, height - lid * 0.5, paper);
    mesh.cylinder([0, height - lid, 0], radius + 0.012, lid, paper);
    mesh.band([0, height - lid / 2, 0], [1, 0, 0], [0, 0, 1], [radius + 0.016, radius + 0.016], lid * 0.36, 4e-3, ribbon);
    mesh.bow([0, height + 0.025, 0], normalize([1, 0, -0.4]), radius * 0.4, ribbon);
  }
  function createDecor() {
    const mesh = new Mesh();
    const centre = () => mesh.place([0, FLOOR, 0], 0);
    for (const box of BOXES) {
      stand(mesh, box);
      const top = giftBox(mesh, 0, box.size, box.paper, box.ribbon, !box.topper);
      if (!box.topper) continue;
      stand(mesh, { ...box, turn: box.turn + 0.5 });
      giftBox(mesh, top, box.topper, "ivory", "rose");
    }
    for (const tin of TINS) {
      stand(mesh, tin);
      giftTin(mesh, tin.size, tin.paper, tin.ribbon);
    }
    centre();
    const trunk = [[0.3, 0], [0.19, 0.12], [0.16, 0.5], [0.15, 1.76], [0, 1.76]];
    mesh.lathe([0, 0, 0], trunk, "suede");
    for (const item of [...LAMPS, ...TRINKETS]) {
      stand(mesh, item);
      item.build(mesh);
    }
    centre();
    for (const side of [-0.1, 0.1]) {
      const [inner, outer] = [TRAIN.radius + side - 0.011, TRAIN.radius + side + 0.011];
      mesh.lathe([0, 0, 0], [[outer, 0], [outer, 0.024], [inner, 0.024], [inner, 0]], "champagne", void 0, 120);
    }
    const train = mesh.indices.length;
    TRAIN.cars.forEach((cargo, i) => {
      stand(mesh, { angle: i * TRAIN.gap, radius: TRAIN.radius, turn: 0 });
      carriage(mesh, cargo);
    });
    const toys = mesh.indices.length;
    centre();
    const mound = Array.from({ length: 15 }, (_, i) => {
      const radius = 1.95 * (1 - i / 14) + 0.12;
      return [radius, snowMound(radius)];
    });
    mesh.lathe([0, 0, 0], mound, "snow");
    stand(mesh, BEAR);
    bear(mesh);
    stand(mesh, NUTCRACKER);
    nutcracker(mesh);
    const fur = mesh.indices.length;
    const furry = mesh.indices.slice(toys).filter((index) => FURRY.has(mesh.data[index * VERTEX + 6]));
    return { data: new Float32Array(mesh.data), indices: new Uint32Array([...mesh.indices, ...furry]), train, toys, fur };
  }
  var fixed = (values) => values.map((value) => value.toFixed(3)).join(", ");
  var ground = ({ angle, radius }) => [Math.cos(angle) * radius, Math.sin(angle) * radius];
  function propsGlsl() {
    const shadows = [...BOXES.map((box) => [box, Math.max(box.size[0], box.size[2]) * 1.5]), ...TINS.map((tin) => [tin, tin.size[0] * 1.5]), [BEAR, 0.5], [NUTCRACKER, 0.4]];
    const array = (type, name, count, items) => `const int ${count} = ${items.length};
const ${type} ${name}[${count}] = ${type}[](${items.map((item) => `${type}(${fixed(item)})`).join(", ")});`;
    return [array("vec2", "LAMP", "LAMPS", LAMPS.map(ground)), array("vec3", "PROP", "PROPS", shadows.map(([item, size]) => [...ground(item), size]))].join("\n");
  }

  // .parity-work/src/scene/particles.js
  var STRIDE = 10;
  var KIND = { foliage: 0, garland: 1, glint: 2, star: 3, ground: 4, snow: 5, flare: 6, bokeh: 7, spark: 8, dust: 9, pearl: 10, ornament: 11 };
  var RING = { inner: 4.5, outer: 6.35 };
  var PEARL_GAP = 0.075;
  var GARLAND_TURNS = 5.5;
  var garlandHeight = (t) => 0.03 + 0.92 * t;
  function onGarland(t, drift, turns, start, tightness, lift) {
    const e = garlandHeight(t);
    return onTree(e, t * turns * TAU + start, TREE.radius * (1 - e) * tightness + lift + drift);
  }
  function pearlSwags() {
    const pearls = [];
    const hooks = [];
    for (let tier = 0; tier < TREE.tiers - 1; tier++) {
      const height = (tier + 2e-3) / TREE.tiers;
      const reach2 = treeRadius(height) + 0.05;
      const swags = Math.max(5, Math.round(reach2 * 3.2));
      const sag = 0.12 + 0.06 * reach2;
      for (let i = 0; i < swags; i++) {
        const angle = tier * 0.9 + i / swags * TAU;
        hooks.push({ point: onTree(height, angle, reach2), height, reach: reach2 });
        const beads = Math.round((TAU / swags * reach2 + sag) / PEARL_GAP);
        for (let k = 1; k < beads; k++) {
          const t = k / beads;
          const hang = Math.sin(Math.PI * t);
          const point = onTree(height, angle + t * TAU / swags, reach2 + 0.04 * hang);
          point[1] -= sag * hang;
          pearls.push({ point, height });
        }
      }
    }
    return { pearls, hooks };
  }
  function createParticles(density, lamps) {
    const { pearls, hooks } = pearlSwags();
    const random = seededRandom(1225);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());
    const some = (count) => Math.round(count * density);
    const counts = {
      shell: some(19e3),
      volume: some(2600),
      garland: some(2100),
      glint: some(720),
      pearl: pearls.length,
      hook: hooks.length,
      bauble: some(150),
      star: some(90),
      ground: some(3200),
      snow: some(420),
      flare: 1,
      trunk: some(170),
      flame: lamps.length,
      spark: some(2e3),
      dust: some(420)
    };
    const data2 = new Float32Array(Object.values(counts).reduce((sum, count) => sum + count) * STRIDE);
    let end = 0;
    const push = (tree, galaxy, variant, order2, size2, kind) => {
      data2.set([...tree, ...galaxy, variant, order2, size2, kind], end);
      end += STRIDE;
    };
    const size = (from, to, power) => from + (to - from) * random() ** power;
    const order = (height) => Math.min(1, (1 - height) * 0.75 + random() * 0.25);
    const coneHeight = (t) => 1 - Math.sqrt(1 - t);
    const direction = () => [random() * 2 - 1, random() * TAU];
    const inSphere = ([up, angle], radius) => [Math.sqrt(1 - up * up) * radius, angle, GALAXY.center + up * radius];
    const inGalaxy = () => {
      const pick = random();
      if (pick < 0.14) return inSphere(direction(), 3 + (GALAXY.far - 3) * random() ** 0.7);
      if (pick < 0.32) return [Math.abs(gauss()) * 1.05, random() * TAU, GALAXY.center + gauss() * 0.5];
      const radius = 0.5 + 9.6 * random() ** 0.8;
      const angle = pick < 0.42 ? random() * TAU : Math.floor(random() * 3) * TAU / 3 + gauss() * (0.16 + 0.34 / radius);
      return [radius, angle + 2.5 * Math.log(1 + radius * 0.75), GALAXY.center + gauss() * (0.12 + 0.05 * radius)];
    };
    const place = (point, variant, when, extent, kind) => push(point, inGalaxy(), variant, when, extent, kind);
    for (let i = 0; i < counts.shell; i++) {
      const e = coneHeight((i + 0.5) / counts.shell);
      const radius = treeRadius(e) * (1.05 - 0.17 * random() ** 1.6);
      const brim = e * TREE.tiers % 1 < 0.085 && random() < 0.75;
      const pick = random();
      const hue = brim ? 1 : pick < 0.1 ? 2 : pick < 0.3 ? 3 : 0;
      place(onTree(e, i * GOLDEN_ANGLE, radius), hue + random(), order(e), size(0.036, 0.115, 2.4) * (1 - 0.48 * e), KIND.foliage);
    }
    for (let i = 0; i < counts.volume; i++) {
      const e = coneHeight(random());
      const radius = treeRadius(e) * (0.8 + 0.32 * random());
      place(onTree(e, random() * TAU, radius), random(), order(e), size(0.04, 0.12, 2.2) * (1 - 0.48 * e), KIND.foliage);
    }
    const main = Math.round(counts.garland * 0.62);
    for (let i = 0; i < counts.garland; i++) {
      const t = random();
      const e = garlandHeight(t);
      const isMain = i < main;
      const point = isMain ? onGarland(t, gauss() * 0.045, GARLAND_TURNS, 0, 0.97, 0.12) : onGarland(t, gauss() * 0.045, -3.5, 1.2, 1.03, 0.18);
      point[1] += gauss() * 0.035;
      place(point, Number(!isMain) + t, order(e), (isMain ? size(0.068, 0.19, 1.8) : size(0.058, 0.16, 1.9)) * (1 - 0.45 * e), KIND.garland);
    }
    for (let i = 0; i < counts.glint; i++) {
      const e = 0.04 + 0.92 * coneHeight(random());
      const radius = treeRadius(e) * (0.98 + random() * 0.08);
      place(onTree(e, random() * TAU, radius), random(), order(e), size(0.065, 0.15, 1.8), KIND.glint);
    }
    for (const { point, height } of pearls) place(point, random(), order(height), 0.058 + random() * 0.018, KIND.pearl);
    const solid = { first: end / STRIDE, count: counts.hook + counts.bauble };
    hooks.forEach(({ point: [x, y, z], height, reach: reach2 }, i) => {
      const extent = 0.26 + 0.02 * reach2;
      place([x, y - extent * 0.42, z], i % 2 * 2 + random(), order(height), extent, KIND.ornament);
    });
    for (let i = 0; i < counts.bauble; i++) {
      const e = 0.06 + 0.84 * coneHeight(random());
      const radius = treeRadius(e) * 1.02 + 0.1;
      const pick = random();
      const hue = pick < 0.3 ? 0 : pick < 0.55 ? 1 : pick < 0.8 ? 2 : 3;
      place(onTree(e, random() * TAU, radius), hue + random(), order(e), size(0.2, 0.36, 1.8), KIND.ornament);
    }
    for (let i = 0; i < counts.star; i++) {
      const [up, angle] = direction();
      const flat = Math.sqrt(1 - up * up);
      const radius = 0.1 + Math.abs(gauss()) * 0.55;
      push(
        [STAR[0] + Math.cos(angle) * flat * radius, STAR[1] + up * radius, STAR[2] + Math.sin(angle) * flat * radius],
        [Math.abs(gauss()) * 0.6, random() * TAU, GALAXY.center + gauss() * 0.4],
        random(),
        0,
        size(0.045, 0.14, 2),
        KIND.star
      );
    }
    for (let i = 0; i < counts.ground; i++) {
      const pick = random();
      const ring = pick < 0.2 ? 1 : pick < 0.36 ? 2 : 0;
      const radius = ring === 1 ? RING.inner + gauss() * 0.035 : ring === 2 ? RING.outer + gauss() * 0.045 : 0.25 + 7.5 * random() ** 1.45;
      const point = onFloor(random() * TAU, radius, 0.02 + snowMound(radius));
      const extent = ring > 0 ? size(0.045, 0.11, 1.8) : size(0.05, 0.16, 2.2);
      push(point, inSphere(direction(), 2 + (GALAXY.far - 2) * random()), ring + random(), 0.6 + random() * 0.4, extent, KIND.ground);
    }
    for (let i = 0; i < counts.snow; i++)
      push([(random() - 0.5) * 38, (random() - 0.5) * 20, -16 + random() * 23], [0, 0, 0], random(), 0, 0.07 + random() ** 2 * 0.1, KIND.snow);
    push(STAR, [0, 0, GALAXY.center], 0, 0, 6.2, KIND.flare);
    for (let i = 0; i < counts.spark; i++) {
      const [up, angle] = direction();
      const flat = Math.sqrt(1 - up * up);
      const speed = 2.2 + random() * 5.2;
      push([Math.cos(angle) * flat * speed, up * speed + 0.7, Math.sin(angle) * flat * speed], [i % 2, 2.8 + random() * 2.8, random()], random(), 0, size(0.055, 0.16, 1.7), KIND.spark);
    }
    for (let i = 0; i < counts.dust; i++)
      push([random() * TAU, 0.018 + random() * 0.032, 0.15 + random() * 0.7], [0, 0, 0], Number(i % 3 === 0) + random(), 0, size(0.065, 0.2, 2), KIND.dust);
    for (let i = 0; i < counts.trunk; i++) {
      const t = (i + random() * 0.6) / counts.trunk;
      place(onFloor(t * TAU * 4.5, 0.2 + 0.03 * random(), 0.3 + t * 1.45), t, 1, size(0.05, 0.12, 2), KIND.garland);
    }
    for (const flame of lamps) place(flame, 0.5, 1, 0.34, KIND.garland);
    return { data: data2, solid };
  }

  // .parity-work/src/scene/gl.js
  function compile(gl, [vertex, fragment]) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment]
    ]) {
      const shader = gl.createShader(type);
      if (!shader) continue;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  }
  async function compiled(gl, programs, label) {
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const pending = () => programs.some((program) => !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));
    while (parallel && !gl.isContextLost() && pending()) await new Promise((next) => setTimeout(next, 16));
    const broken = programs.find((program) => !gl.getProgramParameter(program, gl.LINK_STATUS));
    if (!broken) return true;
    const logs = (gl.getAttachedShaders(broken) ?? []).map((shader) => gl.getShaderInfoLog(shader));
    console.error(`${label}着色器编译失败`, gl.getProgramInfoLog(broken), ...logs);
    return false;
  }
  function uniformsOf(gl, program) {
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i);
      uniforms[name.replace(/\[0\]$/, "")] = gl.getUniformLocation(program, name);
    }
    ["Palette", "Shells"].forEach((name, slot) => {
      const block = gl.getUniformBlockIndex(program, name);
      if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(program, block, slot);
    });
    return uniforms;
  }
  function staticBuffer(gl, data2) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data2, gl.STATIC_DRAW);
    return buffer;
  }
  function vertexArray(gl, buffer, sizes, { divisor = 0, capacity = 0, indices = null } = {}) {
    const array = gl.createVertexArray();
    const stride = sizes.reduce((sum, size) => sum + size) * 4;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (capacity) gl.bufferData(gl.ARRAY_BUFFER, capacity * stride, gl.DYNAMIC_DRAW);
    if (indices) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    }
    let offset = 0;
    sizes.forEach((size, location) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(location, divisor);
      offset += size * 4;
    });
    gl.bindVertexArray(null);
    return array;
  }
  function clampEdges(gl, target) {
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function photoTexture(gl, { width, height }, layers = 0) {
    const target = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    const levels = Math.floor(Math.log2(Math.max(width, height))) + 1;
    const texture = gl.createTexture();
    gl.bindTexture(target, texture);
    if (layers) gl.texStorage3D(target, levels, gl.SRGB8_ALPHA8, width, height, layers);
    else gl.texStorage2D(target, levels, gl.SRGB8_ALPHA8, width, height);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    clampEdges(gl, target);
    const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
    if (anisotropic) gl.texParameterf(target, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
  }
  function canvasTexture(gl, canvas) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    clampEdges(gl, gl.TEXTURE_2D);
    return texture;
  }
  function tableTexture(gl, data2, size) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, data2);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return texture;
  }
  function renderTarget(gl, width, height, { internal, format, type }) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    clampEdges(gl, gl.TEXTURE_2D);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { framebuffer, texture, width, height };
  }

  // .parity-work/src/scene/noise.js
  var NOISE = 256;
  function noiseTable() {
    const table = new Uint8Array(NOISE * NOISE * 4);
    const signed = (i) => i < NOISE / 2 ? i : i - NOISE;
    for (let y = 0; y < NOISE; y++)
      for (let x = 0; x < NOISE; x++) {
        const [i, j] = [signed(x), signed(y)];
        table.set([hash(i, j), hash(i + 1, j), hash(i, j + 1), hash(i + 1, j + 1)].map((value) => Math.round(value * 255)), (y * NOISE + x) * 4);
      }
    return table;
  }

  // .parity-work/src/shaders/cards.frag.glsl
  var cards_frag_default = "#version 300 es\nprecision highp float;\nprecision highp sampler2DArray;\n\nuniform sampler2DArray uFaces;\nuniform sampler2D uFocusFace;\nuniform vec3 uEye;\n\nin vec2 vUv;\nin vec3 vWorld;\nin vec3 vNormal;\nflat in vec4 vMeta;\nout vec4 outColor;\n#include <palette>\n\nconst vec3 KEY = vec3(-0.35, 0.75, 0.6);\n/** 卡片 4:5，以高为 1 量圆角、边框与背面的细线 */\nconst vec2 HALF = vec2(0.4, 0.5);\nconst float CORNER = 0.016;\nconst float INLAY = 0.04;\n\n/** 卡片背面：主题色的礼品卡纸，双道金边，正中一颗烫金的星 */\nvec3 cardBack(vec2 p, float d, float aa, float sheen) {\n  float grain = 0.92 + 0.08 * sin((p.x + p.y) * 260.0);\n  vec3 paper = mix(BAUBLE, NEBULA, 0.35) * mix(0.07, 0.17, p.y + 0.5) * grain;\n  float line = 1.0 - smoothstep(0.0022, 0.0022 + aa, abs(d + INLAY));\n  line = max(line, 0.6 * (1.0 - smoothstep(0.0009, 0.0009 + aa, abs(d + INLAY + 0.012))));\n  vec2 s = abs(p);\n  vec2 t = abs(vec2(p.x + p.y, p.x - p.y)) * 0.7071;\n  float star = min(sqrt(s.x) + sqrt(s.y) - 0.4, sqrt(t.x) + sqrt(t.y) - 0.28);\n  float foil = max(line, 1.0 - smoothstep(-0.004, 0.004 + fwidth(star), star));\n  return mix(paper, mix(GOLD, CHAMPAGNE, 0.5) * (0.42 + 0.9 * sheen), foil);\n}\n\n/** 圆角矩形的有向距离，里面为负 */\nfloat roundedBox(vec2 p) {\n  vec2 q = abs(p) - HALF + CORNER;\n  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - CORNER;\n}\n\nvoid main() {\n  vec2 p = (vUv - 0.5) * vec2(HALF.x * 2.0, 1.0);\n  float d = roundedBox(p);\n  float aa = max(fwidth(d), 1e-5);\n  float alpha = clamp(0.5 - d / aa, 0.0, 1.0);\n  if (alpha <= 0.0) discard;\n\n  vec3 n = normalize(vNormal);\n  vec3 key = normalize(KEY);\n  vec3 view = normalize(uEye - vWorld);\n  vec3 base;\n  if (gl_FrontFacing) {\n    base = vMeta.z > 0.5 ? texture(uFocusFace, vUv).rgb : texture(uFaces, vec3(vUv, vMeta.x)).rgb;\n  } else {\n    n = -n;\n    base = cardBack(p, d, aa, pow(max(dot(n, normalize(key + view)), 0.0), 12.0));\n  }\n  base *= 1.0 - 0.16 * exp(d / 0.01);\n  float light = 0.74 + 0.26 * max(dot(n, key), 0.0);\n  float gloss = 0.16 * pow(max(dot(n, normalize(key + view)), 0.0), 80.0);\n  outColor = vec4((base * light + gloss) * vMeta.y, alpha);\n}\n";

  // .parity-work/src/shaders/cards.vert.glsl
  var cards_vert_default = "#version 300 es\nprecision highp float;\n\nlayout(location = 0) in vec3 aCenter;\nlayout(location = 1) in vec3 aRight;\nlayout(location = 2) in vec3 aUp;\nlayout(location = 3) in vec4 aMeta;\n\nuniform mat4 uViewProj;\n\nout vec2 vUv;\nout vec3 vWorld;\nout vec3 vNormal;\nflat out vec4 vMeta;\n\nvoid main() {\n  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) - 0.5;\n  vWorld = aCenter + aRight * corner.x + aUp * corner.y;\n  vUv = vec2(corner.x + 0.5, 0.5 - corner.y);\n  vNormal = cross(aRight, aUp);\n  vMeta = aMeta;\n  gl_Position = uViewProj * vec4(vWorld, 1.0);\n}\n";

  // .parity-work/src/shaders/composite.frag.glsl
  var composite_frag_default = "#version 300 es\nprecision highp float;\n\nin vec2 vUv;\nuniform sampler2D uScene;\nuniform sampler2D uBloom;\nuniform vec2 uResolution;\nuniform float uBloomStrength;\nuniform vec2 uStar;\nuniform float uStarGlow;\nuniform float uBurst;\nout vec4 outColor;\n#include <palette>\nconst float SHOULDER = 0.8;\n\nvoid main() {\n  vec2 d = vUv - 0.5;\n  vec2 shift = d * dot(d, d) * 0.004;\n  vec3 bloom = vec3(\n    texture(uBloom, vUv + shift).r,\n    texture(uBloom, vUv).g,\n    texture(uBloom, vUv - shift).b\n  );\n  vec3 color = texture(uScene, vUv).rgb + bloom * uBloomStrength;\n\n  float aspect = uResolution.x / max(uResolution.y, 1.0);\n  vec2 s = (vUv - uStar) * vec2(aspect, 1.0);\n  float pulse = 1.0 + 0.5 * exp(-uBurst * 2.2);\n  float flareCore = exp(-length(s) * 7.0) * 0.07;\n  float anamorphic = exp(-abs(s.y) * 260.0) * exp(-abs(s.x) * 4.2) * 0.12;\n  color += (IVORY * flareCore + mix(CHAMPAGNE, PLATINUM, 0.35) * anamorphic) * uStarGlow * pulse;\n\n  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));\n  color *= mix(GRADE_LOW, GRADE_HIGH, smoothstep(0.01, 0.5, luma));\n\n  float edge = length(d * vec2(aspect, 1.0)) / length(vec2(aspect, 1.0) * 0.5);\n  color *= 1.0 - 0.6 * smoothstep(0.3, 1.0, edge);\n\n  // 压一压暗部、提一提亮部：光点之间是干净的黑，亮处才亮得起来\n  color = pow(max(color, 0.0), vec3(1.22)) * 1.18;\n  float peak = max(color.r, max(color.g, color.b));\n  if (peak > SHOULDER) {\n    float compressed = SHOULDER + (1.0 - SHOULDER) * (1.0 - exp(-(peak - SHOULDER) / (1.0 - SHOULDER)));\n    color *= compressed / peak;\n    color = mix(color, vec3(compressed), smoothstep(1.8, 6.0, peak) * 0.28);\n  }\n\n  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;\n  outColor = vec4(pow(max(color, 0.0), vec3(1.0 / 2.2)) + dither / 255.0, 1.0);\n}\n";

  // .parity-work/src/shaders/decor.frag.glsl
  var decor_frag_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nuniform float uTime;\nuniform vec3 uEye;\nuniform float uIgnite;\nuniform float uDim;\n\nin vec3 vWorld;\nin vec3 vNormal;\nin vec3 vLocal;\nflat in float vShell;\nflat in int vMaterial;\nout vec4 outColor;\n\n#include <constants>\n#include <palette>\n#include <finish>\n#include <fur>\n\nvec3 hash3(vec3 p) {\n  p = fract(p * vec3(0.1031, 0.1030, 0.0973));\n  p += dot(p, p.yxz + 33.33);\n  return fract((p.xxy + p.yxx) * p.zyx);\n}\nconst vec3 SPOT = vec3(2.0, 9.0, 16.0);\nconst vec3 TREE_LIGHT = vec3(0.0, BASE + 1.0, 0.0);\n\nvoid main() {\n  if (vWorld.y < FLOOR - 0.01) discard;\n  vec3 n = normalize(vNormal);\n  // 绒毛：每个小格长一根，越往外越细越少，根部暗、毛尖亮；离远了格子小于像素，渐渐并成一片，免得闪\n  float strand = 1.0;\n  if (FUR[vMaterial] > 0.0) {\n    vec3 grid = vLocal * 105.0;\n    float fine = clamp(1.7 - length(fwidth(grid)), 0.0, 1.0);\n    vec3 seed = mix(vec3(0.5), hash3(floor(grid) + 400.0), fine);\n    float reach = length(fract(grid) - 0.5) * fine;\n    if (vShell > 0.0 && (seed.x < vShell || reach > mix(0.68, 0.22, vShell))) discard;\n    strand = (0.42 + 0.95 * vShell) * (0.78 + 0.44 * seed.y);\n    n = normalize(n + (seed - 0.5) * 0.55);\n  }\n  vec3 v = normalize(uEye - vWorld);\n  if (vMaterial == MATERIAL_GLOW) {\n    // 烛火和车灯：自己发光，烛火轻轻跳\n    float dance = 0.86 + 0.14 * sin(uTime * 7.0 + vLocal.x * 9.0) * sin(uTime * 4.3 + vLocal.z * 7.0);\n    outColor = vec4(mix(GOLD, IVORY, 0.35) * 2.6 * dance * uIgnite * uDim * uDim, 1.0);\n    return;\n  }\n  if (vMaterial == MATERIAL_SNOW) {\n    // 树脚的雪堆：被树上的灯从里面照暖，往外渐渐透明，融进地面，没有硬边\n    float r = length(vLocal.xz);\n    float around = atan(vLocal.z, vLocal.x);\n    float ragged = 0.16 * sin(around * 3.0 + 1.0) + 0.1 * sin(around * 7.0 + 2.0);\n    vec3 grain = hash3(floor(vLocal * 90.0) + 400.0);\n    float warm = exp(-r * r * 0.9);\n    vec3 snow = mix(PLATINUM, BLUSH, 0.5) * (0.1 + 0.14 * max(dot(n, normalize(vec3(-0.4, 0.7, 0.6))), 0.0));\n    snow += mix(CHAMPAGNE, BLUSH, 0.5) * 0.4 * warm * uIgnite;\n    snow *= 0.94 + 0.12 * grain.y;\n    snow += IVORY * step(0.992, grain.z) * 0.6 * uIgnite;\n    outColor = vec4(snow * uDim * uDim, (1.0 - smoothstep(0.35, 1.65, r + ragged)) * (0.9 + 0.1 * grain.x));\n    return;\n  }\n  vec4 surface = SURFACE[vMaterial] * vec4(vec3(strand), 1.0);\n  vec2 finish = FINISH[vMaterial];\n  float gloss = surface.a;\n  float facing = max(dot(n, v), 0.0);\n  float shininess = mix(6.0, 220.0, gloss * gloss);\n  vec3 diffuse = surface.rgb * (1.0 - finish.x);\n  vec3 reflectance = mix(vec3(0.04), surface.rgb, finish.x);\n\n  // 正面补一点柔光，背着树的那一面也看得清五官\n  vec3 color = diffuse * (mix(PLATINUM, SAPPHIRE, 0.45) * 0.04 + IVORY * 0.16 * facing * uIgnite);\n  for (int i = 0; i < 2; i++) {\n    vec3 toLight = (i == 0 ? SPOT : TREE_LIGHT) - vWorld;\n    float dist = length(toLight);\n    vec3 l = toLight / max(dist, 1e-4);\n    vec3 radiance = i == 0 ? IVORY * 0.9 * (0.2 + 0.8 * uIgnite) : CHAMPAGNE * 8.0 / (1.0 + dist * dist * 0.14) * uIgnite * smoothstep(-0.4, 2.4, length(vWorld.xz));\n    float lambert = max(dot(n, l), 0.0);\n    float spec = pow(max(dot(n, normalize(l + v)), 0.0), shininess) * (shininess + 8.0) / 32.0;\n    color += radiance * lambert * (diffuse + reflectance * spec * gloss);\n  }\n\n  vec3 r = reflect(-v, n);\n  vec3 toTree = normalize(vec3(-vWorld.x, BASE + 2.0 - vWorld.y, -vWorld.z));\n  vec3 environment = CHAMPAGNE * 1.25 * pow(max(dot(r, toTree), 0.0), 4.0) + IVORY * 0.6 * pow(max(r.y, 0.0), 40.0);\n  color += environment * mix(reflectance, vec3(1.0), pow(max(1.0 - facing, 0.0), 5.0)) * gloss * uIgnite;\n  // 蓝粉极光天光在轮廓边缘勾出一道柔美冷调反光\n  color += mix(AURORA, ROSE, 0.38) * 0.24 * pow(max(1.0 - facing, 0.0), 3.0) * (0.4 + 0.6 * max(n.y, 0.0));\n  // 绒毛与缎面：掠射角处泛一层柔光\n  color += surface.rgb * finish.y * pow(max(1.0 - facing, 0.0), 2.0) * CHAMPAGNE * 0.72 * uIgnite;\n  // 实心的东西没有景深，拿起照片时再多暗一层，退到虚化的树后面去\n  // 树冠底下照不进多少光，越靠树干越暗\n  color *= mix(0.3, 1.0, smoothstep(0.5, 2.5, length(vWorld.xz)));\n  outColor = vec4(max(color, 0.0) * uDim * uDim, 1.0);\n}\n";

  // .parity-work/src/shaders/decor.vert.glsl
  var decor_vert_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nlayout(location = 0) in vec3 aPosition;\nlayout(location = 1) in vec3 aNormal;\nlayout(location = 2) in float aMaterial;\n\nuniform mat4 uViewProj;\nuniform float uYaw;\nuniform float uPresence;\n// 0 画本体；否则是绒毛的层数，把毛茸茸的表面一层层往外撑，先画最外层\nuniform int uShell;\n\nout vec3 vWorld;\nout vec3 vNormal;\nout vec3 vLocal;\nflat out float vShell;\nflat out int vMaterial;\n#include <spin>\n#include <fur>\n\nvoid main() {\n  vMaterial = int(aMaterial + 0.5);\n  vLocal = aPosition;\n  vShell = float(uShell == 0 ? 0 : uShell - gl_InstanceID) / 10.0;\n  float fur = FUR[vMaterial];\n  vWorld = spinY(aPosition + aNormal * fur * vShell, uYaw) - vec3(0.0, (1.0 - uPresence) * 1.8, 0.0);\n  vNormal = spinY(aNormal, uYaw);\n  gl_Position = uViewProj * vec4(vWorld, 1.0);\n}\n";

  // .parity-work/src/shaders/down.frag.glsl
  var down_frag_default = "#version 300 es\nprecision highp float;\n\nin vec2 vUv;\nuniform sampler2D uSource;\nuniform vec2 uHalf;\nuniform float uThreshold;\nout vec4 outColor;\n\nvoid main() {\n  vec3 c = texture(uSource, vUv).rgb * 4.0;\n  c += texture(uSource, vUv - uHalf).rgb;\n  c += texture(uSource, vUv + uHalf).rgb;\n  c += texture(uSource, vUv + vec2(uHalf.x, -uHalf.y)).rgb;\n  c += texture(uSource, vUv - vec2(uHalf.x, -uHalf.y)).rgb;\n  c /= 8.0;\n#ifdef PREFILTER\n  c = max(c, 0.0);\n  float peak = max(c.r, max(c.g, c.b));\n  float knee = uThreshold * 0.45;\n  float soft = clamp(peak - uThreshold + knee, 0.0, 2.0 * knee);\n  soft = soft * soft / (4.0 * knee + 1e-4);\n  c *= max(soft, peak - uThreshold) / max(peak, 1e-4);\n#endif\n  outColor = vec4(max(c, 0.0), 1.0);\n}\n";

  // .parity-work/src/shaders/fireworks.frag.glsl
  var fireworks_frag_default = "#version 300 es\nprecision highp float;\n\nuniform float uStrength;\nin vec3 vLight;\nin float vAcross;\nout vec4 outColor;\n\nvoid main() {\n  outColor = vec4(vLight * exp(-vAcross * vAcross * 3.2) * uStrength, 1.0);\n}\n";

  // .parity-work/src/shaders/fireworks.vert.glsl
  var fireworks_vert_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\n// 烟花的弹道：每颗星一条拖尾。星点带着初速飞出去，被空气拖慢，再一起往下坠；尾巴就是它刚走过的路，越旧越暗\nuniform float uTime;\nuniform float uAspect;\nuniform float uGround;\nuniform float uPixel;\nuniform float uScale;\nuniform int uShell;\n\nout vec3 vLight;\nout float vAcross;\n\n#include <constants>\n#include <palette>\n\n#include <hash>\n\n#include <shells>\n\nconst float SPINE = 15.0;\n\n/** 花型：一颗星炸开时朝哪飞、飞多快 */\nvec2 launch(Shell s, float n, float total, float own, out float core) {\n  core = 0.0;\n  float turn = n * 2.39996 + s.seed * 6.28;\n  if (s.kind == 5.0) {\n    // 喷花朝上张开一个扇面，中间高、两边低\n    float lean = (fract(n * 0.618) - 0.5) * 1.05;\n    return vec2(sin(lean), cos(lean)) * (0.5 + 0.5 * own) * (1.0 - 0.3 * abs(lean));\n  }\n  if (s.kind == 2.0 || s.kind == 3.0) {\n    // 图形：三圈轮廓，越往里越小\n    float ring = mod(n, 3.0);\n    float scale = ring < 1.0 ? 1.0 : ring < 2.0 ? 0.72 : 0.44;\n    float a = floor(n / 3.0) / 50.0 * 6.2831853;\n    core = 1.0 - scale;\n    if (s.kind == 2.0) return vec2(sin(a) * sin(a) * sin(a), (13.0 * cos(a) - 5.0 * cos(2.0 * a) - 2.0 * cos(3.0 * a) - cos(4.0 * a) + 2.0) / 16.0) * scale * 1.05;\n    const float K = 0.62831853;\n    float b = abs(mod(a + K, 2.0 * K) - K);\n    return vec2(sin(a), cos(a)) * scale * 0.62 * sin(K) / (0.5 * sin(K - b) + sin(b)) * 0.95;\n  }\n  if (s.kind == 4.0 && n >= 104.0) {\n    // 斜斜一道光环套在球外面\n    float a = (n - 104.0) / 46.0 * 6.2831853;\n    float tilt = 0.35 * (s.seed - 0.5) + s.side * 0.3;\n    vec2 e = vec2(cos(a), sin(a) * 0.3) * 1.45;\n    return vec2(cos(tilt) * e.x - sin(tilt) * e.y, sin(tilt) * e.x + cos(tilt) * e.y);\n  }\n  // 均匀铺满一个球面，投影过来才有前后；两成是里面一层小花心\n  float z = 1.0 - 2.0 * (n + 0.5) / total;\n  core = step(own, 0.2);\n  return vec2(cos(turn), sin(turn)) * sqrt(1.0 - z * z) * mix(mix(0.86, 1.0, fract(own * 7.0)), 0.42, core);\n}\n\nvoid main() {\n  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);\n  vLight = vec3(0.0);\n  vAcross = 0.0;\n  float n = float(gl_InstanceID);\n  Shell s = SHELL[uShell];\n  bool last = s.index == float(SHELLS - 1);\n\n  float back = floor(float(gl_VertexID) * 0.5) / SPINE;\n  float side = float(gl_VertexID & 1) * 2.0 - 1.0;\n  float own = hash(vec2(n + 0.5, s.index * 7.0 + s.seed * 50.0));\n  vec2 here;\n  vec2 ahead;\n  vec3 light;\n  float width;\n\n  if (s.age < 0.0) {\n    // 升空：一颗亮头拖一道火星，越升越慢\n    if (n > 0.5) return;\n    float now = 1.0 + s.age / RISE;\n    float then = max(now - back * 0.34, 0.0);\n    float sway = (s.seed - 0.5) * 0.05;\n    here = vec2(s.at.x - sway * (1.0 - then), s.at.y * (1.0 - (1.0 - then) * (1.0 - then)));\n    ahead = vec2(sway, max(s.at.y * 2.0 * (1.0 - then), 0.02));\n    light = mix(CHAMPAGNE, GOLD, back) * pow(max(1.0 - back, 0.0), 2.2) * 1.5 * smoothstep(0.0, 0.1, now) * (1.0 - 0.6 * now);\n    width = 0.0016;\n  } else {\n    bool willow = s.kind == 1.0;\n    bool mine = s.kind == 5.0;\n    bool shape = s.kind == 2.0 || s.kind == 3.0;\n    float drag = willow ? 1.25 : mine ? 1.5 : shape ? 3.2 : 2.5;\n    float fall = willow ? 0.105 : mine ? 0.16 : shape ? 0.035 : 0.06;\n    float life = s.life * (0.68 + 0.32 * own);\n    float trail = min(willow ? 1.5 : mine ? 0.75 : shape ? 0.22 : 0.5, EMBER);\n    // 这一节尾巴是多久以前留下的\n    float ago = back * trail;\n    float then = s.age - ago;\n    if (then < 0.0) { then = 0.0; }\n    float core;\n    vec2 speed = launch(s, n, last ? 320.0 : s.kind == 4.0 ? 104.0 : 150.0, own, core) * s.size;\n    float spent = exp(-drag * then);\n    here = s.at + speed * (1.0 - spent);\n    here.y -= fall * (then - (1.0 - spent) / drag);\n    // 余烬留在原地，也慢慢往下飘\n    here.y -= 0.012 * ago * ago;\n    ahead = speed * drag * spent - vec2(0.0, fall * (1.0 - spent)) + vec2(0.0, -1e-4);\n\n    // 星点自己：白热、转成本色、烧成暗红，最后熄灭；早早留下的火星跟着变冷\n    float burnt = then / life;\n    float burning = exp(-burnt * 1.5) * (1.0 - smoothstep(0.4, 1.0, burnt));\n    float cooled = pow(max(1.0 - back, 0.0), willow ? 1.3 : 1.9) * exp(-ago * (willow ? 0.9 : 1.8));\n    vec3 tone = mix(s.hue, s.heart, max(core, willow ? 0.25 : 0.0));\n    vec3 hot = mix(IVORY, tone, smoothstep(0.0, 0.3, then + 0.35 * ago));\n    vec3 color = mix(hot, tone * vec3(0.9, 0.42, 0.34), smoothstep(0.45, 1.0, burnt + 0.35 * back));\n    // 快熄灭时明灭不定，每颗的节奏不同\n    float flicker = 1.0 - smoothstep(0.35, 0.8, burnt) * 0.7 * (0.5 + 0.5 * sin(uTime * (9.0 + 8.0 * own) + own * 60.0 + back * 9.0));\n    float head = 1.0 + 2.6 * (1.0 - smoothstep(0.0, 0.09, back));\n    // 刚炸开时上百颗挤在一起，收着点，别糊成一团白\n    float crowd = mix(last ? 0.06 : 0.12, 1.0, smoothstep(0.0, 0.45, 1.0 - exp(-drag * s.age)));\n    // 金柳和喷花一路洒金粉，尾巴是一粒一粒的\n    float grain = willow || mine ? 0.45 + 0.9 * hash(vec2(floor(then * 34.0), n)) : 1.0;\n    light = color * burning * cooled * flicker * head * crowd * grain * (0.6 + 0.6 * own) * (shape ? 1.9 : 1.6);\n    width = mix(0.0024, 0.0013, back) * (last ? 1.15 : 1.0);\n  }\n\n  // 细到不足一个像素的，按覆盖的比例调暗，不会一闪一闪\n  float wide = max(width, 1.3 * uPixel);\n  light *= width / wide;\n  vec2 way = normalize(ahead);\n  here += (vec2(-way.y, way.x) * side + (back == 0.0 ? way : vec2(0.0))) * wide;\n  // 坠到水面就没了\n  light *= smoothstep(-0.002, 0.03, here.y);\n  vAcross = side;\n  vLight = light;\n  gl_Position = vec4(here.x * 2.0 * uScale / uAspect, (here.y * uScale + uGround) * 2.0 - 1.0, 0.0, 1.0);\n}\n";

  // .parity-work/src/shaders/fullscreen.vert.glsl
  var fullscreen_vert_default = "#version 300 es\nout vec2 vUv;\nvoid main() {\n  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);\n  vUv = p;\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}\n";

  // .parity-work/src/shaders/hash.glsl
  var hash_default = "float hash(vec2 p) {\n  vec3 q = fract(vec3(p.xyx) * 0.1031);\n  q += dot(q, q.yzx + 33.33);\n  return fract((q.x + q.y) * q.z);\n}\n";

  // .parity-work/src/shaders/palette.glsl
  var palette_default = "layout(std140) uniform Palette {\n  vec4 uPalette[17];\n  vec4 SURFACE[13];\n};\n#define GOLD uPalette[0].rgb\n#define CHAMPAGNE uPalette[1].rgb\n#define IVORY uPalette[2].rgb\n#define PLATINUM uPalette[3].rgb\n#define SAPPHIRE uPalette[4].rgb\n#define AURORA uPalette[5].rgb\n#define ROSE uPalette[6].rgb\n#define BLUSH uPalette[7].rgb\n#define NEBULA uPalette[8].rgb\n#define BAUBLE uPalette[9].rgb\n#define BAUBLE_SOFT uPalette[10].rgb\n#define BULB_A uPalette[11].rgb\n#define BULB_B uPalette[12].rgb\n#define NIGHT_LOW uPalette[13].rgb\n#define NIGHT_HIGH uPalette[14].rgb\n#define GRADE_LOW uPalette[15].rgb\n#define GRADE_HIGH uPalette[16].rgb\n";

  // .parity-work/src/shaders/particles.frag.glsl
  var particles_frag_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nin vec3 vColor;\nin float vSharp;\nin float vScale;\nflat in int vKind;\nflat in int vVariant;\nout vec4 outColor;\n\n#include <constants>\n#include <palette>\n\n/** 清晰时是一颗边缘利落的实心亮点，外面几乎不带光晕；失焦后是无边框柔雾 */\nfloat spot(float d2) {\n  float core = 1.0 - smoothstep(0.17, 0.3, d2);\n  float halo = pow(max(1.0 - d2, 0.0), 3.0);\n  float sharpGlow = 0.95 * core + 0.05 * halo;\n  float softMist = pow(max(1.0 - d2, 0.0), 3.0) * 0.48;\n  return mix(softMist, sharpGlow, smoothstep(0.25, 0.85, vSharp));\n}\n\n/** 一道从中心向两端收尖的细光芒，reach 是长度，越往外越细越淡 */\nfloat ray(vec2 c, float angle, float reach) {\n  vec2 dir = vec2(cos(angle), sin(angle));\n  float t = max(1.0 - abs(dot(c, dir)) / reach, 0.0);\n  float across = abs(dot(c, vec2(-dir.y, dir.x))) / (0.2 + 0.8 * t);\n  return t * t * t * (exp(-across * 160.0) + 0.14 * exp(-across * 28.0));\n}\n\nvoid main() {\n  vec2 c = gl_PointCoord * 2.0 - 1.0;\n  float d2 = dot(c, c);\n\n  if (vKind == FLARE) {\n    // 冠顶的五角星：每个角折成一明一暗两个面，外面一圈柔光和纤细的星芒\n    float r = sqrt(d2);\n    float slice = mod(atan(c.x, -c.y) + PI / 5.0, TAU / 5.0) - PI / 5.0;\n    float edge = 0.150 * 0.42 * sin(PI / 5.0) / (0.42 * sin(PI / 5.0 - abs(slice)) + sin(abs(slice)));\n    float aa = fwidth(r);\n    float body = 1.0 - smoothstep(-aa, aa, r - edge);\n    float facet = slice > 0.0 ? 0.95 : 0.5;\n    vec3 gold = mix(GOLD, IVORY, 0.35 + 0.5 * smoothstep(0.12, 0.0, r)) * (facet + 0.5 * smoothstep(edge * 0.55, edge, r));\n    float light = 0.34 * exp(-r * 13.0) + 0.06 * exp(-r * 3.8);\n    light += 0.55 * ray(c, 0.5 * PI, 0.9) + 0.42 * ray(c, 0.0, 0.62);\n    light += 0.2 * (ray(c, 0.25 * PI, 0.36) + ray(c, 0.75 * PI, 0.36));\n    outColor = vec4(gold * body * length(vColor) * 0.62 + vColor * light, 1.0);\n    return;\n  }\n\n  if (vKind == SNOW) {\n    // 雪片是一小团没有硬核的绒，和树上颗粒分明的光点区分开\n    outColor = vec4(vColor * exp(-d2 * 4.5) * (1.0 - smoothstep(0.7, 1.0, d2)), 1.0);\n    return;\n  }\n\n  if (vKind == ORNAMENT) {\n    // 单色的圣诞球，顶上一个金色小帽；另有一种是鼓鼓的心。透明度交给多重采样的覆盖率，边缘平滑\n    vec2 p = vec2(c.x, -c.y);\n    vec2 b;\n    float alpha;\n    if (vVariant == 3) {\n      vec2 q = vec2(p.x, p.y + 0.1) * 1.3;\n      float a = dot(q, q) - 1.0;\n      float f = a * a * a - q.x * q.x * q.y * q.y * q.y;\n      if (f > 0.0) discard;\n      b = q * 0.72;\n      alpha = 1.0 - smoothstep(-0.06, 0.0, f);\n    } else {\n      b = (p - vec2(0.0, -0.08)) / 0.88;\n      float cap = max(abs(p.x) - 0.12, abs(p.y - 0.84) - 0.08);\n      if (dot(b, b) > 1.0 && cap > 0.0) discard;\n      if (dot(b, b) > 0.92 && cap < 0.0) {\n        outColor = vec4(GOLD * vColor * (0.3 + 0.9 * (1.0 - abs(p.x) / 0.12)), 1.0);\n        return;\n      }\n      alpha = 1.0 - smoothstep(0.88, 1.0, dot(b, b));\n    }\n    float r2 = min(dot(b, b), 1.0);\n    vec3 n = vec3(b, sqrt(1.0 - r2));\n    float key = max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);\n    float fresnel = pow(max(1.0 - n.z, 0.0), 3.0);\n    // 左上一块柔光、一颗锐利的亮点，右下映着树里的暖光，外缘接一抹蓝粉极光反光\n    vec2 soft = (b - vec2(-0.34, 0.36)) * vec2(1.0, 0.7);\n    vec2 point = b - vec2(-0.3, 0.42);\n    vec2 bounce = b - vec2(0.4, -0.5);\n    float sheen = exp(-dot(soft, soft) * 18.0);\n    float spark = exp(-dot(point, point) * 500.0);\n    float warm = exp(-dot(bounce, bounce) * 14.0);\n    vec3 skyRim = mix(AURORA, ROSE, 0.38);\n    vec3 color;\n    if (vVariant == 0) {\n      // 香槟金属：几乎没有漫反射，明暗全靠反射\n      color = GOLD * (0.1 + 0.3 * key + 1.4 * sheen + 1.1 * warm + 0.5 * fresnel) + skyRim * 0.28 * fresnel + IVORY * 2.2 * spark;\n    } else if (vVariant == 1) {\n      // 珍珠：柔和的漫反射，一层宽宽的光泽\n      color = IVORY * (0.14 + 0.55 * key + 0.45 * sheen + 1.1 * spark) + CHAMPAGNE * 0.3 * warm + mix(PLATINUM, skyRim, 0.4) * 0.28 * fresnel;\n    } else if (vVariant == 2) {\n      // 玫瑰玻璃：通透的深玫瑰色球身，边缘一圈腮红粉与极光交织的反光\n      color = BAUBLE * (0.16 + 0.42 * key + 0.5 * sheen) + BAUBLE_SOFT * (0.6 * fresnel + 0.7 * warm) + skyRim * 0.3 * fresnel + IVORY * (0.35 * sheen + 2.4 * spark);\n    } else {\n      // 心：腮红粉的珠光漆面\n      color = BAUBLE_SOFT * (0.22 + 0.6 * key + 0.7 * sheen + 0.5 * warm) + IVORY * (0.3 * fresnel + 2.0 * spark);\n    }\n    outColor = vec4(color * vColor, alpha);\n    return;\n  }\n\n  if (vScale > 1.0) {\n    // 放大过的闪光点：中心光核 + 十字主星芒 + 45° 细微斜芒\n    vec2 a = abs(c);\n    vec2 reach = pow(max(1.0 - a, 0.0), vec2(2.0));\n    float spikes = exp(-a.x * 42.0) * reach.y + exp(-a.y * 42.0) * reach.x;\n    vec2 diag = abs(vec2(c.x + c.y, c.x - c.y)) * 0.7071;\n    vec2 dReach = pow(max(1.0 - diag * 1.4, 0.0), vec2(2.0));\n    float crossDiag = exp(-diag.x * 46.0) * dReach.y + exp(-diag.y * 46.0) * dReach.x;\n    float q2 = d2 * vScale * vScale;\n    float body = q2 < 1.0 ? spot(q2) : 0.0;\n    outColor = vec4(vColor * (body + (0.52 * spikes + 0.24 * crossDiag) * smoothstep(0.5, 0.88, vSharp)), 1.0);\n    return;\n  }\n\n  if (d2 > 1.0) discard;\n  outColor = vec4(vColor * spot(d2), 1.0);\n}\n";

  // .parity-work/src/shaders/particles.vert.glsl
  var particles_vert_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nlayout(location = 0) in vec3 aTree;\nlayout(location = 1) in vec3 aGalaxy;\nlayout(location = 2) in vec4 aData;\n\nuniform mat4 uView;\nuniform mat4 uProj;\nuniform float uTime;\nuniform float uMorph;\nuniform float uBlast;\nuniform float uYaw;\nuniform float uPixelScale;\nuniform float uFocus;\nuniform float uAperture;\nuniform float uMaxBlur;\nuniform float uMaxPoint;\nuniform float uDim;\nuniform float uGlow;\nuniform float uIgnite;\nuniform vec2 uBursts;\nuniform vec4 uPointer;\nuniform float uPulse;\nuniform float uReflect;\n\nout vec3 vColor;\nout float vSharp;\nout float vScale;\nflat out int vKind;\nflat out int vVariant;\n\n#include <constants>\n#include <palette>\n#include <spin>\n\nfloat hash(float n) {\n  return fract(sin(n * 91.3458) * 47453.5453);\n}\n\n/** 炸开后的位置：一盘朝镜头倾斜的星河，跟着树一起转，各自再轻轻漂浮 */\nvec3 galaxy(vec3 g) {\n  vec3 drift = vec3(sin(uTime * 0.31 + g.y * 7.0), cos(uTime * 0.27 + g.y * 13.0), sin(uTime * 0.23 + g.y * 19.0));\n  vec3 disc = spinY(vec3(cos(g.y) * g.x, g.z - BLAST_Y, sin(g.y) * g.x), uYaw);\n  return vec3(disc.x, BLAST_Y + disc.y * 0.88 - disc.z * 0.47, disc.z * 0.88 + disc.y * 0.47) + drift * 0.16;\n}\n\nfloat heightOf(vec3 p) {\n  return clamp((p.y - BASE) / HEIGHT, 0.0, 1.0);\n}\n\n/** 光随点亮的波前从下往上亮起，波前经过时迸发一道暖金流光 */\nfloat lit(float h) {\n  float front = uIgnite * 1.25 - 0.08 - h;\n  return mix(0.08, 1.0, clamp(front / 0.08, 0.0, 1.0)) + 1.55 * exp(-front * front / 0.004);\n}\n\n/** 正弦的波峰收窄成一下一下的闪光；底数先钳到非负，负底数的 pow 在 D3D 上是 NaN */\nfloat flash(float x, float sharpness) {\n  return pow(max(0.5 + 0.5 * sin(x), 0.0), sharpness);\n}\n\nvec3 tint(int kind, float phase, float seed) {\n  float h = heightOf(aTree);\n  int variant = int(phase);\n  if (kind == FOLIAGE) {\n    float inner = 1.0 - clamp(length(aTree.xz) / max(RADIUS * (1.0 - h), 0.25), 0.0, 1.0);\n    // 外层在香槟与腮红粉之间，内芯沉成暖琥珀金，伴随一道螺旋光波向上流转\n    // 树脚偏玫瑰金，越往上越接近香槟与暖白，像被树顶的星照亮\n    vec3 outer = mix(mix(BLUSH, ROSE, 0.3), mix(CHAMPAGNE, IVORY, 0.35), clamp(h * 1.15 + (seed - 0.5) * 0.7, 0.0, 1.0));\n    vec3 c = mix(outer, GOLD * 0.9, inner) * (0.45 + 0.55 * seed) * (1.0 - 0.55 * inner) * 0.9;\n    // 每层裙摆的上半截藏在上一层底下，压暗一些，一层一层才分得出来\n    c *= 1.0 - 0.5 * smoothstep(0.5, 1.0, fract(h * TIERS)) * (1.0 - h);\n    c = c * 1.6 + mix(GOLD, BLUSH, 0.4) * 0.3 * (1.0 - smoothstep(0.0, 0.3, h)) * (0.4 + 0.6 * seed);\n    // 裙摆边缘一圈暖白光珠勾勒层次，两成粉色小灯缓缓呼吸，一成蓝粉极光微闪呼应天穹\n    if (variant == 1) c = IVORY * (0.6 + 0.5 * seed);\n    else if (variant == 3) c = mix(BULB_A, BULB_B, 0.3 * seed) * (0.75 + 0.55 * flash(uTime * 0.5 + phase * TAU, 3.0));\n    else if (variant == 2) c = mix(PLATINUM, mix(AURORA, ROSE, seed), 0.65) * (0.52 + 0.58 * flash(uTime * 0.75 + phase * TAU, 6.0));\n    float wave = 0.80 + 0.32 * sin(h * 14.0 - uTime * 1.5 + atan(aTree.z, aTree.x + 1e-5) * 2.0 + phase * TAU);\n    return c * wave * 1.7 * (0.3 + 0.7 * uIgnite);\n  }\n  if (kind == GARLAND) {\n    float s = fract(phase);\n    float apexCalm = 1.0 - 0.35 * h * h;\n    if (variant == 0) {\n      float chase = flash(s * TAU * 4.0 - uTime * 0.95, 11.0);\n      return (CHAMPAGNE * 0.58 + IVORY * 1.25 * chase) * lit(h) * apexCalm;\n    }\n    float chase = flash(s * TAU * 3.0 + uTime * 0.85, 11.0);\n    vec3 ribbonHue = mix(AURORA, ROSE, 0.5 + 0.5 * sin(s * TAU * 2.0 - uTime * 0.4));\n    return (ribbonHue * 0.65 + IVORY * 1.10 * chase) * lit(h) * apexCalm;\n  }\n  if (kind == PEARL) {\n    // 珍珠链：饱满暖白珠光，错落闪烁\n    return IVORY * (0.32 + 0.90 * flash(uTime * (0.25 + seed * 0.4) + phase * TAU, 26.0)) * lit(h) * (1.0 - 0.25 * h * h);\n  }\n  // 球饰本身不发光，这里给的是照到它身上的树光，颜色由片元按材质决定\n  if (kind == ORNAMENT) return IVORY * 0.85 * (0.25 + 0.75 * uIgnite);\n  if (kind == GLINT) {\n    // 钻石般的闪光，随时间和转动角度点亮纤细十字星芒\n    float twinkle = flash(uTime * (0.35 + seed * 0.65) + uYaw * 5.0 + phase * TAU, 12.0);\n    return mix(IVORY, mix(PLATINUM, ROSE, seed * 0.35), 0.45) * (0.16 + 2.15 * twinkle) * lit(h);\n  }\n  if (kind == STAR) return mix(CHAMPAGNE, IVORY, seed) * (0.38 + 0.95 * flash(uTime * (0.45 + seed * 0.9) + phase * TAU, 5.0)) * uGlow * (1.0 - 0.55 * smoothstep(0.1, 0.7, uMorph));\n  if (kind == GROUND) {\n    float r = length(aTree.xz);\n    float glint = flash(uTime * (0.35 + seed * 0.65) + phase * 40.0, 22.0);\n    float wave = 0.5 + 0.5 * sin(r * 2.4 - uTime * 1.2);\n    float burstAge = min(uBursts.x, uBursts.y);\n    float surge = exp(-pow(r - burstAge * 3.2, 2.0) * 0.8) * exp(-burstAge * 0.9);\n    // 内圈光环：暖光绕树巡行；外圈星轨：蓝粉极光反向扫过\n    if (variant == 1) {\n      float sweep = flash(atan(aTree.z, aTree.x + 1e-5) - uTime * 0.28, 4.0);\n      return CHAMPAGNE * (0.34 + 0.88 * sweep + 0.55 * glint + 0.75 * surge) * uIgnite;\n    }\n    if (variant >= 2) {\n      float ang = atan(aTree.z, aTree.x + 1e-5);\n      float sweep = flash(-ang - uTime * 0.2, 4.0);\n      return mix(AURORA, ROSE, 0.5 + 0.5 * sin(ang * 2.0 + uTime * 0.3)) * (0.28 + 0.78 * sweep + 0.48 * glint + 0.6 * surge) * uIgnite;\n    }\n    // 树脚下的光毯被树映成香槟色，往外渐融进蓝粉极光星尘\n    return mix(CHAMPAGNE, mix(AURORA, ROSE, 0.45), smoothstep(1.4, 5.8, r)) *\n      ((0.5 + 0.25 * wave) * exp(-r * 0.4) + 0.1 * exp(-r * 0.15) + 1.05 * glint + 0.8 * surge) *\n      (0.35 + 0.65 * uIgnite);\n  }\n  if (kind == SNOW) return vec3(0.9, 0.94, 1.0) * (0.5 + 0.4 * seed) * (1.0 - smoothstep(0.0, 0.35, uMorph));\n  if (kind == BOKEH) return vec3(0.0);\n  return mix(CHAMPAGNE, IVORY, 0.6) * 1.45 * uGlow * (1.0 - 0.6 * smoothstep(0.15, 0.75, uMorph));\n}\n\n/** 金粉从星星散开，略带螺旋卷曲，悬停空气中末段明灭着熄掉 */\nvec3 spark(float seed, out vec3 position) {\n  float t = aGalaxy.x < 0.5 ? uBursts.x : uBursts.y;\n  float morph = smoothstep(0.0, 1.0, clamp(uMorph / 0.6, 0.0, 1.0));\n  float curl = t * (0.8 + seed * 1.2);\n  vec3 vel = spinY(aTree, curl);\n  position = mix(TOP, vec3(0.0), morph) + vel * (1.0 - exp(-2.0 * t)) / 2.0 - vec3(0.0, 0.22 * t * t, 0.0);\n  float life = aGalaxy.y;\n  if (t > life) return vec3(0.0);\n  float fade = exp(-0.68 * t) * (1.0 - smoothstep(life * 0.5, life, t));\n  float flicker = t > life * 0.35 ? 0.35 + 0.65 * step(0.28, hash(seed * 7.0 + floor(t * 14.0))) : 1.0;\n  vec3 tintSpark = seed > 0.78 ? mix(AURORA, ROSE, fract(seed * 7.3)) : mix(GOLD, IVORY, aGalaxy.z);\n  return tintSpark * 2.6 * fade * flicker + IVORY * 1.6 * exp(-8.5 * t);\n}\n\n/** 光尘沿螺旋从树脚升到树顶，散成星河时仍在星云中轻轻流转 */\nvec3 dust(float phase, float seed, out vec3 position) {\n  float h = fract(phase + uTime * aTree.y);\n  float angle = aTree.x + h * TAU * 1.6;\n  float radius = mix(RADIUS * (1.0 - h) * 1.08 + aTree.z, 3.5 + aTree.z * 4.5, uMorph);\n  float y = mix(BASE + h * HEIGHT, (h - 0.5) * 4.5, uMorph);\n  position = spinY(vec3(cos(angle) * radius, y, sin(angle) * radius), uYaw);\n  float shimmer = 0.65 + 0.35 * sin(uTime * (0.7 + seed * 1.4) + phase * TAU);\n  vec3 hue = int(phase) >= 1 ? mix(AURORA, ROSE, seed) : mix(CHAMPAGNE, IVORY, seed);\n  return hue * 1.15 * sin(h * PI) * shimmer * uIgnite * mix(1.0, 0.42, smoothstep(0.0, 0.6, uMorph));\n}\n\nvoid main() {\n  int kind = int(aData.w + 0.5);\n  float phase = aData.x;\n  float seed = hash(fract(phase) * 13.7 + aData.z * 101.0 + aTree.x);\n  vec3 position;\n  vec3 color;\n  float morphed = 0.0;\n  vVariant = int(phase);\n\n  if (kind == SPARK) {\n    color = spark(seed, position);\n  } else if (kind == DUST) {\n    color = dust(phase, seed, position);\n  } else if (kind == SNOW) {\n    float y = mod(aTree.y - uTime * (0.45 + seed * 0.55) + 10.0, 20.0) - 10.0;\n    position = vec3(\n      aTree.x + sin(uTime * 0.5 + phase * TAU) * 0.5 + sin(uTime * 0.17 + seed * 9.0) * 0.4,\n      y,\n      aTree.z + cos(uTime * 0.14 + phase * TAU) * 0.5\n    );\n    color = tint(kind, phase, seed) * smoothstep(10.0, 6.8, abs(position.y));\n  } else if (kind == BOKEH) {\n    position = aTree + vec3(sin(uTime * 0.05 + phase * TAU) * 1.8, cos(uTime * 0.04 + phase * 9.0) * 1.0, 0.0);\n    color = tint(kind, phase, seed);\n  } else {\n    vec3 tree = spinY(aTree, uYaw);\n    vec3 far = galaxy(aGalaxy);\n    // 每个光点按自己的延迟出发，走同一条变速曲线（与 math.js 的 blastOut、gatherIn 一致）：\n    // 炸开时起手极快、冲过头再收回；聚拢时一开始就收得快，轻轻落定\n    float q = clamp((uMorph - aData.y * STAGGER) / (1.0 - STAGGER), 0.0, 1.0);\n    float s = 1.0 - q;\n    float travel = uBlast > 0.5\n      ? 1.0 - s * s * s * (1.0 - 3.2 * q)\n      : q * q * q * (2.6 - 1.6 * q);\n    float p = clamp(travel, 0.0, 1.0);\n    // 从树上径直飞向落点，不绕圈\n    position = mix(tree, far, travel);\n    color = tint(kind, phase, seed);\n    // 音乐响一下，灯串、珍珠链、星芒和粉色小灯跟着亮一下；树身只是微微起伏\n    bool lamp = kind == GARLAND || kind == PEARL || kind == GLINT || (kind == FOLIAGE && vVariant == 3);\n    color *= 1.0 + uPulse * (lamp ? 0.9 : 0.18);\n    // 朝着镜头的一面亮，背面与侧面沉下去，树才有体积；散成星河后不再区分\n    if (kind == FOLIAGE || kind == GARLAND || kind == PEARL || kind == GLINT) {\n      float facing = tree.z / max(length(tree.xz), 0.2);\n      color *= mix(1.0, mix(0.34, 1.12, smoothstep(-0.9, 0.75, facing)), 1.0 - p);\n    }\n    // 炸开后由内到外染成暖白、香槟金、腮红粉、极光蓝，像烟花一层层烧出去；球饰保持原色\n    if (kind != ORNAMENT) {\n      float out01 = length(vec2(aGalaxy.x, aGalaxy.z - BLAST_Y)) / BLAST_R;\n      vec3 hue = mix(mix(IVORY, CHAMPAGNE, smoothstep(0.0, 0.35, out01)), mix(BLUSH, AURORA, smoothstep(0.75, 1.3, out01)), smoothstep(0.3, 0.8, out01));\n      color = mix(color, hue * (0.7 + 1.4 * dot(color, vec3(0.3, 0.5, 0.2))), 0.7 * p);\n    }\n    // 光核里挤着很多颗，各自收一点，免得糊成一团白\n    if (kind != ORNAMENT) color *= mix(1.0, mix(0.22, 1.0, smoothstep(0.4, 4.2, aGalaxy.x)), p);\n    // 每颗光点各自明灭\n    color *= mix(1.0, 0.7 + 0.75 * flash(uTime * (0.6 + seed * 1.6) + seed * 40.0, 2.5), p);\n    // 离镜头近的亮、远的沉下去，前后才分得开\n    color *= mix(1.0, mix(0.16, 1.5, smoothstep(-REACH * 0.8, REACH * 0.8, position.z)), p);\n    morphed = p;\n  }\n  // 飞的途中光点挤在一起，叠起来会比两头都亮，收一点\n  float flight = uMorph * (1.0 - uMorph) * (uBlast > 0.5 ? 1.0 - uMorph : 1.0);\n  if (kind != ORNAMENT) color *= 1.0 - (uBlast > 0.5 ? 2.6 : 1.1) * flight;\n  // 尺寸归一化：大颗的压暗一些，免得在树锥内叠成白斑\n  if (kind == FOLIAGE || kind == GROUND) color *= min(1.0, 0.072 / max(aData.z, 0.03));\n  if (kind == DUST || kind == STAR) color *= min(1.0, sqrt(0.095 / max(aData.z, 0.04)));\n  color *= uDim;\n  // 第二遍画倒影：只有贴近地面的树身、灯串与光尘照进地面，越高越淡，像一层磨过的暗镜\n  if (uReflect > 0.5) {\n    float height = position.y - FLOOR;\n    bool mirrored = kind == FOLIAGE || kind == GARLAND || kind == PEARL || kind == GLINT || kind == DUST;\n    color *= mirrored && height < 5.0 ? 0.3 * exp(-height * 0.5) * (1.0 - morphed) * (1.0 - uMorph) : 0.0;\n    position.y = FLOOR - height;\n  }\n  vKind = kind;\n  vScale = 1.0;\n\n  // 不亮的点整个裁掉，不占填充\n  if (color == vec3(0.0)) {\n    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);\n    gl_PointSize = 0.0;\n    vColor = color;\n    vSharp = 1.0;\n    return;\n  }\n\n  vec4 view = uView * vec4(position, 1.0);\n  vec4 clip = uProj * view;\n  float depth = max(-view.z, 0.05);\n  // 炸开后镜头在烟花里面：擦着镜头飞过的光点淡出，不糊成一块圆斑\n  color *= mix(1.0, smoothstep(2.0, 7.0, depth), morphed);\n  // 拉近看时，挡在照片前面的光点让开；正常距离下不受影响\n  if (kind != ORNAMENT) color *= mix(mix(0.22, 1.0, smoothstep(6.0, 13.0, depth)), 1.0, morphed);\n  float swell = 1.0;\n\n  // 指针星尘力场：指针周围的发光光珠体积膨大并产生流光涡旋，亮度克制不刺眼\n  if (kind != ORNAMENT && kind != FLARE && uPointer.z > 0.01 && clip.w > 0.1) {\n    vec2 ndc = clip.xy / clip.w;\n    float aspect = uProj[1][1] / max(uProj[0][0], 1e-4);\n    vec2 dp = (ndc - uPointer.xy) * vec2(aspect, 1.0);\n    float wake = exp(-dot(dp, dp) / 0.055) * uPointer.z;\n    if (wake > 0.002) {\n      vec2 swirlDir = normalize(vec2(-dp.y, dp.x) + dp * 0.35 + 1e-5);\n      view.xy += swirlDir * wake * (0.12 + 0.24 * uPointer.w) * clamp(depth * 0.08, 0.25, 1.5);\n      clip = uProj * view;\n      color *= 1.0 + wake * (0.35 + 0.55 * uPointer.w);\n      color += mix(CHAMPAGNE, mix(AURORA, ROSE, 0.5), 0.55) * wake * 0.12 * (0.4 + uPointer.w);\n      swell = 1.0 + wake * (0.28 + 0.25 * uPointer.w);\n    }\n  }\n\n  gl_Position = clip;\n  // 炸开后光点大一圈，离得远也看得清\n  float px = aData.z * swell * (1.0 + 0.2 * morphed) * uPixelScale / depth;\n\n  // 球饰是实心的：不做景深，拿起照片时多暗一层\n  if (kind == ORNAMENT) {\n    gl_PointSize = min(aData.z * swell * uPixelScale / depth, uMaxPoint);\n    vSharp = 1.0;\n    vColor = color * uDim;\n    return;\n  }\n\n  // 树顶的星自己画形状；远处的灯始终是失焦的圆斑\n  if (kind == FLARE || kind == BOKEH) {\n    gl_PointSize = min(px, uMaxPoint);\n    vSharp = kind == FLARE ? 1.0 : 0.0;\n    vColor = max(color, 0.0);\n    return;\n  }\n\n  float sharp = max(px, 1.0);\n  float blur = min(uAperture * uPixelScale * abs(1.0 / uFocus - 1.0 / depth), uMaxBlur);\n  float size = sqrt(sharp * sharp + blur * blur);\n  float coverage = min(px, 1.0);\n  vSharp = sharp / size;\n  vColor = max(color, 0.0) * coverage * coverage * vSharp * vSharp;\n  // 对上焦的闪光点把精灵放大，留出画星芒的地方；失焦的不放大，免得白白填充\n  float sprite = kind == GLINT && vSharp > 0.5 ? min(size * SPIKES, uMaxPoint) : size;\n  vScale = sprite / size;\n  gl_PointSize = sprite;\n}\n";

  // .parity-work/src/shaders/scene-aurora.glsl
  var scene_aurora_default = "#ifdef GLOW\nconst int LAYERS = 44;\nconst float STEP = 0.8 / float(LAYERS);\n\n/** 极光：一张张竖立的薄幕，从下沿起逐层往上累积，所以下沿锐利、上方散成光束 */\nvec3 auroraLight(float x, float up) {\n  if (up <= 0.0) return vec3(0.0);\n  vec3 sum = vec3(0.0);\n  // 相邻像素错开一点起点，交错的排法铺大以后互相抵消，看不出颗粒\n  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * STEP * 0.5;\n  vec3 low = mix(AURORA, vec3(0.12, 1.0, 0.62), 0.5);\n  vec3 mid = mix(NEBULA, AURORA, 0.25);\n  vec3 high = mix(ROSE, BLUSH, 0.35);\n  float t = uTime * 0.12;\n  for (int i = 0; i < LAYERS; i++) {\n    float h = float(i) * STEP + jitter;\n    vec2 q = vec2(x * 1.6, 1.0) * (1.0 + h) / (up + 0.24);\n    float s = q.y * 1.5 + 1.0 * sin(q.x * 0.6 + t) + 0.42 * sin(q.x * 1.6 - t * 1.3 + q.y * 0.5) + 0.12 * sin(q.x * 4.7 + t * 2.1);\n    float sheet = sin(s);\n    sheet = exp(-sheet * sheet * 34.0);\n    // 不在光幕上的多半是空的\n    if (sheet < 0.001) continue;\n    float patches = 0.3 + 0.7 * smoothstep(-0.8, 0.6, sin(q.x * 0.5 - t * 0.7 + 1.4 * sin(q.y * 0.5 + 1.0)));\n    float rays = 0.5 + 0.5 * sin(q.x * 11.0 + 2.6 * sin(q.x * 3.7 + t * 3.0));\n    vec3 hue = mix(mix(low, mid, smoothstep(0.04, 0.24, h)), high, smoothstep(0.22, 0.6, h));\n    sum += hue * sheet * patches * mix(0.4, 1.0, rays) * exp(-h * 3.3);\n  }\n  // 光幕之间弥漫的一层柔光\n  float veil_ = fbm(vec2(x * 1.6 + t * 0.4, up * 2.2 - t * 0.3));\n  vec3 mist = mix(mid, high, smoothstep(0.1, 0.6, up)) * 0.1 * veil_ * veil_ * mix(smoothstep(0.0, 0.25, up), 1.0, gLand);\n  return sum * 8.68 / float(LAYERS) * smoothstep(0.02, 0.14, up) + mist;\n}\n\n#else\n/** 极光已经先画在一张小图里，x、up 是远景里的位置；湖面倒影也从这里取 */\nuniform sampler2D uGlow;\nvec3 auroraLight(float x, float up) {\n  return texture(uGlow, vec2((x - uYaw * 0.045) * uScale / uAspect + 0.5, gGround + up * uScale)).rgb;\n}\n\nvec3 auroraScene(vec3 c, float x, float up, vec2 at, float reach) {\n  // 冰湖：把天和山倒过来看，冰面有细纹、裂隙和薄雪\n  bool lake = up < 0.0;\n  if (lake && gLand <= 0.0) return c;\n  float ripple = lake ? vnoise(at * vec2(0.5, 1.4) + uTime * 0.05) - 0.5 : 0.0;\n  float sx = x + ripple * 0.02;\n  float sy = lake ? -up * 1.1 + abs(ripple) * 0.02 : up;\n  vec3 glow = mix(AURORA, mix(vec3(0.12, 1.0, 0.62), ROSE, 0.4), 0.45);\n  vec3 col = (lake ? NIGHT_LOW : c) + auroraLight(sx, sy) + glow * 0.05 * exp(-sy * 5.0) * gLand;\n  vec3 haze = mix(mix(glow, SAPPHIRE, 0.35), ROSE, 0.2) * 0.085 + NIGHT_LOW;\n  vec3 snow = mix(PLATINUM, glow, 0.35);\n  col = mountain(col, sy, sx * 1.5 + 40.0, 0.0, 0.25, haze * 0.7, snow * 0.17, haze);\n  col = mountain(col, sy, sx * 2.2 + 11.3, 0.0, 0.15, haze * 0.3, snow * 0.34, haze * 0.8);\n  if (!lake) return col;\n  float near = smoothstep(55.0, 15.0, reach);\n  vec2 warp = at * 0.35 + vec2(vnoise(at * 0.8), vnoise(at * 0.8 + 9.0)) * 1.2;\n  float crack = pow(1.0 - abs(2.0 * vnoise(warp) - 1.0), 60.0) + 0.5 * pow(1.0 - abs(2.0 * vnoise(warp * 2.3 + 4.0) - 1.0), 50.0);\n  float frost = smoothstep(0.48, 0.74, fbm(at * vec2(0.16, 0.3) + 2.0));\n  vec3 ice = col * mix(0.8, 0.55, near) + mix(PLATINUM, glow, 0.4) * 0.05 * crack * near;\n  ice += mix(CHAMPAGNE, BLUSH, 0.35) * 0.06 * exp(-dot(at, at) / 30.0) * uIgnite * (1.0 + 2.0 * crack);\n  col = mix((ice + lamplight(at) * 0.6) * (1.0 - 0.6 * contact(at)), snowfield(at, reach, mix(PLATINUM, AURORA, 0.45) * 0.035), frost * 0.7);\n  return mix(c, col, gLand);\n}\n#endif\n";

  // .parity-work/src/shaders/scene-fireworks.glsl
  var scene_fireworks_default = "#include <shells>\n/** 已经炸开的有几朵，排在最前面 */\nuniform int uBurstShells;\n\n/** 开头这几秒写年份，写着的时候不放别的，免得盖住字 */\nconst float SHOW = 7.0;\n\n/** 年份：细密的光点拼成手写体数字。以树为中心，左右两半紧挨着树身。p 是屏幕位置 */\nvec3 yearLights(vec2 p, float px) {\n  float clock = mod(uTime, CYCLE) - 1.2;\n  if (clock < 0.0 || clock > SHOW) return vec3(0.0);\n  bool wide = uAspect > 0.95;\n  p.x -= (uStar.x - 0.5) * uAspect;\n  float side = p.x < 0.0 ? -1.0 : 1.0;\n  // 贴图左半是前两位、右半是后两位，每半幅 1.6 比 1，数字居中约占六成宽\n  float tall = wide ? 0.21 : 0.27 * uAspect;\n  // 竖屏的标题在树的上方，数字放低一些\n  float level = wide ? 0.8 : clamp(uStar.y - 0.08, 0.55, 0.65);\n  // 树尖往下多远，树身就有多宽\n  float tree = 0.36 * max(uStar.y - level + 0.25 * tall, 0.0);\n  vec2 centre = vec2(side * min(tree + 0.61 * tall, 0.5 * uAspect - 0.5 * tall), level);\n  float open = 1.0 - exp(-clock * 2.6);\n  float drop = max(clock - 5.0, 0.0);\n  vec2 q = p - centre;\n  vec3 glow = mix(ROSE, NEBULA, 0.4) * 0.07 * exp(-dot(q, q) / (tall * tall * 0.3)) * open * exp(-drop * 1.4);\n  glow += IVORY * 0.4 * exp(-clock * 6.0) * exp(-dot(q, q) / 0.005);\n  q.y += 0.012 * drop * drop;\n  q /= 0.3 + 0.7 * open;\n  float unit = max(tall / 34.0, 3.4 * px);\n  vec2 grid = q / unit;\n  grid.x += 0.5 * mod(floor(grid.y), 2.0);\n  vec2 cell = floor(grid);\n  vec2 at = (cell + 0.5 - vec2(0.5 * mod(cell.y, 2.0), 0.0)) * unit / vec2(tall * 1.6, tall) + 0.5;\n  if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return glow;\n  float ink = textureLod(uYear, vec2((at.x + step(0.0, side)) * 0.5, 1.0 - at.y), 0.0).r;\n  float own = hash(cell + side * 40.0);\n  vec2 d = (fract(grid) - 0.5) * unit;\n  float w = max(unit * 0.24, 0.9 * px);\n  float dot_ = exp(-dot(d, d) / (w * w));\n  float twinkle = 0.78 + 0.22 * sin(uTime * (2.0 + own * 2.5) + own * 40.0);\n  vec3 hue = mix(mix(GOLD, CHAMPAGNE, 0.6), mix(ROSE, BLUSH, 0.55), smoothstep(0.75, 0.15, at.y + 0.2 * own));\n  return glow + hue * (0.24 + 2.1 * dot_) * smoothstep(0.35, 0.6, ink) * twinkle * open * exp(-drop * (0.8 + own * 1.4));\n}\n\n/** 绽开那一下照亮楼群、江面和雪地；之后随着花一起暗下去 */\nvec3 flashes(float x) {\n  vec3 sum = vec3(0.0);\n  for (int i = 0; i < uBurstShells; i++) {\n    Shell s = SHELL[i];\n    float d = (x - s.at.x) / 0.5;\n    sum += mix(s.hue, NEBULA, 0.35) * s.blaze * exp(-d * d) * s.size * 2.4;\n  }\n  return sum;\n}\n\n/** 花心的一团光和散在空中的薄烟 */\nvec3 halos(vec2 p) {\n  vec3 sum = vec3(0.0);\n  for (int i = 0; i < uBurstShells; i++) {\n    Shell s = SHELL[i];\n    vec2 d = (p - s.at + vec2(0.0, 0.02 * s.age)) / s.size;\n    float r = dot(d, d);\n    sum += s.hue * (0.55 * exp(-r * 9.0 - s.age * 7.0) + 0.05 * exp(-r * 1.3) * s.blaze);\n    sum += mix(s.hue, NEBULA, 0.6) * 0.012 * exp(-r * 0.9) * smoothstep(0.2, 1.2, s.age) * exp(-s.age * 0.55);\n  }\n  return sum;\n}\n\n/** 水里没有第二朵烟花，只有一道被波纹揉碎的光：跟着天上的那朵一起亮、一起灭 */\nvec3 gleams(float x, float depth, float wave, float glint) {\n  vec3 sum = vec3(0.0);\n  for (int i = 0; i < uBurstShells; i++) {\n    Shell s = SHELL[i];\n    float d = (x - s.at.x + wave * 0.05 * (0.4 + depth * 6.0)) / (s.size * 0.42 + depth * 0.25);\n    sum += s.hue * s.blaze * exp(-d * d) * s.size;\n  }\n  return sum * (0.12 + 1.5 * glint) * exp(-depth * 5.0);\n}\n\n/** 一格一条界线，左右错开，楼才有宽有窄 */\nfloat lot(float cell, float seed) {\n  return cell + 0.5 + 0.55 * (hash(vec2(cell, seed + 9.0)) - 0.5);\n}\n\n/** 一排楼。size 是平均的楼宽，tall 是最高的楼，fade 是融进雾里多少 */\nvec3 towers(vec3 c, float x, float up, float px, float size, float tall, float seed, float fade, vec3 haze, vec3 flash) {\n  if (up > tall * 1.35) return c;\n  float slot = x / size;\n  float cell = floor(slot);\n  if (slot < lot(cell, seed)) cell -= 1.0;\n  float left = lot(cell, seed);\n  float w = (lot(cell + 1.0, seed) - left) * size;\n  float u = (slot - left) * size / w - 0.5;\n  float rank = hash(vec2(cell, seed));\n  float style = hash(vec2(cell, seed + 3.0));\n  float tone = hash(vec2(cell, seed + 5.0));\n  float height = tall * (0.3 + 0.7 * rank * rank) * (0.5 + 0.6 * noise1(cell * 0.27 + seed));\n  float half_ = 0.47;\n  float ax = abs(u);\n\n  // 屋顶的样子：层层收进的老派高楼、斜切的玻璃楼、方正带机房的写字楼、收尖的塔楼\n  float roof = height;\n  if (style < 0.34) {\n    roof = ax < 0.15 ? height * 1.06 : ax < 0.28 ? height * 0.94 : ax < 0.39 ? height * 0.8 : height * 0.62;\n  } else if (style < 0.55) {\n    roof = height * (1.0 - 0.16 * (style < 0.45 ? u + 0.5 : 0.5 - u));\n  } else if (style < 0.82) {\n    roof += 0.0045 * step(abs(u - 0.14), 0.13) + 0.0025 * step(abs(u + 0.2), 0.08);\n  } else {\n    roof = height * (1.0 - 1.5 * max(ax - 0.12, 0.0) * step(0.0, ax));\n    half_ = 0.4;\n  }\n  float mast = height * 1.06 + 0.02 + 0.014 * tone;\n  bool spire = rank > 0.62 && (style < 0.34 || style > 0.82);\n  float edge = 0.75 * px / w;\n  float body = (1.0 - smoothstep(half_ - edge, half_ + edge, ax)) * (1.0 - smoothstep(-0.7 * px, 0.7 * px, up - roof));\n  float needle = spire ? (1.0 - smoothstep(0.4 * px, 1.3 * px, ax * w)) * step(up, mast) * step(height * 0.9, up) : 0.0;\n\n  // 墙面分成受光和背光两面，底下映着街灯，楼顶沉进夜色；竖向的窗间柱压出一道道细纹\n  float turn = 0.34 * (tone - 0.5);\n  float facing = mix(0.5, 1.0, smoothstep(edge, -edge, (u - turn) * (rank > 0.5 ? 1.0 : -1.0)));\n  float rise = clamp(up / height, 0.0, 1.0);\n  vec3 stone = mix(mix(SAPPHIRE, NEBULA, tone) * 0.03, mix(ROSE, NEBULA, 0.5) * 0.034, step(0.6, tone));\n  vec3 wall = stone * facing * (0.55 + 0.35 * rise) + mix(GOLD, BLUSH, 0.4) * 0.05 * exp(-up * 34.0);\n  vec2 bay = vec2(u * w / 0.0044, up / 0.0058);\n  float crisp = clamp(1.6 - px / 0.0024, 0.0, 1.0);\n  wall *= 1.0 - 0.22 * crisp * smoothstep(0.3, 0.46, abs(fract(bay.x) - 0.5));\n  wall += flash * facing * (0.05 + 0.09 * rise);\n\n  // 窗灯：一层里常常连着几间一起亮，深夜多半是暗的；偶尔有整层加班的\n  vec2 room = floor(bay);\n  vec2 pane = abs(fract(bay) - 0.5);\n  float busy = hash(vec2(room.y + seed * 3.0, cell));\n  float run = hash(vec2(floor(room.x / 3.0) + cell * 5.0, room.y + seed));\n  float each = hash(room + cell * 13.0 + seed);\n  float on = step(0.955, busy) + step(0.7, run) * step(0.35, each) + step(0.9, each);\n  float glass = smoothstep(0.42, 0.3, pane.x) * smoothstep(0.4, 0.26, pane.y);\n  vec3 lamp = each > 0.93 ? mix(AURORA, PLATINUM, 0.4) : mix(mix(GOLD, CHAMPAGNE, 0.5), BLUSH, 0.4 * run);\n  float inside = step(ax, half_ - 0.06) * step(up, roof - 0.005) * step(0.006, up);\n  vec3 lights = lamp * min(on, 1.0) * mix(0.3, glass, crisp) * inside * (0.05 + 0.2 * each * each) * mix(0.7, 1.0, facing);\n  // 楼冠的轮廓灯，缓缓地换着亮\n  float crown = step(0.66, tone) * exp(-abs(up - roof + 0.0015) / 0.0011) * step(ax, half_) * step(0.55, abs(style - 0.445) / 0.105 * 0.55 + step(0.55, style) + step(style, 0.34));\n  lights += mix(ROSE, AURORA, 0.5 + 0.5 * sin(cell * 2.0 + uTime * 0.35)) * crown * 0.2;\n\n  vec3 col = mix(wall + lights, haze, fade * (1.0 - 0.45 * rise));\n  c = mix(c, col, max(body, needle * 0.8) * gLand);\n  // 塔尖的航空灯，一明一灭\n  vec2 tip = vec2(u * w, up - mast);\n  if (spire) c += vec3(1.0, 0.16, 0.14) * exp(-dot(tip, tip) / (4.0 * px * px)) * (0.15 + 0.85 * pow(0.5 + 0.5 * sin(uTime * 1.9 + cell * 2.4), 6.0)) * (1.0 - fade) * gLand;\n  return c;\n}\n\n/** 江边的摩天轮：细细的轮辐和一圈慢慢转的彩灯 */\nvec3 wheel(vec3 c, vec2 p, float px) {\n  const float R = 0.062;\n  p -= vec2(0.0, R + 0.012);\n  float r = length(p);\n  if (r > R * 1.7) return c;\n  float a = atan(p.y, p.x) + uTime * 0.05;\n  float w = max(0.0007, 0.7 * px);\n  float spoke = abs(fract(a / 6.2831853 * 20.0) - 0.5) * 6.2831853 / 20.0 * r;\n  spoke = (0.5 * 6.2831853 / 20.0 * r) - spoke;\n  float frame = exp(-pow((r - R) / w, 2.0)) + 0.7 * exp(-pow((r - R * 0.9) / w, 2.0)) + 0.35 * exp(-pow(spoke / w, 2.0)) * step(r, R);\n  float legs = exp(-pow((abs(p.x) + p.y * 0.42) / (w * 1.4), 2.0)) * step(p.y, 0.0) * step(-R - 0.012, p.y);\n  vec3 hue = mix(ROSE, mix(AURORA, NEBULA, 0.4), 0.5 + 0.5 * sin(a * 2.0 - uTime * 0.6));\n  c += (hue * frame * 0.16 + mix(PLATINUM, ROSE, 0.5) * 0.05 * legs) * gLand;\n  // 轿厢\n  float slot = (floor(a / 6.2831853 * 20.0) + 0.5) / 20.0 * 6.2831853 - uTime * 0.05;\n  vec2 cab = p - vec2(cos(slot), sin(slot)) * R * 1.05;\n  c += mix(CHAMPAGNE, hue, 0.4) * exp(-dot(cab, cab) / (w * w * 5.0)) * 0.5 * gLand;\n  return c + hue * 0.012 * exp(-r * r / (R * R * 0.8)) * gLand;\n}\n\n/** 对岸的城：远处的高楼融在雾里，近处的矮楼压在前面，江边一排路灯 */\nvec3 city(vec3 c, float x, float up, float px, vec3 flash) {\n  vec3 haze = mix(mix(SAPPHIRE, NEBULA, 0.6), ROSE, 0.25) * 0.05 + GOLD * 0.004;\n  c += haze * 0.8 * exp(-up * 8.0) * gLand;\n  c = towers(c, x + 0.013, up, px, 0.034, 0.2, 21.0, 0.6, haze, flash * 0.6);\n  c += haze * 0.35 * exp(-up * 16.0) * gLand;\n  c = towers(c, x, up, px, 0.043, 0.155, 47.0, 0.24, haze, flash);\n  c = wheel(c, vec2(x - 0.47, up), px);\n  c += haze * 0.4 * exp(-up * 26.0) * gLand;\n  c = towers(c, x + 0.02, up, px, 0.052, 0.075, 83.0, 0.08, haze, flash);\n  float post = (fract(x / 0.021) - 0.5) * 0.021;\n  vec2 lamp = vec2(post, up - 0.0055);\n  c += mix(GOLD, CHAMPAGNE, 0.5) * (0.5 * exp(-dot(lamp, lamp) / (2.6 * px * px)) + 0.05 * exp(-up * 70.0)) * gLand;\n  return c;\n}\n\nvec3 fireworkScene(vec3 c, vec2 p, float x, float up, vec2 at, float reach) {\n  bool river = up < 0.0;\n  float px = gPixel;\n  // 烟花贴着屏幕，不随树转\n  float still = x - uYaw * 0.045;\n  vec3 flash = flashes(still);\n  if (!river) {\n    c += (halos(vec2(still, up)) + yearLights(p, gPixel * uScale) + flash * 0.022 * exp(-up * 2.2)) * gLand;\n    return city(c, x, up, px, flash);\n  }\n  // 江面：楼影只在对岸脚下，灯火被波纹拉成一条条；近处是结了薄冰的雪岸\n  float depth = -up;\n  float far = smoothstep(14.0, 40.0, reach);\n  float slow = vnoise(at * vec2(0.5, 1.7) + vec2(uTime * 0.12, uTime * 0.5));\n  float fast = vnoise(at * vec2(1.3, 5.5) - vec2(uTime * 0.2, uTime * 0.9));\n  float wave = slow + 0.6 * fast - 0.8;\n  float quay = smoothstep(105.0, 78.0, dot(at, at) + 9.0 * wave);\n  vec3 col = vec3(0.0);\n  if (quay < 1.0) {\n    float glint = smoothstep(0.52, 0.82, 0.5 * slow + 0.5 * fast);\n    float seen = max(depth * mix(1.0, 0.8, far) + wave * 0.016, 0.0);\n    vec3 water = mix(NIGHT_LOW * 1.5, city(NIGHT_LOW, x + wave * 0.005, seen, px * 2.2, flash) * (0.35 + 0.5 * glint + 0.2 * slow), exp(-depth * 6.5));\n    col += (water + gleams(still, depth, wave, glint) + flash * 0.012) * (1.0 - quay);\n  }\n  if (quay > 0.0) col += snowfield(at, reach, mix(PLATINUM, NEBULA, 0.5) * 0.032 + flash * 0.035) * quay;\n  return mix(c, col, gLand);\n}\n";

  // .parity-work/src/shaders/scene-snowfall.glsl
  var scene_snowfall_default = "/** 漫天的雪：近处大而慢地晃，远处细而密 */\nfloat flurry(vec2 p) {\n  float sum = 0.0;\n  for (int i = 0; i < 6; i++) {\n    float fi = float(i);\n    float grid = 74.0 - 11.5 * fi;\n    vec2 q = p * grid + vec2(uTime * (0.2 + 0.1 * fi) + fi * 7.3, uTime * (1.3 + 0.1 * fi));\n    q.x += 0.6 * sin(q.y * 0.35 + uTime * 0.3 + fi * 1.7);\n    vec2 cell = floor(q);\n    float own = hash(cell + fi * 19.0);\n    if (own < 0.55) continue;\n    vec2 flake = cell + 0.5 + 0.5 * (vec2(own, hash(cell + 3.7 + fi)) - 0.5);\n    float size = 0.045 + 0.06 * hash(cell + 8.1) + 0.012 * fi;\n    float d = length(q - flake) / size;\n    sum += exp(-d * d * 1.3) * (0.25 + 0.6 * own) * (0.95 - 0.11 * fi);\n  }\n  return sum;\n}\n\n/** 第 i 重雪坡的高度：远处的高而缓，近处的低 */\nfloat snowhill(float slide, float i) {\n  return 0.075 - 0.03 * i + (0.07 - 0.018 * i) * (noise1(slide * (1.3 + 0.35 * i)) - 0.4) + 0.012 * noise1(slide * 4.7 + 2.0);\n}\n\n/** 雪景：月光透过薄云，一重重披雪的松林隐在雾里，雪坡一直铺到树下 */\nvec3 snowfallScene(vec3 c, vec2 p, float x, float up, vec2 at, float reach) {\n  vec2 centre = uAspect > 0.95 ? vec2(0.29 * uAspect, 0.8) : vec2(0.33 * uAspect, 0.62);\n  float radius = min(0.046, 0.1 * uAspect);\n  vec3 silver = mix(PLATINUM, BLUSH, 0.1);\n  vec3 night = mix(SAPPHIRE, NEBULA, 0.25);\n  vec3 moonlit = mix(silver, night, 0.36);\n  // 天与地在远处融进同一片雾里\n  vec3 haze = night * 0.09 + silver * 0.06 + BLUSH * 0.016;\n  vec3 snowing = silver * flurry(p) * 0.4 * gLand;\n  // 月亮在右后方，朝它的一侧更亮\n  float side = p.x - centre.x;\n  float glow = exp(-side * side * 2.6);\n\n  if (up < 0.0) {\n    // 雪面近处有起伏，往远处渐渐抹平，接上雪坡和雾\n    float far = smoothstep(20.0, 46.0, length(at - uEye.xz));\n    vec3 light = mix(moonlit * 0.3, haze * 1.45, far) * (0.82 + 0.4 * glow);\n    vec3 field = mix(snowfield(at, reach, light), light, 0.55 + 0.35 * far);\n    return mix(c, field + snowing, gLand);\n  }\n\n  float r = length(p - centre) / radius;\n  vec2 drift = vec2(p.x * 1.1 + uTime * 0.01, p.y * 2.8);\n  float cloud = fbm(drift + 0.9 * fbm(drift * 1.5));\n  float thick = smoothstep(0.4, 0.72, cloud);\n  vec3 sky = mix(haze * 1.1, night * 0.022, pow(smoothstep(0.0, 0.6, up), 0.6));\n  sky += c * (1.0 - thick) * smoothstep(0.1, 0.45, up) * 0.7;\n  // 云只在月亮附近被照亮，边上镶一道银\n  sky += mix(silver, BLUSH, 0.3) * thick * (0.012 + 0.11 * exp(-r * 0.3));\n  vec2 q = (p - centre) / radius;\n  float disc = 1.0 - smoothstep(1.0 - 3.0 * fwidth(r), 1.0, r);\n  float maria = disc > 0.0 ? smoothstep(0.38, 0.66, fbm(q * 1.4 + 12.6 + 0.3 * fbm(q * 2.4))) : 0.0;\n  sky += mix(IVORY, silver, 0.35) * (1.0 - 0.6 * thick) * (disc * (1.0 - 0.45 * maria) * 0.6 + 0.16 * exp(-max(r - 1.0, 0.0) * 1.1) + 0.05 * exp(-r * 0.24));\n  c = mix(c, sky, gLand);\n\n  // 三重松林与雪坡，越远越淡，林脚都没进雾里\n  for (int i = 0; i < 3; i++) {\n    float fi = float(i);\n    float near = 0.18 + 0.36 * fi;\n    float slide = x + fi * 3.1;\n    float hill = snowhill(slide, fi);\n    float unit = 0.022 + 0.02 * fi + 0.006 * fi * fi;\n    // 林子一丛一丛的：边上的树矮，空处没有树\n    float clump = smoothstep(0.24 + 0.07 * fi, 0.62, noise1(slide * (3.4 - 0.3 * fi) + 4.0));\n    float height = (up - hill) / (0.5 + 0.5 * clump) + unit * (0.12 + 3.2 * step(clump, 0.04));\n    vec2 wood = pines(slide, height, unit, 31.0 + fi * 9.0);\n    vec3 bough = mix(haze, night * 0.022, near * 0.95);\n    bough = mix(bough, moonlit * (0.1 + 0.24 * near) * (0.8 + 0.6 * glow), wood.y * 0.8);\n    bough = mix(bough, haze, 0.55 * exp(-max(up - hill, 0.0) / (unit * 0.8)));\n    c = mix(c, bough, wood.x * gLand);\n\n    float cover = below(up, hill);\n    if (cover <= 0.0) continue;\n    float rate = 1.3 + 0.35 * fi;\n    float tilt = noise1((slide + 0.03) * rate) - noise1((slide - 0.03) * rate);\n    float depth = max(hill - up, 0.0);\n    vec3 slope = mix(haze * 1.25, moonlit * 0.24, near) * (0.82 + 0.4 * glow) * (1.0 + 2.6 * tilt + 0.35 * (fbm(vec2(slide * 5.0, up * 26.0)) - 0.5));\n    slope = mix(slope, haze * 1.45 * (0.82 + 0.4 * glow), smoothstep(0.0, 0.06, depth) * 0.7);\n    c = mix(c, slope, cover);\n  }\n  return c + snowing;\n}\n";

  // .parity-work/src/shaders/scene-village.glsl
  var scene_village_default = "/** 一排小屋。height 为离地高度，size 是一格的宽度，haze 是远处的空气色 */\nvec3 houses(vec3 c, float x, float height, float size, float seed, vec3 haze, float dim) {\n  float cell = floor(x / size);\n  float pick = hash(vec2(cell, seed));\n  vec2 q = vec2(fract(x / size) - 0.5 - 0.12 * (hash(vec2(cell, seed + 2.0)) - 0.5), height / size);\n  // 空地，或者高过炊烟\n  if (pick < 0.2 || q.y > 5.0) return c;\n  float church = step(0.88, pick);\n  float wide = mix(0.2 + 0.12 * hash(vec2(cell, seed + 3.0)), 0.13, church);\n  float wall = mix(0.24 + 0.16 * pick, 0.62, church);\n  float pitch = mix(1.05, 3.4, church);\n  float ax = abs(q.x);\n  float px = 0.0016 / size;\n  float inWall = smoothstep(px, -px, ax - wide) * step(q.y, wall + 0.05);\n  float roof = wall + (wide + 0.05 - ax) * pitch;\n  float eave = step(ax, wide + 0.05) * step(wall - 0.02 + 0.03 * ax, q.y);\n  float inRoof = eave * smoothstep(px, -px, q.y - roof);\n  float stack = step(abs(q.x - wide * 0.5), 0.032) * step(q.y, wall + wide * 0.95) * step(wall, q.y) * (1.0 - church);\n  vec3 timber = mix(GOLD, NEBULA, 0.4) * (0.010 + 0.006 * step(0.5, fract(q.y * 26.0)));\n  c = mix(c, mix(timber, haze, dim), max(inWall, stack) * gLand);\n  // 屋顶一层厚雪，沿坡面有明暗，檐口挂一圈小灯\n  float thick = smoothstep(0.0, 0.09, roof - q.y);\n  vec3 cap = mix(PLATINUM, SAPPHIRE, 0.4) * mix(0.2, 0.09, thick) * (q.x < 0.0 ? 1.15 : 0.7);\n  c = mix(c, mix(cap, haze, dim), inRoof * gLand);\n  float bulb = exp(-pow((q.y - wall + 0.025) / 0.014, 2.0)) * smoothstep(0.32, 0.1, abs(fract(q.x * 21.0) - 0.5)) * step(ax, wide + 0.04);\n  vec3 tint = hash(vec2(floor(q.x * 21.0), cell)) > 0.5 ? BULB_A : BULB_B;\n  float flicker = 0.85 + 0.15 * sin(uTime * (0.7 + pick) + pick * 40.0);\n  float glow = (1.0 - dim) * gLand;\n  c += tint * bulb * 0.75 * glow * (0.7 + 0.3 * sin(uTime * 2.0 + q.x * 60.0));\n  // 窗：带十字窗棂；中间一扇门\n  vec2 pane = abs(vec2(ax - wide * 0.56, q.y - wall * 0.52)) / vec2(0.05, 0.07);\n  float glass = step(max(pane.x, pane.y), 1.0) * smoothstep(0.08, 0.16, min(pane.x, pane.y));\n  c += mix(GOLD, CHAMPAGNE, 0.45) * glass * (0.62 + 0.3 * pane.y) * flicker * glow;\n  c += GOLD * 0.06 * exp(-dot(pane, pane) * 0.07) * flicker * glow;\n  float door = step(abs(q.x), 0.034) * step(q.y, wall * 0.62);\n  c = mix(c, ROSE * 0.05 + haze * dim, door * inWall * gLand);\n  // 炊烟\n  float rising = q.y - wall - wide * 0.95;\n  float drift = q.x - wide * 0.5 - 0.16 * rising - 0.05 * sin(rising * 5.0 - uTime * 0.6);\n  float puff = 0.6 + 0.4 * vnoise(vec2(drift * 9.0, rising * 5.0 - uTime * 0.5));\n  c += PLATINUM * 0.022 * puff * step(0.0, rising) * exp(-rising * 1.7) * exp(-pow(drift / (0.025 + 0.09 * max(rising, 0.0)), 2.0)) * glow * (1.0 - church);\n  return c;\n}\n\nvec3 villageScene(vec3 c, float x, float up, vec2 at, float reach) {\n  vec3 haze = mix(SAPPHIRE, NEBULA, 0.55) * 0.062 + GOLD * 0.008;\n  vec3 snow = mix(PLATINUM, SAPPHIRE, 0.4);\n  if (up < 0.0) {\n    vec3 field = snowfield(at, reach, snow * 0.05);\n    // 窗光洒在屋前的雪上\n    field += GOLD * 0.09 * exp(up * 30.0) * (0.6 + 0.4 * noise1(x * 14.0));\n    return mix(c, field, gLand);\n  }\n  c += haze * 1.1 * exp(-up * 7.0) * gLand;\n  c = mountain(c, up, x * 1.3 + 71.0, 0.0, 0.26, haze * 0.5, snow * 0.07, haze);\n  // 三层由远及近：山坡上的人家、松林、村口的小屋\n  float slope = 0.055 + 0.03 * sin(x * 3.1 + 1.0) + 0.012 * sin(x * 9.0);\n  vec2 wood = pines(x + 2.0, up - slope, 0.026, 3.0);\n  c = mix(c, haze * 0.55 + snow * 0.05 * wood.y, wood.x * step(slope, up) * gLand);\n  c = houses(c, x + 0.02, up - slope, 0.062, 5.0, haze, 0.42);\n  float hillside = below(up, slope);\n  if (hillside > 0.0) c = mix(c, mix(snow * 0.07, haze, 0.35) * (0.8 + 0.4 * fbm(vec2(x * 9.0, up * 40.0))), hillside);\n  float bank = 0.012 + 0.01 * sin(x * 5.0 + 2.0);\n  vec2 firs = pines(x + 7.3, up - bank + 0.14 * smoothstep(0.56, 0.4, noise1(x * 5.0 + 3.0)), 0.05, 9.0);\n  c = mix(c, NIGHT_LOW + haze * 0.2 + snow * 0.11 * firs.y, firs.x * step(bank, up) * gLand);\n  c = houses(c, x + 0.31, up - bank, 0.125, 11.0, haze, 0.0);\n  return mix(c, snow * 0.056, below(up, bank));\n}\n";

  // .parity-work/src/shaders/scenes.glsl
  var scenes_default = "// 背景场景：画在星空之后、树的光之前。各场景的画法在 scene-*.glsl，这里是共用的噪声、地面与远景\n// 颜色取自主题调色板，换主题时场景跟着换色。PLACE：0 星夜 1 极光 2 小镇 3 雪景 4 烟花\n// 每个场景编译成单独的程序，选到时才编译；全放在一起的话，Windows 上的驱动要编译很久\n// 地面是真实相机下的水平面，与树、礼物、玩偶同一个高度；远景立在树后 SHORE 处的地面上，大小与离镜头的远近相称\nuniform float uVeil;\n\n/** 格点上的随机数预先算好放在贴图里，一次取到四个角 */\nuniform sampler2D uNoise;\n\nfloat vnoise(vec2 p) {\n  vec2 i = floor(p);\n  vec2 f = fract(p);\n  f = f * f * (3.0 - 2.0 * f);\n  vec4 corner = texelFetch(uNoise, ivec2(i) & (NOISE - 1), 0);\n  vec2 edge = mix(corner.xz, corner.yw, f.x);\n  return mix(edge.x, edge.y, f.y);\n}\n\nfloat fbm(vec2 p) {\n  return 0.52 * vnoise(p) + 0.27 * vnoise(p * 2.07 + 3.1) + 0.14 * vnoise(p * 4.3 + 7.7) + 0.07 * vnoise(p * 8.9 + 1.9);\n}\n\n/** 散开后的星云：d 是离星河中心的屏幕位置，与光点同样的倾角和旋臂 */\nvec3 galaxyGlow(vec2 d) {\n  if (uMorph < 0.35) return vec3(0.0);\n  vec2 q = vec2(d.x, d.y / 0.56) * 21.0;\n  float r = length(q);\n  float phase = atan(-q.y, q.x) - 2.5 * log(1.0 + r * 0.75) + uYaw;\n  float cloud = fbm(q * 0.42 + vec2(uTime * 0.02, 3.0));\n  float arms = pow(0.5 + 0.5 * cos(3.0 * phase + 1.6 * (cloud - 0.5)), 1.6);\n  vec3 dust = mix(mix(ROSE, BLUSH, 0.3), mix(NEBULA, AURORA, 0.35), smoothstep(1.5, 8.0, r));\n  vec3 light = dust * (0.03 + 0.17 * arms * (0.4 + 0.9 * cloud)) * exp(-r * 0.24);\n  light += mix(CHAMPAGNE, BLUSH, 0.4) * 0.34 * exp(-r * 0.85) + IVORY * 0.16 * exp(-r * r * 0.7);\n  return light;\n}\n\n#if PLACE > 0\nuniform sampler2D uYear;\nuniform vec3 uEye;\nuniform mat4 uView;\n\n/** 镜头推近时远景放大多少，与树一起变大才不会在地上滑 */\nuniform float uScale;\n/** 地景的浓度：散成星河时淡出 */\nfloat gLand;\n/** 远景里一个像素有多大 */\nfloat gPixel;\n/** 这个像素看到的远景：横向位置、离地平线的高度，以及地平线在屏幕上的高度 */\nfloat gX;\nfloat gUp;\nfloat gGround;\n/** 视线与地面相交处的真实位置，以及离镜头多远 */\nvec2 gAt;\nfloat gReach;\n\nvoid survey(vec2 p) {\n  gLand = 1.0 - smoothstep(0.05, 0.75, uMorph);\n  mat3 turn = mat3(uView);\n  vec3 ray = transpose(turn) * vec3(p.x * 2.0 * HALF_FOV, (p.y * 2.0 - 1.0) * HALF_FOV, -1.0);\n  gReach = (FLOOR - uEye.y) / min(ray.y, -1e-3);\n  gAt = uEye.xz + ray.xz * gReach;\n  // 远景的脚线：树后 SHORE 处的地面投到屏幕上的高度\n  vec2 back = -normalize(uEye.xz + vec2(0.0, 1e-4)) * SHORE;\n  vec3 shore = turn * (vec3(back.x, FLOOR, back.y) - uEye);\n  gGround = 0.5 + 0.5 * shore.y / max(-shore.z, 0.1) / HALF_FOV;\n  gX = p.x / uScale + uYaw * 0.045;\n  gUp = (p.y - gGround) / uScale;\n  gPixel = fwidth(vUv.y) / uScale;\n}\n\nfloat noise1(float x) {\n  float i = floor(x);\n  float f = fract(x);\n  return mix(hash(vec2(i, 3.7)), hash(vec2(i + 1.0, 3.7)), f * f * (3.0 - 2.0 * f));\n}\n\n/** 剪影的边：线以下为 1，边缘约一个像素宽 */\nfloat below(float y, float edge) {\n  return (1.0 - smoothstep(-0.001, 0.001, y - edge)) * gLand;\n}\n\n/** 山脊线：几层尖锐的折线叠在一起，0 到 1 */\nfloat crag(float x) {\n  float sum = 0.0;\n  float gain = 0.5;\n  for (int i = 0; i < 5; i++) {\n    float r = 1.0 - abs(2.0 * noise1(x) - 1.0);\n    sum += gain * r * r;\n    x = x * 2.13 + 5.3;\n    gain *= 0.47;\n  }\n  return sum;\n}\n\n/** 一重雪山：左右两侧往下错开取山脊线，差值就是坡面朝向，迎光的一侧积雪发亮 */\nvec3 mountain(vec3 c, float y, float mx, float foot, float tall, vec3 rock, vec3 snow, vec3 haze) {\n  // 山脊最高也不到 0.95\n  if (y > foot + tall) return c;\n  float ridge = foot + tall * crag(mx);\n  float depth = (ridge - y) / tall;\n  if (depth < -0.02) return c;\n  float slide = max(depth, 0.0) * 0.85 + 0.035;\n  float lit = smoothstep(-0.1, 0.2, crag(mx - slide) - crag(mx + slide));\n  float cover = smoothstep(0.95, 0.15, depth + 0.4 * noise1(mx * 23.0 + depth * 9.0));\n  vec3 face = mix(rock, snow * mix(0.18, 1.0, lit), cover);\n  face = mix(face, haze, smoothstep(0.32, 0.0, (y - foot) / tall));\n  return mix(c, face, below(y, ridge));\n}\n\n/** 一排松树：x 是有没有树，y 是枝上的积雪。height 为离地高度，unit 是一棵树占的宽度 */\nvec2 pines(float x, float height, float unit, float seed) {\n  vec2 hit = vec2(0.0);\n  // 比最高的树还高\n  if (height > unit * 2.9) return hit;\n  for (int k = 0; k < 2; k++) {\n    float shift = float(k) * 0.5;\n    float cell = floor(x / unit + shift);\n    float lean = x / unit + shift - cell - 0.5 - 0.24 * (hash(vec2(cell, seed + shift)) - 0.5);\n    float tall = unit * (1.2 + 1.7 * hash(vec2(cell, seed + 4.0 + shift)));\n    float up = height / tall;\n    float ragged = 0.05 * sin(up * 90.0 + cell * 7.0) + 0.03 * sin(lean * 70.0);\n    float tier = fract(up * 7.0 + abs(lean) * 1.6);\n    float spread = 0.42 * pow(max(1.0 - up, 0.0), 0.85) * (1.0 - 0.45 * tier) * (1.0 + ragged);\n    float tree = (1.0 - smoothstep(spread - 0.02, spread + 0.02, abs(lean))) * step(up, 1.0);\n    float snow = smoothstep(0.42, 0.05, tier) * smoothstep(-0.32, 0.12, lean);\n    hit = mix(hit, vec2(1.0, snow), tree);\n  }\n  return hit;\n}\n\n/** 树转了多少，地上的位置就转回多少，对着没转时的摆设算 */\nvec2 unspin(vec2 at) {\n  float s = sin(uYaw);\n  float k = cos(uYaw);\n  return vec2(k * at.x - s * at.y, s * at.x + k * at.y);\n}\n\n/** 礼物与玩偶脚下的接触阴影，跟着树一起转 */\nfloat contact(vec2 at) {\n  // 摆设都在树下，离远了没有影子\n  if (dot(at, at) > 72.0) return 0.0;\n  float shade = 0.0;\n  at = unspin(at);\n  for (int i = 0; i < PROPS; i++) {\n    vec3 prop = PROP[i];\n    vec2 d = (at - prop.xy) / prop.z;\n    shade = max(shade, exp(-dot(d, d) * 1.1));\n  }\n  return shade;\n}\n\n/** 提灯和蜡烛映在地上的一圈圈暖光 */\nvec3 lamplight(vec2 at) {\n  if (dot(at, at) > 72.0) return vec3(0.0);\n  float sum = 0.0;\n  at = unspin(at);\n  for (int i = 0; i < LAMPS; i++) {\n    vec2 d = at - LAMP[i];\n    float flicker = 0.9 + 0.1 * sin(uTime * 5.0 + float(i) * 2.3) * sin(uTime * 3.1 + float(i));\n    sum += flicker * exp(-dot(d, d) * 2.6);\n  }\n  return mix(GOLD, CHAMPAGNE, 0.45) * sum * 0.2 * uIgnite;\n}\n\n/** 雪地：起伏的雪面映着天光，树下是一片暖光；at 是地面上的真实位置 */\nvec3 snowfield(vec2 at, float reach, vec3 sky) {\n  float r = length(at);\n  float dunes = fbm(at * vec2(0.22, 0.4) + 3.0);\n  float relief = fbm(at * vec2(0.22, 0.4) + vec2(3.12, 3.2)) - dunes;\n  float near = smoothstep(60.0, 18.0, reach);\n  float grain = near > 0.0 ? (vnoise(at * 9.0) - 0.5) * near : 0.0;\n  vec3 col = sky * (0.75 + 0.55 * dunes + relief * 3.2 + 0.16 * grain);\n  float pool = exp(-r * r / 34.0) + 0.35 * exp(-r * r / 150.0);\n  col += mix(CHAMPAGNE, BLUSH, 0.35) * 0.13 * pool * uIgnite * (0.8 + 0.5 * dunes + relief * 2.4 + 0.2 * grain);\n  float glint = near <= 0.0 ? 0.0 : pow(vnoise(at * 31.0), 22.0) * near * (0.5 + 0.5 * sin(uTime * 1.7 + at.x * 9.0 + at.y * 5.0));\n  col += IVORY * glint * (0.25 + 1.6 * pool);\n  // 雪面带一点主题的粉，不发灰\n  col *= mix(vec3(1.0), BLUSH / max(BLUSH.r, max(BLUSH.g, BLUSH.b)), 0.3) * 1.15;\n  return (col + lamplight(at) * (0.7 + 0.6 * dunes)) * (1.0 - 0.72 * contact(at));\n}\n\n#if PLACE == 1\n#include <scene-aurora>\n#elif PLACE == 2\n#include <scene-village>\n#elif PLACE == 3\n#include <scene-snowfall>\n#else\n#include <scene-fireworks>\n#endif\n\n#ifndef GLOW\nvec3 scenery(vec3 c, vec2 p) {\n  survey(p);\n#if PLACE != 1\n  // 散成星河时没有地景；极光留在天上\n  if (gLand <= 0.0) return c;\n#endif\n  float x = gX;\n  float up = gUp;\n  vec2 at = gAt;\n  float reach = gReach;\n#if PLACE == 1\n  c = auroraScene(c, x, up, at, reach);\n#elif PLACE == 2\n  c = villageScene(c, x, up, at, reach);\n#elif PLACE == 3\n  c = snowfallScene(c, p, x, up, at, reach);\n#else\n  c = fireworkScene(c, p, x, up, at, reach);\n#endif\n  // 地平线上一层粉紫的柔雾，把天地揉在一起\n  float drift = 0.6 + 0.8 * fbm(vec2(x * 3.0 + uTime * 0.02, up * 6.0));\n  c += mix(ROSE, NEBULA, 0.45) * 0.026 * exp(-abs(up) * 11.0) * gLand * drift;\n#if PLACE != 1 && PLACE != 3\n  vec3 dusk = mix(NEBULA, ROSE, 0.4 + 0.35 * sin(x * 1.3 + 0.6));\n  c += dusk * dusk * 0.075 * exp(-max(up, 0.0) * 3.0) * step(0.0, up) * gLand * drift;\n#endif\n  return c;\n}\n#endif\n#else\nvec3 scenery(vec3 c, vec2 p) {\n  return c;\n}\n#endif\n\n/** 切换：新场景像雾气散开一样从旧场景里化出来，天空和地面一起交融 */\nfloat seep(vec2 p) {\n  if (uVeil >= 1.0) return 1.0;\n  float mist = 0.3 * sin(p.x * 5.0 + 1.3) * cos(p.y * 4.0 - 0.7) + 0.35 + 0.35 * length(p - vec2(0.0, 0.45));\n  return smoothstep(mist - 0.35, mist + 0.35, uVeil * 1.7 - 0.35);\n}\n";

  // .parity-work/src/shaders/shells.glsl
  var shells_default = "/** 一朵烟花，由 scene/shells.js 每帧算好。kind：0 牡丹 1 金柳 2 爱心 3 星 4 带环的球 5 江面喷花；age 是炸开后的秒数，升空时为负；blaze 是整朵此刻有多亮 */\nstruct Shell {\n  vec2 at;\n  float age;\n  float life;\n  float size;\n  float kind;\n  float seed;\n  float side;\n  vec3 hue;\n  float blaze;\n  vec3 heart;\n  float index;\n};\n\nlayout(std140) uniform Shells {\n  Shell SHELL[SHELLS];\n};\n";

  // .parity-work/src/shaders/sky.frag.glsl
  var sky_frag_default = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nin vec2 vUv;\nuniform float uAspect;\nuniform float uTime;\nuniform float uIgnite;\nuniform float uYaw;\nuniform float uMorph;\nuniform float uBurst;\nuniform vec2 uBase;\nuniform vec2 uStar;\nuniform float uDim;\nuniform vec4 uPointer;\nuniform float uPulse;\nout vec4 outColor;\n#include <constants>\n#include <palette>\n\n#include <hash>\n\n/** 一团椭圆的柔光，size 是两个方向的半径 */\nfloat bloom(vec2 p, vec2 at, vec2 size) {\n  vec2 q = (p - at) / max(size, vec2(1e-4));\n  return exp(-dot(q, q));\n}\n\n#include <props>\n#include <scenes>\n\n#ifdef GLOW\nvoid main() {\n  survey(vec2((vUv.x - 0.5) * uAspect, vUv.y));\n  outColor = vec4(auroraLight(gX, gUp), 1.0);\n}\n#else\nvoid main() {\n  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);\n  // 近黑的暮夜，自底向上更深，把亮度让给树\n  vec3 c = mix(NIGHT_LOW, NIGHT_HIGH, smoothstep(0.0, 0.9, vUv.y));\n\n  // 蓝粉极光只留很淡的一层，给夜空一点冷暖变化；散成星河时浓一些\n  vec2 q = vec2(p.x * 0.82 + uYaw * 0.07, vUv.y * 1.05);\n  q += 0.28 * vec2(\n    sin(q.y * 2.1 + uTime * 0.055 + 0.5),\n    cos(q.x * 1.75 - uTime * 0.045)\n  );\n  q += 0.14 * vec2(\n    cos(q.y * 3.3 - uTime * 0.07),\n    sin(q.x * 2.7 + uTime * 0.05)\n  );\n\n  float skyMask = smoothstep(0.06, 0.48, vUv.y) * smoothstep(1.12, 0.58, vUv.y);\n  float fold = 0.72 + 0.28 * sin(q.x * 3.1 + q.y * 1.8 - uTime * 0.09);\n  float blueArc = exp(-pow((q.y - 0.64 - 0.16 * sin(q.x * 1.4 + 0.4)) / 0.34, 2.0)) *\n    smoothstep(-1.05, 0.55, -p.x * 0.52 + 0.32);\n  float pinkArc = exp(-pow((q.y - 0.50 + 0.19 * sin(q.x * 1.35 - 0.7)) / 0.32, 2.0)) *\n    smoothstep(-0.95, 0.65, p.x * 0.52 + 0.28);\n  float ribbon = pow(max(0.5 + 0.5 * sin(q.x * 3.6 - q.y * 1.4 - uTime * 0.11), 0.0), 2.4);\n\n  float auroraBoost = 1.8 + 0.6 * uMorph;\n  c += mix(SAPPHIRE, AURORA, 0.5 + 0.5 * sin(q.x * 1.6)) * (0.009 * blueArc * blueArc * fold) * skyMask * auroraBoost;\n  c += mix(NEBULA, ROSE, 0.58 + 0.32 * cos(q.y * 2.0 - uTime * 0.04)) * (0.011 * pinkArc * pinkArc * fold) * skyMask * auroraBoost;\n  c += mix(AURORA, ROSE, 0.5 + 0.5 * sin(q.x * 1.3 + uTime * 0.06)) * (0.004 * ribbon) * skyMask * auroraBoost;\n\n  // 斜跨上空的一道银河：一条很淡的星云带，带里的星更密\n  float band = exp(-pow((p.y - 0.8 - 0.2 * p.x + 0.035 * sin(p.x * 5.0 + 1.0)) / 0.12, 2.0));\n  float grain = 0.6 + 0.4 * sin(p.x * 23.0 + p.y * 31.0) * sin(p.x * 13.0 - p.y * 17.0);\n  c += mix(PLATINUM, mix(NEBULA, ROSE, 0.4), 0.55) * 0.006 * band * grain;\n\n  // 三层视差星空：越往上越密，大小亮度各不相同，最亮的几颗带十字星芒\n  float high = smoothstep(0.12, 0.8, vUv.y);\n  for (int layer = 0; layer < 3; layer++) {\n    float fl = float(layer);\n    float scale = layer == 0 ? 36.0 : layer == 1 ? 68.0 : 118.0;\n    vec2 grid = (p + vec2(uYaw * (0.02 + fl * 0.018) + fl * 11.7, fl * 5.3)) * scale;\n    vec2 cell = floor(grid);\n    float h = hash(cell + fl * 37.0);\n    float density = mix(0.003, 0.03, high) + 0.05 * band;\n    if (h > 1.0 - density) {\n      vec2 at = cell + 0.5 + (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.5;\n      vec2 d = grid - at;\n      float magnitude = 0.2 + 0.8 * pow(hash(cell + 5.5), 4.0);\n      float twinkle = 0.55 + 0.45 * sin(uTime * (0.5 + h * 1.4) + h * 60.0);\n      float tintPick = hash(cell + 1.3);\n      vec3 starHue = tintPick > 0.8 ? BLUSH : tintPick > 0.45 ? PLATINUM : IVORY;\n      float light = exp(-dot(d, d) * 70.0);\n      if (layer == 0 && magnitude > 0.6) {\n        vec2 a = abs(d);\n        light += 0.55 * (exp(-a.x * 30.0 - a.y * 4.5) + exp(-a.y * 30.0 - a.x * 4.5));\n      }\n      c += starHue * light * magnitude * (0.42 - fl * 0.1) * twinkle;\n    }\n  }\n\n  // 流星：三条轨道错开周期，从高空斜着划下，头亮尾长\n  if (uTime > 0.0) {\n    for (int slot = 0; slot < 3; slot++) {\n      float fs = float(slot);\n      float period = 5.3 + fs * 2.3;\n      float phaseTime = uTime + fs * 3.9;\n      float id = floor(phaseTime / period);\n      float local = fract(phaseTime / period);\n      if (local < 0.2) {\n        float t = local / 0.2;\n        float r0 = hash(vec2(id, fs + 1.7));\n        float r1 = hash(vec2(id + 9.3, fs + 4.1));\n        vec2 start = vec2((r0 - 0.5) * uAspect * 0.9, 0.8 + r1 * 0.2);\n        vec2 dir = normalize(vec2(r0 > 0.5 ? -0.82 : 0.82, -0.36 - 0.2 * r1));\n        vec2 head = start + dir * (t * 0.85);\n        vec2 rel = p - head;\n        float along = dot(rel, -dir);\n        float perp = abs(dot(rel, vec2(-dir.y, dir.x)));\n        float tail = step(0.0, along) * exp(-along * 9.0);\n        float core = (exp(-perp * 520.0) + 0.06 * exp(-perp * 90.0)) * tail + 0.9 * exp(-dot(rel, rel) * 22000.0);\n        c += mix(IVORY, mix(AURORA, BLUSH, r1), 0.35) * core * sin(t * 3.14159265) * 1.1;\n      }\n    }\n  }\n\n  c = scenery(c, p);\n\n  // 树身体积辉光、丁达尔辐射光束、舞台蓝粉极光反射与指针互动天光\n  float span = max(uStar.y - uBase.y, 0.2);\n  vec2 base = vec2((uBase.x - 0.5) * uAspect, uBase.y);\n  vec2 star = vec2((uStar.x - 0.5) * uAspect, uStar.y);\n  c += galaxyGlow(p - star) * smoothstep(0.35, 1.0, uMorph) * (1.0 + 0.4 * uPulse);\n  float treeMask = uIgnite * (1.0 - 0.9 * uMorph) * (1.0 + 0.4 * uPulse);\n  c += mix(ROSE, NEBULA, 0.45) * 0.005 * bloom(p, mix(base, star, 0.45), vec2(0.55, 0.66) * span) * treeMask;\n  c += mix(CHAMPAGNE, BLUSH, 0.45) * 0.01 * bloom(p, mix(base, star, 0.4), vec2(0.27, 0.48) * span) * treeMask;\n\n  float rayAngle = atan(p.y - star.y, p.x - star.x + 1e-5);\n  // 从树顶的星放出两组光束，一组慢慢顺转、一组反着转，交错时明暗流动\n  float rayWave = (0.6 + 0.4 * sin(rayAngle * 7.0 + uTime * 0.22)) * (0.6 + 0.4 * sin(rayAngle * 11.0 - uTime * 0.31));\n  c += mix(CHAMPAGNE, mix(BLUSH, IVORY, 0.5), 0.5) * 0.025 * rayWave * bloom(p, mix(base, star, 0.58), vec2(0.24, 0.62) * span) * treeMask;\n\n  // 树脚一池暖光贴着地面铺开，再往上托起一层，像底下的光点把树照亮\n  float footlight = uIgnite * (1.0 - uMorph) * (1.0 + 0.5 * uPulse);\n  c += mix(CHAMPAGNE, BLUSH, 0.3) * 0.07 * bloom(p, base, vec2(0.72, 0.075) * span) * footlight;\n  c += mix(GOLD, BLUSH, 0.45) * 0.012 * bloom(p, base + vec2(0.0, 0.1 * span), vec2(0.42, 0.2) * span) * footlight;\n  c += mix(AURORA, ROSE, 0.5 + 0.4 * sin(p.x * 1.5)) * 0.012 * bloom(p, base, vec2(1.25, 0.16) * span);\n\n  if (uPointer.z > 0.01) {\n    vec2 cp = vec2(uPointer.x * 0.5 * uAspect, uPointer.y * 0.5 + 0.5);\n    c += mix(AURORA, ROSE, 0.55) * exp(-dot(p - cp, p - cp) / 0.09) * 0.035 * uPointer.z;\n  }\n\n  if (uBurst < 2.2) {\n    float ringR = uBurst * 0.55;\n    float ring = exp(-pow((length(p - star) - ringR) / 0.075, 2.0)) * exp(-uBurst * 1.7);\n    c += mix(CHAMPAGNE, mix(AURORA, ROSE, 0.45), 0.4) * ring * 0.085;\n  }\n\n  outColor = vec4(max(c, 0.0) * uDim, seep(p));\n}\n#endif\n";

  // .parity-work/src/shaders/spin.glsl
  var spin_default = "vec3 spinY(vec3 p, float a) {\n  float c = cos(a);\n  float s = sin(a);\n  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);\n}\n";

  // .parity-work/src/shaders/sprays.frag.glsl
  var sprays_frag_default = "#version 300 es\nprecision highp float;\n\nuniform vec3 uEye;\nuniform float uIgnite;\nuniform float uDim;\nuniform float uTime;\nuniform float uPulse;\nuniform int uPlace;\nuniform int uFrom;\nuniform float uVeil;\n\nin vec2 vLeaf;\nin vec3 vWorld;\nin vec3 vNormal;\nflat in vec4 vLook;\nflat in float vCount;\nout vec4 outColor;\n\n#include <constants>\n#include <palette>\n\nfloat hash(vec2 p) {\n  p = fract(p * vec2(123.34, 456.21));\n  p += dot(p, p + 45.32);\n  return fract(p.x * p.y);\n}\n\n/** 身后那片天映在枝梢上的颜色，树才像站在景里 */\nvec3 air(int place) {\n  if (place == 1) return mix(AURORA, NEBULA, 0.5 + 0.5 * sin(vWorld.x * 0.7 + uTime * 0.12)) * 1.15;\n  if (place == 2) return mix(GOLD, SAPPHIRE, smoothstep(BASE, BASE + 3.5, vWorld.y)) * 0.6;\n  if (place == 3) return mix(PLATINUM, SAPPHIRE, 0.35) * (0.6 + 0.5 * smoothstep(-2.0, 3.0, vWorld.x));\n  if (place == 4) return mix(ROSE, NEBULA, 0.5 + 0.5 * sin(uTime * 0.5 + vWorld.x)) * (0.75 + 0.35 * sin(uTime * 0.83));\n  return mix(SAPPHIRE, NEBULA, 0.5) * 0.7;\n}\n\nvoid main() {\n  float across = abs(vLeaf.y);\n  float bank = vLeaf.y < 0.0 ? 1.0 : 2.0;\n  // 针叶从中间的枝条两侧斜着往前长\n  float comb = vLeaf.x * vCount - across * vCount * 0.36;\n  float own = hash(vec2(floor(comb) + vLook.y * 91.0, bank));\n  float outline = (0.45 + 0.55 * smoothstep(0.0, 0.22, vLeaf.x)) * pow(max(1.0 - vLeaf.x, 0.0), 0.5) * (0.72 + 0.28 * own);\n  float along = across / max(outline, 1e-3);\n  float thick = 0.3 * (1.0 - along);\n  float soft = max(fwidth(vLeaf.x) * vCount + fwidth(vLeaf.y) * vCount * 0.36, 1e-3);\n  float needle = smoothstep(-soft * 0.5, soft * 0.5, thick - abs(fract(comb) - 0.5));\n  float cover = mix(needle, 2.0 * max(thick, 0.0), smoothstep(0.4, 1.1, soft));\n  cover = max(cover, 1.0 - smoothstep(0.04, 0.12, along)) * step(along, 1.0);\n  if (cover < 0.08) discard;\n\n  vec3 n = normalize(vNormal);\n  vec3 v = normalize(uEye - vWorld);\n  float bark = vLook.z;\n  float h = vLook.w;\n  // 底色从树脚的玫瑰过渡到树顶的香槟，像被身上的灯从里面照透；压得很暗，只托着光点\n  vec3 color = mix(mix(ROSE, NEBULA, 0.4), mix(BLUSH, CHAMPAGNE, 0.5), h) * mix(0.05, 0.14, bark * vLeaf.x);\n  color += mix(GOLD, BLUSH, 0.4) * 0.09 * (1.0 - bark) * (0.6 + 0.4 * uPulse);\n  // 每层的上半截压在上一层底下，暗一些，层次就出来了\n  color *= 1.0 - 0.6 * smoothstep(0.2, 1.0, fract(h * TIERS));\n  color += mix(ROSE, CHAMPAGNE, 0.45) * 0.34 * exp(-(TOP.y - vWorld.y) * 1.1);\n  float edge = pow(1.0 - max(dot(n, v), 0.0), 2.0);\n  color += mix(air(uFrom), air(uPlace), uVeil) * edge * 0.05 * bark;\n  color *= 0.12 + 0.88 * smoothstep(0.0, 0.12, uIgnite * 1.2 - h);\n  outColor = vec4(max(color, 0.0) * uDim * uDim, cover);\n}\n";

  // .parity-work/src/shaders/sprays.vert.glsl
  var sprays_vert_default = "#version 300 es\nprecision highp float;\n\nlayout(location = 0) in vec3 aRoot;\nlayout(location = 1) in vec3 aAxis;\nlayout(location = 2) in vec4 aLook;\n\nuniform mat4 uViewProj;\nuniform vec3 uEye;\nuniform float uYaw;\nuniform float uMorph;\nuniform float uTime;\n\nout vec2 vLeaf;\nout vec3 vWorld;\nout vec3 vNormal;\nflat out vec4 vLook;\nflat out float vCount;\n\n#include <constants>\n#include <palette>\n#include <spin>\n\nvoid main() {\n  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1) * 2.0 - 1.0);\n  // 散成星河时枝叶一簇簇收拢，聚拢时再长出来\n  float grown = 1.0 - smoothstep(0.0, 1.0, clamp((uMorph - aLook.y * 0.12) / 0.26, 0.0, 1.0));\n  vec3 root = spinY(aRoot, uYaw);\n  vec3 axis = spinY(aAxis, uYaw);\n  axis.y += 0.02 * sin(uTime * 0.9 + aLook.y * 40.0) * aLook.z;\n  vec3 side = normalize(cross(axis, uEye - root));\n  vWorld = root + (axis * corner.x + side * corner.y * aLook.x) * grown;\n  vec3 radial = normalize(vec3(root.x, 0.0, root.z) + vec3(0.0, 1e-4, 0.0));\n  vNormal = radial * 0.85 + vec3(0.0, 0.5, 0.0) + side * corner.y * 0.45;\n  vLeaf = corner;\n  vLook = aLook;\n  vCount = length(aAxis) * 46.0;\n  gl_Position = uViewProj * vec4(vWorld, 1.0);\n}\n";

  // .parity-work/src/shaders/threads.frag.glsl
  var threads_frag_default = "#version 300 es\nprecision highp float;\n\nin float vAlpha;\nout vec4 outColor;\n#include <palette>\nvoid main() {\n  outColor = vec4(CHAMPAGNE * 0.35 * vAlpha, 1.0);\n}\n";

  // .parity-work/src/shaders/threads.vert.glsl
  var threads_vert_default = "#version 300 es\nprecision highp float;\n\nlayout(location = 0) in vec4 aPoint;\nuniform mat4 uViewProj;\nout float vAlpha;\n\nvoid main() {\n  vAlpha = aPoint.w;\n  gl_Position = uViewProj * vec4(aPoint.xyz, 1.0);\n}\n";

  // .parity-work/src/shaders/up.frag.glsl
  var up_frag_default = "#version 300 es\nprecision highp float;\n\nin vec2 vUv;\nuniform sampler2D uSource;\nuniform vec2 uHalf;\nout vec4 outColor;\n\nvoid main() {\n  vec2 h = uHalf;\n  vec3 c = texture(uSource, vUv + vec2(-h.x * 2.0, 0.0)).rgb;\n  c += texture(uSource, vUv + vec2(-h.x, h.y)).rgb * 2.0;\n  c += texture(uSource, vUv + vec2(0.0, h.y * 2.0)).rgb;\n  c += texture(uSource, vUv + vec2(h.x, h.y)).rgb * 2.0;\n  c += texture(uSource, vUv + vec2(h.x * 2.0, 0.0)).rgb;\n  c += texture(uSource, vUv + vec2(h.x, -h.y)).rgb * 2.0;\n  c += texture(uSource, vUv + vec2(0.0, -h.y * 2.0)).rgb;\n  c += texture(uSource, vUv + vec2(-h.x, -h.y)).rgb * 2.0;\n  outColor = vec4(c / 12.0, 1.0);\n}\n";

  // .parity-work/src/scene/shells.js
  var CYCLE = 25;
  var SHELLS = 21;
  var STRIDE2 = 16;
  var RISE = 1.1;
  var EMBER = 1.6;
  var KIND2 = { willow: 1, heart: 2, star: 3, mine: 5 };
  var HUE = { gold: 0, champagne: 1, ivory: 2, platinum: 3, aurora: 5, rose: 6, blush: 7, nebula: 8 };
  function shell(i, time, aspect, mix2) {
    const id = Math.floor(time / CYCLE);
    const mine = i >= 14 && i < 20;
    const last = i === SHELLS - 1;
    const start = last ? 18.6 : mine ? 14.6 + 0.4 * Math.abs(i - 16.5) : i < 5 ? 6.6 + 1.5 * i : 14.6 + 0.46 * (i - 5);
    const seed = hash(id, i + 2);
    const other = hash(id + 5, i + 8);
    const kind = last ? KIND2.willow : mine ? KIND2.mine : (i * 2 + id) % 5;
    const life = last ? 5.2 : mine ? 2.3 : kind === KIND2.willow ? 3.8 : 2.7;
    const rise = mine ? 0 : RISE;
    let t = time - id * CYCLE - start;
    if (t < 0 && last) t += CYCLE;
    if (t < 0 || t > rise + life + EMBER) return null;
    const age = t - rise;
    const side = i % 2 ? 1 : -1;
    const wide = aspect > 0.95;
    const sx = fract(i * 0.382 + 0.3 * seed);
    const sy = fract(i * 0.618 + 0.25 * other);
    let at = [side * (wide ? 0.21 + 0.2 * sx : 0.14 + 0.24 * sx) * aspect, wide ? 0.27 + 0.25 * sy : 0.24 + 0.3 * sy];
    if (mine) at = [(i - 16.5) * 0.17 * aspect, 4e-3];
    if (last) at = [0, wide ? 0.52 : 0.46];
    const shape = kind === KIND2.heart || kind === KIND2.star;
    const size = (last ? 0.46 : mine ? 0.3 + 0.06 * other : (kind === KIND2.willow ? 0.22 : shape ? 0.13 : 0.18) + 0.05 * other) * Math.min(1, 0.4 + 0.6 * aspect);
    let hue = seed < 0.35 ? mix2("rose", "blush", 0.3) : seed < 0.65 ? mix2("nebula", "blush", 0.3) : mix2("aurora", "platinum", 0.2);
    let heart = other < 0.5 ? "champagne" : "blush";
    if (kind === KIND2.willow || kind === KIND2.mine) [hue, heart] = [mix2("gold", "champagne", 0.45), "ivory"];
    if (kind === KIND2.heart) [hue, heart] = [mix2("rose", "blush", 0.3), "blush"];
    if (kind === KIND2.star) [hue, heart] = [mix2("champagne", "gold", 0.4), "ivory"];
    const burnt = age / life;
    const blaze = age <= 0 ? 0 : 1.4 * Math.exp(-age * 6) + Math.exp(-burnt * 1.6) * (1 - smooth(clamp01((burnt - 0.35) / 0.65)));
    return { index: i, age, values: [...at, age, life, size, kind, seed, side, ...hue, blaze, ...mix2(heart, heart, 0), i] };
  }
  var data = new Float32Array(SHELLS * STRIDE2);
  function shellsAt(time, aspect, palette) {
    const color = (name) => palette.subarray(HUE[name] * 4, HUE[name] * 4 + 3);
    const mix2 = (from, to, share) => [0, 1, 2].map((k) => color(from)[k] * (1 - share) + color(to)[k] * share);
    const showing = Array.from({ length: SHELLS }, (_, i) => shell(i, time, aspect, mix2)).filter(Boolean).sort((a, b) => Number(b.age > 0) - Number(a.age > 0));
    showing.forEach(({ values }, slot) => data.set(values, slot * STRIDE2));
    return { data, burst: showing.filter(({ age }) => age > 0).length, stars: showing.map(({ index }) => index) };
  }

  // .parity-work/src/scene/shaders.js
  var float = (name, value) => `const float ${name} = ${value.toFixed(3)};`;
  var constants = [
    ...Object.entries(KIND).map(([name, id]) => `const int ${name.toUpperCase()} = ${id};`),
    float("BASE", TREE.base),
    float("HEIGHT", TREE.height),
    float("RADIUS", TREE.radius),
    float("TIERS", TREE.tiers),
    float("BLAST_Y", GALAXY.center),
    float("BLAST_R", GALAXY.radius),
    float("REACH", GALAXY.far),
    float("FLOOR", FLOOR),
    float("SHORE", SHORE),
    float("STAGGER", STAGGER),
    `const float HALF_FOV = ${HALF_FOV.toFixed(5)};`,
    `const int SHELLS = ${SHELLS};`,
    `const int NOISE = ${NOISE};`,
    float("CYCLE", CYCLE),
    float("RISE", RISE),
    float("EMBER", EMBER),
    `const vec3 TOP = vec3(${STAR.map((value) => value.toFixed(3)).join(", ")});`,
    "const float SPIKES = 5.8;",
    "const float PI = 3.14159265;",
    "const float TAU = 6.28318531;"
  ].join("\n");
  var chunks = {
    constants,
    ...materialGlsl,
    props: propsGlsl(),
    hash: hash_default,
    palette: palette_default,
    spin: spin_default,
    shells: shells_default,
    scenes: scenes_default,
    "scene-aurora": scene_aurora_default,
    "scene-village": scene_village_default,
    "scene-snowfall": scene_snowfall_default,
    "scene-fireworks": scene_fireworks_default
  };
  var resolve = (source) => source.replace(/#include <([\w-]+)>/g, (_, name) => resolve(chunks[name]));
  var define = (source, line) => source.replace("\n", () => `
#define ${line}
`);
  var skySource = (place) => [fullscreen_vert_default, resolve(define(sky_frag_default, `PLACE ${place}`))];
  var glowSource = [fullscreen_vert_default, resolve(define(define(sky_frag_default, "PLACE 1"), "GLOW"))];
  var SOURCES = {
    fireworks: [resolve(fireworks_vert_default), fireworks_frag_default],
    decor: [resolve(decor_vert_default), resolve(decor_frag_default)],
    sprays: [resolve(sprays_vert_default), resolve(sprays_frag_default)],
    particles: [resolve(particles_vert_default), resolve(particles_frag_default)],
    cards: [cards_vert_default, resolve(cards_frag_default)],
    threads: [threads_vert_default, resolve(threads_frag_default)],
    prefilter: [fullscreen_vert_default, define(down_frag_default, "PREFILTER")],
    down: [fullscreen_vert_default, down_frag_default],
    up: [fullscreen_vert_default, up_frag_default],
    composite: [fullscreen_vert_default, resolve(composite_frag_default)]
  };

  // .parity-work/src/scene/sprays.js
  var SPRAY = 10;
  var reach = (e) => treeRadius(e) * 0.86;
  function createSprays() {
    const { base, height, tiers } = TREE;
    const random = seededRandom(2027);
    const out = [];
    const between2 = (from, to) => from + (to - from) * random();
    const add2 = (e, angle, radius, lift, length, turn, droop, bark) => {
      const heading = angle + turn;
      const flat = Math.cos(droop) * length;
      out.push(
        Math.cos(angle) * radius,
        base + e * height + lift,
        Math.sin(angle) * radius,
        Math.cos(heading) * flat,
        -Math.sin(droop) * length,
        Math.sin(heading) * flat,
        length * between2(0.2, 0.26),
        random(),
        bark,
        e
      );
    };
    const RINGS = 9;
    for (let ring = 4; ring < tiers * RINGS; ring++) {
      const within = ring % RINGS / RINGS;
      const e = (ring + 0.15) / (tiers * RINGS);
      const radius = reach(e);
      const small = 1 - 0.35 * e;
      const boughs = Math.round(8 + radius * 5.5);
      for (let k = 0; k < boughs; k++) {
        const angle = (k + between2(0.1, 0.9)) * (Math.PI * 2 / boughs) + ring * 2.4;
        const extent = radius * between2(0.93, 1.06);
        const length = between2(0.3, 0.6) * small * (1 - 0.15 * within);
        const droop = between2(0.12, 0.62) + 0.2 * (1 - within);
        const jitter = between2(-0.14, 0.14);
        const drop = (share) => jitter - 0.2 * share * share * small;
        add2(e, angle, Math.max(extent - length * 0.72, 0.02), drop(0.8), length, between2(-0.18, 0.18), droop, 1);
        for (const share of [0.96, 0.82, 0.66])
          for (const side of [-1, 1])
            add2(e, angle + side * 0.05 / Math.max(radius, 0.4), Math.max(extent * share * between2(0.94, 1.04) - length * 0.62, 0.02), drop(share), length * between2(0.75, 0.95), side * between2(0.3, 1.1), droop + between2(-0.35, 0.3), share - 0.04);
        if (radius > 0.7) add2(e, angle + between2(-0.2, 0.2), radius * between2(0.3, 0.55), 0, length * 1.15, between2(-0.6, 0.6), droop * 0.7, between2(0.1, 0.4));
      }
    }
    for (let k = 0; k < 16; k++) add2(between2(0.93, 0.985), k * 2.4, 0.03, 0, between2(0.3, 0.42), 0, between2(-1.3, -0.5), 0.9);
    return new Float32Array(out);
  }

  // .parity-work/src/scene/renderer.js
  var PLACES = ["night", "aurora", "village", "moon", "fireworks"];
  var AURORA = PLACES.indexOf("aurora");
  var FIREWORKS = PLACES.indexOf("fireworks");
  var FIREWORK = { corners: 32, stars: 150, finale: 320 };
  var NEXT_YEAR = ((now) => now.getFullYear() + Number(now.getMonth() > 5))(/* @__PURE__ */ new Date());
  var BLOOM = { levels: 4, threshold: 0.92, strength: 0.5 };
  var FUR_SHELLS = 9;
  var TRAIN_SPEED = 0.16;
  var Renderer = class _Renderer {
    #gl;
    #programs;
    #uniforms;
    /** 每个场景的天空，选到时才编译 */
    #skies = [];
    /** 极光的光幕很柔，用一半的宽高画，再铺到天上 */
    #glow = null;
    #glowTarget = null;
    #year = null;
    #palette;
    #colors;
    #noise;
    #shells;
    #arrays;
    #buffers;
    #counts;
    #solid;
    #glowing;
    #faces;
    #focusFace;
    #stale = { faces: false, focus: false };
    #hdr;
    #samples;
    #maxPoint;
    #width = 0;
    #height = 0;
    #multisampled = null;
    #target = null;
    #bloom = [];
    /** 浏览器不支持 WebGL2 或着色器编译不过时返回 null */
    static async create(canvas, particles) {
      const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
      if (!gl) return null;
      const sources = { night: skySource(0), ...SOURCES };
      const programs = Object.fromEntries(Object.entries(sources).map(([name, source]) => [name, compile(gl, source)]));
      return await compiled(gl, Object.values(programs), "圣诞树") ? new _Renderer(gl, programs, particles) : null;
    }
    constructor(gl, programs, { data: data2, solid }) {
      this.#gl = gl;
      this.#programs = programs;
      this.#uniforms = Object.fromEntries(Object.entries(programs).map(([name, program]) => [name, uniformsOf(gl, program)]));
      this.#skies[0] = { program: programs.night, uniforms: this.#uniforms.night };
      const rest = solid.first + solid.count;
      this.#solid = solid;
      this.#glowing = [
        [0, solid.first],
        [rest, data2.length / STRIDE - rest]
      ];
      this.#hdr = gl.getExtension("EXT_color_buffer_float") !== null;
      const samples = this.#hdr ? [...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)] : [gl.getParameter(gl.MAX_SAMPLES)];
      this.#samples = Math.min(4, ...samples);
      this.#maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] ?? 64;
      this.#palette = gl.createBuffer();
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.#palette);
      gl.bufferData(gl.UNIFORM_BUFFER, themeOf().data, gl.DYNAMIC_DRAW);
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.#palette);
      this.#noise = tableTexture(gl, noiseTable(), NOISE);
      this.#shells = gl.createBuffer();
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, this.#shells);
      gl.bufferData(gl.UNIFORM_BUFFER, shellsAt(0, 1, themeOf().data).data, gl.DYNAMIC_DRAW);
      this.#colors = themeOf().data;
      const sprays = createSprays();
      const decor = createDecor();
      this.#counts = { sprays: sprays.length / SPRAY, train: decor.train, toys: decor.toys, fur: decor.fur, decor: decor.indices.length };
      this.#buffers = { cards: gl.createBuffer(), threads: gl.createBuffer() };
      this.#arrays = {
        particles: vertexArray(gl, staticBuffer(gl, data2), [3, 3, 4]),
        decor: vertexArray(gl, staticBuffer(gl, decor.data), [3, 3, 1], { indices: decor.indices }),
        sprays: vertexArray(gl, staticBuffer(gl, sprays), [3, 3, 4], { divisor: 1 }),
        cards: vertexArray(gl, this.#buffers.cards, [3, 3, 3, 4], { divisor: 1, capacity: MAX_CARDS }),
        threads: vertexArray(gl, this.#buffers.threads, [4], { capacity: MAX_CARDS * 2 })
      };
      this.#faces = photoTexture(gl, FACE, MAX_CARDS);
      this.#focusFace = photoTexture(gl, FOCUS_FACE);
      this.#use("cards");
      gl.uniform1i(this.#uniforms.cards.uFaces, 0);
      gl.uniform1i(this.#uniforms.cards.uFocusFace, 1);
      this.#use("composite");
      gl.uniform1i(this.#uniforms.composite.uScene, 0);
      gl.uniform1i(this.#uniforms.composite.uBloom, 1);
      this.#use("prefilter");
      gl.uniform1f(this.#uniforms.prefilter.uThreshold, BLOOM.threshold);
    }
    /** 换用一个程序，返回它的 uniform */
    #use(name) {
      this.#gl.useProgram(this.#programs[name]);
      return this.#uniforms[name];
    }
    setPalette(data2) {
      const gl = this.#gl;
      this.#colors = data2;
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.#palette);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data2);
    }
    /** 场景能不能画了；第一次问到时开始编译 */
    prepare(place) {
      this.#skies[place] ??= this.#compileSky(place);
      return this.#skies[place].uniforms !== null;
    }
    #compileSky(place) {
      const gl = this.#gl;
      const sky = { program: compile(gl, skySource(place)), uniforms: null };
      const glow = place === AURORA ? { program: compile(gl, glowSource), uniforms: null } : null;
      const parts = glow ? [glow, sky] : [sky];
      compiled(gl, parts.map(({ program }) => program), `场景 ${place} `).then((ok) => {
        if (ok) for (const part of parts) part.uniforms = uniformsOf(gl, part.program);
      });
      if (glow) this.#glow = glow;
      if (place === FIREWORKS) document.fonts.load(`400 64px ${FONT.script}`, String(NEXT_YEAR)).finally(() => this.#writeYear());
      return sky;
    }
    /** 烟花里的年份：左半张写前两位，右半张写后两位 */
    #writeYear() {
      const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 160 });
      const pen = canvas.getContext("2d");
      pen.font = `400 150px ${FONT.script}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = pen.strokeStyle = "#fff";
      pen.lineWidth = 5;
      const year = String(NEXT_YEAR);
      [year.slice(0, 2), year.slice(2)].forEach((digits, i) => {
        pen.fillText(digits, 128 + 256 * i, 84);
        pen.strokeText(digits, 128 + 256 * i, 84);
      });
      this.#year = canvasTexture(this.#gl, canvas);
    }
    resize(width, height) {
      if (width === this.#width && height === this.#height) return;
      const gl = this.#gl;
      this.#width = width;
      this.#height = height;
      gl.canvas.width = width;
      gl.canvas.height = height;
      this.#release();
      const format = this.#hdr ? { internal: gl.R11F_G11F_B10F, format: gl.RGB, type: gl.HALF_FLOAT } : { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE };
      if (this.#samples > 1) {
        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        const renderbuffers = [
          [format.internal, gl.COLOR_ATTACHMENT0],
          [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]
        ].map(([internal, attachment]) => {
          const renderbuffer = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, renderbuffer);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.#samples, internal, width, height);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, renderbuffer);
          return renderbuffer;
        });
        this.#multisampled = { framebuffer, renderbuffers };
      }
      this.#target = { ...renderTarget(gl, width, height, format), depth: null };
      if (!this.#multisampled) {
        const depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        this.#target.depth = depth;
      }
      this.#glowTarget = renderTarget(gl, Math.ceil(width / 2), Math.ceil(height / 2), format);
      for (let level = 1; level <= BLOOM.levels; level++)
        this.#bloom.push(renderTarget(gl, Math.max(1, Math.round(width / 2 ** level)), Math.max(1, Math.round(height / 2 ** level)), format));
    }
    #release() {
      const gl = this.#gl;
      for (const target of [this.#target, this.#glowTarget, ...this.#bloom]) {
        if (!target) continue;
        gl.deleteFramebuffer(target.framebuffer);
        gl.deleteTexture(target.texture);
      }
      if (this.#target?.depth) gl.deleteRenderbuffer(this.#target.depth);
      if (this.#multisampled) {
        gl.deleteFramebuffer(this.#multisampled.framebuffer);
        this.#multisampled.renderbuffers.forEach((renderbuffer) => gl.deleteRenderbuffer(renderbuffer));
      }
      this.#multisampled = null;
      this.#target = null;
      this.#bloom = [];
    }
    /** 更新树上第 layer 张照片 */
    setFace(layer, canvas) {
      const gl = this.#gl;
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#faces);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, FACE.width, FACE.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      this.#stale.faces = true;
    }
    /** 更新拿起来看的那张大图 */
    setFocusFace(canvas) {
      const gl = this.#gl;
      gl.bindTexture(gl.TEXTURE_2D, this.#focusFace);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FOCUS_FACE.width, FOCUS_FACE.height, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      this.#stale.focus = true;
    }
    #refreshMipmaps() {
      const gl = this.#gl;
      if (this.#stale.faces) {
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#faces);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      }
      if (this.#stale.focus) {
        gl.bindTexture(gl.TEXTURE_2D, this.#focusFace);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      this.#stale = { faces: false, focus: false };
    }
    /** frame 来自 Stage.frame()，另加 place、from（场景编号）与 veil（切换进度） */
    draw(frame) {
      const target = this.#target;
      if (!target) return;
      const gl = this.#gl;
      const showing = (place) => frame.place === place || frame.veil < 1 && frame.from === place;
      const shells = showing(FIREWORKS) ? this.#launch(frame) : null;
      if (showing(AURORA)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.#glowTarget.framebuffer);
        gl.viewport(0, 0, this.#glowTarget.width, this.#glowTarget.height);
        this.#paintSky(frame, shells, this.#glow, 1);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#multisampled?.framebuffer ?? target.framebuffer);
      gl.viewport(0, 0, target.width, target.height);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      this.#drawSky(frame, shells);
      if (shells) this.#drawFireworks(frame, shells);
      gl.enable(gl.DEPTH_TEST);
      if (frame.presence > 0.01) this.#drawDecor(frame);
      if (frame.morph < 0.4) this.#drawSprays(frame);
      this.#drawOrnaments(frame);
      if (frame.cardCount > 0) this.#drawCards(frame);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (frame.cardCount > 0) this.#drawThreads(frame);
      this.#drawParticles(frame);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      if (this.#multisampled) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.#multisampled.framebuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.framebuffer);
        gl.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      }
      this.#drawBloom(target);
      this.#composite(frame, target);
    }
    /** 这一刻天上有哪些烟花，写进着色器共用的缓冲 */
    #launch(frame) {
      const gl = this.#gl;
      const shells = shellsAt(frame.time, this.#width / this.#height, this.#colors);
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.#shells);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, shells.data);
      return shells;
    }
    #drawSky(frame, shells) {
      const gl = this.#gl;
      const fading = frame.veil < 1;
      this.#paintSky(frame, shells, this.#skies[fading ? frame.from : frame.place], 1);
      if (!fading) return;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.#paintSky(frame, shells, this.#skies[frame.place], frame.veil);
      gl.disable(gl.BLEND);
    }
    #paintSky(frame, shells, { program, uniforms }, veil) {
      const gl = this.#gl;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#year);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.#noise);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.#glowTarget.texture);
      gl.uniform1f(uniforms.uAspect, this.#width / this.#height);
      gl.uniform1f(uniforms.uIgnite, frame.ignite);
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.uniform1f(uniforms.uYaw, frame.yaw);
      gl.uniform1f(uniforms.uMorph, frame.morph);
      gl.uniform1f(uniforms.uBurst, frame.sinceBurst);
      gl.uniform2fv(uniforms.uBase, frame.base);
      gl.uniform2fv(uniforms.uStar, frame.star);
      gl.uniform1f(uniforms.uDim, frame.dim);
      gl.uniform4fv(uniforms.uPointer, frame.pointer);
      gl.uniform1f(uniforms.uPulse, frame.pulse);
      gl.uniform1f(uniforms.uVeil, veil);
      gl.uniform1f(uniforms.uScale, frame.scale);
      gl.uniform3fv(uniforms.uEye, frame.eye);
      gl.uniformMatrix4fv(uniforms.uView, false, frame.view);
      gl.uniform1i(uniforms.uYear, 0);
      gl.uniform1i(uniforms.uNoise, 1);
      gl.uniform1i(uniforms.uGlow, 2);
      if (shells) gl.uniform1i(uniforms.uBurstShells, shells.burst);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    #drawFireworks(frame, shells) {
      const showing = (frame.place === FIREWORKS ? frame.veil : 0) + (frame.from === FIREWORKS ? 1 - frame.veil : 0);
      const strength = showing * (1 - smooth(clamp01((frame.morph - 0.05) / 0.7)));
      if (strength <= 0) return;
      const gl = this.#gl;
      const uniforms = this.#use("fireworks");
      const [x, y, z] = frame.eye;
      const away = Math.hypot(x, z) || 1;
      const shore = [-x / away * SHORE - x, FLOOR - y, -z / away * SHORE - z];
      const inView = (row) => frame.view[row] * shore[0] + frame.view[row + 4] * shore[1] + frame.view[row + 8] * shore[2];
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.uniform1f(uniforms.uAspect, this.#width / this.#height);
      gl.uniform1f(uniforms.uGround, 0.5 + 0.5 * inView(1) / Math.max(-inView(2), 0.1) / HALF_FOV);
      gl.uniform1f(uniforms.uPixel, 1 / (this.#height * frame.scale));
      gl.uniform1f(uniforms.uScale, frame.scale);
      gl.uniform1f(uniforms.uStrength, strength * frame.dim);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      shells.stars.forEach((index, slot) => {
        gl.uniform1i(uniforms.uShell, slot);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, FIREWORK.corners, index === SHELLS - 1 ? FIREWORK.finale : FIREWORK.stars);
      });
      gl.disable(gl.BLEND);
    }
    #drawDecor(frame) {
      const gl = this.#gl;
      const { train, toys, fur, decor } = this.#counts;
      const triangles = (from, to) => gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4);
      const uniforms = this.#use("decor");
      gl.uniformMatrix4fv(uniforms.uViewProj, false, frame.viewProj);
      gl.uniform1f(uniforms.uPresence, frame.presence);
      gl.uniform3fv(uniforms.uEye, frame.eye);
      gl.uniform1f(uniforms.uIgnite, frame.ignite);
      gl.uniform1f(uniforms.uDim, frame.dim);
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.bindVertexArray(this.#arrays.decor);
      gl.uniform1i(uniforms.uShell, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(uniforms.uYaw, frame.yaw);
      triangles(0, train);
      gl.uniform1f(uniforms.uYaw, frame.yaw + frame.time * TRAIN_SPEED);
      triangles(train, toys);
      gl.uniform1f(uniforms.uYaw, frame.yaw);
      triangles(toys, fur);
      gl.disable(gl.BLEND);
      gl.uniform1i(uniforms.uShell, FUR_SHELLS);
      gl.drawElementsInstanced(gl.TRIANGLES, decor - fur, gl.UNSIGNED_INT, fur * 4, FUR_SHELLS);
    }
    #drawSprays(frame) {
      const gl = this.#gl;
      const uniforms = this.#use("sprays");
      gl.uniformMatrix4fv(uniforms.uViewProj, false, frame.viewProj);
      gl.uniform3fv(uniforms.uEye, frame.eye);
      gl.uniform1f(uniforms.uYaw, frame.yaw);
      gl.uniform1f(uniforms.uMorph, frame.morph);
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.uniform1f(uniforms.uIgnite, frame.ignite);
      gl.uniform1f(uniforms.uDim, frame.dim);
      gl.uniform1f(uniforms.uPulse, frame.pulse);
      gl.uniform1i(uniforms.uPlace, frame.place);
      gl.uniform1i(uniforms.uFrom, frame.from);
      gl.uniform1f(uniforms.uVeil, frame.veil);
      gl.bindVertexArray(this.#arrays.sprays);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.#counts.sprays);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    #drawOrnaments(frame) {
      const gl = this.#gl;
      const uniforms = this.#use("particles");
      gl.uniformMatrix4fv(uniforms.uView, false, frame.view);
      gl.uniformMatrix4fv(uniforms.uProj, false, frame.proj);
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.uniform1f(uniforms.uMorph, frame.morph);
      gl.uniform1f(uniforms.uBlast, frame.blast);
      gl.uniform1f(uniforms.uYaw, frame.yaw);
      gl.uniform1f(uniforms.uPixelScale, frame.pixelScale);
      gl.uniform1f(uniforms.uFocus, frame.focus);
      gl.uniform1f(uniforms.uAperture, frame.aperture);
      gl.uniform1f(uniforms.uMaxBlur, frame.maxBlur);
      gl.uniform1f(uniforms.uMaxPoint, this.#maxPoint);
      gl.uniform1f(uniforms.uDim, frame.dim);
      gl.uniform1f(uniforms.uGlow, frame.glow);
      gl.uniform1f(uniforms.uIgnite, frame.ignite);
      gl.uniform2fv(uniforms.uBursts, frame.bursts);
      gl.uniform4fv(uniforms.uPointer, frame.pointer);
      gl.uniform1f(uniforms.uPulse, frame.pulse);
      gl.bindVertexArray(this.#arrays.particles);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.drawArrays(gl.POINTS, this.#solid.first, this.#solid.count);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    #drawCards(frame) {
      const gl = this.#gl;
      this.#refreshMipmaps();
      const uniforms = this.#use("cards");
      gl.uniformMatrix4fv(uniforms.uViewProj, false, frame.viewProj);
      gl.uniform3fv(uniforms.uEye, frame.eye);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.#faces);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.#focusFace);
      gl.bindVertexArray(this.#arrays.cards);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffers.cards);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, frame.cards, 0, frame.cardCount * CARD_STRIDE);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, frame.cardCount);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    #drawThreads(frame) {
      const gl = this.#gl;
      const uniforms = this.#use("threads");
      gl.uniformMatrix4fv(uniforms.uViewProj, false, frame.viewProj);
      gl.bindVertexArray(this.#arrays.threads);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffers.threads);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, frame.threads, 0, frame.cardCount * THREAD_STRIDE);
      gl.drawArrays(gl.LINES, 0, frame.cardCount * 2);
    }
    /** 发光的粒子。uniform 在 #drawOrnaments 里已经设好 */
    #drawParticles(frame) {
      const gl = this.#gl;
      const uniforms = this.#use("particles");
      gl.bindVertexArray(this.#arrays.particles);
      const glowing = () => {
        for (const [first, count] of this.#glowing) gl.drawArrays(gl.POINTS, first, count);
      };
      for (const reflected of frame.morph < 1 ? [1, 0] : [0]) {
        gl.uniform1f(uniforms.uReflect, reflected);
        glowing();
      }
      if (frame.morph <= 0 || frame.morph >= 1) return;
      const trail = 0.2 * smooth(clamp01(Math.min(frame.morph, 1 - frame.morph) / 0.35));
      for (const step of [1, 2, 3]) {
        gl.uniform1f(uniforms.uMorph, clamp01(frame.morph + (frame.blast ? -0.016 : 0.016) * step));
        gl.uniform1f(uniforms.uDim, frame.dim * trail / step);
        glowing();
      }
    }
    /** 亮处逐级缩小，再逐级叠回来 */
    #drawBloom(scene) {
      const gl = this.#gl;
      const blur = (name, from, to) => {
        const uniforms = this.#use(name);
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.framebuffer);
        gl.viewport(0, 0, to.width, to.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        const small = from.width < to.width ? from : to;
        gl.uniform2f(uniforms.uHalf, 0.5 / small.width, 0.5 / small.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const levels = this.#bloom;
      blur("prefilter", scene, levels[0]);
      for (let i = 1; i < levels.length; i++) blur("down", levels[i - 1], levels[i]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = levels.length - 1; i > 0; i--) blur("up", levels[i], levels[i - 1]);
      gl.disable(gl.BLEND);
    }
    #composite(frame, scene) {
      const gl = this.#gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, scene.width, scene.height);
      const uniforms = this.#use("composite");
      gl.uniform2f(uniforms.uResolution, scene.width, scene.height);
      gl.uniform1f(uniforms.uBloomStrength, BLOOM.strength);
      gl.uniform2fv(uniforms.uStar, frame.star);
      gl.uniform1f(uniforms.uStarGlow, frame.glow * frame.dim);
      gl.uniform1f(uniforms.uBurst, frame.sinceBurst);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.#bloom[0].texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  // .parity-work/src/scene/stage.js
  var UP2 = [0, 1, 0];
  var VIEW = { height: 8.4, width: 5.2 };
  var LOOK_AT = -1;
  var PHOTO = { width: 0.82, height: 1.025 };
  var MORPH_SECONDS = { galaxy: 1.25, tree: 1.4, opening: 2.6 };
  var SPIN = 0.105;
  var IGNITE_SECONDS = 2;
  var ARRIVE_SECONDS = 5.2;
  var FOCUS_DISTANCE = 5.5;
  var ZOOM = { near: 0.42, far: 1.25 };
  var BURST_GLOW = 1.05;
  var LONG_AGO = -1e4;
  var clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  function between(from, to, t) {
    if (t <= 0) return from;
    if (t >= 1) return to;
    const up = normalize(mix(from.up, to.up, t), to.up);
    const right = mix(from.right, to.right, t);
    return {
      center: mix(from.center, to.center, t),
      right: normalize(subtract(right, scale(up, dot(right, up))), to.right),
      up,
      size: lerp(from.size, to.size, t)
    };
  }
  var pop = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  function inside(corners, x, y) {
    let side = 0;
    for (let i = 0; i < corners.length; i++) {
      const [ax, ay] = corners[i];
      const [bx, by] = corners[(i + 1) % corners.length];
      const turn = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
      if (turn === 0) continue;
      if (side !== 0 && turn !== side) return false;
      side = turn;
    }
    return true;
  }
  var Stage = class {
    /** tree 或 galaxy */
    mode = "tree";
    /** 片头期间先不点亮 */
    hold = false;
    /** 拿起来的是第几张，没有就是 -1 */
    focused = -1;
    /** 大图准备好了，换成清晰的那张 */
    sharpFace = false;
    /** 系统要求减少动态效果 */
    #still;
    #clock = 0;
    /** 画面里的时间，#still 时停住 */
    #time = 0;
    /** 0 是树，1 是星河 */
    #morph;
    #ignite;
    #arrival;
    #glow;
    #yaw = 0;
    #pitch = 0.12;
    #spin;
    /** 自动旋转倍数，手势和拖动速度不受影响。 */
    #rotationSpeed = globalThis.christmasSettings.speed;
    /** 手势指定的转速，null 是没有 */
    #steering = null;
    #grabbed = false;
    #fling = 0;
    #hovered = -1;
    #focusing = 0;
    #zoom = 1;
    #zoomTarget = 1;
    #rise = 0;
    #riseTarget = 0;
    #halfHeight = VIEW.height;
    #pulse = 0;
    #pulseTarget = 0;
    /** 最近两次爆闪的时刻，轮流用 */
    #burstAt = [LONG_AGO, LONG_AGO];
    #nextBurst = 0;
    #tilt = [0, 0];
    #tiltTarget = [0, 0];
    #pointer = [0, 0];
    #pointerTarget = [0, 0];
    #pointing = 0;
    #pointingTarget = 0;
    #stir = 0;
    #cards = [];
    /** 每张照片这一帧的姿态 */
    #poses = [];
    #eye = [0, 0, 1];
    #width = 1;
    #height = 1;
    // 每帧重复使用的缓冲
    #view = new Float32Array(16);
    #proj = new Float32Array(16);
    #viewProj = new Float32Array(16);
    #bursts = new Float32Array(2);
    #pointerData = new Float32Array(4);
    #cardData = new Float32Array(MAX_CARDS * CARD_STRIDE);
    #threadData = new Float32Array(MAX_CARDS * THREAD_STRIDE);
    constructor(still) {
      this.#still = still;
      this.#morph = still ? 0 : 1;
      this.#spin = still ? 0 : SPIN * this.#rotationSpeed;
      this.#glow = this.#ignite = this.#arrival = still ? 1 : 0;
    }
    layerOf(index) {
      return this.#cards[index]?.layer;
    }
    add(layer) {
      this.#cards.push({ layer, born: this.#clock, focus: 0, hover: 0 });
    }
    remove(index) {
      this.#hovered = -1;
      if (index === this.focused) this.release();
      else if (index < this.focused) this.focused--;
      this.#cards.splice(index, 1);
    }
    clear() {
      this.#hovered = -1;
      this.release();
      this.#cards = [];
    }
    /** 散开或聚拢，返回有没有变化。中途改主意时，从眼下的位置接着走 */
    setMode(mode) {
      if (this.mode === mode) return false;
      const now = clamp01(this.#ease(this.#morph));
      this.mode = mode;
      let [low, high] = now === 1 ? [1, 1] : [0, 1];
      for (let i = 0; i < 16; i++) {
        const middle = (low + high) / 2;
        if (this.#ease(middle) < now) low = middle;
        else high = middle;
      }
      this.#morph = (low + high) / 2;
      return true;
    }
    focus(index) {
      this.focused = index;
      this.sharpFace = false;
      this.#tiltTarget = [0, 0];
    }
    release() {
      this.focused = -1;
      this.sharpFace = false;
    }
    grab() {
      this.#grabbed = true;
      this.#fling = 0;
    }
    /** dx、dy 是占画面高度的比例 */
    drag(dx, dy, seconds) {
      const turn = dx * 3.2;
      this.#yaw += turn;
      this.#pitch = clamp(this.#pitch + dy * 1.2, -0.12, 0.5);
      if (seconds > 0) this.#fling = lerp(this.#fling, turn / seconds, 0.6);
    }
    /** 松手。停了一会儿再松就不甩出去 */
    letGo(idleSeconds) {
      this.#grabbed = false;
      this.#spin = idleSeconds > 0.08 ? 0 : clamp(this.#fling, -6, 6);
    }
    /** anchor 是指针在画面里的高度（-1 到 1），缩放时那一处不动 */
    zoom(by, anchor = 0) {
      const zoom = clamp(this.#zoomTarget * by, ZOOM.near, ZOOM.far);
      const limit = this.#halfHeight * Math.max(0, 1 - zoom);
      this.#riseTarget = clamp(this.#riseTarget + anchor * this.#halfHeight * (this.#zoomTarget - zoom), -limit, limit);
      this.#zoomTarget = zoom;
    }
    /** 音乐此刻的响度 */
    beat(level) {
      this.#pulseTarget = this.#still ? 0 : level;
    }
    steer(speed) {
      this.#steering = speed;
    }
    nudge(speed) {
      this.#spin += speed;
    }
    burst() {
      if (this.#still) return;
      this.#burstAt[this.#nextBurst] = this.#clock;
      this.#nextBurst = 1 - this.#nextBurst;
    }
    point(index) {
      this.#hovered = index;
    }
    tiltTowards(x, y) {
      this.#tiltTarget = [x, y];
    }
    hover(x, y) {
      const moved = Math.hypot(x - this.#pointerTarget[0], y - this.#pointerTarget[1]);
      if (!this.#still) this.#stir = Math.min(1.5, this.#stir + moved * 2.2);
      this.#pointerTarget = [x, y];
      this.#pointingTarget = 1;
    }
    hoverLeave() {
      this.#pointingTarget = 0;
    }
    /** 更新自动旋转目标速度，由原有阻尼平滑过渡。 */
    setRotationSpeed(speed) {
      this.#rotationSpeed = speed;
    }
    step(seconds) {
      const towards = (value, target, rate) => approach(value, target, rate, seconds);
      const towardsBoth = ([x, y], [tx, ty], rate) => [towards(x, tx, rate), towards(y, ty, rate)];
      this.#clock += seconds;
      if (!this.#still) this.#time += seconds;
      this.#arrival = Math.min(1, this.#arrival + seconds / ARRIVE_SECONDS);
      const left = (this.mode === "galaxy" ? 1 : 0) - this.#morph;
      const opening = this.mode === "tree" && this.#ignite === 0;
      this.#morph += Math.sign(left) * Math.min(Math.abs(left), seconds / (this.#still ? 0.8 : MORPH_SECONDS[opening ? "opening" : this.mode]));
      if (!this.#grabbed) {
        const idle = this.#still ? 0 : SPIN * this.#rotationSpeed * (1 + 0.7 * this.#morph);
        this.#spin = towards(this.#spin, this.#steering ?? idle, this.#steering === null ? 1.2 : 4);
        this.#yaw += this.#spin * seconds;
      }
      this.#cards.forEach((card, i) => {
        card.focus = towards(card.focus, i === this.focused ? 1 : 0, 5);
        card.hover = towards(card.hover, i === this.#hovered && this.focused < 0 ? 1 : 0, 12);
      });
      this.#focusing = towards(this.#focusing, this.focused >= 0 ? 1 : 0, 4);
      this.#pulse = towards(this.#pulse, this.#pulseTarget, this.#pulseTarget > this.#pulse ? 30 : 5);
      this.#zoom = towards(this.#zoom, this.#zoomTarget, 8);
      this.#rise = towards(this.#rise, this.#riseTarget, 8);
      this.#tilt = towardsBoth(this.#tilt, this.#tiltTarget, 6);
      this.#pointer = towardsBoth(this.#pointer, this.#pointerTarget, 8);
      this.#pointing = towards(this.#pointing, this.#pointingTarget, 3.5);
      this.#stir = towards(this.#stir, 0, 2.8);
      if (this.#ignite < 1 && this.#morph < 0.05 && !this.hold) {
        this.#ignite = Math.min(1, this.#ignite + seconds / IGNITE_SECONDS);
        if (this.#ignite === 1) this.burst();
      }
      const gathered = 1 - smooth(clamp01(this.#morph / 0.25));
      this.#glow = towards(this.#glow, (0.35 + 0.65 * gathered) * (this.#ignite === 1 ? 1 : 0.6), 2.5);
    }
    /** width、height 是画布像素，maxBlur 是虚化光斑的上限 */
    frame(width, height, maxBlur) {
      this.#width = width;
      this.#height = height;
      const aspect = width / height;
      const eased = this.#ease(this.#morph);
      const fit = Math.max(VIEW.height / HALF_FOV, VIEW.width / (HALF_FOV * aspect));
      const away = 1 - smooth(this.#arrival);
      this.#halfHeight = fit * HALF_FOV;
      const distance = fit * (1 - 0.24 * eased + 0.5 * away) * this.#zoom;
      const focusing = smooth(this.#focusing);
      const sway = this.#grabbed || this.#still ? 0 : this.#pointing * (1 - focusing * 0.7);
      const heading = this.#pointer[0] * 0.055 * sway;
      const pitch = this.#pitch + 0.28 * eased - 0.1 * away + this.#pointer[1] * 0.03 * sway;
      const target = [0, LOOK_AT + (this.#halfHeight - VIEW.height) * 0.8 + 2.4 * away + this.#rise, 0];
      const flat = Math.cos(pitch) * distance;
      this.#eye = [Math.sin(heading) * flat, LOOK_AT + Math.sin(pitch) * distance + this.#rise, Math.cos(heading) * flat];
      lookAt(this.#view, this.#eye, target, UP2);
      perspective(this.#proj, FOV, aspect, 0.1, 200);
      multiply(this.#viewProj, this.#proj, this.#view);
      this.#layCards(normalize(subtract(target, this.#eye)), aspect);
      this.#burstAt.forEach((at, i) => this.#bursts[i] = this.#clock - at);
      const sinceBurst = Math.min(...this.#bursts);
      this.#pointerData.set([...this.#pointer, this.#still ? 0 : this.#pointing, this.#still ? 0 : this.#stir]);
      return {
        view: this.#view,
        proj: this.#proj,
        viewProj: this.#viewProj,
        eye: this.#eye,
        time: this.#time,
        morph: this.#morph,
        blast: this.mode === "galaxy" ? 1 : 0,
        yaw: this.#yaw,
        glow: this.#glow * (1 + 0.45 * this.#pulse) + BURST_GLOW * Math.exp(-sinceBurst * 2.5),
        pulse: this.#pulse,
        ignite: this.#ignite,
        scale: (fit + SHORE) / (distance + SHORE),
        bursts: this.#bursts,
        sinceBurst,
        pointer: this.#pointerData,
        dim: 1 - 0.55 * focusing,
        base: this.#onScreen([0, FLOOR, 0]),
        star: this.#onScreen(this.#starPoint()),
        presence: 1 - smooth(clamp01(this.#morph / 0.5)),
        focus: lerp(distance, FOCUS_DISTANCE, focusing),
        aperture: lerp(0.012, 0.6, focusing),
        maxBlur,
        pixelScale: height / (2 * HALF_FOV),
        cards: this.#cardData,
        threads: this.#threadData,
        cardCount: this.#cards.length
      };
    }
    /** 画布上这一点压着第几张照片，没有返回 -1 */
    hit(x, y) {
      let found = -1;
      let nearest = Infinity;
      this.#poses.forEach((pose, i) => {
        const across = PHOTO.width * pose.size / 2;
        const along = PHOTO.height * pose.size / 2;
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ].map(([u, v]) => this.#project(add(pose.center, add(scale(pose.right, u * across), scale(pose.up, v * along)))));
        if (corners.includes(null) || !inside(corners, x, y)) return;
        const depth = Math.min(...corners.map((corner) => corner[2]));
        if (depth < nearest) [nearest, found] = [depth, i];
      });
      return found;
    }
    hitsStar(x, y, radius) {
      const star = this.#project(this.#starPoint());
      return star !== null && Math.hypot(star[0] - x, star[1] - y) < radius;
    }
    /** 离这一点最近、且在 radius 以内的照片，没有返回 -1 */
    nearest(x, y, radius) {
      let found = -1;
      let closest = radius;
      this.#poses.forEach((pose, i) => {
        const at = this.#project(pose.center);
        if (!at) return;
        const away = Math.hypot(at[0] - x, at[1] - y);
        if (away < closest) [closest, found] = [away, i];
      });
      return found;
    }
    #project(point) {
      return project(this.#viewProj, point, this.#width, this.#height);
    }
    /** 占画面的比例，原点在左下；看不见时放到画面外 */
    #onScreen(point) {
      const at = this.#project(point);
      return at ? [at[0] / this.#width, 1 - at[1] / this.#height] : [0.5, -1];
    }
    #ease(t) {
      return this.mode === "galaxy" ? burstEase(t) : gatherEase(t);
    }
    #starPoint() {
      return mix(STAR, [0, GALAXY.center, 0], clamp01(this.#ease(this.#morph)));
    }
    #layCards(forward, aspect) {
      const count = this.#cards.length;
      const held = this.#inHand(forward, aspect);
      this.#poses = this.#cards.map((card, i) => {
        const travelled = clamp01(this.#ease(clamp01((this.#morph - i / count * STAGGER) / (1 - STAGGER))));
        const popped = pop(clamp01((this.#clock - card.born) / 0.9));
        const hung = this.#onTree(i, count);
        const placed = between(between(hung, this.#inGalaxy(i, count), travelled), held, smooth(card.focus));
        const lift = smooth(card.hover) * (1 - card.focus);
        const towardsEye = normalize(subtract(this.#eye, placed.center));
        const pose = { ...placed, center: add(placed.center, scale(towardsEye, 0.5 * lift)), size: placed.size * popped * (1 + 0.16 * lift) };
        const shade = 1 - 0.6 * this.#focusing * (1 - card.focus);
        const light = (lerp(lerp(0.5, 0.56, travelled), 0.66, card.focus) + 0.1 * lift) * shade;
        const sharp = i === this.focused && this.sharpFace ? 1 : 0;
        this.#cardData.set(
          [...pose.center, ...scale(pose.right, PHOTO.width * pose.size), ...scale(pose.up, PHOTO.height * pose.size), card.layer, light, sharp, 0],
          i * CARD_STRIDE
        );
        const top = add(pose.center, scale(pose.up, PHOTO.height * pose.size / 2));
        const thread = (1 - clamp01(Math.max(travelled, card.focus) * 3)) * popped;
        this.#threadData.set([...top, thread, ...hung.anchor, thread], i * THREAD_STRIDE);
        return pose;
      });
    }
    /** 挂在树上，轻轻地晃；anchor 是挂线系在枝上的地方 */
    #onTree(i, count) {
      const e = 0.14 + 0.62 * ((i + 0.5) / count);
      const angle = i * GOLDEN_ANGLE + 0.9;
      const y = TREE.base + e * TREE.height;
      const lower = Math.max(0, e - (PHOTO.height + 0.35) / TREE.height);
      const radius = Math.max(treeRadius(lower), treeRadius(e)) + 0.3;
      const twist = Math.sin(this.#time * 0.35 + i * 2.3) * 0.1;
      const swing = Math.sin(this.#time * 0.7 + i * 1.7) * 0.04;
      const facing = [Math.cos(angle + twist), 0, Math.sin(angle + twist)];
      const right = rotateAround([facing[2], 0, -facing[0]], facing, swing);
      const up = rotateAround(UP2, facing, swing);
      const hook = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      const branch = treeRadius(Math.min(1, e + 0.05)) * 0.85;
      const turned = (v) => rotateY(v, this.#yaw);
      return {
        center: turned(subtract(hook, scale(up, PHOTO.height / 2 + 0.05))),
        right: turned(right),
        up: turned(up),
        size: 1,
        anchor: turned([Math.cos(angle) * branch, y + 0.45, Math.sin(angle) * branch])
      };
    }
    /** 环绕着星河，正面朝镜头 */
    #inGalaxy(i, count) {
      const radius = GALAXY.radius * (0.52 + 0.16 * (i * 0.618034 % 1));
      const angle = i / count * TAU + this.#yaw;
      const lift = ((i * 0.381966 + 0.25) % 1 - 0.5) * 6.4 + Math.sin(this.#time * 0.6 + i * 1.7) * 0.25;
      const center = [Math.sin(angle) * radius, GALAXY.center + lift, Math.cos(angle) * radius];
      const facing = normalize(subtract(this.#eye, center));
      const right = normalize(cross(UP2, facing), [1, 0, 0]);
      const swing = Math.sin(this.#time * 0.45 + i * 2.3) * 0.07;
      return { center, right: rotateAround(right, facing, swing), up: rotateAround(cross(facing, right), facing, swing), size: 1.3 };
    }
    /** 拿到眼前，跟着指针倾斜 */
    #inHand(forward, aspect) {
      const right = normalize(cross(forward, UP2), [1, 0, 0]);
      const up = cross(right, forward);
      const height = 2 * FOCUS_DISTANCE * HALF_FOV;
      const float2 = Math.sin(this.#time * 0.8) * 0.04;
      const tilted = rotateAround(right, up, this.#tilt[0] * 0.3);
      return {
        center: add(add(this.#eye, scale(forward, FOCUS_DISTANCE)), scale(up, height * 0.03 + float2)),
        right: tilted,
        up: rotateAround(up, tilted, this.#tilt[1] * 0.25),
        size: Math.min(height * 0.62 / PHOTO.height, height * aspect * 0.84 / PHOTO.width)
      };
    }
  };

  // .parity-work/src/sound/instruments.js
  var PARTIALS = [
    [1, 1, 1],
    [2, 0.45, 0.6],
    [3.01, 0.22, 0.4],
    [4.17, 0.1, 0.25]
  ];
  var SCALE = [84, 86, 88, 91, 93, 96, 98, 100, 103, 105, 108];
  var frequency = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
  var scalePitch = (step) => SCALE[Math.max(0, Math.min(10, Math.round(step)))];
  var panner = (context, pan) => context.createStereoPanner ? new StereoPannerNode(context, { pan }) : null;
  function musicBox(context, output, pitch, at, gain, decay) {
    for (const [ratio, level, length] of PARTIALS) {
      const end = at + decay * length;
      const oscillator = new OscillatorNode(context, { frequency: frequency(pitch) * ratio });
      const envelope = new GainNode(context, { gain: 0 });
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(gain * level, at + 4e-3);
      envelope.gain.exponentialRampToValueAtTime(1e-4, end);
      oscillator.connect(envelope).connect(output);
      oscillator.start(at);
      oscillator.stop(end + 0.02);
    }
  }
  function bell(context, output, pitch, at, gain, decay, pan) {
    const side = panner(context, pan);
    side?.connect(output);
    musicBox(context, side ?? output, pitch, at, gain, decay);
  }
  function whoosh(context, output, noise, at, { length, from, to, gain, q, peak = 0.35 }) {
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: "bandpass", Q: q });
    const envelope = new GainNode(context, { gain: 0 });
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + length * peak);
    envelope.gain.exponentialRampToValueAtTime(1e-4, at + length);
    source.connect(filter).connect(envelope).connect(output);
    source.start(at, Math.random() * 0.5);
    source.stop(at + length + 0.05);
  }
  function glitter(context, output, at, length, count, grain) {
    const rate = context.sampleRate;
    const buffer = context.createBuffer(2, Math.ceil(length * rate), rate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    for (let i = 0; i < count; i++) {
      const { at: when, step, length: ring, gain, pan } = grain();
      const start = Math.floor(when * rate);
      const samples = Math.min(Math.floor(ring * rate), left.length - start);
      const phase = TAU * frequency(scalePitch(step)) * (1 + (Math.random() - 0.5) * 6e-3) / rate;
      const leftGain = gain * Math.sqrt((1 - pan) / 2);
      const rightGain = gain * Math.sqrt((1 + pan) / 2);
      const fade = ring * rate * 0.22;
      for (let k = 0; k < samples; k++) {
        const wave = Math.min(1, k / 48) * Math.exp(-k / fade) * Math.sin(phase * k);
        left[start + k] += wave * leftGain;
        right[start + k] += wave * rightGain;
      }
    }
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(output);
    source.start(at);
  }
  var SLEIGH = { length: 0.09, gain: 0.035 };
  function sleighBell(context, output, noise, at) {
    const end = at + SLEIGH.length;
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: "highpass", Q: 0.8 });
    const envelope = new GainNode(context, { gain: 0 });
    filter.frequency.setValueAtTime(6500, at);
    filter.frequency.exponentialRampToValueAtTime(7500, end);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(SLEIGH.gain, at + 5e-3);
    envelope.gain.exponentialRampToValueAtTime(1e-4, end);
    source.connect(filter).connect(envelope).connect(output);
    source.start(at, Math.random());
    source.stop(end + 0.05);
  }

  // 《铃儿响叮当》的主歌与副歌，取自 H. R. Waite 编《College Songs》1887 年版第 70 页。
  // 每小节四拍。第一组为 [MIDI 音高, 拍长]，null 表示休止；第二组为八音盒伴奏。
  var verseBars = [
    [[[63, 0.5], [72, 0.5], [70, 0.5], [68, 0.5], [63, 1], [null, 0.5], [63, 0.25], [63, 0.25]], [56, 63, 68, 72]],
    [[[63, 0.5], [72, 0.5], [70, 0.5], [68, 0.5], [65, 1]], [56, 63, 65, 72]],
    [[[65, 0.5], [73, 0.5], [72, 0.5], [70, 0.5], [67, 1]], [58, 65, 51, 67]],
    [[[75, 0.5], [75, 0.5], [73, 0.5], [70, 0.5], [72, 1], [68, 0.5]], [51, 67, 56, 72]],
    [[[63, 0.5], [72, 0.5], [70, 0.5], [68, 0.5], [63, 1]], [56, 63, 68, 72]],
    [[[63, 0.5], [72, 0.5], [70, 0.5], [68, 0.5], [65, 1], [null, 0.5], [65, 0.5]], [56, 63, 65, 72]],
    [[[65, 0.5], [73, 0.5], [72, 0.5], [70, 0.5], [75, 0.5], [75, 0.5], [75, 0.5], [75, 0.5]], [58, 65, 51, 67]],
    [[[77, 0.5], [75, 0.5], [73, 0.5], [70, 0.5], [68, 1.5]], [51, 58, 56, 68]]
  ];
  var chorusBars = [
    [[[72, 0.5], [72, 0.5], [72, 1], [72, 0.5], [72, 0.5], [72, 1]], [56, 63, 68, 72]],
    [[[72, 0.5], [75, 0.5], [68, 0.75], [70, 0.25], [72, 1.5]], [56, 63, 68, 72]],
    [[[73, 0.5], [73, 0.5], [73, 0.75], [73, 0.25], [73, 0.5], [72, 0.5], [72, 0.5], [72, 0.25], [72, 0.25]], [49, 65, 56, 63]],
    [[[72, 0.5], [70, 0.5], [70, 0.5], [68, 0.5], [70, 0.5], [75, 1.5]], [51, 58, 63, 67]],
    [[[72, 0.5], [72, 0.5], [72, 1], [72, 0.5], [72, 0.5], [72, 1]], [56, 63, 68, 72]],
    [[[72, 0.5], [75, 0.5], [68, 0.75], [70, 0.25], [72, 1.5]], [56, 63, 68, 72]],
    [[[73, 0.5], [73, 0.5], [73, 0.75], [73, 0.25], [73, 0.5], [72, 0.5], [72, 0.5], [72, 0.25], [72, 0.25]], [49, 65, 56, 63]],
    [[[75, 0.5], [75, 0.5], [73, 0.5], [70, 0.5], [68, 1.5]], [51, 58, 56, 68]]
  ];
  var bars = [...verseBars, ...chorusBars];
  var notes = bars.flatMap(([melody, chord], index) => {
    const downbeat = index * 4;
    /** 公版谱本在副歌标注了更强的音量和铃声。 */
    const chorus = index >= verseBars.length;
    let beat = downbeat;
    const lead = melody.flatMap(([pitch, duration]) => {
      const at = beat;
      beat += duration;
      // 休止符推进拍数，不发声；雪橇铃只在副歌重拍响起。
      if (pitch === null) return [];
      const accent = at % 2 === 0;
      const gain = accent ? 0.15 : 0.12;
      return [{ pitch: pitch + 12, beat: at, gain: chorus ? gain : gain * 0.78, decay: 0.85 + duration * 0.32, pulse: chorus && accent }];
    });
    const accompaniment = chord.map((pitch, position) => ({
      pitch,
      beat: downbeat + position,
      gain: position === 0 ? 0.06 : 0.035,
      decay: 1.35
    }));
    return [...lead, ...accompaniment].sort((a, b) => a.beat - b.beat);
  });
  // 按参考站顺序收录已核验公版谱本的曲目；1935 年版《祝你圣诞快乐》暂不收录。
  // 放慢八音盒的拍速，让密集的铃音有更多时间衰减。
  var CAROLS = [{ bpm: 108, sleigh: true, notes, length: bars.length * 4 }];

  // .parity-work/src/sound/mixer.js
  var PAUSE_BEATS = 4;
  var AHEAD = 0.3;
  var TICK = 80;
  var LEVEL = { window: 256, floor: 0.02, forget: 0.995 };
  var CarolPlayer = class {
    #context;
    #output;
    #noise;
    #timer = 0;
    #song = 0;
    #next = 0;
    #startAt = 0;
    constructor(context, output, noise) {
      this.#context = context;
      this.#output = output;
      this.#noise = noise;
    }
    start() {
      if (this.#timer) return;
      this.#next = 0;
      this.#startAt = this.#context.currentTime + 0.15;
      this.#schedule();
      this.#timer = setInterval(() => this.#schedule(), TICK);
    }
    stop() {
      clearInterval(this.#timer);
      this.#timer = 0;
    }
    #schedule() {
      const { bpm, sleigh, notes: notes2, length } = CAROLS[this.#song];
      const until = this.#context.currentTime + AHEAD;
      const beat = 60 / bpm;
      for (; this.#next < notes2.length; this.#next++) {
        const note = notes2[this.#next];
        const at = this.#startAt + note.beat * beat;
        if (at > until) return;
        musicBox(this.#context, this.#output, note.pitch, at, note.gain, note.decay);
        if (sleigh && note.pulse) sleighBell(this.#context, this.#output, this.#noise, at);
      }
      this.#next = 0;
      this.#startAt += length * beat;
      this.#song = (this.#song + 1) % CAROLS.length;
      this.#startAt += PAUSE_BEATS * beat;
    }
  };
  var Mixer = class {
    context = new AudioContext();
    music;
    effects;
    carols;
    noise;
    #analyser;
    #samples = new Float32Array(LEVEL.window);
    #peak = LEVEL.floor;
    constructor() {
      const context = this.context;
      const soften = new BiquadFilterNode(context, { type: "lowpass", frequency: 7500 });
      const hall = new ConvolverNode(context, { buffer: this.#noiseBuffer(3.2, 3.2) });
      const send = new GainNode(context, { gain: 0.42 });
      this.#analyser = new AnalyserNode(context, { fftSize: LEVEL.window });
      this.music = new GainNode(context, { gain: 0 });
      this.effects = new GainNode(context, { gain: 0.9 });
      this.noise = this.#noiseBuffer(1, 0);
      this.music.connect(this.#analyser);
      for (const bus of [this.music, this.effects]) {
        bus.connect(soften);
        bus.connect(send);
      }
      send.connect(hall).connect(soften).connect(context.destination);
      this.carols = new CarolPlayer(context, this.music, this.noise);
    }
    /** 音乐此刻的响度，0 到 1 */
    level() {
      this.#analyser.getFloatTimeDomainData(this.#samples);
      const loudness = Math.sqrt(this.#samples.reduce((sum, sample) => sum + sample * sample, 0) / this.#samples.length);
      this.#peak = Math.max(LEVEL.floor, loudness, this.#peak * LEVEL.forget);
      return loudness / this.#peak;
    }
    /** decay 为 0 是持续的噪声，越大衰减越快，用作混响 */
    #noiseBuffer(seconds, decay) {
      const { sampleRate } = this.context;
      const length = Math.round(sampleRate * seconds);
      const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
      for (let channel = 0; channel < 2; channel++) {
        const samples = buffer.getChannelData(channel);
        for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
      }
      return buffer;
    }
  };

  // .parity-work/src/sound/sound.js
  var Sound = class {
    /** 首次交互后才创建的音频上下文和混音总线。 */
    #mixer;
    /** 用户导入的音乐文件。 */
    #track;
    /** 解码后的自选曲目，播放时可直接复用。 */
    #buffer;
    /** 正在播放的自选曲目节点。 */
    #source;
    /** 音乐开关状态。 */
    #playing = false;
    /** 独立于音乐的音效开关。 */
    #effects = globalThis.christmasSettings.effects !== "off";
    /** 聚焦带声音的视频时压低背景音乐。 */
    #ducked = false;
    /** 区分连续选择的文件，避免较慢的解码覆盖新选择。 */
    #selection = 0;
    /** 返回当前是否已选自定义音乐。 */
    get custom() {
      return Boolean(this.#track);
    }
    /** 返回背景音乐开关。 */
    get playing() {
      return this.#playing;
    }
    /** 返回音效开关。 */
    get effects() {
      return this.#effects;
    }
    /** 验证和缓存自定义音频。恢复时延迟创建 AudioContext 到第一次点击。 */
    async setTrack(file, validate = true) {
      const selection = ++this.#selection;
      let decoded;
      if (validate) {
        this.#mixer ??= new Mixer();
        decoded = await this.#mixer.context.decodeAudioData(await file.arrayBuffer());
      }
      if (selection !== this.#selection) return;
      this.stop();
      this.#track = file;
      this.#buffer = decoded;
    }
    /** 清掉自定义曲目，恢复实时八音盒。 */
    async clearTrack() {
      this.#selection++;
      this.stop();
      this.#track = void 0;
      this.#buffer = void 0;
    }
    /** 取得浏览器播放许可，首次操作时可以在树还未画好之前解锁声音。 */
    async unlock() {
      this.#mixer ??= new Mixer();
      const { context } = this.#mixer;
      if (context.state !== "running") await context.resume();
    }
    /** 从用户交互启动音频，再播放自定义曲目或调度八音盒。 */
    async start() {
      if (this.#playing) return;
      this.#mixer ??= new Mixer();
      const { context, music, carols } = this.#mixer;
      const selection = this.#selection;
      this.#playing = true;
      try {
        await this.unlock();
        if (!this.#playing || selection !== this.#selection) return;
        if (this.#track) {
          const buffer = this.#buffer ?? await context.decodeAudioData(await this.#track.arrayBuffer());
          if (!this.#playing || selection !== this.#selection) return;
          this.#buffer = buffer;
          this.#source = new AudioBufferSourceNode(context, { buffer, loop: true });
          this.#source.connect(music);
          this.#source.start();
        } else if (this.#playing) {
          carols.start();
        }
        this.duck(this.#ducked);
      } catch (error) {
        this.stop();
        throw error;
      }
    }
    /** 淡出音乐，保留独立的互动音效。 */
    stop() {
      this.#playing = false;
      if (!this.#mixer) return;
      this.duck(this.#ducked);
      this.#mixer.carols.stop();
      this.#source?.stop(this.#mixer.context.currentTime + 0.12);
      this.#source = void 0;
    }
    /** 页面隐藏时暂停音频时钟，恢复时沿用原播放位置。 */
    suspend(hidden) {
      if (!this.#mixer) return;
      const { context } = this.#mixer;
      (hidden ? context.suspend() : context.resume()).catch(() => {
      });
    }
    /** 返回音量包络，供树上灯光联动。 */
    level() {
      return this.#playing ? this.#mixer?.level() ?? 0 : 0;
    }
    /** 平滑调整音乐总线，避免视频和背景音乐抢声音。 */
    duck(audible) {
      this.#ducked = audible;
      if (!this.#mixer) return;
      const { context, music } = this.#mixer;
      music.gain.setTargetAtTime(this.#playing ? audible ? 0.12 : this.custom ? 0.52 : 0.84 : 0, context.currentTime, 0.045);
    }
    /** 更新并记住音效开关。 */
    async setEffects(on) {
      this.#effects = on;
      globalThis.christmasSettings.effects = on ? "on" : "off";
    }
    /** 在实际交互时启动音效总线，并等待浏览器允许播放。 */
    #effect(play) {
      if (!this.#effects) return;
      try {
        this.#mixer ??= new Mixer();
        const { context, effects, noise } = this.#mixer;
        context.resume().then(() => play(context, effects, noise, context.currentTime + 0.025)).catch(() => {
        });
      } catch {
      }
    }
    /** 散成星河时播放向外滑落的风声。 */
    scatter() {
      this.#effect((context, output, noise, at) => whoosh(context, output, noise, at, { length: 0.9, from: 1600, to: 340, gain: 0.07, q: 0.8 }));
    }
    /** 聚为树形时播放上扬的风声。 */
    gather() {
      this.#effect((context, output, noise, at) => whoosh(context, output, noise, at, { length: 0.8, from: 340, to: 1400, gain: 0.065, q: 0.9 }));
    }
    /** 点星星时合成一蓬左右散开的细铃声。 */
    sparkle() {
      this.#effect((context, output, _noise, at) => glitter(context, output, at, 1.5, 110, () => ({
        at: Math.random() ** 1.8,
        step: Math.random() * 10,
        length: 0.1 + Math.random() * 0.32,
        gain: 0.011,
        pan: Math.random() * 2 - 1
      })));
    }
    /** 照片移向镜头时发出轻微的高音。 */
    pick() {
      this.#effect((context, output, _noise, at) => bell(context, output, 88, at, 0.05, 0.55, -0.28));
    }
    /** 照片缩回时用低一些的铃音作回应。 */
    drop() {
      this.#effect((context, output, _noise, at) => bell(context, output, 81, at, 0.035, 0.46, 0.28));
    }
  };

  // .parity-work/src/ui/messages.js
  var MESSAGES = {
    loading: "正在唤醒摄像头和手势模型",
    ready: "对着镜头伸出一只手",
    insecure: "手势需要通过 HTTPS 打开",
    denied: "没有摄像头权限，可以在地址栏旁打开",
    missing: "没有找到摄像头",
    model: "手势模型没加载出来，稍后再试",
    unreadable: "这个文件读不出来，换一个试试",
    tooLarge: "视频太大了，挑一段短一点的",
    full: `最多挂 ${MAX_CARDS} 张`,
    music: "换上了你的音乐",
    musicBlocked: "音乐换好了，在「声音」里打开音乐",
    musicDefault: "换回了八音盒",
    clean: "界面已隐藏，按 H 或把指针移到右下角恢复",
    cleanTouch: "界面已隐藏，点右下角恢复",
    musicUnreadable: "这首音乐放不了，换一首试试",
    musicFormat: "音乐只支持 MP3、M4A、AAC、WAV",
    added: (count) => `挂上了 ${count} 张`
  };

  // .parity-work/src/ui/pointer.js
  var TAP_DISTANCE = 6;
  var WHEEL_SPEED = 12e-4;
  var Pointer = class {
    #canvas;
    #stage;
    #onTap;
    /** 正在拖动的那根手指或鼠标 */
    #dragging = null;
    #touches = /* @__PURE__ */ new Map();
    /** 鼠标停在画布的哪里，占宽高的比例；不在画布上时是 null */
    hovering = null;
    constructor(canvas, stage, onTap, signal) {
      this.#canvas = canvas;
      this.#stage = stage;
      this.#onTap = onTap;
      const on = (type, handler, options) => canvas.addEventListener(type, handler, { signal, ...options });
      on("pointerdown", (event) => this.#down(event));
      on("pointermove", (event) => this.#move(event));
      on("pointerup", (event) => this.#up(event));
      on("pointercancel", (event) => {
        this.#touches.delete(event.pointerId);
        this.#abandon();
      });
      on("pointerleave", () => this.leave());
      on("wheel", (event) => this.#wheel(event), { passive: false });
    }
    leave() {
      this.hovering = null;
      this.#stage.hoverLeave();
    }
    /** 事件在画布上的位置，占宽高的比例 */
    #at(event) {
      const { left, top, width, height } = this.#canvas.getBoundingClientRect();
      return width && height ? [(event.clientX - left) / width, (event.clientY - top) / height] : null;
    }
    #down(event) {
      if (event.pointerType === "touch") {
        this.#touches.set(event.pointerId, [event.clientX, event.clientY]);
        if (this.#touches.size === 2) this.#abandon();
      }
      if (!event.isPrimary || this.#touches.size > 1) return;
      this.#canvas.setPointerCapture(event.pointerId);
      this.hovering = null;
      this.#dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, travel: 0 };
      this.#stage.grab();
    }
    #move(event) {
      if (this.#pinch(event)) return;
      const drag = this.#dragging;
      if (drag?.id !== event.pointerId) return this.#hover(event);
      const height = this.#canvas.clientHeight || 1;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      this.#stage.drag(dx / height, dy / height, (event.timeStamp - drag.at) / 1e3);
      Object.assign(drag, { x: event.clientX, y: event.clientY, at: event.timeStamp, travel: drag.travel + Math.hypot(dx, dy) });
    }
    #up(event) {
      this.#touches.delete(event.pointerId);
      const drag = this.#dragging;
      if (drag?.id !== event.pointerId) return;
      this.#dragging = null;
      this.#stage.letGo((event.timeStamp - drag.at) / 1e3);
      if (drag.travel < TAP_DISTANCE) this.#onTap(this.#at(event));
    }
    /** 不拖了，也不算点 */
    #abandon() {
      if (!this.#dragging) return;
      this.#dragging = null;
      this.#stage.letGo(1);
    }
    #spread() {
      const [a, b] = this.#touches.values();
      return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    }
    #pinch(event) {
      if (!this.#touches.has(event.pointerId)) return false;
      const before = this.#spread();
      this.#touches.set(event.pointerId, [event.clientX, event.clientY]);
      const after = this.#spread();
      if (!before || !after) return false;
      this.#stage.zoom(before / after);
      return true;
    }
    #hover(event) {
      const at = event.pointerType === "mouse" && this.#at(event);
      if (!at) return;
      this.hovering = at;
      const [x, y] = [at[0] * 2 - 1, at[1] * 2 - 1];
      this.#stage.hover(x, -y);
      if (this.#stage.focused >= 0) this.#stage.tiltTowards(x, y);
    }
    #wheel(event) {
      event.preventDefault();
      const at = this.#at(event);
      if (at && this.#stage.focused < 0) this.#stage.zoom(Math.exp(event.deltaY * WHEEL_SPEED), 1 - at[1] * 2);
    }
  };

  // .parity-work/src/ui/xmas-tree.js
  var MAX_PIXEL_RATIO = 2;
  var MAX_VIDEO = 80 * 1024 * 1024;
  var STAR_REACH = 0.07;
  var HAND_REACH = 0.24;
  var STEER = { dead: 0.16, speed: 1.8 };
  var NOTICE_MS = 2800;
  var DETAIL = {
    fine: { density: 1, videos: 6, blur: 34 },
    coarse: { density: 0.55, videos: 3, blur: 20 }
  };
  var VEIL_SECONDS = { normal: 1.9, hurried: 0.5 };
  var PALETTE_RATE = 3.2;
  var XmasTree = class extends HTMLElement {
    static observedAttributes = ["data-theme", "data-palette"];
    #still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    #touch = matchMedia("(pointer: coarse)").matches;
    #detail = DETAIL[this.#touch ? "coarse" : "fine"];
    #stage = new Stage(this.#still);
    #sound = new Sound();
    #canvas = null;
    #renderer = null;
    #gallery = null;
    #pointer = null;
    #listeners = null;
    /** 屏幕上的调色板与要变成的调色板 */
    #palette = null;
    #paletteTarget = null;
    /** 背景从 #from 换到 #place，#veil 从 0 走到 1 */
    #place = 0;
    #from = 0;
    #veil = 1;
    #hand = null;
    #gesture = "none";
    /** 照片是手势拿起来的，松开就放回 */
    #pinching = false;
    #animation = 0;
    #lastTime = 0;
    #noticeTimer = 0;
    /** 等待浏览器允许自动播放时使用的可撤销监听。 */
    #autoplay;
    attributeChangedCallback() {
      this.#applyTheme();
    }
    async connectedCallback() {
      this.#showCountdown();
      this.#press("effects", this.#sound.effects);
      this.#canvas = this.querySelector("[data-tree-canvas]");
      if (!this.#canvas) return;
      const autoplay = this.#waitForAutoplay();
      const fonts = loadCardFonts().catch(() => {
      });
      this.#renderer = await Renderer.create(this.#canvas, createParticles(this.#detail.density, FLAMES));
      if (!this.#renderer) {
        this.dataset.fallback = "";
        this.#cancelAutoplay();
        return;
      }
      if (!this.#palette) this.#applyTheme();
      this.#renderer.setPalette(this.#palette);
      const gallery = new Gallery(this.#stage, this.#renderer, this.#still ? 0 : this.#detail.videos);
      this.#gallery = gallery;
      new ResizeObserver(() => this.#resize()).observe(this.#canvas);
      this.#resize();
      this.#listen();
      this.#start();
      if ("opening" in this.dataset) {
        this.#stage.hold = true;
        this.addEventListener("xmas-opening-end", () => this.#stage.hold = false, { once: true });
      }
      this.dataset.ready = "";
      gallery.enqueue(() => gallery.restore(fonts));
      try {
        const track = await loadTrack();
        if (track) await this.#sound.setTrack(track, false);
        this.toggleAttribute("data-track", this.#sound.custom);
      } catch {
      }
      // 等待本地曲目加载完成再开始播放，避免先放八音盒再切歌。
      if (autoplay) void autoplay.then((allowed) => {
        if (!allowed || !this.#autoplay || !this.isConnected) return;
        this.#cancelAutoplay();
        return this.#startMusic().catch(() => {});
      });
    }
    disconnectedCallback() {
      this.#stop();
      this.#cancelAutoplay();
      this.#listeners?.abort();
      this.#hand?.stop();
      this.#sound.stop();
      this.#gallery?.suspend(true);
    }
    #listen() {
      this.#listeners = new AbortController();
      const { signal } = this.#listeners;
      this.#pointer = new Pointer(this.#canvas, this.#stage, (at) => this.#tap(at), signal);
      this.addEventListener("click", (event) => this.#click(event), { signal });
      this.addEventListener("christmas-speed", (event) => this.#stage.setRotationSpeed(event.detail), { signal });
      addEventListener("keydown", (event) => this.#keydown(event), { signal });
      document.addEventListener("fullscreenchange", () => this.#press("fullscreen", document.fullscreenElement === this), { signal });
      document.addEventListener(
        "visibilitychange",
        () => {
          if (document.hidden) this.#stop();
          else this.#start();
          this.#sound.suspend(document.hidden);
          this.#gallery.suspend(document.hidden);
        },
        { signal }
      );
      const caption = this.querySelector("[data-caption-input]");
      caption?.addEventListener(
        "input",
        () => {
          const layer = this.#stage.layerOf(this.#stage.focused);
          if (layer !== void 0) this.#gallery.enqueue(() => this.#gallery.setCaption(layer, caption.value));
        },
        { signal }
      );
      caption?.addEventListener("keydown", (event) => event.key === "Enter" && caption.blur(), { signal });
      for (const input of this.querySelectorAll("[data-upload-input], [data-music-input]"))
        input.addEventListener(
          "change",
          () => {
            const files = [...input.files];
            input.value = "";
            this.#receive(files);
          },
          { signal }
        );
      this.addEventListener(
        "dragover",
        (event) => {
          if (!event.dataTransfer?.types.includes("Files")) return;
          event.preventDefault();
          this.dataset.drop = "";
        },
        { signal }
      );
      this.addEventListener(
        "dragleave",
        (event) => {
          if (!(event.relatedTarget instanceof Node && this.contains(event.relatedTarget))) delete this.dataset.drop;
        },
        { signal }
      );
      this.addEventListener(
        "drop",
        (event) => {
          event.preventDefault();
          delete this.dataset.drop;
          this.#receive([...event.dataTransfer?.files ?? []]);
        },
        { signal }
      );
    }
    // 每一帧
    #start() {
      if (this.#animation) return;
      this.#lastTime = performance.now();
      this.#animation = requestAnimationFrame(this.#tick);
    }
    #stop() {
      cancelAnimationFrame(this.#animation);
      this.#animation = 0;
    }
    #tick = (time) => {
      const seconds = Math.min((time - this.#lastTime) / 1e3, 0.05);
      this.#lastTime = time;
      this.#followHand(time);
      this.#stage.beat(this.#sound.level());
      this.#stage.step(seconds);
      this.#fadePalette(seconds);
      this.#fadeScene(seconds);
      this.#gallery.refresh(time);
      const { width, height } = this.#canvas;
      const frame = this.#stage.frame(width, height, this.#detail.blur * this.#pixelRatio);
      this.#renderer.draw({ ...frame, place: this.#place, from: this.#from, veil: smooth(this.#veil) });
      this.#highlight();
      this.#animation = requestAnimationFrame(this.#tick);
    };
    get #pixelRatio() {
      return Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    }
    #resize() {
      const { width, height } = this.#canvas.getBoundingClientRect();
      if (width && height) this.#renderer.resize(Math.round(width * this.#pixelRatio), Math.round(height * this.#pixelRatio));
    }
    // 主题与背景
    #applyTheme() {
      const { data: data2, card, css: css2 } = themeOf(this.dataset.theme, this.dataset.palette);
      setCardColors(card);
      for (const name of ["--gold", "--sky-a", "--sky-b"]) {
        if (css2) this.style.setProperty(name, css2[name]);
        else this.style.removeProperty(name);
      }
      this.#paletteTarget = data2;
      if (!this.#palette) {
        this.#palette = data2.slice();
        this.#renderer?.setPalette(this.#palette);
      }
      this.#gallery?.retheme();
    }
    #fadePalette(seconds) {
      const target = this.#paletteTarget;
      if (!target) return;
      const palette = this.#palette;
      const step = 1 - Math.exp(-seconds * PALETTE_RATE);
      let furthest = 0;
      for (let i = 0; i < palette.length; i++) {
        const left = target[i] - palette[i];
        palette[i] += left * step;
        furthest = Math.max(furthest, Math.abs(left));
      }
      if (furthest < 1e-4) {
        palette.set(target);
        this.#paletteTarget = null;
      }
      this.#renderer.setPalette(palette);
    }
    #fadeScene(seconds) {
      const wanted = Math.max(0, PLACES.indexOf(this.dataset.scene));
      const waiting = wanted !== this.#place && this.#renderer.prepare(wanted);
      this.#veil = this.#still ? 1 : Math.min(1, this.#veil + seconds / (waiting ? VEIL_SECONDS.hurried : VEIL_SECONDS.normal));
      if (!waiting || this.#veil < 1) return;
      this.#from = this.#place;
      this.#place = wanted;
      this.#veil = this.#still ? 1 : 0;
    }
    // 指针与键盘
    /** 占宽高的比例换成画布像素 */
    #toPixels([x, y]) {
      return [x * this.#canvas.width, y * this.#canvas.height];
    }
    #onStar(pixels) {
      return this.#stage.hitsStar(...pixels, this.#canvas.height * STAR_REACH);
    }
    /** 指针下的照片抬起来，树也在转，所以每帧都要看 */
    #highlight() {
      if (this.#hand) return;
      const at = this.#pointer.hovering && this.#stage.focused < 0 ? this.#toPixels(this.#pointer.hovering) : null;
      const index = at ? this.#stage.hit(...at) : -1;
      this.#stage.point(index);
      this.#gallery.prefetch(index);
      this.toggleAttribute("data-hot", index >= 0 || at !== null && this.#onStar(at));
    }
    #tap(at) {
      if (this.#stage.focused >= 0) return this.#putBack();
      if (!at) return;
      const pixels = this.#toPixels(at);
      const index = this.#stage.hit(...pixels);
      if (index >= 0) this.#pickUp(index);
      else if (this.#onStar(pixels)) this.#sparkle();
    }
    #keydown(event) {
      if (!("ready" in this.dataset) || event.target instanceof HTMLInputElement) return;
      if (event.key === "Escape") this.#putBack();
      else if (event.key === "h" || event.key === "H") this.#toggleClean();
      else if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        this.#toggleMode();
      } else if (event.key === "ArrowLeft") this.#stage.nudge(-1.2);
      else if (event.key === "ArrowRight") this.#stage.nudge(1.2);
    }
    // 按钮
    /** data-action 对应的动作；分享链接、分享文件与祝福语在 runtime.js */
    #actions = {
      mode: () => this.#toggleMode(),
      upload: () => this.querySelector("[data-upload-input]").click(),
      gesture: () => this.#toggleHand(),
      music: () => this.#toggleMusic(),
      effects: () => this.#toggleEffects(),
      track: () => this.querySelector("[data-music-input]").click(),
      "default-track": () => this.#restoreTrack(),
      fullscreen: () => this.#toggleFullscreen(),
      clean: () => this.#toggleClean(),
      lens: () => this.#toggleLens(),
      release: () => this.#putBack(),
      remove: () => this.#takeDown()
    };
    #click(event) {
      const button = event.target instanceof Element && event.target.closest("[data-action]");
      if (button) this.#actions[button.dataset.action]?.();
    }
    #press(action, on) {
      this.querySelector(`[data-action="${action}"]`)?.setAttribute("aria-pressed", String(on));
    }
    /** keep 为真时一直留着，等下一条提示替换 */
    #notify(text, keep2 = false) {
      const toast = this.querySelector("[data-toast]");
      if (!toast) return;
      toast.textContent = text;
      this.dataset.notice = "";
      clearTimeout(this.#noticeTimer);
      if (!keep2) this.#noticeTimer = setTimeout(() => delete this.dataset.notice, NOTICE_MS);
    }
    /** 12 月里显示离圣诞还有几天 */
    #showCountdown() {
      const label = this.querySelector("[data-countdown]");
      const now = /* @__PURE__ */ new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const days = Math.round((new Date(now.getFullYear(), 11, 25) - today) / 864e5);
      if (label && days >= 0 && days <= 31) label.textContent = days === 0 ? "圣诞快乐" : `还有 ${days} 天`;
    }
    async #toggleFullscreen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await this.requestFullscreen();
      } catch {
      }
    }
    #toggleClean() {
      const clean = this.toggleAttribute("data-clean");
      this.#press("clean", clean);
      this.querySelector("[popover]:popover-open")?.hidePopover();
      if (clean) this.#notify(this.#touch ? MESSAGES.cleanTouch : MESSAGES.clean);
    }
    #toggleLens() {
      const show = this.dataset.lens === "off";
      if (show) delete this.dataset.lens;
      else this.dataset.lens = "off";
      this.#press("lens", show);
    }
    // 树与照片
    #setMode(mode) {
      if (!this.#stage.setMode(mode)) return;
      this.dataset.mode = mode;
      if (mode === "galaxy") this.#sound.scatter();
      else this.#sound.gather();
    }
    #toggleMode() {
      this.#setMode(this.#stage.mode === "tree" ? "galaxy" : "tree");
    }
    #sparkle() {
      this.#stage.burst();
      this.#sound.sparkle();
    }
    #pickUp(index) {
      const gallery = this.#gallery;
      const kind = gallery.kindAt(index);
      if (!kind) return;
      this.dataset.focus = kind;
      const caption = this.querySelector("[data-caption-input]");
      if (caption) caption.value = gallery.captionAt(index) ?? "";
      gallery.focus(index);
      this.#sound.pick();
      this.#sound.duck(gallery.audible);
    }
    #putBack() {
      if ("focus" in this.dataset) this.#sound.drop();
      this.#pinching = false;
      this.#gallery.release();
      delete this.dataset.focus;
      this.#sound.duck(false);
    }
    #takeDown() {
      const layer = this.#stage.layerOf(this.#stage.focused);
      this.#putBack();
      if (layer !== void 0) this.#gallery.enqueue(() => this.#gallery.remove(layer));
    }
    /** 收下选中或拖进来的文件：音乐换成背景音乐，照片和视频挂上树 */
    #receive(files) {
      this.#gallery.enqueue(async () => {
        const music = files.filter((file) => file.type.startsWith("audio/")).at(-1);
        if (music) await this.#changeTrack(music);
        const pictures = files.filter((file) => /^(image|video)\//.test(file.type));
        if (pictures.length) await this.#hang(pictures);
      });
    }
    async #hang(files) {
      const gallery = this.#gallery;
      const { room } = gallery;
      if (room <= 0) return this.#notify(MESSAGES.full);
      const fitting = files.filter((file) => !file.type.startsWith("video/") || file.size <= MAX_VIDEO);
      const photos = [];
      for (const file of fitting.slice(0, room)) {
        try {
          photos.push(await toPhoto(file));
        } catch {
        }
      }
      this.#putBack();
      const hung = photos.length ? await gallery.add(photos) : 0;
      const tooLarge = fitting.length < files.length && MESSAGES.tooLarge;
      if (!hung) return this.#notify(tooLarge || MESSAGES.unreadable);
      const full = fitting.length > room && MESSAGES.full;
      this.#notify([MESSAGES.added(hung), tooLarge || full].filter(Boolean).join("，"));
    }
    // 声音
    /** 优先尝试自动播放；若浏览器要求交互，在第一次点按或按键时解锁。 */
    #waitForAutoplay() {
      if (!globalThis.christmasSettings.musicOn) return;
      this.#autoplay = new AbortController();
      const { signal } = this.#autoplay;
      return new Promise((resolve) => {
        const resume = () => this.#sound.unlock().then(() => resolve(!signal.aborted), () => {});
        const interact = (event) => {
          if (event.target instanceof Element && event.target.closest('[data-action="music"], [data-action="track"], [data-action="default-track"]')) return;
          void resume();
        };
        signal.addEventListener("abort", () => resolve(false), { once: true });
        addEventListener("pointerup", interact, { signal, capture: true });
        addEventListener("keydown", interact, { signal, capture: true });
        void resume();
      });
    }
    /** 用户手动播放、停止或换曲后，由用户的操作决定播放状态。 */
    #cancelAutoplay() {
      this.#autoplay?.abort();
      this.#autoplay = void 0;
    }
    async #changeTrack(file) {
      if (!/\.(mp3|m4a|aac|wav)$/i.test(file.name) && !/^audio\/(mpeg|mp3|mp4|x-m4a|aac|wav|x-wav|wave)$/i.test(file.type)) return this.#notify(MESSAGES.musicFormat);
      this.#cancelAutoplay();
      try {
        await this.#sound.setTrack(file);
      } catch {
        return this.#notify(MESSAGES.musicUnreadable);
      }
      saveTrack(file).catch(() => {
      });
      this.dataset.track = "";
      await this.#playTrack(MESSAGES.music);
    }
    async #restoreTrack() {
      this.#cancelAutoplay();
      await this.#sound.clearTrack();
      deleteTrack().catch(() => {
      });
      delete this.dataset.track;
      await this.#playTrack(MESSAGES.musicDefault);
    }
    async #startMusic() {
      await this.#sound.start();
      this.#sound.duck(this.#gallery.audible);
      this.#press("music", this.#sound.playing);
    }
    async #playTrack(message) {
      try {
        await this.#startMusic();
        this.#notify(message);
      } catch {
        this.#press("music", false);
        this.#notify(MESSAGES.musicBlocked);
      }
    }
    async #toggleMusic() {
      this.#cancelAutoplay();
      if (this.#sound.playing) {
        this.#sound.stop();
        this.#press("music", false);
      } else await this.#startMusic().catch(() => {
      });
    }
    async #toggleEffects() {
      const on = !this.#sound.effects;
      this.#press("effects", on);
      await this.#sound.setEffects(on).catch(() => {
      });
    }
    // 手势
    async #toggleHand() {
      if (this.dataset.hand === "loading") return;
      if (this.#hand) {
        this.#hand.stop();
        this.#hand = null;
        this.#loseHand();
        delete this.dataset.hand;
        this.#press("gesture", false);
        return;
      }
      this.dataset.hand = "loading";
      this.#notify(MESSAGES.loading, true);
      // 初始化识别模型时暂停 GPU 重绘，避免在高开销场景里拖慢 Worker。
      this.#stop();
      try {
        const { HandTracker } = await import("@xmas/gesture");
        this.#hand = await HandTracker.start(this.querySelector("[data-hand-video]"));
        this.dataset.hand = "on";
        this.#press("gesture", true);
        this.#notify(MESSAGES.ready);
      } catch (error) {
        delete this.dataset.hand;
        this.#notify(MESSAGES[error.reason] ?? MESSAGES.model);
      } finally {
        if (this.isConnected && !document.hidden) this.#start();
      }
    }
    /** 手离开了画面 */
    #loseHand() {
      if (this.#pinching) this.#putBack();
      this.#gesture = "none";
      this.#stage.steer(null);
      this.#stage.point(-1);
      this.#pointer.leave();
      delete this.dataset.gesture;
    }
    #followHand(time) {
      if (!this.#hand) return;
      const hand = this.#hand.update(time);
      const lens = this.querySelector("[data-hand-lens]");
      if (lens && this.dataset.lens !== "off") this.#hand.paint(lens);
      if (!hand) return this.#loseHand();
      const holding = this.#stage.focused >= 0;
      const offset = (hand.palm[0] - 0.5) * 2;
      const beyond = (Math.abs(offset) - STEER.dead) / (1 - STEER.dead);
      this.#stage.steer(beyond > 0 && !holding && hand.gesture !== "pinch" ? Math.sign(offset) * beyond * STEER.speed : null);
      const at = hand.pinch.map((value) => clamp01((value - 0.2) / 0.6));
      const [x, y] = [at[0] * 2 - 1, at[1] * 2 - 1];
      this.#stage.hover(x, -y);
      if (holding) this.#stage.tiltTowards(x, y);
      this.style.setProperty("--hand-x", `${(at[0] * 100).toFixed(2)}%`);
      this.style.setProperty("--hand-y", `${(at[1] * 100).toFixed(2)}%`);
      const pixels = this.#toPixels(at);
      const index = this.#stage.nearest(...pixels, this.#canvas.height * HAND_REACH);
      this.#stage.point(holding ? -1 : index);
      if (hand.gesture === this.#gesture) return;
      this.#gesture = this.dataset.gesture = hand.gesture;
      if (holding) {
        if (this.#pinching) this.#putBack();
      } else if (hand.gesture === "open") this.#setMode("galaxy");
      else if (hand.gesture === "fist") this.#setMode("tree");
      else if (hand.gesture === "pinch") {
        if (index >= 0) {
          this.#pickUp(index);
          this.#pinching = this.#stage.focused >= 0;
        } else if (this.#onStar(pixels)) this.#sparkle();
      }
    }
  };

  // .parity-work/src/main.js
  document.addEventListener("click", (event) => {
    const item = event.target instanceof Element && event.target.closest("#xmas-settings [data-action]");
    if (item) item.closest("[popover]").hidePopover();
  });
  customElements.define("xmas-tree", XmasTree);
})();
