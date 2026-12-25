(() => {
    "use strict";

    // 声音控件和默认八音盒音轨。
    const musicEnabled = document.querySelector("#music-enabled");
    const effectsEnabled = document.querySelector("#effects-enabled");
    const quickToggle = document.querySelector("#music-toggle");
    const quickLabel = document.querySelector("#music-label");
    const input = document.querySelector("#music-file");
    const title = document.querySelector("#music-title");
    const status = document.querySelector("#music-status");
    const defaultTrack = "audio/jingle-bells-1857.wav";
    const defaultTitle = "铃儿响叮当 · 1857 年谱本";
    const player = new Audio();
    const effects = new Map(); // 按需创建的音效播放器。
    let localTrack; // 当前本地歌曲及其浏览器临时地址。
    let trackChanged = false; // 避免异步读取旧曲目覆盖刚选定的新曲目。
    let playbackRequest = 0; // 忽略已被下一次手动操作替代的播放结果。

    player.preload = "none";
    player.loop = true;
    player.volume = 0.48;

    // 更新快捷按钮和面板开关，使状态与当前播放请求一致。
    function syncPlayback(enabled) {
        musicEnabled.checked = enabled;
        quickToggle.setAttribute("aria-pressed", String(enabled));
        quickLabel.textContent = enabled ? "静音" : "音乐";
    }

    // 启动音乐，浏览器拒绝自动播放时提示可通过首次点击重试。
    function setMusic(enabled, automatic = false) {
        const request = ++playbackRequest;
        syncPlayback(enabled);
        if (!enabled) {
            player.pause();
            return;
        }
        if (!player.getAttribute("src")) player.src = localTrack?.url ?? defaultTrack;
        status.textContent = "";
        void player.play().catch((error) => {
            if (request !== playbackRequest || error.name === "AbortError" || !musicEnabled.checked) return;
            syncPlayback(false);
            status.textContent = automatic && error.name === "NotAllowedError"
                ? "点一下页面播放音乐。"
                : "音乐无法播放，请重试或换一首本地音乐。";
        });
    }

    // 用户开始播放或手动切换后，撤掉自动播放重试。
    function cancelAutoplay() {
        window.removeEventListener("pointerup", retryAutoplay);
        window.removeEventListener("keydown", retryAutoplay);
    }

    // 浏览器允许前不强制播放，在首次非音乐控件的操作中重试。
    function retryAutoplay(event) {
        if (event.target instanceof Element && event.target.closest("#music-toggle, #music-enabled")) return;
        cancelAutoplay();
        if (player.paused) setMusic(true, true);
    }

    // 保存本地曲目，清除后下次回到默认八音盒。
    function musicStorage(mode, operation) {
        return new Promise((resolve, reject) => {
            const open = indexedDB.open("christmas-tree-music", 1);
            open.onupgradeneeded = () => open.result.createObjectStore("tracks");
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
                const database = open.result;
                const transaction = database.transaction("tracks", mode);
                const request = operation(transaction.objectStore("tracks"));
                transaction.oncomplete = () => { database.close(); resolve(request.result); };
                transaction.onabort = () => { database.close(); reject(transaction.error); };
            };
        });
    }

    // 应用曲目后释放上一个临时地址，保留既有播放开关状态。
    function applyTrack(record) {
        player.pause();
        if (localTrack) URL.revokeObjectURL(localTrack.url);
        localTrack = record ? { ...record, url: URL.createObjectURL(record.blob) } : undefined;
        title.textContent = localTrack?.name ?? defaultTitle;
        player.removeAttribute("src");
        player.load();
        if (musicEnabled.checked) setMusic(true);
    }

    // 设置用户选择的音频，可由音乐文件或分享文件调用。
    async function setLocalTrack(blob, name) {
        if (!blob.size || blob.size > 15 * 1024 * 1024) throw new Error("请选择 15 MB 以内的音频文件。");
        const record = { blob, name };
        trackChanged = true;
        applyTrack(record);
        try { await musicStorage("readwrite", (store) => store.put(record, "local")); }
        catch { status.textContent = "当前浏览器只能在本次访问使用这首音乐。"; }
    }

    // 只在开启音效后按需播放聚散、金粉和相纸声。
    function playEffect(kind) {
        if (!effectsEnabled.checked || !["whoosh", "sparkle", "paper"].includes(kind)) return;
        let audio = effects.get(kind);
        if (!audio) {
            audio = new Audio();
            audio.preload = "none";
            audio.src = `audio/${kind}.wav`;
            audio.volume = kind === "sparkle" ? 0.35 : 0.31;
            effects.set(kind, audio);
        }
        audio.currentTime = 0;
        void audio.play().catch(() => { /* 浏览器阻止播放时，界面仍正常响应。 */ });
    }

    // 返回可打包的本地曲目，默认公版音轨无需重复打包。
    function getLocalTrack() {
        return localTrack;
    }

    quickToggle.addEventListener("click", () => {
        cancelAutoplay();
        setMusic(!musicEnabled.checked);
    });
    musicEnabled.addEventListener("change", () => {
        cancelAutoplay();
        setMusic(musicEnabled.checked);
    });
    effectsEnabled.addEventListener("change", () => {
        if (!effectsEnabled.checked) effects.forEach((audio) => { audio.pause(); });
        try { localStorage.setItem("christmas-tree-effects", String(effectsEnabled.checked)); } catch { /* 仅影响本次访问。 */ }
    });
    document.querySelector("#select-music").addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
        const [file] = input.files;
        input.value = "";
        if (!file) return;
        try { await setLocalTrack(file, file.name); }
        catch (error) { status.textContent = error.message; }
    });
    document.querySelector("#reset-music").addEventListener("click", () => {
        trackChanged = true;
        applyTrack();
        void musicStorage("readwrite", (store) => store.delete("local")).catch(() => {
            status.textContent = "当前浏览器未能保存恢复默认曲目的设置。";
        });
    });

    // 本地换曲与音效偏好独立恢复，背景音乐默认开启。
    try { effectsEnabled.checked = localStorage.getItem("christmas-tree-effects") !== "false"; } catch { /* 默认开启音效。 */ }
    if ("indexedDB" in window) void musicStorage("readonly", (store) => store.get("local")).then((record) => {
        if (record && !trackChanged) applyTrack(record);
    }, () => { /* 默认曲目仍可正常播放。 */ });

    player.addEventListener("playing", cancelAutoplay, { once: true });
    window.addEventListener("pointerup", retryAutoplay);
    window.addEventListener("keydown", retryAutoplay);
    setMusic(true, true);

    window.christmasSound = { playEffect, getLocalTrack, setLocalTrack };
})();
