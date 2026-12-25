(() => {
  'use strict';

  /** 单文件快照的设置与素材，在线页面没有此节点。 */
  const snapshot = JSON.parse(document.getElementById('christmas-offline')?.textContent ?? 'null');
  /** 新版素材保存在本地独立数据库，允许兼容版继续读取旧库。 */
  const shelf = 'christmas-tree-local-v2';
  /** 已载入的照片及视频，以稳定编号区分。 */
  const media = new Map();
  /** 当前的自选音乐文件和本地数据库连接。 */
  let track;
  let database;
  /** 兼容新版界面设置前的键名。 */
  const speedKey = 'christmas-tree-rotation-speed';
  const effectsKey = 'christmas-tree-effects';
  /** 页面内可共享的配置与旧版外观映射。 */
  const site = 'https://luo-yuchen.github.io/ChristmasTree/';
  const tree = document.querySelector('xmas-tree');
  const offlineSettings = { ...snapshot?.settings };
  const oldAppearance = parse(read('christmas-tree-appearance'));
  const oldTheme = { daylight: 'polar', pink: 'blossom' };
  const oldScene = { stars: 'night', snow: 'moon' };

  /** 读取本机设置，隐私模式不可读时改用默认值。 */
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  /** 保存本机设置，离线礼物则在当前页面内保存。 */
  function write(key, value) {
    if (snapshot) return void (offlineSettings[key] = value);
    try { localStorage.setItem(key, value); } catch {}
  }

  /** 读取单文件内的设置，不与打开文件的浏览器原有偏好混用。 */
  function get(key) {
    return snapshot ? offlineSettings[key] ?? null : read(key);
  }

  /** 忽略旧设置中无效的 JSON。 */
  function parse(value) {
    try { return JSON.parse(value); } catch { return null; }
  }

  /** 打开新版数据库，或只读访问确实已存在的旧库。 */
  function open(name, initialize) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onupgradeneeded = () => {
        if (initialize) initialize(request.result);
        else request.transaction.abort();
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('照片库暂时被占用'));
    });
  }

  /** 事务提交之后再返回，避免切换页面时以为素材已保存。 */
  function transact(db, names, mode, run) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(names, mode);
      const result = run(transaction);
      transaction.oncomplete = () => resolve(result?.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  /** 从旧版项目的浏览器数据库读取一项结果。 */
  async function legacy(name, store, action) {
    let db;
    try {
      db = await open(name);
      if (db.objectStoreNames.contains(store)) return await transact(db, store, 'readonly', (tx) => action(tx.objectStore(store)));
    } catch {} finally { db?.close(); }
  }

  /** 默认婚礼照片首屏只读缩略图，点开后才取已优化的原图。 */
  function weddingPhotos() {
    return Array.from({ length: 16 }, (_, index) => {
      const number = String(index + 1).padStart(2, '0');
      return {
        id: 'wedding-' + number, // 默认照片的固定编号。
        kind: 'photo', // 舞台中的媒体类型。
        caption: '我们结婚啦 · ' + number, // 相纸下方的文字。
        added: index, // 维持默认照片的原有顺序。
        src: 'photos/wedding/' + number + '.jpg?v=3', // 查看大图的本地站点路径。
        thumbnail: 'photos/wedding/' + number + '-thumb.jpg?v=3', // 首屏挂件使用的小图。
      };
    });
  }

  /** 检查网络响应，同时支持离线文件内的 data URL。 */
  async function fetchAsset(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('读取素材失败 ' + response.status);
    return response;
  }

  /** 还原文件中的二进制媒体，使用原文件名标识自选音乐。 */
  async function unpackFile(entry) {
    if (!entry) return undefined;
    const blob = await (await fetchAsset(entry.data)).blob();
    return new File([blob], entry.name || '我的音乐.mp3', { type: blob.type });
  }

  /** 恢复离线快照，或首次进入时一次性迁移之前导入的照片和音乐。 */
  async function restore() {
    if (snapshot) {
      for (const item of snapshot.media) {
        const { data, ...record } = item;
        if (data) record.blob = await (await fetchAsset(data)).blob();
        media.set(record.id, record);
      }
      track = await unpackFile(snapshot.track);
      return;
    }
    try {
      database = await open(shelf, (db) => {
        db.createObjectStore('media', { keyPath: 'id' });
        db.createObjectStore('state');
      });
      const seeded = await transact(database, 'state', 'readonly', (tx) => tx.objectStore('state').get('seeded'));
      if (!seeded) {
        const [photos, music] = await Promise.all([
          legacy('christmas-tree', 'photos', (store) => store.getAll()),
          legacy('christmas-tree-music', 'tracks', (store) => store.get('local')),
        ]);
        await transact(database, ['media', 'state'], 'readwrite', (tx) => {
          const library = tx.objectStore('media');
          const state = tx.objectStore('state');
          // 事务内确认初始化标记，避免两个页面同时打开时重复迁移。
          state.get('seeded').onsuccess = (event) => {
            if (event.target.result) return;
            for (const photo of weddingPhotos()) library.put(photo);
            for (const { id, name, createdAt, image, thumbnail } of photos ?? []) {
              if (image instanceof Blob) library.put({ id, kind: 'photo', added: createdAt, blob: image, thumbnailBlob: thumbnail, caption: name });
            }
            if (music?.blob instanceof Blob) state.put(new File([music.blob], music.name, { type: music.blob.type }), 'track');
            state.put(true, 'seeded');
          };
        });
      }
      const [items, music] = await Promise.all([
        transact(database, 'media', 'readonly', (tx) => tx.objectStore('media').getAll()),
        transact(database, 'state', 'readonly', (tx) => tx.objectStore('state').get('track')),
      ]);
      for (const item of items) media.set(item.id, item);
      track = music;
    } catch {
      database?.close();
      database = undefined;
      for (const photo of weddingPhotos()) media.set(photo.id, photo);
    }
  }

  /** 图片和音乐操作在数据恢复之后执行，离线文件可在当前页面继续编辑。 */
  const restored = restore();
  globalThis.christmasShelf = {
    async loadPhotos() {
      await restored;
      return [...media.values()].sort((a, b) => a.added - b.added);
    },
    async savePhoto(photo) {
      await restored;
      media.set(photo.id, photo);
      if (database) await transact(database, 'media', 'readwrite', (tx) => tx.objectStore('media').put(photo));
    },
    async deletePhoto(id) {
      await restored;
      media.delete(id);
      if (database) await transact(database, 'media', 'readwrite', (tx) => tx.objectStore('media').delete(id));
    },
    async loadTrack() {
      await restored;
      return track;
    },
    async saveTrack(file) {
      await restored;
      track = file;
      if (database) await transact(database, 'state', 'readwrite', (tx) => tx.objectStore('state').put(file, 'track'));
    },
    async deleteTrack() {
      await restored;
      track = undefined;
      if (database) await transact(database, 'state', 'readwrite', (tx) => tx.objectStore('state').delete('track'));
    },
  };

  /** 旋转速度滑块，其初始值也作为首次打开时的默认转速。 */
  const speed = tree.querySelector('[data-speed]');

  /** 优先读取上次的转速，未保存时使用滑块的初始值。 */
  function rotation() {
    const stored = get(speedKey);
    return stored !== null && Number.isFinite(Number(stored)) ? Math.max(0, Math.min(2.5, Number(stored))) : Number(speed.defaultValue);
  }

  globalThis.christmasSettings = {
    get effects() { return get(effectsKey) === 'false' ? 'off' : 'on'; },
    set effects(value) { write(effectsKey, String(value !== 'off')); },
    get speed() { return rotation(); },
  };

  /** 首次启用时才加载开源手部识别的静态模型，图像始终由本机 Worker 处理。 */
  const handBase = 'https://cdn.jsdelivr.net/gh/Octy-10/xmas@724dd0e8a05fc9db7396ea41b698d65315ea9d34/src/hand/';
  const handFiles = ['loader.js.lzma', 'vision.wasm.lzma', 'hand-landmarker.task.lzma'];
  /** 静态模型下载设有时限，弱网时可重试，导出也可以继续完成。 */
  async function handAsset(name, index) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      return await (await fetchAsset(snapshot?.hand?.[index] ?? handBase + name, controller.signal)).blob();
    } finally {
      clearTimeout(timer);
    }
  }
  globalThis.__xmasHandAssets = () => Promise.all(handFiles.map(async (name, index) =>
    (await handAsset(name, index)).arrayBuffer()));

  const speedValue = tree.querySelector('[data-speed-value]');
  /** 滑块初始值和改变时都与舞台的自动旋转同步。 */
  function updateSpeed(value) {
    speedValue.value = Number(value).toFixed(1) + '×';
    tree.dispatchEvent(new CustomEvent('christmas-speed', { detail: Number(value) }));
  }
  speed.value = rotation();
  updateSpeed(speed.value);
  speed.addEventListener('input', () => {
    write(speedKey, speed.value);
    updateSpeed(speed.value);
  });

  // 同一个设置面板兼容左上角和底部入口，展开方向跟随触发按钮。
  for (const opener of tree.querySelectorAll('[popovertarget="xmas-settings"]')) {
    opener.addEventListener('click', () => {
      tree.dataset.settingsOrigin = 'settingsTop' in opener.dataset ? 'top' : 'dock';
    });
  }

  /** 通知放到底部提示条，与舞台其他操作的提示一致。 */
  let noticeTimer;
  function note(message, waiting = false) {
    tree.querySelector('[data-toast]').textContent = message;
    tree.dataset.notice = '';
    clearTimeout(noticeTimer);
    if (!waiting) noticeTimer = setTimeout(() => delete tree.dataset.notice, 2900);
  }

  /** 过旧系统无法运行 WebGL 时指向原有二维版本。 */
  function fallback() {
    if ('fallback' in tree.dataset && !snapshot) {
      tree.querySelector('[data-classic]').hidden = false;
    }
  }
  new MutationObserver(fallback).observe(tree, { attributes: true, attributeFilter: ['data-fallback'] });

  // 原站的界面状态与片头动画，由本地设置提供数据。

  const GREETING = 'xmas-greeting';
  const THEME = 'xmas-theme';
  const PALETTE = 'xmas-palette';
  const SCENE = 'xmas-scene';
  const CAMERA_COLOR = 'xmas-camera-color';
  const button = (action) => tree.querySelector('[data-action="' + action + '"]');
  const pressed = (action) => button(action)?.getAttribute('aria-pressed') === 'true';
  const ready = Promise.resolve();

  /** 读取新版设置，首次使用时兼容旧版选择。 */
  function recall(key) {
    const saved = get(key);
    if (saved !== null || snapshot || !oldAppearance) return saved;
    if (key === THEME) return oldTheme[oldAppearance.theme] ?? oldAppearance.theme;
    if (key === SCENE) return oldScene[oldAppearance.background] ?? oldAppearance.background;
    if (key === PALETTE) return oldAppearance.colors?.join(',');
    if (key === GREETING) return oldAppearance.wish;
    return null;
  }
  const remember = write;
  /** 祝福语使用一行纯文本，并限制长度。 */
  const tidy = (value) => typeof value === 'string' ? value.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 30) : '';
  /** 舞台准备好后再结束离场动画。 */
  function treeReady() {
    return new Promise((resolve) => {
      const finish = () => {
        if (!('ready' in tree.dataset)) return;
        watch.disconnect();
        resolve();
      };
      const watch = new MutationObserver(finish);
      watch.observe(tree, { attributes: true, attributeFilter: ['data-ready'] });
      finish();
    });
  }
  // 祝福语：显示在标题下面，从「更多」里打开底部的输入框来写，边写边显示
  const greeting = tree?.querySelector('[data-greeting]');
  const greetingInput = tree?.querySelector('[data-greeting-input]');
  const showGreeting = (text) => {
    if (!greeting) return;
    greeting.textContent = text;
    greeting.hidden = !text;
  };
  ready.then(() => showGreeting(tidy(recall(GREETING))));
  const writing = (open) => {
    if (!tree || !greetingInput) return;
    tree.toggleAttribute('data-writing', open);
    if (!open) return greetingInput.blur();
    tree.querySelector('[popover]:popover-open')?.hidePopover();
    greetingInput.value = tidy(recall(GREETING));
    greetingInput.focus();
  };
  greetingInput?.addEventListener('input', () => {
    const text = tidy(greetingInput.value);
    remember(GREETING, text);
    // 正在写的字直接出现，不再等出场动画
    if (greeting) greeting.dataset.live = '';
    showGreeting(text);
  });
  greetingInput?.addEventListener('keydown', (event) => (event.key === 'Enter' || event.key === 'Escape') && writing(false));

  // 主题：五套预设或自定义。自定义只挑树、灯光、点缀、天空四个主色，整套配色由树的脚本推出来
  // 选择记在本地，离线文件沿用导出时的选择；树和界面按 data-theme 与 data-palette 换色
  const HEX = /^#[0-9a-f]{6}$/i;
  const picks = [...(tree?.querySelectorAll('[data-theme-pick]') ?? [])];
  const tones = [...(tree?.querySelectorAll('[data-tone]') ?? [])];
  const custom = picks.find((pick) => pick.dataset.themePick === 'custom');
  const themes = picks.map((pick) => pick.dataset.themePick);
  const validPalette = (text) => {
    const colors = String(text ?? '').split(',');
    return colors.length === tones.length && colors.every((color) => HEX.test(color)) ? colors.join(',') : null;
  };
  const keysOf = (id) => picks.find((pick) => pick.dataset.themePick === id)?.dataset.keys;
  const useTheme = (saved, palette) => {
    if (!tree || !themes.length) return;
    // 换掉的旧主题：以前选过或分享过的跟着换成新的
    const id = { champagne: 'blossom', pine: 'polar' }[saved] ?? saved;
    let theme = themes.includes(id) ? id : themes[0];
    const colors = theme === 'custom' ? validPalette(palette) : null;
    if (theme === 'custom' && !colors) theme = themes[0];
    tree.dataset.theme = theme;
    if (colors) tree.dataset.palette = colors;
    else delete tree.dataset.palette;
    for (const pick of picks) pick.setAttribute('aria-pressed', String(pick.dataset.themePick === theme));
    // 取色器只在选中自定义时展开，上次自定义过就接着改，没有就从眼前这套开始
    const shown = (colors ?? keysOf(theme) ?? '').split(',');
    tones.forEach((tone, index) => shown[index] && (tone.value = shown[index]));
    const swatch = validPalette(recall(PALETTE)) ?? colors;
    if (custom && swatch) swatch.split(',').forEach((color, index) => custom.style.setProperty('--c' + index, color));
  };
  const savedTheme = () => useTheme(recall(THEME), recall(PALETTE));
  savedTheme();
  ready.then(savedTheme);
  const choose = (id, palette) => {
    remember(THEME, id);
    if (palette) remember(PALETTE, palette);
    useTheme(id, palette);
  };
  for (const pick of picks)
    pick.addEventListener('click', () => {
      const id = pick.dataset.themePick;
      if (id !== 'custom') return choose(id);
      choose('custom', validPalette(recall(PALETTE)) ?? keysOf(tree.dataset.theme) ?? keysOf(themes[0]));
    });
  for (const tone of tones) tone.addEventListener('input', () => choose('custom', tones.map((t) => t.value).join(',')));

  // 背景场景：与主题一起保存在本地和导出的文件里。画法在 src/scenes.glsl
  const places = [...(tree?.querySelectorAll('[data-scene-pick]') ?? [])];
  const useScene = (id) => {
    if (!places.length) return;
    const chosen = places.find((place) => place.dataset.scenePick === id)
      ?? places.find((place) => place.dataset.scenePick === 'fireworks') ?? places[0];
    tree.dataset.scene = chosen.dataset.scenePick;
    for (const place of places) place.setAttribute('aria-pressed', String(place === chosen));
  };
  const savedScene = () => useScene(recall(SCENE));
  savedScene();
  ready.then(savedScene);
  for (const place of places)
    place.addEventListener('click', () => {
      remember(SCENE, place.dataset.scenePick);
      savedScene();
    });

  // 调主题时只留配色面板，其他界面藏起来；点完成或按 Esc 回去。面板开关都会触发 toggle，状态只在这里同步
  const panel = tree?.querySelector('.theme-panel');
  const theming = (on) => {
    if (!panel || panel.matches(':popover-open') === on) return;
    if (on) tree.querySelector('#xmas-settings:popover-open')?.hidePopover();
    on ? panel.showPopover() : panel.hidePopover();
  };
  panel?.addEventListener('toggle', (event) => tree.toggleAttribute('data-theming', event.newState === 'open'));
  tree?.querySelector('[data-theme-open]')?.addEventListener('click', () => theming(true));
  panel?.querySelector('[data-theme-done]')?.addEventListener('click', () => theming(false));
  document.addEventListener('keydown', (event) => event.key === 'Escape' && theming(false));

  // 摄像头画面默认黑白，小窗右下角的圆点切换彩色；只是显示效果，识别始终用原始画面。选择记在本地，不随礼物分享
  const cameraColor = tree?.querySelector('[data-lens-color]');
  const useCameraColor = (on) => {
    tree.toggleAttribute('data-camera-color', on);
    cameraColor.setAttribute('aria-pressed', String(on));
  };
  if (cameraColor) {
    useCameraColor(recall(CAMERA_COLOR) === '1');
    cameraColor.addEventListener('click', () => {
      const on = !tree.hasAttribute('data-camera-color');
      remember(CAMERA_COLOR, on ? '1' : '');
      useCameraColor(on);
    });
  }

  // 片头：标题和祝福语先在画面中间写出来，树聚好后停在微光里等着；写完稍停，文字滑回原位，树同时点亮
  // 点一下屏幕或按键直接跳过；减弱动效时不放片头，树画不出来时立刻结束
  const intro = tree?.querySelector('.intro');
  if (intro && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const GATHER = 1200;
    const HOLD = { greeting: 900, title: 200 };
    const GLIDE = 1100;
    const skips = ['pointerdown', 'keydown'];
    const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const writes = () => intro.getAnimations({ subtree: true }).filter((animation) => animation.animationName === 'write');
    let ended = false;
    const end = (glide) => {
      if (ended) return;
      ended = true;
      for (const type of skips) removeEventListener(type, skip, true);
      for (const animation of writes()) animation.finish();
      const first = intro.getBoundingClientRect();
      delete tree.dataset.opening;
      tree.dispatchEvent(new Event('xmas-opening-end'));
      if (!glide) return;
      const last = intro.getBoundingClientRect();
      const from = `translate(${first.left - last.left}px, ${first.top - last.top}px) scale(${first.width / last.width})`;
      intro.animate([{ transformOrigin: '0 0', transform: from }, { transformOrigin: '0 0', transform: 'none' }], {
        duration: GLIDE,
        easing: 'cubic-bezier(.65, 0, .25, 1)',
      });
    };
    const skip = () => end(true);
    tree.dataset.opening = '';
    for (const type of skips) addEventListener(type, skip, true);
    new MutationObserver((_, watch) => 'fallback' in tree.dataset && (watch.disconnect(), end(false))).observe(tree, {
      attributes: true,
      attributeFilter: ['data-fallback'],
    });
    ready
      .then(() => Promise.all([treeReady().then(() => sleep(GATHER)), ...writes().map((animation) => animation.finished)]))
      .then(() => sleep(greeting && !greeting.hidden ? HOLD.greeting : HOLD.title))
      .then(() => end(true), () => end(true));
  }



  /** 将浏览器内的素材原样编码到离线文档，无需上传或再压缩。 */
  function dataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  /** 将站内素材的路径替换为可直接打开的离线数据。 */
  async function inlineAsset(url) {
    return dataUrl(await (await fetchAsset(url)).blob());
  }

  /** 为当前页面导出一份可双击打开的、含当前素材与设置的 HTML。 */
  async function download() {
    note('正在打包照片、音乐和手势资源…', true);
    const close = '</' + 'script>';
    const escapeScript = (source) => source.replace(/<\/script/gi, '<\\/script');
    // 与当前页面使用同一版本的素材，便于浏览器缓存更新。
    const styleUrl = document.querySelector('[data-embed-style]').href;
    const localUrl = document.querySelector('[data-embed-local]').src;
    const stageUrl = document.querySelector('[data-embed-stage]').src;
    const handModule = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports['@xmas/gesture'];
    try {
      const [items, music, shell, css, local, stage, gesture, hand, license] = await Promise.all([
        globalThis.christmasShelf.loadPhotos(),
        globalThis.christmasShelf.loadTrack(),
        fetchAsset('./').then((r) => r.text()),
        fetchAsset(styleUrl).then((r) => r.text()),
        fetchAsset(localUrl).then((r) => r.text()),
        fetchAsset(stageUrl).then((r) => r.text()),
        inlineAsset(handModule),
        Promise.all(handFiles.map(async (name, index) => dataUrl(await handAsset(name, index)))).catch(() => null),
        fetchAsset('reference/LICENSE.txt').then((r) => r.text()),
      ]);
      const photoData = await Promise.all(items.map(async ({ blob, thumbnailBlob, ...fields }) => {
        if (blob) return { ...fields, data: await dataUrl(blob), thumbnail: thumbnailBlob && await dataUrl(thumbnailBlob) };
        const [src, thumbnail] = await Promise.all([inlineAsset(fields.src), inlineAsset(fields.thumbnail)]);
        return { ...fields, src, thumbnail };
      }));
      const settings = { [speedKey]: rotation(), [effectsKey]: get(effectsKey) };
      for (const key of [THEME, PALETTE, SCENE, GREETING, CAMERA_COLOR]) settings[key] = recall(key);
      const gift = {
        // 保存当前的本地主题和素材，接收者打开后直接显示这份树。
        settings,
        media: photoData,
        track: music ? { data: await dataUrl(music), name: music.name } : null,
        musicOn: pressed('music'),
        hand,
        id: Date.now().toString(36),
      };
      const fontLinks = [...new Set([...css.matchAll(/url\("(\.\.?\/[^"]+)"\)/g)].map((match) => match[1]))];
      const fonts = await Promise.all(fontLinks.map(async (url) => [url, await inlineAsset(new URL(url, styleUrl))]));
      const embeddedStyle = fonts.reduce((style, [url, data]) => style.replaceAll(url, data), css);
      const html = shell
        .replace(/<link[^>]+data-embed-style[^>]*>/, () => '<style>' + embeddedStyle + '</style>')
        .replace(/<script type="importmap"[^>]*>[^<]*<\/script>/, () => '<script type="importmap">' + JSON.stringify({ imports: { '@xmas/gesture': gesture.replace(/^data:[^;]+/, 'data:text/javascript') } }) + close)
        .replace(/<script[^>]+data-embed-local[^>]*><\/script>/, () => '<script type="application/json" id="christmas-offline">' + JSON.stringify(gift).replace(/</g, '\\u003c') + close + '<script>' + escapeScript(local) + close)
        .replace(/<script[^>]+data-embed-stage[^>]*><\/script>/, () => '<script>' + escapeScript(stage) + close)
        .replace('</head>', () => '<!--\n' + license.replaceAll('--', '—') + '\n-->\n</head>');
      const link = document.createElement('a');
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      link.href = url;
      link.download = '圣诞照片树.html';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      note(hand ? '已导出离线圣诞树' : '已导出圣诞树，手势模型需联网加载');
    } catch (error) {
      console.error(error);
      note('导出失败，请重试');
    }
  }

  /** 站点链接始终指向公开预设；自选内容使用「分享文件」。 */
  async function share() {
    try {
      await navigator.clipboard.writeText(site);
      note('已复制预置圣诞树的链接');
    } catch {
      window.prompt('复制预置圣诞树链接', site);
    }
  }

  /** 离线文件如需播放音乐，等待接收者的第一次交互。 */
  if (snapshot?.musicOn) {
    function play(event) {
      if (!('ready' in tree.dataset) || event.target instanceof Element && event.target.closest('#xmas-sound')) return;
      removeEventListener('pointerup', play);
      removeEventListener('keydown', play);
      if (!pressed('music')) button('music')?.click();
    }
    addEventListener('pointerup', play);
    addEventListener('keydown', play);
  }

  const exporter = button('export');
  if (snapshot) exporter.hidden = true;
  exporter.addEventListener('click', async () => {
    exporter.disabled = true;
    try { await download(); } finally { exporter.disabled = false; }
  });
  button('share').addEventListener('click', share);
  button('greeting').addEventListener('click', () => writing(true));
  button('greeting-done').addEventListener('click', () => writing(false));
})();
