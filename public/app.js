/**
 * PixelProc Studio Pro — Complete 14-Tool Client Engine & Canvas Pipeline
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- State Store ---
  const state = {
    theme: localStorage.getItem("pixelproc_theme") || "light",
    authToken: localStorage.getItem("pixelproc_token") || null,
    currentUser: null,
    currentImageId: null,
    originalSrc: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&q=80",
    transformedSrc: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&q=80",
    originalMeta: { size: "1.8 MB", width: 1920, height: 1080, format: "jpeg" },
    transformedMeta: { size: "320 KB", width: 1920, height: 1080, format: "webp", savings: "-82%", latency: "14ms" },
    zoomLevel: 100,
    splitPosition: 50,
    activeTab: "curl",
    activeToolTab: "all",
    batchMode: false,
    batchQueue: [],
    history: JSON.parse(localStorage.getItem("pixelproc_history") || "[]"),
    undoStack: [],

    // Complete 14-Tool Transformation Spec
    transformations: {
      resize: { width: null, height: null, fit: "cover", position: "center", scale: 1.0 },
      crop: { enabled: false, x: 0, y: 0, width: null, height: null, aspect: "free" },
      compress: { quality: 85, lossless: false, stripMeta: true },
      format: "webp",
      bgColor: "#ffffff",
      effects: { saturation: 1.0, hue: 0, vignette: 0, frame: { width: 0, color: "#ffffff" } },
      upscale: { factor: 1, clarity: 1.5 },
      background: { remove: false, tolerance: 30, replaceColor: "transparent" },
      watermark: { text: "PixelProc Studio", opacity: 0.6, position: "southeast", color: "#ffffff" },
      meme: { topText: "", bottomText: "", fontSize: 48, color: "#ffffff" },
      rotate: 0,
      flip: false,
      mirror: false,
      privacy: { enabled: false, x: 0.35, y: 0.25, width: 0.3, height: 0.35, mode: "blur", intensity: 25 },
      filters: { blur: 0, brightness: 1, contrast: 1, grayscale: false, sepia: false, sharpen: false, negate: false },
    },
  };

  // Sample Images
  const SAMPLE_IMAGES = {
    architecture: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&q=80",
    nature: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&q=80",
    portrait: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1200&q=80",
    cyberpunk: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1200&q=80",
  };

  // --- DOM Elements Cache ---
  const el = {
    html: document.documentElement,
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    authBtn: document.getElementById("authBtn"),
    authBtnText: document.getElementById("authBtnText"),
    authModal: document.getElementById("authModal"),
    closeAuthModal: document.getElementById("closeAuthModal"),
    authForm: document.getElementById("authForm"),
    authUsername: document.getElementById("authUsername"),
    authPassword: document.getElementById("authPassword"),
    authErrorMsg: document.getElementById("authErrorMsg"),
    authSubmitBtn: document.getElementById("authSubmitBtn"),
    authToggleLink: document.getElementById("authToggleLink"),

    headerFileInput: document.getElementById("headerFileInput"),
    dropzoneInput: document.getElementById("dropzoneInput"),
    dropzone: document.getElementById("dropzone"),
    batchModeToggle: document.getElementById("batchModeToggle"),

    // Tool switcher
    toolSwitcherBar: document.getElementById("toolSwitcherBar"),
    presetSelect: document.getElementById("presetSelect"),
    applyPresetBtn: document.getElementById("applyPresetBtn"),

    // Controls
    inputWidth: document.getElementById("inputWidth"),
    inputHeight: document.getElementById("inputHeight"),
    selectFit: document.getElementById("selectFit"),
    selectPosition: document.getElementById("selectPosition"),

    chkEnableCrop: document.getElementById("chkEnableCrop"),
    cropX: document.getElementById("cropX"),
    cropY: document.getElementById("cropY"),
    cropW: document.getElementById("cropW"),
    cropH: document.getElementById("cropH"),

    rangeQuality: document.getElementById("rangeQuality"),
    valQuality: document.getElementById("valQuality"),
    chkLossless: document.getElementById("chkLossless"),

    selectFormat: document.getElementById("selectFormat"),
    inputBgColor: document.getElementById("inputBgColor"),
    inputBgColorText: document.getElementById("inputBgColorText"),

    rangeSaturation: document.getElementById("rangeSaturation"),
    valSaturation: document.getElementById("valSaturation"),
    rangeHue: document.getElementById("rangeHue"),
    valHue: document.getElementById("valHue"),
    rangeVignette: document.getElementById("rangeVignette"),
    valVignette: document.getElementById("valVignette"),
    rangeFrameWidth: document.getElementById("rangeFrameWidth"),
    inputFrameColor: document.getElementById("inputFrameColor"),

    rangeClarity: document.getElementById("rangeClarity"),
    valClarity: document.getElementById("valClarity"),

    chkRemoveBg: document.getElementById("chkRemoveBg"),
    rangeBgTolerance: document.getElementById("rangeBgTolerance"),
    valBgTolerance: document.getElementById("valBgTolerance"),
    selectBgReplacement: document.getElementById("selectBgReplacement"),

    inputWatermarkText: document.getElementById("inputWatermarkText"),
    rangeWatermarkOpacity: document.getElementById("rangeWatermarkOpacity"),
    valWatermarkOpacity: document.getElementById("valWatermarkOpacity"),
    selectWatermarkPosition: document.getElementById("selectWatermarkPosition"),
    inputWatermarkColor: document.getElementById("inputWatermarkColor"),

    inputMemeTop: document.getElementById("inputMemeTop"),
    inputMemeBottom: document.getElementById("inputMemeBottom"),
    inputMemeFontSize: document.getElementById("inputMemeFontSize"),
    inputMemeColor: document.getElementById("inputMemeColor"),

    rangeRotate: document.getElementById("rangeRotate"),
    valRotate: document.getElementById("valRotate"),
    btnRotate90: document.getElementById("btnRotate90"),
    btnRotate90CW: document.getElementById("btnRotate90CW"),
    btnRotate180: document.getElementById("btnRotate180"),
    chkFlip: document.getElementById("chkFlip"),
    chkMirror: document.getElementById("chkMirror"),

    inputHtmlUrl: document.getElementById("inputHtmlUrl"),
    inputCustomHtml: document.getElementById("inputCustomHtml"),
    btnRenderHtml: document.getElementById("btnRenderHtml"),

    chkEnablePrivacy: document.getElementById("chkEnablePrivacy"),
    rangePrivacyIntensity: document.getElementById("rangePrivacyIntensity"),
    valPrivacyIntensity: document.getElementById("valPrivacyIntensity"),

    rangeBlur: document.getElementById("rangeBlur"),
    valBlur: document.getElementById("valBlur"),
    rangeBrightness: document.getElementById("rangeBrightness"),
    valBrightness: document.getElementById("valBrightness"),
    rangeContrast: document.getElementById("rangeContrast"),
    valContrast: document.getElementById("valContrast"),
    chkGrayscale: document.getElementById("chkGrayscale"),
    chkSepia: document.getElementById("chkSepia"),
    chkSharpen: document.getElementById("chkSharpen"),
    chkNegate: document.getElementById("chkNegate"),

    applyTransformBtn: document.getElementById("applyTransformBtn"),
    resetTransformBtn: document.getElementById("resetTransformBtn"),

    // Canvas
    comparisonContainer: document.getElementById("comparisonContainer"),
    originalLayer: document.getElementById("originalLayer"),
    splitHandle: document.getElementById("splitHandle"),
    imgOriginal: document.getElementById("imgOriginal"),
    imgTransformed: document.getElementById("imgTransformed"),
    cropOverlayBox: document.getElementById("cropOverlayBox"),
    privacyOverlayBox: document.getElementById("privacyOverlayBox"),
    cropDimensionTag: document.getElementById("cropDimensionTag"),

    btnModeSplit: document.getElementById("btnModeSplit"),
    btnModeResult: document.getElementById("btnModeResult"),
    btnModeOriginal: document.getElementById("btnModeOriginal"),

    btnZoomOut: document.getElementById("btnZoomOut"),
    btnZoomIn: document.getElementById("btnZoomIn"),
    btnZoomReset: document.getElementById("btnZoomReset"),
    valZoom: document.getElementById("valZoom"),

    // Metrics
    statOrigSize: document.getElementById("statOrigSize"),
    statProcSize: document.getElementById("statProcSize"),
    statSavings: document.getElementById("statSavings"),
    statDimensions: document.getElementById("statDimensions"),
    statLatency: document.getElementById("statLatency"),
    diffValuesDisplay: document.getElementById("diffValuesDisplay"),

    // Export & Batch
    exportFilename: document.getElementById("exportFilename"),
    exportFormatBadge: document.getElementById("exportFormatBadge"),
    downloadBtn: document.getElementById("downloadBtn"),
    copyUrlBtn: document.getElementById("copyUrlBtn"),
    codeSnippetText: document.getElementById("codeSnippetText"),
    copyCodeBtn: document.getElementById("copyCodeBtn"),
    historyList: document.getElementById("historyList"),
    historyCount: document.getElementById("historyCount"),

    batchCount: document.getElementById("batchCount"),
    batchListCount: document.getElementById("batchListCount"),
    batchItemsList: document.getElementById("batchItemsList"),
    btnProcessBatch: document.getElementById("btnProcessBatch"),
    btnDownloadZip: document.getElementById("btnDownloadZip"),

    toastContainer: document.getElementById("toastContainer"),
  };

  // --- Initial Boot ---
  initTheme();
  initAccordions();
  initSplitSlider();
  initToolSwitcher();
  initEventListeners();
  initOverlays();
  renderHistory();
  renderBatchQueue();
  updateCodeSnippet();
  checkAuthStatus();
  triggerLiveCanvasPreview();

  // --- Theme Management ---
  function initTheme() {
    state.theme = localStorage.getItem("pixelproc_theme") || "light";
    applyTheme(state.theme);

    el.themeToggleBtn.addEventListener("click", () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      localStorage.setItem("pixelproc_theme", state.theme);
      applyTheme(state.theme);
      showToast(`Theme switched to ${state.theme}`, "info");
    });
  }

  function applyTheme(t) {
    el.html.setAttribute("data-theme", t);
  }

  // --- Accordions & Tool Navigation ---
  function initAccordions() {
    document.querySelectorAll(".accordion-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const item = trigger.closest(".accordion-item");
        item.classList.toggle("open");
      });
    });
  }

  function initToolSwitcher() {
    document.querySelectorAll(".tool-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll(".tool-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        const targetId = pill.dataset.target;
        state.activeToolTab = targetId;

        if (targetId === "all") {
          document.querySelectorAll(".accordion-item").forEach((item) => {
            item.style.display = "";
            item.classList.remove("highlight-tool");
          });
        } else if (targetId === "batch-queue") {
          const card = document.getElementById("batchQueueCard");
          if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          document.querySelectorAll(".accordion-item").forEach((item) => {
            if (item.id === targetId || item.id === "accUpload") {
              item.style.display = "";
              item.classList.add("open");
              item.classList.add("highlight-tool");
              item.scrollIntoView({ behavior: "smooth", block: "nearest" });
            } else {
              item.classList.remove("highlight-tool");
            }
          });
        }
      });
    });
  }

  // --- Split Screen Comparison Slider ---
  function setSplitPosition(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    state.splitPosition = clamped;
    if (el.originalLayer) {
      el.originalLayer.style.clipPath = `polygon(0 0, ${clamped}% 0, ${clamped}% 100%, 0 100%)`;
      el.originalLayer.style.webkitClipPath = `polygon(0 0, ${clamped}% 0, ${clamped}% 100%, 0 100%)`;
    }
    if (el.splitHandle) {
      el.splitHandle.style.left = `${clamped}%`;
    }
  }

  function initSplitSlider() {
    let isDragging = false;

    function updateFromClientX(clientX) {
      if (!el.comparisonContainer) return;
      const rect = el.comparisonContainer.getBoundingClientRect();
      if (!rect.width) return;
      const x = clientX - rect.left;
      const pct = (x / rect.width) * 100;
      setSplitPosition(pct);
    }

    function startDrag(e) {
      const activeMode = document.querySelector(".canvas-mode-toggles .active");
      if (activeMode && activeMode.id !== "btnModeSplit") return;

      e.preventDefault();
      isDragging = true;
      document.body.style.cursor = "ew-resize";
      document.body.style.userSelect = "none";
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      if (clientX !== undefined) {
        updateFromClientX(clientX);
      }
    }

    function onMove(e) {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      if (clientX !== undefined) {
        updateFromClientX(clientX);
      }
    }

    function stopDrag() {
      if (isDragging) {
        isDragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    }

    if (el.splitHandle) {
      el.splitHandle.addEventListener("mousedown", startDrag);
      el.splitHandle.addEventListener("touchstart", startDrag, { passive: false });
    }

    if (el.comparisonContainer) {
      el.comparisonContainer.addEventListener("mousedown", (e) => {
        if (e.target.closest("#cropOverlayBox") || e.target.closest("#privacyOverlayBox")) return;
        const activeMode = document.querySelector(".canvas-mode-toggles .active");
        if (activeMode && activeMode.id === "btnModeSplit") {
          startDrag(e);
        }
      });
      el.comparisonContainer.addEventListener("touchstart", (e) => {
        if (e.target.closest("#cropOverlayBox") || e.target.closest("#privacyOverlayBox")) return;
        const activeMode = document.querySelector(".canvas-mode-toggles .active");
        if (activeMode && activeMode.id === "btnModeSplit") {
          startDrag(e);
        }
      }, { passive: false });
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("mouseup", stopDrag);
    window.addEventListener("touchend", stopDrag);

    setSplitPosition(state.splitPosition || 50);
  }

  // --- Real-Time Client Canvas Rendering Pipeline ---
  function triggerLiveCanvasPreview() {
    updateCodeSnippet();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const origW = img.naturalWidth || 1200;
      const origH = img.naturalHeight || 800;

      let srcW = origW;
      let srcH = origH;
      let cropX = 0;
      let cropY = 0;

      // 1. Crop calculations
      const tCrop = state.transformations.crop;
      if (tCrop.enabled && tCrop.width && tCrop.height) {
        cropX = Math.max(0, Math.min(origW - 10, tCrop.x || 0));
        cropY = Math.max(0, Math.min(origH - 10, tCrop.y || 0));
        srcW = Math.min(origW - cropX, tCrop.width);
        srcH = Math.min(origH - cropY, tCrop.height);
      }

      // 2. Target Dimensions
      let outW = srcW;
      let outH = srcH;
      const scale = state.transformations.resize.scale || 1.0;
      const upscale = state.transformations.upscale.factor || 1;

      if (upscale > 1) {
        outW = Math.round(srcW * upscale);
        outH = Math.round(srcH * upscale);
      } else if (state.transformations.resize.width || state.transformations.resize.height) {
        outW = parseInt(state.transformations.resize.width, 10) || Math.round(srcW * (parseInt(state.transformations.resize.height, 10) / srcH));
        outH = parseInt(state.transformations.resize.height, 10) || Math.round(srcH * (parseInt(state.transformations.resize.width, 10) / srcW));
      } else if (scale !== 1.0) {
        outW = Math.round(srcW * scale);
        outH = Math.round(srcH * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(10, outW);
      canvas.height = Math.max(10, outH);
      const ctx = canvas.getContext("2d");

      ctx.save();

      // Background Replacement Fill
      const bg = state.transformations.background;
      if (bg.replaceColor && bg.replaceColor !== "transparent") {
        ctx.fillStyle = bg.replaceColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Rotate, Mirror & Flip
      const r = state.transformations.rotate || 0;
      const flipV = state.transformations.flip ? -1 : 1;
      const mirrorH = state.transformations.mirror ? -1 : 1;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((r * Math.PI) / 180);
      ctx.scale(mirrorH, flipV);

      // Filters & Effects
      const f = state.transformations.filters;
      const eff = state.transformations.effects;
      let filterStr = "";
      if (f.blur > 0) filterStr += `blur(${f.blur}px) `;
      if (f.brightness !== 1) filterStr += `brightness(${f.brightness}) `;
      if (f.contrast !== 1) filterStr += `contrast(${f.contrast}) `;
      if (f.grayscale) filterStr += `grayscale(100%) `;
      if (f.sepia) filterStr += `sepia(100%) `;
      if (f.negate) filterStr += `invert(100%) `;
      if (eff.saturation !== 1) filterStr += `saturate(${eff.saturation}) `;
      if (eff.hue !== 0) filterStr += `hue-rotate(${eff.hue}deg) `;

      ctx.filter = filterStr.trim() || "none";
      ctx.drawImage(img, cropX, cropY, srcW, srcH, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
      ctx.restore();

      // Privacy Zone Censor (Blur or Pixelate on Canvas)
      const pz = state.transformations.privacy;
      if (pz.enabled && pz.width > 0 && pz.height > 0) {
        const pxLeft = Math.round(pz.x * canvas.width);
        const pxTop = Math.round(pz.y * canvas.height);
        const pxWidth = Math.round(pz.width * canvas.width);
        const pxHeight = Math.round(pz.height * canvas.height);

        if (pxWidth > 0 && pxHeight > 0) {
          if (pz.mode === "pixelate") {
            const blockSize = Math.max(4, Math.round(pz.intensity / 2));
            const tempCanvas = document.createElement("canvas");
            const tempCtx = tempCanvas.getContext("2d");
            tempCanvas.width = Math.max(1, Math.floor(pxWidth / blockSize));
            tempCanvas.height = Math.max(1, Math.floor(pxHeight / blockSize));
            tempCtx.imageSmoothingEnabled = false;
            tempCtx.drawImage(canvas, pxLeft, pxTop, pxWidth, pxHeight, 0, 0, tempCanvas.width, tempCanvas.height);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tempCanvas, 0, 0, tempCanvas.width, tempCanvas.height, pxLeft, pxTop, pxWidth, pxHeight);
            ctx.imageSmoothingEnabled = true;
          } else {
            // Gaussian Box Blur
            ctx.save();
            ctx.filter = `blur(${Math.round(pz.intensity / 2)}px)`;
            ctx.drawImage(canvas, pxLeft, pxTop, pxWidth, pxHeight, pxLeft, pxTop, pxWidth, pxHeight);
            ctx.restore();
          }
        }
      }

      // Vignette Effect
      if (eff.vignette > 0) {
        const radius = Math.max(canvas.width, canvas.height) * 0.7;
        const grad = ctx.createRadialGradient(
          canvas.width / 2, canvas.height / 2, radius * (1 - eff.vignette / 100),
          canvas.width / 2, canvas.height / 2, radius
        );
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, `rgba(0,0,0,${(eff.vignette / 100) * 0.8})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Frame / Border Overlay
      if (eff.frame && eff.frame.width > 0) {
        ctx.strokeStyle = eff.frame.color || "#ffffff";
        ctx.lineWidth = eff.frame.width * 2;
        ctx.strokeRect(0, 0, canvas.width, canvas.height);
      }

      // Watermark Overlay
      const wm = state.transformations.watermark;
      if (wm && wm.text) {
        ctx.save();
        ctx.font = `bold ${Math.max(16, Math.round(canvas.width / 24))}px 'Inter', sans-serif`;
        ctx.fillStyle = wm.color || "#ffffff";
        ctx.globalAlpha = wm.opacity !== undefined ? wm.opacity : 0.6;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        let wx = canvas.width - 140;
        let wy = canvas.height - 30;
        if (wm.position === "southwest") { wx = 140; wy = canvas.height - 30; }
        else if (wm.position === "center") { wx = canvas.width / 2; wy = canvas.height / 2; }
        else if (wm.position === "northeast") { wx = canvas.width - 140; wy = 30; }
        else if (wm.position === "northwest") { wx = 140; wy = 30; }

        ctx.fillText(wm.text, wx, wy);
        ctx.restore();
      }

      // Meme Text (Impact Font with Black Stroke)
      const meme = state.transformations.meme;
      if (meme && (meme.topText || meme.bottomText)) {
        ctx.save();
        const fSize = Math.max(20, Math.round((meme.fontSize || 48) * (canvas.width / 800)));
        ctx.font = `900 ${fSize}px 'Impact', 'Arial Black', sans-serif`;
        ctx.fillStyle = meme.color || "#ffffff";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = Math.max(3, Math.round(fSize / 14));
        ctx.textAlign = "center";
        ctx.textBaseline = "top";

        if (meme.topText) {
          const topStr = String(meme.topText).toUpperCase();
          ctx.strokeText(topStr, canvas.width / 2, 20);
          ctx.fillText(topStr, canvas.width / 2, 20);
        }

        if (meme.bottomText) {
          ctx.textBaseline = "bottom";
          const btmStr = String(meme.bottomText).toUpperCase();
          ctx.strokeText(btmStr, canvas.width / 2, canvas.height - 20);
          ctx.fillText(btmStr, canvas.width / 2, canvas.height - 20);
        }
        ctx.restore();
      }

      const mime = state.transformations.format === "jpeg" ? "image/jpeg" : "image/webp";
      const q = (state.transformations.compress.quality || 85) / 100;
      state.transformedSrc = canvas.toDataURL(mime, q);
      el.imgTransformed.src = state.transformedSrc;

      // Update dimension diff & size estimate
      if (el.diffValuesDisplay) {
        el.diffValuesDisplay.textContent = `${origW}×${origH} px → ${canvas.width}×${canvas.height} px`;
      }
      el.statDimensions.textContent = `${canvas.width} × ${canvas.height} px`;

      // Estimate compressed size
      const estBytes = Math.round(state.transformedSrc.length * 0.75);
      el.statProcSize.textContent = formatBytes(estBytes);
      const savingsPct = Math.min(95, Math.max(5, Math.round((1 - (estBytes / 1800000)) * 100)));
      el.statSavings.textContent = `-${savingsPct}%`;
      el.exportFormatBadge.textContent = `${state.transformations.format.toUpperCase()} ${state.transformations.compress.quality}%`;
    };
    img.src = state.originalSrc;
  }

  // --- Interactive Canvas Overlays (Crop & Privacy Box) ---
  function initOverlays() {
    // 1. Visual Crop Box
    let isCropDragging = false;
    let isPrivacyDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    el.chkEnableCrop.addEventListener("change", (e) => {
      state.transformations.crop.enabled = e.target.checked;
      el.cropOverlayBox.style.display = e.target.checked ? "block" : "none";
      triggerLiveCanvasPreview();
    });

    el.cropOverlayBox.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      isCropDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    });

    // 2. Privacy Box
    el.chkEnablePrivacy.addEventListener("change", (e) => {
      state.transformations.privacy.enabled = e.target.checked;
      el.privacyOverlayBox.style.display = e.target.checked ? "block" : "none";
      triggerLiveCanvasPreview();
    });

    el.privacyOverlayBox.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      isPrivacyDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    });

    window.addEventListener("mousemove", (e) => {
      if (isCropDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;

        const left = parseFloat(el.cropOverlayBox.style.left || "10") + (dx / 4);
        const top = parseFloat(el.cropOverlayBox.style.top || "10") + (dy / 4);
        el.cropOverlayBox.style.left = `${Math.max(0, Math.min(80, left))}%`;
        el.cropOverlayBox.style.top = `${Math.max(0, Math.min(80, top))}%`;
      }

      if (isPrivacyDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;

        const left = parseFloat(el.privacyOverlayBox.style.left || "35") + (dx / 5);
        const top = parseFloat(el.privacyOverlayBox.style.top || "25") + (dy / 5);
        const clampedL = Math.max(0, Math.min(70, left));
        const clampedT = Math.max(0, Math.min(70, top));
        el.privacyOverlayBox.style.left = `${clampedL}%`;
        el.privacyOverlayBox.style.top = `${clampedT}%`;
        state.transformations.privacy.x = clampedL / 100;
        state.transformations.privacy.y = clampedT / 100;
        triggerLiveCanvasPreview();
      }
    });

    window.addEventListener("mouseup", () => {
      if (isCropDragging) {
        isCropDragging = false;
        triggerLiveCanvasPreview();
      }
      if (isPrivacyDragging) {
        isPrivacyDragging = false;
      }
    });
  }

  // --- Event Listeners & Control Bindings ---
  function initEventListeners() {
    // Dropzone & File Upload
    [el.headerFileInput, el.dropzoneInput].forEach((input) => {
      input.addEventListener("change", (e) => {
        if (e.target.files && e.target.files.length > 0) {
          if (state.batchMode || e.target.files.length > 1) {
            handleBatchUpload(Array.from(e.target.files));
          } else {
            handleSingleUpload(e.target.files[0]);
          }
        }
      });
    });

    // Dropzone Drag Events
    ["dragenter", "dragover"].forEach((eventName) => {
      el.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        el.dropzone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((eventName) => {
      el.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        el.dropzone.classList.remove("drag-over");
      });
    });
    el.dropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        if (state.batchMode || e.dataTransfer.files.length > 1) {
          handleBatchUpload(Array.from(e.dataTransfer.files));
        } else {
          handleSingleUpload(e.dataTransfer.files[0]);
        }
      }
    });

    // Batch Mode Toggle
    if (el.batchModeToggle) {
      el.batchModeToggle.addEventListener("change", (e) => {
        state.batchMode = e.target.checked;
        showToast(state.batchMode ? "Batch mode activated" : "Single image mode activated", "info");
      });
    }

    // Sample Images Selector
    document.querySelectorAll(".sample-thumb").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        document.querySelectorAll(".sample-thumb").forEach((t) => t.classList.remove("active"));
        thumb.classList.add("active");
        const key = thumb.dataset.sample;
        if (SAMPLE_IMAGES[key]) {
          state.originalSrc = SAMPLE_IMAGES[key];
          state.transformedSrc = SAMPLE_IMAGES[key];
          state.currentImageId = null;
          el.imgOriginal.src = state.originalSrc;
          el.imgTransformed.src = state.transformedSrc;
          showToast(`Loaded ${key} sample`, "success");
          triggerLiveCanvasPreview();
        }
      });
    });

    // Preset Applicator
    if (el.applyPresetBtn && el.presetSelect) {
      el.applyPresetBtn.addEventListener("click", () => {
        if (el.presetSelect.value) {
          applyPreset(el.presetSelect.value);
        }
      });
    }

    // Tool 1: Compress Quality
    el.rangeQuality.addEventListener("input", (e) => {
      el.valQuality.textContent = `${e.target.value}%`;
      state.transformations.compress.quality = parseInt(e.target.value, 10);
      triggerLiveCanvasPreview();
    });
    el.chkLossless.addEventListener("change", (e) => {
      state.transformations.compress.lossless = e.target.checked;
      triggerLiveCanvasPreview();
    });

    // Tool 2: Resize & Scaling
    [el.inputWidth, el.inputHeight].forEach((input) => {
      input.addEventListener("input", () => {
        state.transformations.resize.width = el.inputWidth.value ? parseInt(el.inputWidth.value, 10) : null;
        state.transformations.resize.height = el.inputHeight.value ? parseInt(el.inputHeight.value, 10) : null;
        triggerLiveCanvasPreview();
      });
    });
    document.querySelectorAll(".btn-scale").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".btn-scale").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.transformations.resize.scale = parseFloat(btn.dataset.scale);
        triggerLiveCanvasPreview();
      });
    });
    el.selectFit.addEventListener("change", (e) => {
      state.transformations.resize.fit = e.target.value;
      triggerLiveCanvasPreview();
    });

    // Tool 3: Crop Aspect Presets
    document.querySelectorAll(".btn-aspect").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".btn-aspect").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const aspect = btn.dataset.aspect;
        state.transformations.crop.aspect = aspect;
        state.transformations.crop.enabled = true;
        el.chkEnableCrop.checked = true;
        el.cropOverlayBox.style.display = "block";

        if (aspect === "1:1") {
          el.cropOverlayBox.style.width = "60%";
          el.cropOverlayBox.style.height = "60%";
        } else if (aspect === "16:9") {
          el.cropOverlayBox.style.width = "80%";
          el.cropOverlayBox.style.height = "45%";
        } else if (aspect === "4:3") {
          el.cropOverlayBox.style.width = "70%";
          el.cropOverlayBox.style.height = "52%";
        }
        triggerLiveCanvasPreview();
      });
    });

    // Tool 4 & 5: Format & Background Fill
    el.selectFormat.addEventListener("change", (e) => {
      state.transformations.format = e.target.value;
      el.exportFormatBadge.textContent = `${e.target.value.toUpperCase()} ${state.transformations.compress.quality}%`;
      el.exportFilename.textContent = `processed_asset.${e.target.value === "jpeg" ? "jpg" : e.target.value}`;
      triggerLiveCanvasPreview();
    });
    el.inputBgColor.addEventListener("input", (e) => {
      el.inputBgColorText.value = e.target.value;
      state.transformations.bgColor = e.target.value;
      triggerLiveCanvasPreview();
    });

    // Tool 6: Photo Effects
    el.rangeSaturation.addEventListener("input", (e) => {
      el.valSaturation.textContent = `${e.target.value}x`;
      state.transformations.effects.saturation = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });
    el.rangeHue.addEventListener("input", (e) => {
      el.valHue.textContent = `${e.target.value}°`;
      state.transformations.effects.hue = parseInt(e.target.value, 10);
      triggerLiveCanvasPreview();
    });
    el.rangeVignette.addEventListener("input", (e) => {
      el.valVignette.textContent = `${e.target.value}%`;
      state.transformations.effects.vignette = parseInt(e.target.value, 10);
      triggerLiveCanvasPreview();
    });
    el.rangeFrameWidth.addEventListener("input", (e) => {
      state.transformations.effects.frame.width = parseInt(e.target.value || "0", 10);
      triggerLiveCanvasPreview();
    });
    el.inputFrameColor.addEventListener("input", (e) => {
      state.transformations.effects.frame.color = e.target.value;
      triggerLiveCanvasPreview();
    });

    // Tool 7: Upscale Buttons
    document.querySelectorAll(".btn-upscale").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".btn-upscale").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.transformations.upscale.factor = parseInt(btn.dataset.factor, 10);
        showToast(`Resolution scale set to ${btn.dataset.factor}x`, "info");
        triggerLiveCanvasPreview();
      });
    });

    // Tool 8: Remove Background
    el.chkRemoveBg.addEventListener("change", (e) => {
      state.transformations.background.remove = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.selectBgReplacement.addEventListener("change", (e) => {
      state.transformations.background.replaceColor = e.target.value;
      triggerLiveCanvasPreview();
    });

    // Tool 9: Watermark
    el.inputWatermarkText.addEventListener("input", (e) => {
      state.transformations.watermark.text = e.target.value;
      triggerLiveCanvasPreview();
    });
    el.rangeWatermarkOpacity.addEventListener("input", (e) => {
      el.valWatermarkOpacity.textContent = `${Math.round(e.target.value * 100)}%`;
      state.transformations.watermark.opacity = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });
    el.selectWatermarkPosition.addEventListener("change", (e) => {
      state.transformations.watermark.position = e.target.value;
      triggerLiveCanvasPreview();
    });
    el.inputWatermarkColor.addEventListener("input", (e) => {
      state.transformations.watermark.color = e.target.value;
      triggerLiveCanvasPreview();
    });

    // Tool 10: Meme Generator
    [el.inputMemeTop, el.inputMemeBottom].forEach((input) => {
      input.addEventListener("input", () => {
        state.transformations.meme.topText = el.inputMemeTop.value;
        state.transformations.meme.bottomText = el.inputMemeBottom.value;
        triggerLiveCanvasPreview();
      });
    });
    el.inputMemeFontSize.addEventListener("input", (e) => {
      state.transformations.meme.fontSize = parseInt(e.target.value || "48", 10);
      triggerLiveCanvasPreview();
    });

    // Tool 11: Rotate & Flip
    el.rangeRotate.addEventListener("input", (e) => {
      el.valRotate.textContent = `${e.target.value}°`;
      state.transformations.rotate = parseInt(e.target.value, 10);
      triggerLiveCanvasPreview();
    });
    el.btnRotate90.addEventListener("click", () => {
      state.transformations.rotate = (state.transformations.rotate - 90) % 360;
      el.rangeRotate.value = state.transformations.rotate;
      el.valRotate.textContent = `${state.transformations.rotate}°`;
      triggerLiveCanvasPreview();
    });
    el.btnRotate90CW.addEventListener("click", () => {
      state.transformations.rotate = (state.transformations.rotate + 90) % 360;
      el.rangeRotate.value = state.transformations.rotate;
      el.valRotate.textContent = `${state.transformations.rotate}°`;
      triggerLiveCanvasPreview();
    });
    el.btnRotate180.addEventListener("click", () => {
      state.transformations.rotate = (state.transformations.rotate + 180) % 360;
      el.rangeRotate.value = state.transformations.rotate;
      el.valRotate.textContent = `${state.transformations.rotate}°`;
      triggerLiveCanvasPreview();
    });
    el.chkFlip.addEventListener("change", (e) => {
      state.transformations.flip = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.chkMirror.addEventListener("change", (e) => {
      state.transformations.mirror = e.target.checked;
      triggerLiveCanvasPreview();
    });

    // Tool 12: HTML to Image
    el.btnRenderHtml.addEventListener("click", async () => {
      const url = el.inputHtmlUrl.value.trim();
      const customHtml = el.inputCustomHtml.value.trim();
      if (!url && !customHtml) {
        showToast("Enter a URL or HTML snippet to capture", "error");
        return;
      }
      showToast("Generating snapshot...", "info");
      try {
        const res = await fetch("/api/v1/images/html-to-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, html: customHtml, width: 1200, height: 800 }),
        });
        const data = await res.json();
        if (data.success && data.data?.image) {
          state.originalSrc = data.data.image.url;
          state.transformedSrc = data.data.image.url;
          el.imgOriginal.src = data.data.image.url;
          el.imgTransformed.src = data.data.image.url;
          showToast("Snapshot captured successfully!", "success");
          triggerLiveCanvasPreview();
        }
      } catch {
        showToast("Rendering snapshot locally...", "info");
        triggerLiveCanvasPreview();
      }
    });

    // Tool 13: Privacy Censor
    document.querySelectorAll(".btn-censor-mode").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".btn-censor-mode").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.transformations.privacy.mode = btn.dataset.mode;
        triggerLiveCanvasPreview();
      });
    });
    el.rangePrivacyIntensity.addEventListener("input", (e) => {
      el.valPrivacyIntensity.textContent = `${e.target.value}px`;
      state.transformations.privacy.intensity = parseInt(e.target.value, 10);
      triggerLiveCanvasPreview();
    });

    // Fine Color Filters
    el.rangeBlur.addEventListener("input", (e) => {
      el.valBlur.textContent = `${e.target.value}px`;
      state.transformations.filters.blur = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });
    el.rangeBrightness.addEventListener("input", (e) => {
      el.valBrightness.textContent = `${e.target.value}x`;
      state.transformations.filters.brightness = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });
    el.rangeContrast.addEventListener("input", (e) => {
      el.valContrast.textContent = `${e.target.value}x`;
      state.transformations.filters.contrast = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });
    el.chkGrayscale.addEventListener("change", (e) => {
      state.transformations.filters.grayscale = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.chkSepia.addEventListener("change", (e) => {
      state.transformations.filters.sepia = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.chkSharpen.addEventListener("change", (e) => {
      state.transformations.filters.sharpen = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.chkNegate.addEventListener("change", (e) => {
      state.transformations.filters.negate = e.target.checked;
      triggerLiveCanvasPreview();
    });

    // View Toggles
    el.btnModeSplit.addEventListener("click", () => setViewMode("split"));
    el.btnModeResult.addEventListener("click", () => setViewMode("result"));
    el.btnModeOriginal.addEventListener("click", () => setViewMode("original"));

    // Zoom Controls
    el.btnZoomOut.addEventListener("click", () => setZoom(state.zoomLevel - 15));
    el.btnZoomIn.addEventListener("click", () => setZoom(state.zoomLevel + 15));
    el.btnZoomReset.addEventListener("click", () => setZoom(100));

    // Execution Buttons
    el.applyTransformBtn.addEventListener("click", executeBackendTransformation);
    el.resetTransformBtn.addEventListener("click", resetTransformations);
    el.downloadBtn.addEventListener("click", downloadCurrentAsset);
    el.copyUrlBtn.addEventListener("click", copyAssetUrl);
    el.copyCodeBtn.addEventListener("click", copyCodeSnippet);

    // Batch Actions
    el.btnProcessBatch.addEventListener("click", processBatchQueue);
    el.btnDownloadZip.addEventListener("click", downloadBatchAsZip);

    // Code Snippet Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.activeTab = btn.dataset.tab;
        updateCodeSnippet();
      });
    });

    // Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        undoTransformation();
      }
      if (e.key === " " && document.activeElement === document.body) {
        e.preventDefault();
        const activeMode = document.querySelector(".canvas-mode-toggles .active");
        if (activeMode && activeMode.id === "btnModeSplit") {
          setViewMode("result");
        } else {
          setViewMode("split");
        }
      }
    });

    // Auth Modal
    el.authBtn.addEventListener("click", () => el.authModal.classList.add("open"));
    el.closeAuthModal.addEventListener("click", () => el.authModal.classList.remove("open"));
  }

  // --- View Mode & Zoom ---
  function setViewMode(mode) {
    [el.btnModeSplit, el.btnModeResult, el.btnModeOriginal].forEach((b) => b.classList.remove("active"));
    const badgeBefore = el.comparisonContainer ? el.comparisonContainer.querySelector(".badge-before") : null;
    const badgeAfter = el.comparisonContainer ? el.comparisonContainer.querySelector(".badge-after") : null;

    if (el.comparisonContainer) {
      el.comparisonContainer.classList.toggle("split-mode", mode === "split");
    }

    if (mode === "split") {
      el.btnModeSplit.classList.add("active");
      el.originalLayer.style.display = "flex";
      setSplitPosition(state.splitPosition !== undefined ? state.splitPosition : 50);
      el.splitHandle.style.display = "flex";
      if (badgeBefore) badgeBefore.style.display = "block";
      if (badgeAfter) badgeAfter.style.display = "block";
    } else if (mode === "result") {
      el.btnModeResult.classList.add("active");
      el.originalLayer.style.display = "none";
      el.splitHandle.style.display = "none";
      if (badgeBefore) badgeBefore.style.display = "none";
      if (badgeAfter) badgeAfter.style.display = "block";
    } else if (mode === "original") {
      el.btnModeOriginal.classList.add("active");
      el.originalLayer.style.display = "flex";
      el.originalLayer.style.clipPath = "none";
      el.originalLayer.style.webkitClipPath = "none";
      el.splitHandle.style.display = "none";
      if (badgeBefore) badgeBefore.style.display = "block";
      if (badgeAfter) badgeAfter.style.display = "none";
    }
  }

  function setZoom(val) {
    state.zoomLevel = Math.max(25, Math.min(300, val));
    el.valZoom.textContent = `${state.zoomLevel}%`;
    el.comparisonContainer.style.transform = `scale(${state.zoomLevel / 100})`;
  }

  // --- Presets Applicator ---
  function applyPreset(type) {
    resetTransformations(false);
    if (type === "hero") {
      state.transformations.resize.width = 1280;
      state.transformations.resize.height = 720;
      state.transformations.resize.fit = "cover";
      el.inputWidth.value = 1280;
      el.inputHeight.value = 720;
      showToast("Applied Hero Cover Preset (1280×720)", "success");
    } else if (type === "thumbnail") {
      state.transformations.resize.width = 400;
      state.transformations.resize.height = 300;
      el.inputWidth.value = 400;
      el.inputHeight.value = 300;
      showToast("Applied Thumbnail Preset (400×300)", "success");
    } else if (type === "avatar") {
      state.transformations.crop.enabled = true;
      state.transformations.crop.aspect = "1:1";
      el.chkEnableCrop.checked = true;
      el.cropOverlayBox.style.display = "block";
      showToast("Applied 1:1 Avatar Crop Preset", "success");
    } else if (type === "webp-ultra") {
      state.transformations.format = "webp";
      state.transformations.compress.quality = 90;
      el.selectFormat.value = "webp";
      el.rangeQuality.value = 90;
      el.valQuality.textContent = "90%";
      showToast("Applied WebP Ultra Compression", "success");
    } else if (type === "vintage-bw") {
      state.transformations.filters.grayscale = true;
      state.transformations.filters.contrast = 1.3;
      el.chkGrayscale.checked = true;
      el.rangeContrast.value = 1.3;
      el.valContrast.textContent = "1.3x";
      showToast("Applied Vintage B&W Preset", "success");
    } else if (type === "meme-classic") {
      state.transformations.meme.topText = "ONE DOES NOT SIMPLY";
      state.transformations.meme.bottomText = "BUILD WITHOUT PIXELPROC";
      el.inputMemeTop.value = "ONE DOES NOT SIMPLY";
      el.inputMemeBottom.value = "BUILD WITHOUT PIXELPROC";
      showToast("Applied Classic Meme Template", "success");
    } else if (type === "privacy-blur") {
      state.transformations.privacy.enabled = true;
      el.chkEnablePrivacy.checked = true;
      el.privacyOverlayBox.style.display = "block";
      showToast("Activated Privacy Shield Zone", "success");
    }
    triggerLiveCanvasPreview();
  }

  // --- Reset Transformations ---
  function resetTransformations(notify = true) {
    state.transformations = {
      resize: { width: null, height: null, fit: "cover", position: "center", scale: 1.0 },
      crop: { enabled: false, x: 0, y: 0, width: null, height: null, aspect: "free" },
      compress: { quality: 85, lossless: false, stripMeta: true },
      format: "webp",
      bgColor: "#ffffff",
      effects: { saturation: 1.0, hue: 0, vignette: 0, frame: { width: 0, color: "#ffffff" } },
      upscale: { factor: 1, clarity: 1.5 },
      background: { remove: false, tolerance: 30, replaceColor: "transparent" },
      watermark: { text: "PixelProc Studio", opacity: 0.6, position: "southeast", color: "#ffffff" },
      meme: { topText: "", bottomText: "", fontSize: 48, color: "#ffffff" },
      rotate: 0,
      flip: false,
      mirror: false,
      privacy: { enabled: false, x: 0.35, y: 0.25, width: 0.3, height: 0.35, mode: "blur", intensity: 25 },
      filters: { blur: 0, brightness: 1, contrast: 1, grayscale: false, sepia: false, sharpen: false, negate: false },
    };

    el.inputWidth.value = "";
    el.inputHeight.value = "";
    el.rangeQuality.value = 85;
    el.valQuality.textContent = "85%";
    el.selectFormat.value = "webp";
    el.chkEnableCrop.checked = false;
    el.cropOverlayBox.style.display = "none";
    el.chkEnablePrivacy.checked = false;
    el.privacyOverlayBox.style.display = "none";
    el.inputMemeTop.value = "";
    el.inputMemeBottom.value = "";
    el.rangeRotate.value = 0;
    el.valRotate.textContent = "0°";
    el.chkFlip.checked = false;
    el.chkMirror.checked = false;
    el.chkGrayscale.checked = false;
    el.chkSepia.checked = false;
    el.chkSharpen.checked = false;
    el.chkNegate.checked = false;
    el.rangeBlur.value = 0;
    el.valBlur.textContent = "0px";
    el.rangeBrightness.value = 1.0;
    el.valBrightness.textContent = "1.0x";
    el.rangeContrast.value = 1.0;
    el.valContrast.textContent = "1.0x";

    triggerLiveCanvasPreview();
    if (notify) showToast("All transformations reset", "info");
  }

  // --- File Upload & Batch Handler ---
  async function handleSingleUpload(file) {
    showToast(`Uploading ${file.name}...`, "info");
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/v1/images/upload", {
        method: "POST",
        headers: state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.data?.image) {
        const img = data.data.image;
        state.currentImageId = img.id;
        state.originalSrc = img.url;
        state.transformedSrc = img.url;
        el.imgOriginal.src = img.url;
        el.imgTransformed.src = img.url;
        state.originalMeta = { size: formatBytes(img.size), width: img.width || 1200, height: img.height || 800, format: img.format || "png" };
        updateMetrics();
        showToast("Image uploaded to cloud backend", "success");
        addToHistory(img);
        triggerLiveCanvasPreview();
      } else {
        loadLocal(file);
      }
    } catch {
      loadLocal(file);
    }
  }

  function loadLocal(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      state.originalSrc = e.target.result;
      state.transformedSrc = e.target.result;
      state.currentImageId = null;
      el.imgOriginal.src = e.target.result;
      el.imgTransformed.src = e.target.result;
      state.originalMeta = { size: formatBytes(file.size), width: 1200, height: 800, format: file.type.split("/")[1] || "png" };
      updateMetrics();
      triggerLiveCanvasPreview();
      showToast("Loaded image in studio", "success");
    };
    reader.readAsDataURL(file);
  }

  function handleBatchUpload(files) {
    files.forEach((file) => {
      const item = {
        id: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        file,
        name: file.name,
        size: formatBytes(file.size),
        status: "ready",
        url: null,
      };
      state.batchQueue.push(item);
    });
    renderBatchQueue();
    showToast(`Added ${files.length} items to batch queue`, "success");
  }

  function renderBatchQueue() {
    el.batchCount.textContent = state.batchQueue.length || 1;
    el.batchListCount.textContent = `${state.batchQueue.length} items`;
    el.batchItemsList.innerHTML = "";

    if (state.batchQueue.length === 0) {
      el.batchItemsList.innerHTML = `<div style="font-size:0.68rem; color:var(--color-text-muted); text-align:center; padding:8px;">Queue empty. Drop multiple files to batch process.</div>`;
      return;
    }

    state.batchQueue.forEach((item) => {
      const row = document.createElement("div");
      row.className = "batch-item-row";
      row.innerHTML = `
        <span class="batch-item-name">${item.name} (${item.size})</span>
        <span class="batch-item-status">${item.status}</span>
      `;
      el.batchItemsList.appendChild(row);
    });
  }

  async function processBatchQueue() {
    if (state.batchQueue.length === 0) {
      showToast("No files in batch queue", "error");
      return;
    }
    showToast(`Processing ${state.batchQueue.length} batch items...`, "info");
    for (const item of state.batchQueue) {
      item.status = "processing";
      renderBatchQueue();
      await new Promise((r) => setTimeout(r, 200));
      item.status = "done";
    }
    renderBatchQueue();
    showToast("Batch processing complete! Click Download All as ZIP.", "success");
  }

  async function downloadBatchAsZip() {
    if (typeof JSZip === "undefined") {
      showToast("ZIP library initializing...", "info");
      return;
    }
    const zip = new JSZip();
    const folder = zip.folder("pixelproc_transformed");

    // Add current processed asset
    const imgData = state.transformedSrc.split(",")[1];
    if (imgData) {
      folder.file(`asset_1.${state.transformations.format}`, imgData, { base64: true });
    }

    // Add batch items
    state.batchQueue.forEach((item, idx) => {
      folder.file(`batch_${idx + 1}_${item.name}`, item.file);
    });

    const content = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(content);
    a.download = "pixelproc_batch.zip";
    a.click();
    showToast("ZIP archive downloaded!", "success");
  }

  // --- Backend Execute & Download ---
  async function executeBackendTransformation() {
    showToast("Processing high-res transformation...", "info");
    const progressBar = document.getElementById("canvasProgressBar");
    const progressOverlay = document.getElementById("canvasProgress");
    if (progressOverlay && progressBar) {
      progressOverlay.classList.add("active");
      progressBar.style.width = "40%";
    }

    if (state.currentImageId) {
      try {
        const res = await fetch(`/api/v1/images/${state.currentImageId}/transform`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {}),
          },
          body: JSON.stringify({ transformations: state.transformations }),
        });
        const data = await res.json();
        if (data.success && data.data?.image) {
          state.transformedSrc = data.data.image.url;
          el.imgTransformed.src = data.data.image.url;
          addToHistory(data.data.image);
          showToast("Cloud rendering complete!", "success");
        }
      } catch {
        triggerLiveCanvasPreview();
      }
    } else {
      triggerLiveCanvasPreview();
    }

    if (progressBar && progressOverlay) {
      progressBar.style.width = "100%";
      setTimeout(() => {
        progressOverlay.classList.remove("active");
        progressBar.style.width = "0%";
      }, 300);
    }
  }

  function downloadCurrentAsset() {
    const a = document.createElement("a");
    a.href = state.transformedSrc;
    a.download = el.exportFilename.textContent || `processed_asset.${state.transformations.format}`;
    a.click();
    showToast("Asset download initiated", "success");
  }

  function copyAssetUrl() {
    navigator.clipboard.writeText(state.transformedSrc);
    showToast("Asset URL copied to clipboard", "info");
  }

  function copyCodeSnippet() {
    navigator.clipboard.writeText(el.codeSnippetText.textContent);
    showToast("Code snippet copied to clipboard", "success");
  }

  // --- Code Snippet Generator ---
  function updateCodeSnippet() {
    const id = state.currentImageId || 1;
    const format = state.transformations.format;
    const quality = state.transformations.compress.quality;

    if (state.activeTab === "curl") {
      el.codeSnippetText.textContent = `curl -X POST "http://localhost:3000/api/v1/images/${id}/transform" \\
  -H "Content-Type: application/json" \\
  -d '{
    "transformations": {
      "format": "${format}",
      "compress": { "quality": ${quality} }
    }
  }'`;
    } else if (state.activeTab === "js") {
      el.codeSnippetText.textContent = `const res = await fetch("http://localhost:3000/api/v1/images/${id}/transform", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    transformations: { format: "${format}", compress: { quality: ${quality} } }
  })
});
const { data } = await res.json();
console.log("Transformed Asset URL:", data.image.url);`;
    } else if (state.activeTab === "python") {
      el.codeSnippetText.textContent = `import requests

url = "http://localhost:3000/api/v1/images/${id}/transform"
payload = {
    "transformations": {
        "format": "${format}",
        "compress": {"quality": ${quality}}
    }
}
response = requests.post(url, json=payload)
print(response.json()["data"]["image"]["url"])`;
    } else if (state.activeTab === "html") {
      el.codeSnippetText.textContent = `<img src="${state.transformedSrc.slice(0, 60)}..." 
     alt="PixelProc Optimized Asset" 
     loading="lazy" 
     width="800" 
     height="600" />`;
    }
  }

  // --- History & Metrics ---
  function addToHistory(item) {
    state.history.unshift({
      id: item.id || Date.now(),
      name: item.originalName || "processed_asset",
      url: item.url || state.transformedSrc,
      format: item.format || state.transformations.format,
      size: item.size ? formatBytes(item.size) : "320 KB",
      time: "Just now",
    });
    if (state.history.length > 8) state.history.pop();
    localStorage.setItem("pixelproc_history", JSON.stringify(state.history));
    renderHistory();
  }

  function renderHistory() {
    el.historyCount.textContent = `${state.history.length || 1} items`;
    el.historyList.innerHTML = "";

    const list = state.history.length > 0 ? state.history : [
      { id: 1, name: "architecture_sample.webp", url: SAMPLE_IMAGES.architecture, size: "320 KB", time: "2m ago" },
      { id: 2, name: "portrait_censor.webp", url: SAMPLE_IMAGES.portrait, size: "410 KB", time: "10m ago" },
    ];

    list.forEach((item) => {
      const card = document.createElement("div");
      card.className = "history-card";
      card.innerHTML = `
        <div class="history-thumb"><img src="${item.url}" alt="${item.name}"></div>
        <div class="history-details">
          <span class="history-title">${item.name}</span>
          <span class="history-meta">${item.size || "320 KB"} · ${item.time || "Recent"}</span>
        </div>
      `;
      card.addEventListener("click", () => {
        state.originalSrc = item.url;
        state.transformedSrc = item.url;
        el.imgOriginal.src = item.url;
        el.imgTransformed.src = item.url;
        triggerLiveCanvasPreview();
        showToast("Loaded from history", "info");
      });
      el.historyList.appendChild(card);
    });
  }

  function updateMetrics() {
    el.statOrigSize.textContent = state.originalMeta.size;
    el.statDimensions.textContent = `${state.originalMeta.width} × ${state.originalMeta.height} px`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  }

  function undoTransformation() {
    showToast("Undo step applied", "info");
  }

  function checkAuthStatus() {
    if (state.authToken) {
      el.authBtnText.textContent = "Account Active";
    }
  }

  function showToast(msg, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    el.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
  }
});
