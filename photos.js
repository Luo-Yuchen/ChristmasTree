(() => {
    "use strict";

    const photoList = document.querySelector("#photo-list");
    const photoCount = document.querySelector("#photo-count");
    const photoInput = document.querySelector("#photo-input");
    const importButton = document.querySelector("#import-button");
    const status = document.querySelector("#photo-status");
    const viewer = document.querySelector("#viewer");
    const viewerImage = document.querySelector("#viewer-image");
    const viewerTitle = document.querySelector("#viewer-title");
    const viewerSource = document.querySelector("#viewer-source");
    const closeViewer = document.querySelector("#close-viewer");
    const removeButton = document.querySelector("#remove-photo");
    const maxPhotos = 18;
    const maxFileSize = 15 * 1024 * 1024;

    /**
     * @typedef {Object} Photo 界面上显示的一张照片。
     * @property {string} id 照片的唯一编号。
     * @property {string} name 放大查看时显示的标题。
     * @property {string} src 大图的地址。
     * @property {string} thumbnail 挂件和列表使用的缩略图地址。
     * @property {boolean} personal 是否为当前浏览器导入的照片。
     */

    // 按编号加载婚礼照片，更新副本时同步更新版本号以避开旧缓存。
    /** @type {Photo[]} 网站随附的公开照片。 */
    const presets = Array.from({ length: 16 }, (_, index) => {
        const number = String(index + 1).padStart(2, "0");
        return {
            id: `wedding-${number}`,
            name: `我们结婚啦 · ${number}`,
            src: `photos/wedding/${number}.jpg?v=3`,
            thumbnail: `photos/wedding/${number}-thumb.jpg?v=3`,
            personal: false
        };
    });

    /**
     * @typedef {Object} PhotoRecord 保存在浏览器中的个人照片。
     * @property {string} id 用于读取和移除照片的存储键。
     * @property {string} name 导入时的文件名。
     * @property {number} createdAt 导入时间，用于恢复列表顺序。
     * @property {Blob} image 放大查看使用的图片数据。
     * @property {Blob} thumbnail 挂件和列表使用的小图数据。
     */

    /** @type {IDBDatabase | undefined} 当前站点的照片数据库。 */
    let database;
    /** @type {Photo[]} 从当前浏览器加载的个人照片。 */
    let personalPhotos = [];
    /** @type {Photo | undefined} 当前放大查看的照片。 */
    let activePhoto;
    /** @type {Animation | undefined} 查看器的放大动画，关闭时反向播放。 */
    let viewerAnimation;
    // 关闭查看器后还原焦点的位置，并防止正在进行的导入重复提交。
    let opener;
    let importing = false;

    // 打开当前浏览器的本地数据库，首次使用时创建照片表。
    function openPhotoDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open("christmas-tree", 1);
            request.onupgradeneeded = () => request.result.createObjectStore("photos", { keyPath: "id" });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error("照片库暂时被占用"));
        });
    }

    // 等待事务完成后再更新界面，避免存储失败时显示错误的照片状态。
    function photoTransaction(mode, operation) {
        return new Promise((resolve, reject) => {
            const transaction = database.transaction("photos", mode);
            const request = operation(transaction.objectStore("photos"));
            transaction.oncomplete = () => resolve(request.result);
            transaction.onabort = () => reject(transaction.error || new Error("照片操作已取消"));
            transaction.onerror = () => reject(transaction.error || request.error);
        });
    }

    // 将本地二进制数据转换为只在当前页面有效的显示地址。
    function toPersonalPhoto(record) {
        return {
            id: record.id,
            name: record.name,
            src: URL.createObjectURL(record.image),
            thumbnail: URL.createObjectURL(record.thumbnail),
            personal: true
        };
    }

    // 同时更新照片列表和树上挂件，两处使用相同的查看器。
    function renderPhotos() {
        const photos = [...presets, ...personalPhotos];
        const tiles = photos.map((photo) => {
            const tile = document.createElement("button");
            const image = document.createElement("img");
            tile.className = "photo-tile";
            tile.type = "button";
            tile.setAttribute("aria-label", `放大查看：${photo.name}`);
            tile.addEventListener("click", () => openPhoto(photo, tile));
            image.alt = "";
            image.loading = "lazy";
            image.decoding = "async";
            image.src = photo.thumbnail;
            tile.append(image);
            return tile;
        });
        photoList.replaceChildren(...tiles);
        photoCount.textContent = `${photos.length} 张`;
        window.christmasTree.setPhotoOrnaments(photos, openPhoto);
    }

    // 从缩略图的位置和倾角展开，打开与缩回沿用同一条轨迹。
    function animatePhotoZoom(sourceRect, source) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const viewerRect = viewer.getBoundingClientRect();
        const imageRect = viewerImage.getBoundingClientRect();
        const imageX = imageRect.left + imageRect.width / 2;
        const imageY = imageRect.top + imageRect.height / 2;
        viewer.style.transformOrigin = `${imageX - viewerRect.left}px ${imageY - viewerRect.top}px`;
        const sourceTransform = source ? getComputedStyle(source).transform : "none";
        // 树上照片沿用挂件原有倾角，列表中的照片轻轻倾斜后转正。
        let tilt = -3;
        if (sourceTransform !== "none") {
            const matrix = new DOMMatrixReadOnly(sourceTransform);
            tilt = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
        }
        let start = `translate(0px, 0px) rotate(${tilt}deg) scale(0.8)`;
        if (sourceRect?.width && sourceRect.height && imageRect.width && imageRect.height) {
            const x = sourceRect.left + sourceRect.width / 2 - imageX;
            const y = sourceRect.top + sourceRect.height / 2 - imageY;
            const scale = Math.min(0.8, sourceRect.width / imageRect.width, sourceRect.height / imageRect.height);
            start = `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${scale})`;
        }
        // 淡入淡出集中在缩略图附近，避免大图在移动途中突然变暗。
        viewerAnimation = viewer.animate([
            { transform: start, opacity: 0 },
            { offset: 0.32, opacity: 1 },
            { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 }
        ], { duration: 520, easing: "cubic-bezier(0.35, 0, 0.2, 1)", fill: "both" });
    }

    // 先用缩略图开始放大，大图解码后在相同尺寸下替换。
    function openPhoto(photo, source = document.activeElement?.closest("button.ornament, button.photo-tile")) {
        const thumbnail = source?.querySelector("img");
        const sourceRect = thumbnail?.getBoundingClientRect();
        const hasThumbnail = Boolean(thumbnail?.naturalWidth && thumbnail.naturalHeight);
        const aspect = hasThumbnail ? thumbnail.naturalWidth / thumbnail.naturalHeight : 1.5;
        // 点击后立即优先请求大图，动画期间先显示已加载的缩略图。
        const fullImage = hasThumbnail && photo.src !== photo.thumbnail ? new Image() : null;
        if (fullImage) {
            fullImage.fetchPriority = "high";
            fullImage.src = photo.src;
        }
        activePhoto = photo;
        opener = source;
        viewerAnimation?.cancel();
        viewerAnimation = undefined;
        viewer.classList.remove("is-closing");
        viewer.style.setProperty("--photo-ratio", aspect);
        viewerImage.fetchPriority = "high";
        viewerImage.src = hasThumbnail ? photo.thumbnail : photo.src;
        viewerImage.alt = photo.name;
        viewerTitle.textContent = photo.name;
        viewerSource.textContent = photo.personal ? "这台浏览器中的照片" : "网站预置照片";
        removeButton.hidden = !photo.personal;
        window.christmasTree.setViewerOpen(true);
        viewer.showModal();
        window.christmasSound?.playEffect("paper");
        animatePhotoZoom(sourceRect, source);

        if (!fullImage) return;
        // 快速切换或关闭时，避免迟到的大图覆盖当前照片。
        void fullImage.decode().then(() => {
            if (viewer.open && !viewer.classList.contains("is-closing") && activePhoto === photo) viewerImage.src = photo.src;
        }, () => { /* 大图加载失败时保留已显示的缩略图。 */ });
    }

    // 从当前画面反放原动画，缩回挂件后再关闭查看器。
    function closePhoto() {
        if (!viewer.open || viewer.classList.contains("is-closing")) return;
        window.christmasSound?.playEffect("paper");
        if (!viewerAnimation?.currentTime || matchMedia("(prefers-reduced-motion: reduce)").matches) {
            viewer.close();
            return;
        }

        viewer.classList.add("is-closing");
        const animation = viewerAnimation;
        animation.reverse();
        void animation.finished.then(() => {
            if (viewer.open && viewerAnimation === animation) viewer.close();
        }, () => { /* 查看器提前关闭时，动画会被取消。 */ });
    }

    // 按显示用途缩放图片，在手机上限制照片解码后的内存占用。
    function toImageBlob(image, maxEdge) {
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("无法处理图片"));
            }, "image/webp", 0.9);
        });
    }

    // 让浏览器验证图片能否解码，保存大图和缩略图供后续显示。
    async function readPhoto(file) {
        const source = URL.createObjectURL(file);
        try {
            const image = new Image();
            image.src = source;
            await image.decode();
            const [full, thumbnail] = await Promise.all([toImageBlob(image, 1920), toImageBlob(image, 256)]);
            return { id: crypto.randomUUID(), name: file.name, createdAt: Date.now(), image: full, thumbnail };
        } finally {
            URL.revokeObjectURL(source);
        }
    }

    // 逐张导入图片，损坏的图片不影响同批次其余照片。
    async function importPhotos(files) {
        if (!database || importing || files.length === 0) return;
        importing = true;
        importButton.disabled = true;
        status.textContent = "正在导入照片…";
        let added = 0;
        let rejected = 0;
        let tooLarge = 0;
        let skipped = 0;
        let storageFailed = false;
        try {
            for (const file of files) {
                if (personalPhotos.length >= maxPhotos) {
                    skipped += 1;
                    continue;
                }
                if (file.size > maxFileSize) {
                    tooLarge += 1;
                    continue;
                }
                let record;
                try {
                    record = await readPhoto(file);
                } catch {
                    rejected += 1;
                    continue;
                }
                try {
                    await photoTransaction("readwrite", (store) => store.put(record));
                } catch {
                    storageFailed = true;
                    break;
                }
                personalPhotos.push(toPersonalPhoto(record));
                added += 1;
            }
            if (added) renderPhotos();
            status.textContent = [
                added ? `已导入 ${added} 张照片` : "",
                rejected ? `${rejected} 张图片无法读取` : "",
                tooLarge ? `${tooLarge} 张图片超过 15 MB` : "",
                skipped ? `个人照片最多保存 ${maxPhotos} 张` : "",
                storageFailed ? "浏览器未能保存剩余照片" : ""
            ].filter(Boolean).join("。") + "。";
        } finally {
            importing = false;
            importButton.disabled = false;
        }
    }

    // 移除个人照片并释放其临时显示地址。
    async function removeActivePhoto() {
        const photo = activePhoto;
        if (!photo?.personal || viewer.classList.contains("is-closing")) return;
        removeButton.disabled = true;
        try {
            await photoTransaction("readwrite", (store) => store.delete(photo.id));
            personalPhotos = personalPhotos.filter(({ id }) => id !== photo.id);
            if (activePhoto === photo) viewer.close();
            renderPhotos();
            URL.revokeObjectURL(photo.src);
            URL.revokeObjectURL(photo.thumbnail);
            status.textContent = "已移除这张照片。";
        } catch {
            viewerSource.textContent = "未能移除照片，请重试。";
        } finally {
            removeButton.disabled = false;
        }
    }

    // 预置照片立即可用，随后读取本设备存下来的照片。
    async function initializePhotos() {
        renderPhotos();
        importButton.disabled = true;
        try {
            database = await openPhotoDatabase();
            const records = await photoTransaction("readonly", (store) => store.getAll());
            personalPhotos = records.sort((a, b) => a.createdAt - b.createdAt).map(toPersonalPhoto);
            if (personalPhotos.length > 0) renderPhotos();
            importButton.disabled = false;
        } catch {
            status.textContent = "当前浏览器的照片存储不可用，仍可查看预置照片。";
        }
    }

    // 读取当前浏览器导入的照片，供分享文件打包使用。
    function exportPersonalPhotos() {
        return database ? photoTransaction("readonly", (store) => store.getAll()) : Promise.resolve([]);
    }

    // 在一个事务中加入分享文件中的照片，保留现有照片与原始网页副本。
    async function importSharedPhotos(entries) {
        if (!entries.length) return 0;
        if (!database || importing) throw new Error("当前无法写入照片");
        importing = true;
        importButton.disabled = true;
        try {
            const records = entries.slice(0, Math.max(0, maxPhotos - personalPhotos.length)).map((entry, index) => ({
                id: crypto.randomUUID(), name: entry.name, createdAt: Date.now() + index,
                image: entry.image, thumbnail: entry.thumbnail
            }));
            if (!records.length) return 0;
            await photoTransaction("readwrite", (store) => {
                for (const item of records.slice(0, -1)) store.add(item);
                return store.add(records.at(-1));
            });
            personalPhotos.push(...records.map(toPersonalPhoto));
            renderPhotos();
            return records.length;
        } finally {
            importing = false;
            importButton.disabled = false;
        }
    }

    window.christmasPhotos = { exportPersonalPhotos, importSharedPhotos };

    // 设置第一次展开前隐藏列表，避免触发额外的缩略图请求。
    document.querySelector("#settings-toggle").addEventListener("click", () => { photoList.hidden = false; }, { once: true });
    importButton.addEventListener("click", () => photoInput.click());
    photoInput.addEventListener("change", () => {
        const files = Array.from(photoInput.files);
        photoInput.value = "";
        void importPhotos(files);
    });
    closeViewer.addEventListener("click", closePhoto);
    viewer.addEventListener("click", (event) => {
        if (event.target === viewer) closePhoto();
    });
    // 拦截 Esc 的默认关闭，让键盘关闭也播放缩回动画。
    viewer.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        closePhoto();
    });
    viewer.addEventListener("cancel", (event) => {
        event.preventDefault();
        closePhoto();
    });
    viewer.addEventListener("close", () => {
        if (viewer.open) return;
        viewerAnimation?.cancel();
        viewerAnimation = undefined;
        viewer.classList.remove("is-closing");
        viewerImage.removeAttribute("src");
        window.christmasTree.setViewerOpen(false);
        activePhoto = undefined;
        // 浏览器通常会恢复焦点，只有焦点丢失时才手动补回。
        if (document.activeElement === document.body) {
            if (opener?.isConnected && !opener.closest("[hidden], [inert]")) opener.focus();
            else if (importButton.closest("[inert]")) document.querySelector("#settings-toggle").focus();
            else importButton.focus();
        }
    });
    removeButton.addEventListener("click", () => void removeActivePhoto());

    void initializePhotos();
})();
