(() => {
    "use strict";

    const canvas = document.querySelector("#tree");
    const context = canvas.getContext("2d");
    // 场景容器提供安全区，标题定位在树顶上方。
    const scene = document.querySelector("#scene");
    const greeting = document.querySelector("#scene-greeting");
    const wish = document.querySelector("#scene-wish"); // 祝福语显示在标题下面。
    const starButton = document.querySelector("#star-sparkle"); // 可点击的树顶星星。
    const spreadButton = document.querySelector("#spread-toggle"); // 聚散操作入口。
    const ornamentLayer = document.querySelector("#ornaments");
    // 设置入口和面板共用同一个展开状态。
    const settingsToggle = document.querySelector("#settings-toggle");
    const settingsPanel = document.querySelector("#settings-panel");
    const rotationToggle = document.querySelector("#rotation-toggle");
    const rotationIcon = document.querySelector("#rotation-icon");
    const rotationLabel = document.querySelector("#rotation-label");
    const speed = document.querySelector("#speed");
    const speedValue = document.querySelector("#speed-value");
    // 保存当前浏览器里上次选定的旋转倍率。
    const rotationSpeedKey = "christmas-tree-rotation-speed";
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const fullTurn = Math.PI * 2;
    // 粒子颜色和光晕由当前主题统一更新。
    let pineColors = ["#f03d99"];
    let lampColors = ["#ff8f2e"];
    let accentColor = "#f03d99";
    let activePalette = ""; // 跳过未变化的灯光贴图。
    const lampGlows = new Map();
    // 聚散从当前进度继续，连点时无需重置粒子位置。
    let spread = 0;
    let spreadTarget = 0;
    let zoom = 1; // 场景缩放倍率。
    let sparkleAge = Infinity; // 金粉从星星出发后的时间。

    // 场景尺寸、当前朝向和实际旋转速度。
    let width = 0;
    let height = 0;
    let scale = 1;
    // 树和照片挂件共用的垂直原点。
    let treeCenterY = 0;
    let angle = 0;
    let rotationSpeed = readRotationSpeed();
    let rotationEnabled = !reducedMotion.matches;
    let viewerOpen = false;

    // 拖动手势和上一帧时间，保证不同刷新率下速度一致。
    const pointers = new Map(); // 保存拖动或双指缩放的指针位置。
    let previousTime = 0;
    let snowTime = 0;

    /**
     * @typedef {Object} TreePoint 树上一个极坐标点。
     * @property {number} y 垂直坐标。
     * @property {number} radius 离树干的距离。
     * @property {number} azimuth 沿树干的方位角。
     * @property {number} size 粒子的半径。
     * @property {number} colorIndex 当前主题中的颜色序号。
     * @property {number} burstRadius 散开时的水平半径。
     * @property {number} burstY 散开时的垂直坐标。
     */

    // 生成固定的随机序列，使刷新前后的树形一致。
    function createRandom(seed) {
        let state = seed;
        return () => {
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            return state / 4294967296;
        };
    }

    // 根据高度计算树枝的外缘，分层形成松树轮廓。
    function branchRadius(fraction) {
        return (10 + 192 * fraction) * (0.86 + 0.14 * Math.cos(fraction * Math.PI * 10));
    }

    const random = createRandom(25);
    /** @type {TreePoint[]} 松针粒子组成的树冠。 */
    const needles = Array.from({ length: 3200 }, () => {
        const fraction = Math.pow(random(), 0.77);
        const burstY = (random() - 0.5) * 330;
        return {
            y: -220 + fraction * 411 + (random() - 0.5) * 7,
            radius: branchRadius(fraction) * Math.sqrt(random()),
            azimuth: random() * fullTurn,
            size: 0.55 + random() * 1.6,
            colorIndex: Math.floor(random() ** 1.55 * 7),
            burstRadius: (35 + random() ** 0.55 * 135) * Math.sqrt(1 - (burstY / 175) ** 2),
            burstY
        };
    });
    /** @type {TreePoint[]} 绕树排列的灯串及彩球。 */
    const lamps = Array.from({ length: 170 }, (_, index) => {
        const fraction = 0.07 + (index / 169) * 0.92;
        const winding = fraction * fullTurn * 5.1;
        const burstY = (random() - 0.5) * 338;
        return {
            y: -220 + fraction * 410 + (random() - 0.5) * 16,
            radius: branchRadius(fraction) * (0.83 + random() * 0.25),
            azimuth: winding + (random() - 0.5) * 0.8,
            size: index % 9 === 0 ? 2.8 + random() * 1.8 : 0.7 + random() * 1.25,
            colorIndex: index % 5,
            burstRadius: (70 + random() * 100) * Math.sqrt(1 - (burstY / 177) ** 2),
            burstY
        };
    });
    /**
     * @typedef {Object} Snowflake 场景中的一片雪花。
     * @property {number} x 初始水平位置占视窗的比例。
     * @property {number} y 初始垂直位置占视窗的比例。
     * @property {number} fall 每秒下落的像素数。
     * @property {number} size 绘制半径。
     * @property {number} phase 左右飘动的初始相位。
     */
    // 前后景分别使用不同的速度和大小，雪花的位置不受树的转动影响。
    const snowRandom = createRandom(164);
    const backSnow = createSnowLayer(144, 12, 22, 0.55, 1.1);
    const frontSnow = createSnowLayer(58, 30, 42, 1.1, 2.1);
    // 星空与金粉使用固定分布，减少逐帧分配。
    const starPoints = Array.from({ length: 94 }, () => [snowRandom(), snowRandom(), snowRandom()]);
    const sparklePoints = Array.from({ length: 30 }, () => [snowRandom() * fullTurn, 30 + snowRandom() * 138, 1 + snowRandom() * 1.5]);

    /**
     * @typedef {Object} Ornament 布置在树枝上的照片挂件。
     * @property {HTMLButtonElement} button 可以放大照片的按钮。
     * @property {string} pendingThumbnail 转到前侧时才加载的缩略图地址。
     * @property {number} y 挂件的垂直坐标。
     * @property {number} radius 挂件离树干的距离。
     * @property {number} azimuth 挂件沿树干的方位角。
     * @property {number} tilt 挂件在画面中的倾斜角度。
     * @property {number} burstX 散开时的横向目标位置。
     * @property {number} burstY 散开时的纵向目标位置。
     */
    /** @type {Ornament[]} 当前照片的挂件位置。 */
    let ornaments = [];

    // 给祝福语留出空间，树顶、挂件和底座一起等比例缩放。
    function resizeTree() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const safeArea = getComputedStyle(scene);
        const titleHeight = greeting.offsetHeight + (wish.hidden ? 0 : wish.offsetHeight + 7);
        const settingsBounds = settingsToggle.getBoundingClientRect();
        const sceneBounds = scene.getBoundingClientRect();
        let topGap = 26 + parseFloat(safeArea.paddingTop);
        // 窄屏上标题和设置按钮横向重叠时，把标题放到按钮下方。
        if ((width - greeting.offsetWidth) / 2 < 154) {
            topGap = Math.max(topGap, settingsBounds.bottom - sceneBounds.top + 18);
        }
        const top = titleHeight + topGap;
        const bottom = 32 + parseFloat(safeArea.paddingBottom);
        scale = Math.min(width / 455, Math.max(0, height - top - bottom) / 560);
        treeCenterY = (height + top - bottom) / 2;
        const titleTop = treeCenterY - 277 * scale - titleHeight - 8;
        greeting.style.setProperty("--greeting-top", `${titleTop}px`);
        wish.style.setProperty("--wish-top", `${titleTop + greeting.offsetHeight + 7}px`);
        ornamentLayer.style.setProperty("--ornament-width", `${Math.max(55, 65 * scale)}px`);
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    // 绘制带弧线的地面和树干，让旋转保留空间参照。
    function drawGround() {
        const ground = context.createRadialGradient(0, 217, 5, 0, 217, 226);
        ground.addColorStop(0, `${accentColor}50`);
        ground.addColorStop(0.52, `${accentColor}25`);
        ground.addColorStop(1, `${accentColor}00`);
        context.save();
        context.translate(0, 217);
        context.scale(1, 0.26);
        context.translate(0, -217);
        context.fillStyle = ground;
        context.fillRect(-226, -9, 452, 452);
        for (const radius of [138, 178, 211]) {
            context.strokeStyle = radius === 178 ? "#dccb8042" : "#a8b98e26";
            context.lineWidth = 1;
            context.beginPath();
            context.arc(0, 217, radius, 0, fullTurn);
            context.stroke();
        }
        context.restore();

        context.globalAlpha = 1 - spread;
        context.fillStyle = "#352e20";
        context.fillRect(-13, 172, 26, 44);
        context.fillStyle = "#746047";
        context.fillRect(3, 177, 6, 38);
        context.globalAlpha = 1;
    }

    // 将主题颜色与白色或黑色混合，生成枝叶与灯光的层次。
    function shade(color, amount) {
        const base = parseInt(color.slice(1), 16);
        const target = amount > 0 ? 255 : 0;
        return `#${[16, 8, 0].map((shift) => {
            const value = (base >> shift) & 255;
            return Math.round(value + (target - value) * Math.abs(amount)).toString(16).padStart(2, "0");
        }).join("")}`;
    }

    // 主题切换时生成可重复使用的灯光贴图，避免逐帧创建渐变。
    function setPalette(treeColor, lightColor, accent) {
        if (!context) return;
        const palette = `${treeColor}${lightColor}${accent}`;
        if (activePalette === palette) return;
        activePalette = palette;
        pineColors = [-0.69, -0.52, -0.35, -0.15, 0, 0.26, 0.61].map((amount) => shade(treeColor, amount));
        lampColors = [shade(lightColor, 0.62), shade(lightColor, 0.24), lightColor, shade(accent, 0.32), accent];
        accentColor = accent;
        lampGlows.clear();
        for (const color of lampColors) {
            const sprite = document.createElement("canvas");
            sprite.width = sprite.height = 48;
            const paint = sprite.getContext("2d");
            const halo = paint.createRadialGradient(24, 24, 0, 24, 24, 24);
            halo.addColorStop(0, "#fff7e9");
            halo.addColorStop(0.27, color);
            halo.addColorStop(0.58, `${color}49`);
            halo.addColorStop(1, `${color}00`);
            paint.fillStyle = halo;
            paint.fillRect(0, 0, 48, 48);
            lampGlows.set(color, sprite);
        }
    }

    // 用透视缩放绘制树冠和灯串，在树形与烟花形之间连续插值。
    function drawParticles(points, luminous) {
        const count = luminous ? points.length : Math.min(points.length, Math.max(1450, Math.round(width * height / 190)));
        const colors = luminous ? lampColors : pineColors;
        for (let i = 0; i < count; i += 1) {
            const point = points[i];
            const rotated = point.azimuth + angle + spread * 0.73;
            const radius = point.radius + (point.burstRadius - point.radius) * spread;
            const z = Math.sin(rotated) * radius;
            const perspective = 680 / (680 - z);
            const x = Math.cos(rotated) * radius * perspective;
            const y = (point.y + (point.burstY - point.y) * spread + z * 0.105) * perspective;
            const size = point.size * perspective;
            const color = colors[point.colorIndex];
            context.globalAlpha = (luminous ? 0.86 : 0.68) + z / 1250;
            if (luminous) {
                // 灯串各有自己的闪烁节奏，减少动效时保持静止。
                context.globalAlpha *= 0.88 + 0.12 * Math.sin(snowTime * 2.2 + point.azimuth);
                const glowSize = size * 2.65;
                context.drawImage(lampGlows.get(color), x - glowSize, y - glowSize, glowSize * 2, glowSize * 2);
            } else {
                context.fillStyle = color;
                context.fillRect(x - size * 0.7, y - size * 0.5, size * 1.4, size);
            }
        }
        context.globalAlpha = 1;
    }

    // 绘制树顶星星及其柔光。
    function drawStar() {
        const y = starY();
        const glow = context.createRadialGradient(0, y, 4, 0, y, 57);
        glow.addColorStop(0, "#fff1b4d0");
        glow.addColorStop(0.24, `${lampColors[2]}83`);
        glow.addColorStop(1, `${lampColors[2]}00`);
        context.fillStyle = glow;
        context.fillRect(-57, y - 57, 114, 114);
        context.beginPath();
        for (let i = 0; i < 10; i += 1) {
            const radians = i * Math.PI / 5 - Math.PI / 2;
            const radius = i % 2 === 0 ? 24 : 10;
            context.lineTo(Math.cos(radians) * radius, y + Math.sin(radians) * radius);
        }
        context.closePath();
        context.fillStyle = "#fff0bd";
        context.fill();
    }

    // 星星在树形和散开态的两处高度之间移动。
    function starY() {
        return -238 + 100 * spread;
    }

    // 从星星位置洒下渐隐的金色碎光。
    function drawSparkles() {
        if (sparkleAge >= 1.3) return;
        context.fillStyle = "#ffe5a0";
        context.globalAlpha = Math.max(0, 1 - sparkleAge / 1.3);
        for (const [route, speed, size] of sparklePoints) {
            const x = Math.cos(route) * speed * sparkleAge;
            const y = starY() + Math.sin(route) * speed * sparkleAge + 120 * sparkleAge ** 2;
            context.fillRect(x, y, size, size);
        }
        context.globalAlpha = 1;
    }

    // 初始化一层雪花，让落点、速度和摆动各不相同。
    function createSnowLayer(count, fall, fallRange, size, sizeRange) {
        return Array.from({ length: count }, () => ({
            x: snowRandom(),
            y: snowRandom(),
            fall: fall + snowRandom() * fallRange,
            size: size + snowRandom() * sizeRange,
            phase: snowRandom() * fullTurn
        }));
    }

    // 雪花边落边飘，越过屏幕底边后回到上方。
    function drawSnow(flakes, foreground) {
        const count = Math.min(flakes.length, Math.max(16, Math.round(width * height / (foreground ? 12500 : 5500))));
        const travel = height + 16;
        context.fillStyle = foreground ? "#f7fbffd4" : "#dcebf389";
        for (let i = 0; i < count; i += 1) {
            const flake = flakes[i];
            const x = flake.x * width + Math.sin(snowTime * 0.75 + flake.phase) * (foreground ? 24 : 12);
            const y = (flake.y * travel + snowTime * flake.fall) % travel - 8;
            context.beginPath();
            context.arc(x, y, flake.size, 0, fullTurn);
            context.fill();
        }
    }

    // 用星点、剪影和灯火绘制五种背景，照片和树仍在前景。
    function drawBackdrop() {
        const background = scene.dataset.background;
        context.fillStyle = "#d7e9ffb2";
        for (const [x, y, size] of starPoints) {
            context.globalAlpha = 0.34 + 0.45 * size;
            context.fillRect(x * width, y * height * 0.82, 0.6 + size * 1.8, 0.6 + size * 1.8);
        }
        context.globalAlpha = 1;

        if (background === "aurora" || background === "snow" || background === "village") {
            context.fillStyle = "#0b1328a6";
            context.beginPath();
            context.moveTo(0, height);
            for (const [x, y] of [[0, .74], [.12, .51], [.24, .68], [.35, .59], [.51, .75], [.67, .56], [.78, .64], [.9, .49], [1, .68]]) {
                context.lineTo(x * width, y * height);
            }
            context.lineTo(width, height);
            context.fill();
        }

        if (background === "village" || background === "snow") {
            for (let i = 0; i < 21; i += 1) {
                const x = (i + 0.3) * width / 21;
                const y = height * (0.82 + 0.044 * Math.sin(i * 2));
                const size = Math.min(width / 34, 38) * (0.72 + 0.35 * Math.sin(i * 7) ** 2);
                context.fillStyle = "#060e1fc4";
                context.beginPath();
                context.moveTo(x - size, y);
                context.lineTo(x, y - size * (background === "village" ? 0.88 : 2.6));
                context.lineTo(x + size, y);
                context.fill();
                if (background !== "village") continue;
                context.fillRect(x - size * 0.73, y, size * 1.46, size);
                context.fillStyle = "#ffd395a6";
                context.fillRect(x - size * 0.46, y + size * 0.22, size * 0.21, size * 0.24);
                context.fillRect(x + size * 0.25, y + size * 0.22, size * 0.21, size * 0.24);
            }
        }

        if (background === "fireworks") {
            for (const [x, y, radius, color] of [[.2,.28,65,accentColor],[.81,.34,82,lampColors[2]],[.73,.13,43,pineColors[5]]]) {
                context.fillStyle = `${color}85`;
                for (let i = 0; i < 54; i += 1) {
                    const angle = i * 2.39996;
                    const distance = radius * (0.38 + (i % 10) / 14);
                    context.fillRect(x * width + Math.cos(angle) * distance, y * height + Math.sin(angle) * distance, 2, 2);
                }
            }
        }
    }

    // 将预置照片和个人照片分布到树枝上，前三张首次打开时朝向正面。
    function setPhotoOrnaments(photos, openPhoto) {
        ornaments = photos.map((photo, index) => {
            const preset = [[-115, 1.31], [-38, 2.58], [63, 0.58]][index];
            const y = preset ? preset[0] : -82 + ((index - 3) % 5) * 58;
            const button = document.createElement("button");
            const image = document.createElement("img");
            button.type = "button";
            button.className = "ornament";
            button.setAttribute("aria-label", `放大查看：${photo.name}`);
            button.hidden = true;
            button.addEventListener("click", () => openPhoto(photo, button));
            image.alt = "";
            image.decoding = "async";
            if (preset) image.fetchPriority = "high";
            button.append(image);
            const position = index * 2.39996;
            const distance = 48 + 113 * Math.sqrt((index + 0.5) / photos.length);
            return {
                button,
                pendingThumbnail: photo.thumbnail,
                y,
                radius: branchRadius((y + 222) / 415) + 12,
                azimuth: preset ? preset[1] : index * 2.39996,
                tilt: index % 2 ? -7 : 6,
                burstX: Math.cos(position) * distance,
                burstY: Math.sin(position) * distance
            };
        });
        ornamentLayer.replaceChildren(...ornaments.map(({ button }) => button));
    }

    // 把前侧照片投影到真实按钮，让触屏、鼠标和键盘都能打开照片。
    function drawOrnaments() {
        const drawScale = scale * zoom;
        for (const item of ornaments) {
            const rotated = item.azimuth + angle;
            const facing = Math.sin(rotated);
            const z = facing * item.radius;
            const perspective = 680 / (680 - z);
            const treeX = Math.cos(rotated) * item.radius * perspective;
            const treeY = (item.y + z * 0.105) * perspective;
            const x = width / 2 + (treeX + (item.burstX - treeX) * spread) * drawScale;
            const y = treeCenterY + (treeY + (item.burstY - treeY) * spread) * drawScale;
            const focused = item.button === document.activeElement;
            item.button.hidden = facing + spread * 1.35 < 0.12 && !focused;
            if (item.button.hidden) continue;
            // 背面的照片转到前侧后再加载，首屏先显示朝前的挂件。
            if (item.pendingThumbnail) {
                item.button.firstElementChild.src = item.pendingThumbnail;
                item.pendingThumbnail = "";
            }
            item.button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${item.tilt}deg) scale(${0.78 + Math.max(0, facing) * 0.22})`;
            item.button.style.zIndex = focused ? 190 : String(1 + Math.round(Math.max(0, facing) * 100));
        }
    }

    // 根据真实经过时间推进旋转，并在打开照片时保持树的朝向。
    function drawFrame(time) {
        const elapsed = Math.min((time - (previousTime || time)) / 1000, 0.05);
        previousTime = time;
        requestAnimationFrame(drawFrame);
        if (viewerOpen || !width) return;

        // 键盘聚焦挂件时让按键目标保持稳定，鼠标点击后仍可恢复旋转。
        const focusedOrnament = ornamentLayer.querySelector(".ornament:focus-visible");
        if (rotationEnabled && pointers.size === 0 && !focusedOrnament) {
            angle = (angle + rotationSpeed * 0.52 * elapsed) % fullTurn;
        }
        const snap = reducedMotion.matches || Math.abs(spreadTarget - spread) < 0.001;
        spread = snap ? spreadTarget : spread + (spreadTarget - spread) * (1 - Math.exp(-5.1 * elapsed));
        if (!reducedMotion.matches) snowTime = (snowTime + elapsed) % 100000;
        sparkleAge += elapsed;
        context.clearRect(0, 0, width, height);
        drawBackdrop();
        drawSnow(backSnow, false);
        context.save();
        context.translate(width / 2, treeCenterY);
        context.scale(scale * zoom, scale * zoom);
        drawGround();
        drawParticles(needles, false);
        drawParticles(lamps, true);
        drawStar();
        drawSparkles();
        context.restore();
        starButton.style.transform = `translate(${width / 2 - 24}px, ${treeCenterY + starY() * scale * zoom - 24}px)`;
        drawSnow(frontSnow, true);
        drawOrnaments();
    }

    // 首次访问或本地记录无效时，使用滑杆的默认倍率。
    function readRotationSpeed() {
        speed.value = speed.defaultValue;
        try {
            const saved = localStorage.getItem(rotationSpeedKey);
            const value = Number(saved);
            if (saved?.trim() && value >= Number(speed.min) && value <= Number(speed.max)) {
                speed.value = String(value);
            }
        } catch { /* 本地存储不可用时使用默认倍率。 */ }
        return Number(speed.value);
    }

    // 记住选定的倍率，存储受限时仍可在当前页面调速。
    function saveRotationSpeed() {
        try {
            localStorage.setItem(rotationSpeedKey, speed.value);
        } catch { /* 浏览器可能禁止本地存储。 */ }
    }

    // 同步调速滑杆、倍率显示和暂停按钮。
    function updateRotationControls() {
        const isRotating = rotationEnabled && rotationSpeed > 0;
        rotationLabel.textContent = isRotating ? "暂停旋转" : "开始旋转";
        rotationIcon.textContent = isRotating ? "Ⅱ" : "▶";
        speedValue.value = `${rotationSpeed.toFixed(1)}×`;
    }

    // 暂停或恢复场景，供照片查看器调用。
    function setViewerOpen(open) {
        viewerOpen = open;
    }

    // 供按钮和摄像头手势共用的聚散入口。
    function setSpread(scattered) {
        const target = scattered ? 1 : 0;
        if (target === spreadTarget) return;
        spreadTarget = target;
        spreadButton.setAttribute("aria-pressed", String(scattered));
        document.querySelector("#spread-label").textContent = scattered ? "聚合" : "散开";
        window.christmasSound?.playEffect("whoosh");
    }

    // 用按钮状态触发展开和收起动画，收起时立即停用面板控件。
    function setSettingsOpen(open) {
        settingsPanel.toggleAttribute("inert", !open);
        settingsToggle.setAttribute("aria-expanded", String(open));
    }

    window.christmasTree = { setPhotoOrnaments, setViewerOpen, setPalette, setSpread, resizeTree };

    settingsToggle.addEventListener("click", () => setSettingsOpen(settingsPanel.hasAttribute("inert")));
    scene.addEventListener("pointerdown", () => setSettingsOpen(false));
    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || settingsPanel.hasAttribute("inert") || viewerOpen) return;
        setSettingsOpen(false);
        settingsToggle.focus();
    });

    if (!context) {
        rotationToggle.disabled = true;
        speed.disabled = true;
        spreadButton.disabled = true;
        starButton.hidden = true;
        return;
    }

    setPalette("#f03d99", "#ff8f2e", "#f03d99");
    spreadButton.addEventListener("click", () => setSpread(spreadTarget === 0));
    starButton.addEventListener("click", () => {
        if (!reducedMotion.matches) sparkleAge = 0;
        window.christmasSound?.playEffect("sparkle");
    });

    rotationToggle.addEventListener("click", () => {
        rotationEnabled = !rotationEnabled || rotationSpeed === 0;
        if (rotationEnabled && rotationSpeed === 0) {
            speed.value = speed.defaultValue;
            rotationSpeed = Number(speed.value);
            saveRotationSpeed();
        }
        updateRotationControls();
    });
    speed.addEventListener("input", () => {
        rotationSpeed = Number(speed.value);
        rotationEnabled = rotationSpeed > 0;
        saveRotationSpeed();
        updateRotationControls();
    });
    reducedMotion.addEventListener("change", (event) => {
        rotationEnabled = !event.matches;
        updateRotationControls();
    });

    // 将滚轮和双指距离转换成有边界的缩放倍率。
    function changeZoom(factor) {
        zoom = Math.max(0.64, Math.min(1.46, zoom * factor));
    }

    // 用指针事件支持单指拖动和双指缩放。
    canvas.addEventListener("pointerdown", (event) => {
        if (pointers.size >= 2 || event.button !== 0) return;
        pointers.set(event.pointerId, [event.clientX, event.clientY]);
        canvas.setPointerCapture(event.pointerId);
        canvas.classList.add("is-dragging");
    });
    canvas.addEventListener("pointermove", (event) => {
        const previous = pointers.get(event.pointerId);
        if (!previous) return;
        const x = event.clientX;
        const y = event.clientY;
        if (pointers.size === 2) {
            const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
            const before = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
            if (before > 8) changeZoom(Math.hypot(x - other[0], y - other[1]) / before);
        } else {
            angle = (angle + (x - previous[0]) * 0.009) % fullTurn;
        }
        pointers.set(event.pointerId, [x, y]);
    });
    canvas.addEventListener("lostpointercapture", (event) => {
        pointers.delete(event.pointerId);
        if (pointers.size === 0) canvas.classList.remove("is-dragging");
    });
    scene.addEventListener("wheel", (event) => {
        event.preventDefault();
        changeZoom(Math.exp(-event.deltaY * (event.deltaMode ? 0.022 : 0.0014)));
    }, { passive: false });

    new ResizeObserver(resizeTree).observe(canvas);
    resizeTree();
    updateRotationControls();
    requestAnimationFrame(drawFrame);
})();
