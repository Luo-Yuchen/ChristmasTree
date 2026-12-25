(() => {
    "use strict";

    // 模型与 SDK 只在用户启用手势后加载，摄像头帧一直留在浏览器。
    const visionPackage = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
    const handModel = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
    const video = document.querySelector("#gesture-video");
    const button = document.querySelector("#gesture-toggle");
    const status = document.querySelector("#gesture-status");
    const cursor = document.querySelector("#gesture-cursor");
    const viewer = document.querySelector("#viewer");
    let stream; // 用户开启后的摄像头媒体流。
    let detector; // 本机运行的手部位置模型。
    let modelDownload; // 关闭摄像头时一并取消未完成的模型下载。
    let timer; // 对摄像头进行限频采样的计时器。
    let generation = 0; // 丢弃在关闭摄像头之后才完成的启动请求。
    let candidate = ""; // 等待连续识别的手势。
    let lastGesture = ""; // 上一个已执行的手势。
    let stableFrames = 0; // 同一个手势连续出现的帧数。
    let lastVideoTime = -1; // 跳过尚未更新的摄像头帧。

    // 根据掌心到指尖的距离判断张手、握拳和捏合。
    function classifyHand(hand) {
        const distance = (a, b) => Math.hypot(hand[a].x - hand[b].x, hand[a].y - hand[b].y);
        const palm = Math.max(0.025, distance(0, 9));
        const extended = [8, 12, 16, 20].filter((tip) => distance(0, tip) > distance(0, tip - 2) * 1.17).length;
        if (distance(4, 8) < palm * 0.27 && distance(0, 8) > palm * 1.14) return "pinch";
        if (extended === 4) return "open";
        if (extended === 0) return "fist";
        return "";
    }

    // 选取手指附近最接近的可见挂件，使用现有的照片打开交互。
    function pickPhoto(x, y) {
        let nearest;
        let maxDistance = 75;
        document.querySelectorAll(".ornament:not([hidden])").forEach((card) => {
            const rect = card.getBoundingClientRect();
            const distance = Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2);
            if (distance < maxDistance) {
                nearest = card;
                maxDistance = distance;
            }
        });
        nearest?.click();
    }

    // 连续多帧稳定后才响应手势，避免短暂识别抖动触发聚散。
    function captureHand() {
        if (document.hidden || video.readyState < 2 || video.currentTime === lastVideoTime) return;
        lastVideoTime = video.currentTime;
        try {
            const [hand] = detector.detectForVideo(video, performance.now()).landmarks;
            cursor.hidden = !hand || viewer.open;
            const gesture = hand ? classifyHand(hand) : "";
            stableFrames = gesture === candidate ? stableFrames + 1 : 1;
            candidate = gesture;
            if (!hand) {
                if (stableFrames >= 3) lastGesture = "";
                return;
            }
            const x = (1 - hand[8].x) * window.innerWidth;
            const y = hand[8].y * window.innerHeight;
            cursor.style.left = `${x}px`;
            cursor.style.top = `${y}px`;
            if (stableFrames < 3 || gesture === lastGesture || viewer.open) return;
            lastGesture = gesture;
            if (gesture === "fist" || gesture === "open") window.christmasTree.setSpread(gesture === "open");
            if (gesture === "pinch") pickPhoto(x, y);
        } catch { stopCamera("手势识别已停止，可重新启用。"); }
    }

    // 停用手势时关闭摄像头和模型，按钮仍可重新启动。
    function stopCamera(message) {
        generation += 1;
        clearInterval(timer);
        modelDownload?.abort();
        stream?.getTracks().forEach((track) => track.stop());
        detector?.close();
        stream = detector = undefined;
        video.srcObject = null;
        cursor.hidden = true;
        candidate = lastGesture = "";
        stableFrames = 0;
        lastVideoTime = -1;
        button.setAttribute("aria-pressed", "false");
        button.textContent = "启用摄像头手势";
        if (message) status.textContent = message;
    }

    // 明确启用后才请求权限，并延迟下载本机推理所需的文件。
    async function startCamera() {
        const request = ++generation;
        let downloadTimeout;
        button.setAttribute("aria-pressed", "true");
        button.textContent = "关闭摄像头手势";
        status.textContent = "等待摄像头权限…";
        try {
            if (!navigator.mediaDevices?.getUserMedia) throw new Error("当前浏览器无法使用摄像头。");
            const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } } });
            if (generation !== request) { camera.getTracks().forEach((track) => track.stop()); return; }
            stream = camera;
            video.srcObject = stream;
            await video.play();
            if (generation !== request) return;
            status.textContent = "正在加载本地手势模型…";
            // 并行加载模型和代码，网络异常时及时回到按钮操作。
            modelDownload = new AbortController();
            const download = modelDownload;
            downloadTimeout = setTimeout(() => download.abort(), 55000);
            const [sdk, modelResponse] = await Promise.all([
                import(`${visionPackage}/vision_bundle.mjs`),
                fetch(handModel, { signal: download.signal })
            ]);
            if (!modelResponse.ok) throw new Error("手势模型不可用");
            const { HandLandmarker, FilesetResolver } = sdk;
            const modelData = new Uint8Array(await modelResponse.arrayBuffer());
            clearTimeout(downloadTimeout);
            const files = await FilesetResolver.forVisionTasks(`${visionPackage}/wasm`);
            if (generation !== request) return;
            const model = await HandLandmarker.createFromOptions(files, {
                baseOptions: { modelAssetBuffer: modelData, delegate: "CPU" }, runningMode: "VIDEO", numHands: 1
            });
            if (generation !== request) { model.close(); return; }
            detector = model;
            status.textContent = "手势已开启。握拳聚合，张手散开，捏合选照片。";
            timer = setInterval(captureHand, 100);
        } catch (error) {
            if (generation !== request) return;
            const message = error.name === "NotAllowedError" ? "摄像头权限未开启，仍可用按钮操作。" : "无法启动手势识别，请检查网络和摄像头，或使用按钮。";
            stopCamera(message);
        } finally {
            clearTimeout(downloadTimeout);
            if (generation === request) modelDownload = undefined;
        }
    }

    button.addEventListener("click", () => {
        if (button.getAttribute("aria-pressed") === "true") stopCamera("手势已关闭，仍可用按钮聚散。");
        else void startCamera();
    });
    window.addEventListener("pagehide", () => stopCamera("手势已关闭，可重新启用。"));
})();
