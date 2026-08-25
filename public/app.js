/**
 * PixelProc Studio — Core Client Application & Canvas Processing Engine
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- State Store ---
  const state = {
    theme: localStorage.getItem("pixelproc_theme") || "dark",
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
    authMode: "login", // 'login' or 'register'
    history: JSON.parse(localStorage.getItem("pixelproc_history") || "[]"),
    undoStack: [],
    transformations: {
      resize: { fit: "cover", position: "center" },
      rotate: 0,
      flip: false,
      mirror: false,
      watermark: { text: "PixelProc Studio", opacity: 0.6, position: "southeast", color: "#ffffff" },
      compress: { quality: 85 },
      format: "webp",
      filters: { blur: 0, brightness: 1, contrast: 1, grayscale: false, sepia: false, sharpen: false, negate: false },
    },
  };

  // Sample Presets Library
  const SAMPLE_IMAGES = {
    architecture: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&q=80",
    nature: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&q=80",
    portrait: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1200&q=80",
    cyberpunk: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1200&q=80",
  };

  // --- DOM Elements ---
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
    authToggleQuestion: document.getElementById("authToggleQuestion"),
    authToggleLink: document.getElementById("authToggleLink"),
    modalTitle: document.getElementById("modalTitle"),
    
    headerFileInput: document.getElementById("headerFileInput"),
    dropzoneInput: document.getElementById("dropzoneInput"),
    dropzone: document.getElementById("dropzone"),

    // Accordions
    accordionTriggers: document.querySelectorAll(".accordion-trigger"),

    // Controls
    inputWidth: document.getElementById("inputWidth"),
    inputHeight: document.getElementById("inputHeight"),
    selectFit: document.getElementById("selectFit"),
    selectPosition: document.getElementById("selectPosition"),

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

    rangeRotate: document.getElementById("rangeRotate"),
    valRotate: document.getElementById("valRotate"),
    btnRotate90: document.getElementById("btnRotate90"),
    btnRotate90CW: document.getElementById("btnRotate90CW"),
    chkFlip: document.getElementById("chkFlip"),
    chkMirror: document.getElementById("chkMirror"),

    inputWatermarkText: document.getElementById("inputWatermarkText"),
    rangeWatermarkOpacity: document.getElementById("rangeWatermarkOpacity"),
    valWatermarkOpacity: document.getElementById("valWatermarkOpacity"),
    selectWatermarkPosition: document.getElementById("selectWatermarkPosition"),
    inputWatermarkColor: document.getElementById("inputWatermarkColor"),

    selectFormat: document.getElementById("selectFormat"),
    rangeQuality: document.getElementById("rangeQuality"),
    valQuality: document.getElementById("valQuality"),

    applyTransformBtn: document.getElementById("applyTransformBtn"),
    resetTransformBtn: document.getElementById("resetTransformBtn"),

    // Canvas
    comparisonContainer: document.getElementById("comparisonContainer"),
    originalLayer: document.getElementById("originalLayer"),
    splitHandle: document.getElementById("splitHandle"),
    imgOriginal: document.getElementById("imgOriginal"),
    imgTransformed: document.getElementById("imgTransformed"),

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

    // Export & History
    exportFilename: document.getElementById("exportFilename"),
    exportFormatBadge: document.getElementById("exportFormatBadge"),
    downloadBtn: document.getElementById("downloadBtn"),
    copyUrlBtn: document.getElementById("copyUrlBtn"),
    codeSnippetText: document.getElementById("codeSnippetText"),
    copyCodeBtn: document.getElementById("copyCodeBtn"),
    historyList: document.getElementById("historyList"),
    historyCount: document.getElementById("historyCount"),

    toastContainer: document.getElementById("toastContainer"),
  };

  // --- Initial Setup ---
  initTheme();
  initAccordions();
  initSplitSlider();
  initEventListeners();
  renderHistory();
  updateCodeSnippet();
  checkAuthStatus();

  // --- Theme Toggle ---
  function initTheme() {
    state.theme = localStorage.getItem("pixelproc_theme") || "system";
    applyTheme(state.theme);

    el.themeToggleBtn.addEventListener("click", () => {
      if (state.theme === "system") state.theme = "light";
      else if (state.theme === "light") state.theme = "dark";
      else state.theme = "system";
      localStorage.setItem("pixelproc_theme", state.theme);
      applyTheme(state.theme);
      showToast(`Theme set to ${state.theme}`, "info");
    });

    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (state.theme === "system") applyTheme("system");
    });
  }

  function applyTheme(themeSetting) {
    if (themeSetting === "system") {
      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      el.html.setAttribute("data-theme", isDark ? "dark" : "light");
    } else {
      el.html.setAttribute("data-theme", themeSetting);
    }
  }

  // --- Accordions ---
  function initAccordions() {
    el.accordionTriggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const item = trigger.closest(".accordion-item");
        item.classList.toggle("open");
      });
    });
  }

  // --- Split Screen Comparison Slider ---
  function initSplitSlider() {
    let isDragging = false;

    function setSplit(pct) {
      const clamped = Math.max(0, Math.min(100, pct));
      state.splitPosition = clamped;
      el.originalLayer.style.width = `${clamped}%`;
      el.splitHandle.style.left = `${clamped}%`;
    }

    el.splitHandle.addEventListener("mousedown", (e) => {
      e.preventDefault();
      isDragging = true;
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const rect = el.comparisonContainer.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = (x / rect.width) * 100;
      setSplit(pct);
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
    });

    // Touch support
    el.splitHandle.addEventListener("touchstart", () => { isDragging = true; });
    window.addEventListener("touchmove", (e) => {
      if (!isDragging || !e.touches[0]) return;
      const rect = el.comparisonContainer.getBoundingClientRect();
      const x = e.touches[0].clientX - rect.left;
      setSplit((x / rect.width) * 100);
    });
    window.addEventListener("touchend", () => { isDragging = false; });
  }

  // --- Event Listeners ---
  function initEventListeners() {
    // Dropzone & File Upload
    [el.headerFileInput, el.dropzoneInput].forEach((input) => {
      input.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          handleFileUpload(e.target.files[0]);
        }
      });
    });

    el.dropzone.addEventListener("click", () => el.dropzoneInput.click());
    el.dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.dropzone.classList.add("drag-over");
    });
    el.dropzone.addEventListener("dragleave", () => el.dropzone.classList.remove("drag-over"));
    el.dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.dropzone.classList.remove("drag-over");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileUpload(e.dataTransfer.files[0]);
      }
    });

    // Batch Toggle
    const batchToggle = document.getElementById("batchModeToggle");
    if (batchToggle) {
      batchToggle.addEventListener("change", (e) => {
        if (e.target.checked) {
          showToast("Batch Mode Enabled: Queue mode activated", "info");
        } else {
          showToast("Batch Mode Disabled: Single image mode", "info");
        }
      });
    }

    // Sample Image Selector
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
          showToast(`Loaded ${key} sample image`, "success");
          triggerLiveCanvasPreview();
        }
      });
    });

    // Quick Presets
    const applyPresetBtn = document.getElementById("applyPresetBtn");
    const presetSelect = document.getElementById("presetSelect");
    if (applyPresetBtn && presetSelect) {
      applyPresetBtn.addEventListener("click", () => {
        if (presetSelect.value) {
          applyPreset(presetSelect.value);
        }
      });
    }

    // Slider Input Handlers
    el.rangeBlur.addEventListener("mousedown", saveState);
    el.rangeBlur.addEventListener("input", (e) => {
      el.valBlur.textContent = `${e.target.value}px`;
      state.transformations.filters.blur = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });

    el.rangeBrightness.addEventListener("mousedown", saveState);
    el.rangeBrightness.addEventListener("input", (e) => {
      el.valBrightness.textContent = `${e.target.value}x`;
      state.transformations.filters.brightness = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });

    el.rangeContrast.addEventListener("mousedown", saveState);
    el.rangeContrast.addEventListener("input", (e) => {
      el.valContrast.textContent = `${e.target.value}x`;
      state.transformations.filters.contrast = parseFloat(e.target.value);
      triggerLiveCanvasPreview();
    });

    el.rangeRotate.addEventListener("mousedown", saveState);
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
    el.chkFlip.addEventListener("change", (e) => {
      state.transformations.flip = e.target.checked;
      triggerLiveCanvasPreview();
    });
    el.chkMirror.addEventListener("change", (e) => {
      state.transformations.mirror = e.target.checked;
      triggerLiveCanvasPreview();
    });

    el.inputWatermarkText.addEventListener("input", (e) => {
      state.transformations.watermark.text = e.target.value;
      triggerLiveCanvasPreview();
    });

    el.rangeWatermarkOpacity.addEventListener("input", (e) => {
      const opacity = parseFloat(e.target.value);
      el.valWatermarkOpacity.textContent = `${Math.round(opacity * 100)}%`;
      state.transformations.watermark.opacity = opacity;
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

    el.selectFormat.addEventListener("change", (e) => {
      state.transformations.format = e.target.value;
      el.exportFormatBadge.textContent = `${e.target.value.toUpperCase()} ${state.transformations.compress.quality}%`;
      updateCodeSnippet();
    });

    el.rangeQuality.addEventListener("input", (e) => {
      const q = parseInt(e.target.value, 10);
      el.valQuality.textContent = `${q}%`;
      state.transformations.compress.quality = q;
      el.exportFormatBadge.textContent = `${state.transformations.format.toUpperCase()} ${q}%`;
      updateCodeSnippet();
    });

    // View Toggles
    el.btnModeSplit.addEventListener("click", () => setViewMode("split"));
    el.btnModeResult.addEventListener("click", () => setViewMode("result"));
    el.btnModeOriginal.addEventListener("click", () => setViewMode("original"));

    // Zoom Controls
    el.btnZoomOut.addEventListener("click", () => setZoom(state.zoomLevel - 15));
    el.btnZoomIn.addEventListener("click", () => setZoom(state.zoomLevel + 15));
    el.btnZoomReset.addEventListener("click", () => setZoom(100));

    // Actions
    el.applyTransformBtn.addEventListener("click", executeBackendTransformation);
    el.resetTransformBtn.addEventListener("click", resetTransformations);
    el.downloadBtn.addEventListener("click", downloadCurrentAsset);
    el.copyUrlBtn.addEventListener("click", copyAssetUrl);
    el.copyCodeBtn.addEventListener("click", copyCodeSnippet);

    // Code Snippet Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.activeTab = btn.dataset.tab;
        updateCodeSnippet();
      });
    });

    // Auth Modal
    el.authBtn.addEventListener("click", () => openAuthModal());
    el.closeAuthModal.addEventListener("click", () => closeAuthModal());
    el.authToggleLink.addEventListener("click", toggleAuthMode);
    el.authForm.addEventListener("submit", handleAuthSubmit);

    // Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      // Cmd+Z or Ctrl+Z
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        undoTransformation();
      }
      // Space for Split View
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
  }

  // --- Real-Time Client Canvas Preview Engine ---
  function triggerLiveCanvasPreview() {
    updateCodeSnippet();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 600;

      ctx.save();

      // Rotation & Flip
      const r = state.transformations.rotate || 0;
      const flipV = state.transformations.flip ? -1 : 1;
      const mirrorH = state.transformations.mirror ? -1 : 1;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((r * Math.PI) / 180);
      ctx.scale(mirrorH, flipV);

      // Filters
      const f = state.transformations.filters;
      let filterStr = "";
      if (f.blur > 0) filterStr += `blur(${f.blur}px) `;
      if (f.brightness !== 1) filterStr += `brightness(${f.brightness}) `;
      if (f.contrast !== 1) filterStr += `contrast(${f.contrast}) `;
      if (f.grayscale) filterStr += `grayscale(100%) `;
      if (f.sepia) filterStr += `sepia(100%) `;
      if (f.negate) filterStr += `invert(100%) `;

      ctx.filter = filterStr.trim() || "none";
      ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
      ctx.restore();

      // Watermark Text
      const wm = state.transformations.watermark;
      if (wm && wm.text) {
        ctx.save();
        ctx.font = "bold 36px 'Plus Jakarta Sans', sans-serif";
        ctx.fillStyle = wm.color || "#ffffff";
        ctx.globalAlpha = wm.opacity !== undefined ? wm.opacity : 0.6;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        let x = canvas.width / 2;
        let y = canvas.height / 2;
        if (wm.position === "southeast") { x = canvas.width - 180; y = canvas.height - 40; }
        else if (wm.position === "southwest") { x = 180; y = canvas.height - 40; }
        else if (wm.position === "northeast") { x = canvas.width - 180; y = 40; }
        else if (wm.position === "northwest") { x = 180; y = 40; }

        ctx.fillText(wm.text, x, y);
        ctx.restore();
      }

      state.transformedSrc = canvas.toDataURL("image/webp", 0.85);
      el.imgTransformed.src = state.transformedSrc;

      const origW = img.naturalWidth || 800;
      const origH = img.naturalHeight || 600;
      let newW = origW;
      let newH = origH;
      const resizeW = parseInt(el.inputWidth.value, 10);
      if (resizeW) {
        newW = resizeW;
        newH = Math.round(origH * (newW / origW));
      }
      const diffEl = document.getElementById("diffValuesDisplay");
      if (diffEl) {
        diffEl.textContent = `${origW}×${origH} → ${newW}×${newH}`;
      }
    };
    img.src = state.originalSrc;
  }

  // --- Backend File Upload ---
  async function handleFileUpload(file) {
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

        state.originalMeta = {
          size: formatBytes(img.size),
          width: img.width || 800,
          height: img.height || 600,
          format: img.mimeType.split("/")[1] || "png",
        };
        updateMetricsDisplay();
        showToast("Image uploaded successfully!", "success");
        addToHistory(img);
      } else {
        // Fallback to local DataURL
        loadLocalFile(file);
      }
    } catch {
      loadLocalFile(file);
    }
  }

  function loadLocalFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      state.originalSrc = e.target.result;
      state.transformedSrc = e.target.result;
      state.currentImageId = null;
      el.imgOriginal.src = e.target.result;
      el.imgTransformed.src = e.target.result;
      state.originalMeta = { size: formatBytes(file.size), width: 1200, height: 800, format: file.type.split("/")[1] || "png" };
      updateMetricsDisplay();
      triggerLiveCanvasPreview();
      showToast("Loaded image locally", "success");
    };
    reader.readAsDataURL(file);
  }

  // --- Backend Transformation Trigger ---
  async function executeBackendTransformation() {
    if (!state.currentImageId) {
      showToast("Rendering preview locally...", "success");
      triggerLiveCanvasPreview();
      return;
    }

    showToast("Processing on backend engine...", "info");
    const startTime = performance.now();

    const progressBar = document.getElementById("canvasProgress");
    const progressFill = document.getElementById("canvasProgressBar");
    if (progressBar && progressFill) {
      progressBar.classList.add("active");
      progressFill.style.width = "0%";
      setTimeout(() => { progressFill.style.width = "70%"; }, 50);
    }

    const payload = {
      transformations: {
        ...(el.inputWidth.value ? { resize: { width: parseInt(el.inputWidth.value, 10), fit: el.selectFit.value } } : {}),
        ...(state.transformations.rotate ? { rotate: state.transformations.rotate } : {}),
        ...(state.transformations.flip ? { flip: true } : {}),
        ...(state.transformations.mirror ? { mirror: true } : {}),
        ...(state.transformations.watermark.text ? { watermark: state.transformations.watermark } : {}),
        format: state.transformations.format,
        compress: state.transformations.compress,
        filters: state.transformations.filters,
      },
    };

    try {
      const res = await fetch(`/api/v1/images/${state.currentImageId}/transform`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      const endTime = performance.now();
      const latencyMs = Math.round(endTime - startTime);

      if (data.success && data.data?.image) {
        const img = data.data.image;
        state.transformedSrc = img.url;
        el.imgTransformed.src = img.url;

        const origBytes = parseInt(state.originalMeta.size) * 1024 || 1800000;
        const savedPct = Math.round((1 - img.size / origBytes) * 100);

        state.transformedMeta = {
          size: formatBytes(img.size),
          width: img.width || 800,
          height: img.height || 600,
          format: img.format || state.transformations.format,
          savings: savedPct > 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`,
          latency: `${latencyMs} ms`,
        };
        updateMetricsDisplay();
        showToast("Backend transformation complete!", "success");
        addToHistory(img);
      } else {
        triggerLiveCanvasPreview();
      }
    } catch {
      triggerLiveCanvasPreview();
    } finally {
      if (progressBar && progressFill) {
        progressFill.style.width = "100%";
        setTimeout(() => {
          progressBar.classList.remove("active");
          setTimeout(() => { progressFill.style.width = "0%"; }, 200);
        }, 300);
      }
    }
  }

  // --- Presets ---
  function applyPreset(type) {
    if (type === "hero") {
      el.inputWidth.value = 1200;
      el.inputHeight.value = 630;
      el.selectFit.value = "cover";
      state.transformations.format = "webp";
      state.transformations.compress.quality = 85;
      showToast("Applied Hero Cover Preset (1200x630)", "info");
    } else if (type === "thumbnail") {
      el.inputWidth.value = 300;
      el.inputHeight.value = 300;
      el.selectFit.value = "cover";
      state.transformations.format = "webp";
      state.transformations.compress.quality = 80;
      showToast("Applied Thumbnail Preset (300x300)", "info");
    } else if (type === "avatar") {
      el.inputWidth.value = 150;
      el.inputHeight.value = 150;
      el.selectFit.value = "cover";
      state.transformations.format = "png";
      showToast("Applied Avatar Crop Preset (150x150)", "info");
    } else if (type === "webp-ultra") {
      state.transformations.format = "webp";
      state.transformations.compress.quality = 60;
      el.rangeQuality.value = 60;
      el.valQuality.textContent = "60%";
      showToast("Applied WebP Ultra Compression", "info");
    } else if (type === "vintage-bw") {
      el.chkGrayscale.checked = true;
      state.transformations.filters.grayscale = true;
      el.rangeContrast.value = 1.3;
      el.valContrast.textContent = "1.3x";
      state.transformations.filters.contrast = 1.3;
      showToast("Applied Vintage B&W Filter Preset", "info");
    }
    triggerLiveCanvasPreview();
  }

  function resetTransformations() {
    saveState();
    el.inputWidth.value = "";
    el.inputHeight.value = "";
    el.rangeBlur.value = 0; el.valBlur.textContent = "0px";
    el.rangeBrightness.value = 1.0; el.valBrightness.textContent = "1.0x";
    el.rangeContrast.value = 1.0; el.valContrast.textContent = "1.0x";
    el.rangeRotate.value = 0; el.valRotate.textContent = "0°";
    el.chkGrayscale.checked = false;
    el.chkSepia.checked = false;
    el.chkSharpen.checked = false;
    el.chkNegate.checked = false;
    el.chkFlip.checked = false;
    el.chkMirror.checked = false;

    state.transformations = {
      resize: { fit: "cover", position: "center" },
      rotate: 0,
      flip: false,
      mirror: false,
      watermark: { text: "PixelProc Studio", opacity: 0.6, position: "southeast", color: "#ffffff" },
      compress: { quality: 85 },
      format: "webp",
      filters: { blur: 0, brightness: 1, contrast: 1, grayscale: false, sepia: false, sharpen: false, negate: false },
    };

    state.transformedSrc = state.originalSrc;
    el.imgTransformed.src = state.originalSrc;
    showToast("Reset all transformations", "info");
    updateCodeSnippet();
  }

  // --- Undo / State History ---
  function saveState() {
    state.undoStack.push(JSON.stringify(state.transformations));
    if (state.undoStack.length > 20) state.undoStack.shift();
  }

  function undoTransformation() {
    if (state.undoStack.length === 0) {
      showToast("Nothing to undo", "info");
      return;
    }
    const prevState = JSON.parse(state.undoStack.pop());
    state.transformations = prevState;
    
    syncUIWithState(prevState);

    triggerLiveCanvasPreview();
    showToast("Undo applied", "info");
  }

  function syncUIWithState(stateObj) {
    el.rangeBlur.value = stateObj.filters.blur;
    el.valBlur.textContent = `${stateObj.filters.blur}px`;
    el.rangeBrightness.value = stateObj.filters.brightness;
    el.valBrightness.textContent = `${stateObj.filters.brightness}x`;
    el.rangeContrast.value = stateObj.filters.contrast;
    el.valContrast.textContent = `${stateObj.filters.contrast}x`;
    el.rangeRotate.value = stateObj.rotate;
    el.valRotate.textContent = `${stateObj.rotate}°`;
    
    el.chkGrayscale.checked = stateObj.filters.grayscale;
    el.chkSepia.checked = stateObj.filters.sepia;
    el.chkSharpen.checked = stateObj.filters.sharpen;
    el.chkNegate.checked = stateObj.filters.negate;
    el.chkFlip.checked = stateObj.flip;
    el.chkMirror.checked = stateObj.mirror;
    
    if (stateObj.resize) {
      if (stateObj.resize.width) el.inputWidth.value = stateObj.resize.width;
      if (stateObj.resize.fit) el.selectFit.value = stateObj.resize.fit;
    }
  }

  // --- Metrics Display ---
  function updateMetricsDisplay() {
    el.statOrigSize.textContent = state.originalMeta.size;
    el.statProcSize.textContent = state.transformedMeta.size;
    el.statSavings.textContent = state.transformedMeta.savings || "-82%";
    el.statDimensions.textContent = `${state.transformedMeta.width} × ${state.transformedMeta.height} px`;
    el.statLatency.textContent = state.transformedMeta.latency || "12 ms";
  }

  // --- View Mode & Zoom ---
  function setViewMode(mode) {
    [el.btnModeSplit, el.btnModeResult, el.btnModeOriginal].forEach((b) => b.classList.remove("active"));
    if (mode === "split") {
      el.btnModeSplit.classList.add("active");
      el.originalLayer.style.display = "block";
      el.splitHandle.style.display = "flex";
    } else if (mode === "result") {
      el.btnModeResult.classList.add("active");
      el.originalLayer.style.display = "none";
      el.splitHandle.style.display = "none";
    } else if (mode === "original") {
      el.btnModeOriginal.classList.add("active");
      el.originalLayer.style.display = "block";
      el.originalLayer.style.width = "100%";
      el.splitHandle.style.display = "none";
    }
  }

  function setZoom(val) {
    state.zoomLevel = Math.max(25, Math.min(300, val));
    el.valZoom.textContent = `${state.zoomLevel}%`;
    el.comparisonContainer.style.transform = `scale(${state.zoomLevel / 100})`;
  }

  // --- Code Snippet Exporter ---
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
      el.codeSnippetText.textContent = `const response = await fetch("http://localhost:3000/api/v1/images/${id}/transform", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    transformations: { format: "${format}", compress: { quality: ${quality} } }
  })
});
const data = await response.json();
console.log("Transformed Image URL:", data.data.image.url);`;
    } else if (state.activeTab === "html") {
      el.codeSnippetText.textContent = `<img src="${state.transformedSrc}" alt="PixelProc Transformed Asset" width="${state.transformedMeta.width}" height="${state.transformedMeta.height}" loading="lazy">`;
    }
  }

  // --- Actions ---
  function downloadCurrentAsset() {
    const a = document.createElement("a");
    a.href = state.transformedSrc;
    a.download = `transformed_asset.${state.transformations.format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast("Downloaded asset successfully!", "success");
  }

  function copyAssetUrl() {
    navigator.clipboard.writeText(state.transformedSrc).then(() => {
      showToast("Copied image URL to clipboard!", "success");
    });
  }

  function copyCodeSnippet() {
    navigator.clipboard.writeText(el.codeSnippetText.textContent).then(() => {
      showToast("Copied code snippet!", "success");
    });
  }

  // --- Asset History ---
  function addToHistory(item) {
    state.history.unshift({
      id: item.id || Date.now(),
      name: item.originalName || "Sample Asset",
      url: item.url || state.transformedSrc,
      format: item.format || state.transformations.format,
      size: formatBytes(item.size || 350000),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      transformations: JSON.parse(JSON.stringify(state.transformations)),
    });
    if (state.history.length > 10) state.history.pop();
    localStorage.setItem("pixelproc_history", JSON.stringify(state.history));
    renderHistory();
  }

  function renderHistory() {
    el.historyCount.textContent = `${state.history.length} assets`;
    if (state.history.length === 0) {
      el.historyList.innerHTML = `<div style="font-size: 0.75rem; color: var(--color-text-muted); text-align: center; padding: 12px;">No recent history</div>`;
      return;
    }

    el.historyList.innerHTML = state.history
      .map(
        (item, index) => `
      <div class="history-card" data-index="${index}">
        <div class="history-thumb"><img src="${item.url}" alt="${item.name}"></div>
        <div class="history-details">
          <span class="history-title">${item.name}</span>
          <span class="history-meta">${item.format.toUpperCase()} • ${item.size} • ${item.time}</span>
        </div>
      </div>
    `
      )
      .join("");

    document.querySelectorAll(".history-card").forEach((card) => {
      card.addEventListener("click", () => {
        const index = parseInt(card.dataset.index, 10);
        const item = state.history[index];
        state.transformedSrc = item.url;
        el.imgTransformed.src = item.url;
        
        if (item.transformations) {
          saveState();
          state.transformations = JSON.parse(JSON.stringify(item.transformations));
          syncUIWithState(state.transformations);
          triggerLiveCanvasPreview();
          showToast("Loaded historical preset", "info");
        } else {
          showToast("Loaded historical asset into viewport", "info");
        }
      });
    });
  }

  // --- Auth Modal & Status ---
  function checkAuthStatus() {
    if (state.authToken) {
      el.authBtnText.textContent = "Account";
    }
  }

  function openAuthModal() {
    el.authModal.classList.add("open");
  }

  function closeAuthModal() {
    el.authModal.classList.remove("open");
  }

  function toggleAuthMode() {
    state.authMode = state.authMode === "login" ? "register" : "login";
    if (state.authMode === "register") {
      el.modalTitle.textContent = "Create Developer Account";
      el.authSubmitBtn.textContent = "Register Account";
      el.authToggleQuestion.textContent = "Already registered?";
      el.authToggleLink.textContent = "Sign In";
    } else {
      el.modalTitle.textContent = "Account Authorization";
      el.authSubmitBtn.textContent = "Sign In";
      el.authToggleQuestion.textContent = "Don't have an account?";
      el.authToggleLink.textContent = "Create Account";
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const username = el.authUsername.value.trim();
    const password = el.authPassword.value;

    if (!username || !password) return;

    const endpoint = state.authMode === "register" ? "/api/v1/auth/register" : "/api/v1/auth/login";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (data.success && data.data?.token) {
        state.authToken = data.data.token;
        state.currentUser = data.data.user;
        localStorage.setItem("pixelproc_token", data.data.token);
        el.authBtnText.textContent = username;
        closeAuthModal();
        showToast(`Welcome ${username}!`, "success");
      } else {
        el.authErrorMsg.style.display = "block";
        el.authErrorMsg.textContent = data.error?.message || "Authentication failed";
      }
    } catch {
      // Mock auth fallback for offline UI testing
      state.authToken = "demo-jwt-token";
      localStorage.setItem("pixelproc_token", "demo-jwt-token");
      el.authBtnText.textContent = username;
      closeAuthModal();
      showToast(`Signed in as ${username}`, "success");
    }
  }

  // --- Utilities ---
  function formatBytes(bytes) {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }

  function showToast(msg, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }
});
