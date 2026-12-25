(() => {
    "use strict";

    // 外观设置控件和参考站的五套主色，顺序是树体、灯光、点缀、天空。
    const themes = {
        rose: ["#f03d99", "#ff8f2e", "#f03d99", "#29a8ff"],
        daylight: ["#2499b3", "#ffd6a8", "#ff805c", "#33dbdb"],
        frost: ["#478aff", "#c7dbff", "#5299ff", "#4dd1ff"],
        dream: ["#8538f2", "#dbb3ff", "#5c6bff", "#6b9eff"],
        pink: ["#ff6ba8", "#ffb8a8", "#ff75ad", "#bd9eff"]
    };
    const layout = document.querySelector(".layout");
    const scene = document.querySelector("#scene");
    const wish = document.querySelector("#scene-wish");
    const themeSelect = document.querySelector("#theme");
    const backgroundSelect = document.querySelector("#background");
    const colorPanel = document.querySelector("#theme-colors");
    const colorInputs = [...colorPanel.querySelectorAll("input")];
    const wishInput = document.querySelector("#greeting-input");
    const showControls = document.querySelector("#show-controls");
    const settingsToggle = document.querySelector("#settings-toggle");
    const fullscreen = document.querySelector("#fullscreen");
    const exportButton = document.querySelector("#export-scene");
    const importButton = document.querySelector("#import-scene");
    const fileInput = document.querySelector("#scene-file");
    const shareStatus = document.querySelector("#share-status");
    const appearanceKey = "christmas-tree-appearance"; // 保存当前浏览器的外观设置。
    const fileLimit = 36 * 1024 * 1024; // 分享文件展开前的大小上限。

    // 枚举外观控件的当前值，供本机保存或导出分享文件。
    function currentAppearance() {
        return {
            theme: themeSelect.value, background: backgroundSelect.value,
            colors: colorInputs.map((input) => input.value), wish: wishInput.value
        };
    }

    // 更新树、背景和祝福语，设置变化时一并保存在本机。
    function paintAppearance() {
        const { theme, background, colors, wish: message } = currentAppearance();
        const [tree, lights, accent, sky] = theme === "custom" ? colors : themes[theme];
        scene.style.setProperty("--sky", sky);
        scene.style.setProperty("--tree-light", lights);
        scene.dataset.background = background;
        colorPanel.hidden = theme !== "custom";
        wish.textContent = message.trim();
        wish.hidden = !wish.textContent;
        window.christmasTree.setPalette(tree, lights, accent);
        window.christmasTree.resizeTree();
        try { localStorage.setItem(appearanceKey, JSON.stringify(currentAppearance())); } catch { /* 隐私模式下只更新当前页面。 */ }
    }

    // 只应用已知的主题、颜色和纯文本祝福语。
    function restoreAppearance(value) {
        if (value && typeof value === "object") {
            if (Object.hasOwn(themes, value.theme) || value.theme === "custom") themeSelect.value = value.theme;
            if ([...backgroundSelect.options].some((option) => option.value === value.background)) backgroundSelect.value = value.background;
            if (Array.isArray(value.colors)) colorInputs.forEach((input, i) => {
                if (/^#[0-9a-f]{6}$/i.test(value.colors[i])) input.value = value.colors[i];
            });
            if (typeof value.wish === "string") wishInput.value = value.wish.slice(0, wishInput.maxLength);
        }
        paintAppearance();
    }

    // 切换简洁模式，并把键盘焦点移到仍可访问的按钮。
    function hideControls(hidden) {
        layout.classList.toggle("is-clean", hidden);
        showControls.hidden = !hidden;
        if (hidden && settingsToggle.getAttribute("aria-expanded") === "true") settingsToggle.click();
        (hidden ? showControls : settingsToggle).focus();
        window.christmasTree.resizeTree();
    }

    // 浏览器支持时启用原生全屏，退出后同步按钮文字。
    async function toggleFullscreen() {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
            else hideControls(true);
        } catch { hideControls(true); }
    }

    // 转换本地素材为 JSON 可保存的形式，不向站点发送文件。
    function encodeBlob(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    }

    // 将当前外观、个人照片及本地音乐打包成一个可导入的文件。
    async function exportScene() {
        exportButton.disabled = true;
        try {
            const photos = await window.christmasPhotos.exportPersonalPhotos();
            const music = window.christmasSound?.getLocalTrack();
            const bundle = {
                version: 1, appearance: currentAppearance(),
                photos: await Promise.all(photos.map(async ({ name, image, thumbnail }) => ({
                    name, image: await encodeBlob(image), thumbnail: await encodeBlob(thumbnail)
                }))),
                music: music ? { name: music.name, audio: await encodeBlob(music.blob) } : null
            };
            const file = new Blob([JSON.stringify(bundle)], { type: "application/json" });
            if (file.size > fileLimit) throw new Error("分享文件超过 36 MB，请减少照片或换用较小的音频。");
            const link = document.createElement("a");
            link.href = URL.createObjectURL(file);
            link.download = "圣诞照片树.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            shareStatus.textContent = "已导出文件，可在此页用「导入分享文件」打开。";
        } catch (error) {
            shareStatus.textContent = error.message || "无法导出分享文件。";
        } finally { exportButton.disabled = false; }
    }

    // 仅解码分享文件中的合法图片及音频数据。
    async function decodeBlob(data, allowedType) {
        if (typeof data !== "string" || !allowedType.test(data.slice(0, 96))) throw new Error("分享文件中含有无法识别的素材。");
        const blob = await (await fetch(data)).blob();
        if (!blob.size || blob.size > 15 * 1024 * 1024) throw new Error("分享文件中有素材超过 15 MB。");
        return blob;
    }

    // 先检查分享文件，再导入照片和设置，已有照片继续保留。
    async function importScene(file) {
        if (!file) return;
        importButton.disabled = true;
        try {
            if (file.size > fileLimit) throw new Error("分享文件超过 36 MB。");
            const bundle = JSON.parse(await file.text());
            if (!bundle || bundle.version !== 1 || !Array.isArray(bundle.photos) || bundle.photos.length > 18) throw new Error("无法识别此分享文件。");
            const imageType = /^data:image\/(?:webp|png|jpeg);base64,/i;
            const entries = await Promise.all(bundle.photos.map(async (item) => ({
                name: String(item.name || "分享照片").slice(0, 120),
                image: await decodeBlob(item.image, imageType), thumbnail: await decodeBlob(item.thumbnail, imageType)
            })));
            const track = bundle.music ? await decodeBlob(bundle.music.audio, /^data:(?:audio\/[a-z\d.+-]+|application\/octet-stream);base64,/i) : null;
            const count = await window.christmasPhotos.importSharedPhotos(entries);
            if (track) await window.christmasSound.setLocalTrack(track, String(bundle.music.name || "分享音乐").slice(0, 120));
            restoreAppearance(bundle.appearance);
            shareStatus.textContent = `已导入主题及 ${count} 张个人照片${count < entries.length ? "，照片已达保存上限" : ""}。`;
        } catch (error) {
            shareStatus.textContent = error instanceof SyntaxError ? "无法识别此分享文件。" : error.message;
        } finally { importButton.disabled = false; }
    }

    themeSelect.addEventListener("change", () => {
        if (themeSelect.value !== "custom") colorInputs.forEach((input, i) => { input.value = themes[themeSelect.value][i]; });
        paintAppearance();
    });
    backgroundSelect.addEventListener("change", paintAppearance);
    wishInput.addEventListener("input", paintAppearance);
    colorInputs.forEach((input) => input.addEventListener("input", paintAppearance));
    fullscreen.addEventListener("click", () => void toggleFullscreen());
    document.addEventListener("fullscreenchange", () => { fullscreen.textContent = document.fullscreenElement ? "退出全屏" : "全屏"; });
    document.querySelector("#hide-controls").addEventListener("click", () => hideControls(true));
    showControls.addEventListener("click", () => hideControls(false));
    document.querySelector("#copy-link").addEventListener("click", async () => {
        const link = new URL("./", location.href).href;
        try {
            await navigator.clipboard.writeText(link);
            shareStatus.textContent = "已复制网站链接。";
        } catch { shareStatus.textContent = link; }
    });
    exportButton.addEventListener("click", () => void exportScene());
    importButton.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
        const [file] = fileInput.files;
        fileInput.value = "";
        void importScene(file);
    });

    // 无效或不可访问的浏览器记录使用默认主题。
    let savedAppearance;
    try { savedAppearance = JSON.parse(localStorage.getItem(appearanceKey)); } catch { /* 使用默认外观。 */ }
    restoreAppearance(savedAppearance);
})();
