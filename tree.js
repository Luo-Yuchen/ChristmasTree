(() => {
    "use strict";

    const canvas = document.querySelector("#tree");
    const context = canvas.getContext("2d");
    // 场景容器提供安全区，标题定位在树顶上方。
    const scene = document.querySelector("#scene");
    const greeting = document.querySelector("#scene-greeting");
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
    const pineColors = ["#244c38", "#326149", "#3e7456", "#4a8562", "#5b9470", "#75a785", "#a0b99a"];
    const lampColors = ["#ffe7aa", "#ffe7aa", "#ffd47a", "#f5ad73", "#ca6451"];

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
    let pointerId = null;
    let pointerX = 0;
    let previousTime = 0;
    let snowTime = 0;

    /**
     * @typedef {Object} TreePoint 树上一个极坐标点。
     * @property {number} y 垂直坐标。
     * @property {number} radius 离树干的距离。
     * @property {number} azimuth 沿树干的方位角。
     * @property {number} size 粒子的半径。
     * @property {string} color 粒子的颜色。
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
        return {
            y: -220 + fraction * 411 + (random() - 0.5) * 7,
            radius: branchRadius(fraction) * Math.sqrt(random()),
            azimuth: random() * fullTurn,
            size: 0.55 + random() * 1.6,
            color: pineColors[Math.floor(random() ** 1.6 * pineColors.length)]
        };
    });
    /** @type {TreePoint[]} 绕树排列的灯串及彩球。 */
    const lamps = Array.from({ length: 170 }, (_, index) => {
        const fraction = 0.07 + (index / 169) * 0.92;
        const winding = fraction * fullTurn * 5.1;
        return {
            y: -220 + fraction * 410 + (random() - 0.5) * 16,
            radius: branchRadius(fraction) * (0.83 + random() * 0.25),
            azimuth: winding + (random() - 0.5) * 0.8,
            size: index % 9 === 0 ? 2.8 + random() * 1.8 : 0.7 + random() * 1.25,
            color: lampColors[index % lampColors.length]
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

    /**
     * @typedef {Object} Ornament 布置在树枝上的照片挂件。
     * @property {HTMLButtonElement} button 可以放大照片的按钮。
     * @property {string} pendingThumbnail 转到前侧时才加载的缩略图地址。
     * @property {number} y 挂件的垂直坐标。
     * @property {number} radius 挂件离树干的距离。
     * @property {number} azimuth 挂件沿树干的方位角。
     * @property {number} tilt 挂件在画面中的倾斜角度。
     */
    /** @type {Ornament[]} 当前照片的挂件位置。 */
    let ornaments = [];

    // 给祝福语留出空间，树顶、挂件和底座一起等比例缩放。
    function resizeTree() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const safeArea = getComputedStyle(scene);
        const titleHeight = greeting.offsetHeight;
        const settingsBounds = settingsToggle.getBoundingClientRect();
        const sceneBounds = scene.getBoundingClientRect();
        let topGap = 26 + parseFloat(safeArea.paddingTop);
        // 窄屏上标题和设置按钮横向重叠时，把标题放到按钮下方。
        if (sceneBounds.left + (width - greeting.offsetWidth) / 2 < settingsBounds.right + 8) {
            topGap = Math.max(topGap, settingsBounds.bottom - sceneBounds.top + 18);
        }
        const top = titleHeight + topGap;
        const bottom = 32 + parseFloat(safeArea.paddingBottom);
        scale = Math.min(width / 455, Math.max(0, height - top - bottom) / 560);
        treeCenterY = (height + top - bottom) / 2;
        greeting.style.setProperty("--greeting-top", `${treeCenterY - 277 * scale - titleHeight - 8}px`);
        ornamentLayer.style.setProperty("--ornament-width", `${Math.max(55, 65 * scale)}px`);
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    // 绘制带弧线的地面和树干，让旋转保留空间参照。
    function drawGround() {
        const ground = context.createRadialGradient(0, 217, 5, 0, 217, 226);
        ground.addColorStop(0, "#79926445");
        ground.addColorStop(0.52, "#8fae8036");
        ground.addColorStop(1, "#8fae8000");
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

        context.fillStyle = "#352e20";
        context.fillRect(-13, 172, 26, 44);
        context.fillStyle = "#746047";
        context.fillRect(3, 177, 6, 38);
    }

    // 用透视缩放绘制松针和灯串，前侧更大更亮。
    function drawParticles(points, luminous) {
        for (const point of points) {
            const rotated = point.azimuth + angle;
            const z = Math.sin(rotated) * point.radius;
            const perspective = 680 / (680 - z);
            const x = Math.cos(rotated) * point.radius * perspective;
            const y = (point.y + z * 0.105) * perspective;
            const size = point.size * perspective;

            context.fillStyle = point.color;
            context.globalAlpha = (luminous ? 0.8 : 0.56) + z / 1100;
            if (luminous) {
                context.beginPath();
                context.arc(x, y, size, 0, fullTurn);
                context.fill();
                context.globalAlpha *= 0.18;
                context.beginPath();
                context.arc(x, y, size * 2.15, 0, fullTurn);
                context.fill();
            } else {
                context.fillRect(x - size, y - size * 0.35, size * 2, size * 0.95);
            }
        }
        context.globalAlpha = 1;
    }

    // 绘制树顶星星及其柔光。
    function drawStar() {
        const y = -238;
        const glow = context.createRadialGradient(0, y, 4, 0, y, 57);
        glow.addColorStop(0, "#fff1b4d0");
        glow.addColorStop(0.24, "#f9d78252");
        glow.addColorStop(1, "#f9d78200");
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
            return {
                button,
                pendingThumbnail: photo.thumbnail,
                y,
                radius: branchRadius((y + 222) / 415) + 12,
                azimuth: preset ? preset[1] : index * 2.39996,
                tilt: index % 2 ? -7 : 6
            };
        });
        ornamentLayer.replaceChildren(...ornaments.map(({ button }) => button));
    }

    // 把前侧照片投影到真实按钮，让触屏、鼠标和键盘都能打开照片。
    function drawOrnaments() {
        for (const item of ornaments) {
            const rotated = item.azimuth + angle;
            const facing = Math.sin(rotated);
            const z = facing * item.radius;
            const perspective = 680 / (680 - z);
            const x = width / 2 + Math.cos(rotated) * item.radius * perspective * scale;
            const y = treeCenterY + (item.y + z * 0.105) * perspective * scale;
            const focused = item.button === document.activeElement;
            item.button.hidden = facing < 0.12 && !focused;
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
        if (rotationEnabled && pointerId === null && !focusedOrnament) {
            angle = (angle + rotationSpeed * 0.52 * elapsed) % fullTurn;
        }
        if (!reducedMotion.matches) snowTime = (snowTime + elapsed) % 100000;
        context.clearRect(0, 0, width, height);
        drawSnow(backSnow, false);
        context.save();
        context.translate(width / 2, treeCenterY);
        context.scale(scale, scale);
        drawGround();
        drawParticles(needles, false);
        drawParticles(lamps, true);
        drawStar();
        context.restore();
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

    // 用按钮状态触发展开和收起动画，收起时立即停用面板控件。
    function setSettingsOpen(open) {
        settingsPanel.toggleAttribute("inert", !open);
        settingsToggle.setAttribute("aria-expanded", String(open));
    }

    window.christmasTree = { setPhotoOrnaments, setViewerOpen };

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
        return;
    }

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

    // 用指针事件同时支持鼠标和触屏的水平拖动。
    canvas.addEventListener("pointerdown", (event) => {
        if (pointerId !== null || !event.isPrimary || event.button !== 0) return;
        pointerId = event.pointerId;
        pointerX = event.clientX;
        canvas.setPointerCapture(pointerId);
        canvas.classList.add("is-dragging");
    });
    canvas.addEventListener("pointermove", (event) => {
        if (event.pointerId !== pointerId) return;
        angle = (angle + (event.clientX - pointerX) * 0.009) % fullTurn;
        pointerX = event.clientX;
    });
    canvas.addEventListener("lostpointercapture", () => {
        pointerId = null;
        canvas.classList.remove("is-dragging");
    });

    new ResizeObserver(resizeTree).observe(canvas);
    resizeTree();
    updateRotationControls();
    requestAnimationFrame(drawFrame);
})();
