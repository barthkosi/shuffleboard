(() => {
  const R = window.BoardRandomizer;
  const IF = window.IF;

  const MAX_HISTORY = 50;

  const GRIP_ICON = `<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><circle cx="4.75" cy="3.25" r="1.05"/><circle cx="9.25" cy="3.25" r="1.05"/><circle cx="4.75" cy="7" r="1.05"/><circle cx="9.25" cy="7" r="1.05"/><circle cx="4.75" cy="10.75" r="1.05"/><circle cx="9.25" cy="10.75" r="1.05"/></svg>`;

  // ---- State --------------------------------------------------------------
  const state = {
    presetId: "none",
    enabledTagsByPreset: Object.fromEntries(R.PRESETS.map((p) => [p.id, p.tags.map((t) => t.id)])),
    countMode: "range", // "range" | "fixed"
    minBoards: R.DEFAULT_MIN_BOARDS, // 8
    maxBoards: R.DEFAULT_MAX_BOARDS, // 12
    fixedBoards: 10,
    rowMix: "balanced", // "balanced" | "single-heavy" | "double-heavy"
    doubleRatioMode: "mix", // "match" | "mix"
    singleRatios: R.SINGLE_RATIOS.map((r) => r.id),
    doubleRatios: R.DOUBLE_RATIOS.map((r) => r.id),
    gap: 12,
    radius: 8,
    showLabels: true,
    showGuides: true,
    surface: "subtle", // "subtle" | "elevated" | "outline"
  };

  let history = [];
  let historyIndex = -1;
  let selectedBoardIndex = null;
  let toastTimer = null;
  let highlightTimer = null;

  // ---- DOM References -----------------------------------------------------
  const viewportEl = document.getElementById("blr-viewport");
  const stackEl = document.getElementById("blr-stack");
  const tabRowCountEl = document.getElementById("tab-row-count");
  const paneControls = document.getElementById("pane-controls");
  const paneStructure = document.getElementById("pane-structure");
  const toastEl = document.getElementById("blr-toast");

  // Toolbar controls
  const tbUndo = document.getElementById("tb-undo");
  const tbRedo = document.getElementById("tb-redo");
  const tbGenerate = document.getElementById("tb-generate");
  const tbExportToggle = document.getElementById("tb-export-toggle");
  const exportPopover = document.getElementById("export-popover");

  // Populate icons
  tbUndo.innerHTML = IF.ICONS.undo;
  tbRedo.innerHTML = IF.ICONS.redo;
  document.getElementById("tb-generate-icon").innerHTML = IF.ICONS.shuffle;
  document.getElementById("tb-export-icon").innerHTML = IF.ICONS.download;
  document.getElementById("tb-export-caret").innerHTML = IF.ICONS.chevronDown;

  document.querySelectorAll("[data-icon]").forEach((el) => {
    const icon = IF.ICONS[el.dataset.icon];
    if (icon) el.insertAdjacentHTML("afterbegin", icon);
  });

  // ---- Helpers ------------------------------------------------------------
  function currentArrangement() {
    return history[historyIndex] || null;
  }

  function currentPreset() {
    return R.PRESETS.find((p) => p.id === state.presetId) || R.PRESETS[0];
  }

  function currentEnabledTagIds() {
    return state.enabledTagsByPreset[state.presetId] || [];
  }

  function findBoardInfo(arr, boardIndex) {
    if (!arr || boardIndex == null) return null;
    for (const row of arr.rows) {
      const board = row.boards.find((b) => b.index === boardIndex);
      if (board) return { row, board };
    }
    return null;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 1800);
  }

  function pushArrangement(arr, { keepSelection = false, animate = false } = {}) {
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }
    history.push(arr);
    if (history.length > MAX_HISTORY) {
      history.shift();
    } else {
      historyIndex++;
    }
    historyIndex = history.length - 1;

    if (!keepSelection || !findBoardInfo(arr, selectedBoardIndex)) {
      selectedBoardIndex = null;
    }
    renderAll({ animate });
  }

  function applyPresetTagsToCurrent({ keepSelection = false } = {}) {
    const cur = currentArrangement();
    if (!cur) return;
    const next = R.assignContentTags(cur, {
      presetId: state.presetId,
      enabledTagIds: currentEnabledTagIds(),
    });
    pushArrangement(next, { keepSelection });
  }

  function generateNext({ scrollTop = false } = {}) {
    const prev = currentArrangement();
    const arr = R.generateArrangement({
      countMode: state.countMode,
      minBoards: state.minBoards,
      maxBoards: state.maxBoards,
      fixedBoards: state.fixedBoards,
      rowMix: state.rowMix,
      doubleRatioMode: state.doubleRatioMode,
      singleRatios: state.singleRatios,
      doubleRatios: state.doubleRatios,
      presetId: state.presetId,
      enabledTagIds: currentEnabledTagIds(),
      previousSignature: prev ? prev.signature : null,
    });
    selectedBoardIndex = null;
    pushArrangement(arr, { animate: true });
    if (scrollTop) {
      viewportEl.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // ---- Sidebar Tabs -------------------------------------------------------
  const tabsApi = IF.initTabs(
    document.getElementById("panel-tabs"),
    {
      controls: paneControls,
      structure: paneStructure,
    },
    "controls"
  );

  // ---- Build Sidebar: Controls Tab ----------------------------------------
  let secPresetsRef;
  let presetBodyWrap;
  let presetSelectedBarEl;
  let presetSelectedLabelEl;
  let presetChipsEl;
  let presetShuffleBtn;
  let presetTagButtons = new Map();
  let ctrlFixedToggle;
  let rangeControlsWrap;
  let fixedControlsWrap;
  let ctrlMinInput;
  let ctrlMaxInput;
  let ctrlFixedInput;
  let rangePresetBtns = [];
  let fixedPresetBtns = [];
  let ctrlMixPairs;
  let ctrlShowLabels;
  let ctrlShowGuides;
  let secRatiosRef;
  let selectedBarEl;
  let selectedLabelEl;
  let singleRatioGroupEl;
  let doubleRatioGroupEl;
  let singleRatioButtons = new Map();
  let doubleRatioButtons = new Map();

  function buildControlsTab() {
    // 0. Presets Section (first in Controls)
    secPresetsRef = IF.createSection({ title: "Presets", defaultOpen: true });

    const ctrlPreset = IF.createDropdown({
      title: "Preset",
      value: state.presetId,
      options: R.PRESETS.map((p) => ({ value: p.id, label: p.label })),
      onChange: (val) => {
        state.presetId = val;
        renderPresetChips();
        applyPresetTagsToCurrent({ keepSelection: true });
      },
    });

    presetBodyWrap = document.createElement("div");
    presetBodyWrap.className = "blr-preset-body";
    presetBodyWrap.hidden = true;

    presetSelectedBarEl = document.createElement("div");
    presetSelectedBarEl.className = "blr-selected-bar";
    presetSelectedBarEl.hidden = true;

    presetSelectedLabelEl = document.createElement("span");
    presetSelectedLabelEl.className = "blr-selected-label";

    const clearPresetSelBtn = document.createElement("button");
    clearPresetSelBtn.type = "button";
    clearPresetSelBtn.className = "blr-selected-clear";
    clearPresetSelBtn.textContent = "Done";
    clearPresetSelBtn.addEventListener("click", () => selectBoard(null));
    presetSelectedBarEl.append(presetSelectedLabelEl, clearPresetSelBtn);

    presetChipsEl = document.createElement("div");
    presetChipsEl.className = "blr-tag-chips";

    presetShuffleBtn = document.createElement("button");
    presetShuffleBtn.type = "button";
    presetShuffleBtn.className = "if-btn if-btn-secondary if-btn-sm if-btn-full";
    presetShuffleBtn.innerHTML = `${IF.ICONS.shuffle}<span>Shuffle Tags</span>`;
    presetShuffleBtn.addEventListener("click", () => {
      applyPresetTagsToCurrent();
    });

    presetBodyWrap.append(presetSelectedBarEl, presetChipsEl, presetShuffleBtn);
    secPresetsRef.body.append(ctrlPreset.el, presetBodyWrap);

    // 1. Board Count Section
    const secCount = IF.createSection({ title: "Board Count", defaultOpen: true });

    ctrlFixedToggle = IF.createSelect({
      title: "Fixed Count",
      checked: state.countMode === "fixed",
      optionA: "Off",
      optionB: "On",
      onChange: (checked) => {
        state.countMode = checked ? "fixed" : "range";
        syncCountModeUI();
        generateNext();
      },
    });

    // Range Controls
    rangeControlsWrap = document.createElement("div");
    rangeControlsWrap.className = "if-section-stack";

    const minMaxGrid = document.createElement("div");
    minMaxGrid.className = "if-grid-2";

    ctrlMinInput = IF.createInput({
      title: "Min",
      value: state.minBoards,
      min: R.MIN_BOARDS,
      max: R.MAX_BOARDS,
      step: 1,
      onChange: (val) => {
        state.minBoards = Math.round(val);
        if (state.minBoards > state.maxBoards) {
          state.maxBoards = state.minBoards;
          ctrlMaxInput.setValue(state.maxBoards);
        }
        syncPresetHighlights();
        const cur = currentArrangement();
        if (!cur || cur.totalBoards < state.minBoards || cur.totalBoards > state.maxBoards) {
          generateNext();
        }
      },
    });

    ctrlMaxInput = IF.createInput({
      title: "Max",
      value: state.maxBoards,
      min: R.MIN_BOARDS,
      max: R.MAX_BOARDS,
      step: 1,
      onChange: (val) => {
        state.maxBoards = Math.round(val);
        if (state.maxBoards < state.minBoards) {
          state.minBoards = state.maxBoards;
          ctrlMinInput.setValue(state.minBoards);
        }
        syncPresetHighlights();
        const cur = currentArrangement();
        if (!cur || cur.totalBoards < state.minBoards || cur.totalBoards > state.maxBoards) {
          generateNext();
        }
      },
    });

    minMaxGrid.append(ctrlMinInput.el, ctrlMaxInput.el);

    const rangePresetGrid = document.createElement("div");
    rangePresetGrid.className = "if-grid-3";
    const rangePresets = [
      { label: "8–12", min: 8, max: 12 },
      { label: "6–16", min: 6, max: 16 },
      { label: "6–28", min: 6, max: 28 },
    ];
    rangePresetBtns = rangePresets.map((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "if-btn if-btn-secondary if-btn-full blr-preset-btn";
      btn.textContent = p.label;
      btn.dataset.min = String(p.min);
      btn.dataset.max = String(p.max);
      btn.addEventListener("click", () => {
        state.minBoards = p.min;
        state.maxBoards = p.max;
        ctrlMinInput.setValue(p.min);
        ctrlMaxInput.setValue(p.max);
        syncPresetHighlights();
        generateNext();
      });
      rangePresetGrid.appendChild(btn);
      return btn;
    });

    rangeControlsWrap.append(minMaxGrid, rangePresetGrid);

    // Fixed Controls
    fixedControlsWrap = document.createElement("div");
    fixedControlsWrap.className = "if-section-stack";

    ctrlFixedInput = IF.createInput({
      title: "Boards",
      value: state.fixedBoards,
      min: R.MIN_BOARDS,
      max: R.MAX_BOARDS,
      step: 1,
      onChange: (val) => {
        state.fixedBoards = Math.round(val);
        syncPresetHighlights();
        generateNext();
      },
    });

    const fixedPresetGrid = document.createElement("div");
    fixedPresetGrid.className = "if-grid-3";
    const fixedPresets = [7, 10, 13, 14, 20, 28];
    fixedPresetBtns = fixedPresets.map((count) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "if-btn if-btn-secondary if-btn-full blr-preset-btn";
      btn.textContent = `${count} boards`;
      btn.dataset.count = String(count);
      btn.addEventListener("click", () => {
        state.fixedBoards = count;
        ctrlFixedInput.setValue(count);
        syncPresetHighlights();
        generateNext();
      });
      fixedPresetGrid.appendChild(btn);
      return btn;
    });

    fixedControlsWrap.append(ctrlFixedInput.el, fixedPresetGrid);

    secCount.body.append(ctrlFixedToggle.el, rangeControlsWrap, fixedControlsWrap);

    // 2. Row Composition Section
    const secRows = IF.createSection({ title: "Row Rules", defaultOpen: true });

    const ctrlRowMix = IF.createDropdown({
      title: "Row Mix",
      value: state.rowMix,
      options: [
        { value: "balanced", label: "Balanced" },
        { value: "single-heavy", label: "Single-Heavy" },
        { value: "double-heavy", label: "Double-Heavy" },
      ],
      onChange: (val) => {
        state.rowMix = val;
        generateNext();
      },
    });

    ctrlMixPairs = IF.createSelect({
      title: "Mix Double Ratios",
      checked: state.doubleRatioMode === "mix",
      optionA: "Off",
      optionB: "On",
      onChange: (checked) => {
        state.doubleRatioMode = checked ? "mix" : "match";
        generateNext();
      },
    });

    secRows.body.append(ctrlRowMix.el, ctrlMixPairs.el);

    // 3. Aspect Ratios Section
    secRatiosRef = IF.createSection({ title: "Aspect Ratios", defaultOpen: true });

    selectedBarEl = document.createElement("div");
    selectedBarEl.className = "blr-selected-bar";
    selectedBarEl.hidden = true;

    selectedLabelEl = document.createElement("span");
    selectedLabelEl.className = "blr-selected-label";

    const clearSelBtn = document.createElement("button");
    clearSelBtn.type = "button";
    clearSelBtn.className = "blr-selected-clear";
    clearSelBtn.textContent = "Done";
    clearSelBtn.addEventListener("click", () => selectBoard(null));

    selectedBarEl.append(selectedLabelEl, clearSelBtn);

    singleRatioGroupEl = document.createElement("div");
    singleRatioGroupEl.className = "blr-ratio-group";

    const singleGrid = document.createElement("div");
    singleGrid.className = "if-grid-3";
    R.SINGLE_RATIOS.forEach((ratio) => {
      const btn = createRatioButton(ratio, "single");
      singleRatioButtons.set(ratio.id, btn);
      singleGrid.appendChild(btn);
    });
    singleRatioGroupEl.append(singleGrid);

    doubleRatioGroupEl = document.createElement("div");
    doubleRatioGroupEl.className = "blr-ratio-group";

    const doubleGrid = document.createElement("div");
    doubleGrid.className = "if-grid-3";
    R.DOUBLE_RATIOS.forEach((ratio) => {
      const btn = createRatioButton(ratio, "double");
      doubleRatioButtons.set(ratio.id, btn);
      doubleGrid.appendChild(btn);
    });
    doubleRatioGroupEl.append(doubleGrid);

    secRatiosRef.body.append(selectedBarEl, singleRatioGroupEl, doubleRatioGroupEl);

    // 4. Canvas Appearance Section
    const secAppearance = IF.createSection({ title: "Appearance", defaultOpen: false });

    const ctrlGap = IF.createSlider({
      title: "Board Gap",
      value: state.gap,
      min: 4,
      max: 28,
      step: 4,
      format: (v) => `${v}px`,
      onInput: (v) => {
        state.gap = v;
        applyVisualVars();
      },
    });

    const ctrlRadius = IF.createSlider({
      title: "Corner Radius",
      value: state.radius,
      min: 0,
      max: 20,
      step: 2,
      format: (v) => `${v}px`,
      onInput: (v) => {
        state.radius = v;
        applyVisualVars();
      },
    });

    const ctrlSurface = IF.createDropdown({
      title: "Board Surface",
      value: state.surface,
      options: [
        { value: "subtle", label: "Subtle Fill" },
        { value: "elevated", label: "Contrast Fill" },
        { value: "outline", label: "Wireframe" },
      ],
      onChange: (val) => {
        state.surface = val;
        applyVisualVars();
      },
    });

    ctrlShowLabels = IF.createSelect({
      title: "Board Labels",
      checked: state.showLabels,
      optionA: "Off",
      optionB: "On",
      onChange: (checked) => {
        state.showLabels = checked;
        syncVisualToggles();
      },
    });

    ctrlShowGuides = IF.createSelect({
      title: "Row Markers",
      checked: state.showGuides,
      optionA: "Off",
      optionB: "On",
      onChange: (checked) => {
        state.showGuides = checked;
        syncVisualToggles();
      },
    });

    secAppearance.body.append(ctrlGap.el, ctrlRadius.el, ctrlSurface.el, ctrlShowLabels.el, ctrlShowGuides.el);

    paneControls.append(secPresetsRef.el, secCount.el, secRows.el, secRatiosRef.el, secAppearance.el);
    renderPresetChips();
    syncCountModeUI();
    syncPresetHighlights();
    syncRatioButtons();
  }

  function renderPresetChips() {
    const preset = currentPreset();
    presetTagButtons.clear();
    presetChipsEl.replaceChildren();

    if (!preset || preset.id === "none" || preset.tags.length === 0) {
      presetBodyWrap.hidden = true;
      return;
    }

    presetBodyWrap.hidden = false;
    preset.tags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "blr-tag-chip";
      btn.dataset.tagId = tag.id;
      btn.innerHTML = tag.once
        ? `<span>${tag.label}</span><span class="blr-tag-once" aria-label="Appears once">1×</span>`
        : `<span>${tag.label}</span>`;

      btn.addEventListener("click", () => {
        const cur = currentArrangement();
        const selectedInfo = findBoardInfo(cur, selectedBoardIndex);

        // Manual board tag override when a board is selected
        if (selectedInfo) {
          const next = R.setBoardTag(cur, selectedBoardIndex, tag.label);
          if (next !== cur) {
            pushArrangement(next, { keepSelection: true });
            showToast(`Board ${selectedBoardIndex} → ${tag.label}`);
          }
          return;
        }

        // Toggle tag inclusion for randomization (non-destructive to layout geometry)
        const list = currentEnabledTagIds();
        const exists = list.includes(tag.id);
        if (exists) {
          if (list.length <= 1) {
            showToast("Keep at least 1 content tag active");
            return;
          }
          state.enabledTagsByPreset[state.presetId] = list.filter((id) => id !== tag.id);
        } else {
          state.enabledTagsByPreset[state.presetId] = [...list, tag.id];
        }
        syncPresetChips();

        // Re-tag non-destructively if any board currently holds a disabled tag
        const activeLabels = new Set(
          preset.tags.filter((t) => currentEnabledTagIds().includes(t.id)).map((t) => t.label)
        );
        const hasDisabledTag =
          cur && cur.rows.some((row) => row.boards.some((b) => b.tag && !activeLabels.has(b.tag)));
        if (hasDisabledTag) {
          applyPresetTagsToCurrent();
        }
      });

      presetTagButtons.set(tag.id, btn);
      presetChipsEl.appendChild(btn);
    });

    syncPresetChips();
  }

  function syncPresetChips() {
    const preset = currentPreset();
    if (!preset || preset.id === "none") return;

    const cur = currentArrangement();
    const selectedInfo = findBoardInfo(cur, selectedBoardIndex);

    if (selectedInfo) {
      presetSelectedBarEl.hidden = false;
      presetSelectedLabelEl.textContent = `Board ${selectedInfo.board.index}`;
      presetShuffleBtn.hidden = true;

      preset.tags.forEach((tag) => {
        const btn = presetTagButtons.get(tag.id);
        if (!btn) return;
        const active = selectedInfo.board.tag === tag.label;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-board-active", active);
      });
      return;
    }

    presetSelectedBarEl.hidden = true;
    presetShuffleBtn.hidden = false;
    const enabled = currentEnabledTagIds();

    preset.tags.forEach((tag) => {
      const btn = presetTagButtons.get(tag.id);
      if (!btn) return;
      btn.setAttribute("aria-pressed", String(enabled.includes(tag.id)));
      btn.classList.remove("is-board-active");
    });
  }

  function createRatioButton(ratio, group) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "blr-ratio-btn";
    btn.setAttribute("aria-pressed", "true");

    // Proportional preview rectangle inside 26x18 bounding box
    const maxW = 26;
    const maxH = 18;
    const scale = Math.min(maxW / ratio.w, maxH / ratio.h);
    const gw = Math.max(8, Math.round(ratio.w * scale));
    const gh = Math.max(8, Math.round(ratio.h * scale));

    btn.innerHTML = `
      <span class="blr-ratio-glyph-wrap" aria-hidden="true">
        <span class="blr-ratio-glyph" style="width:${gw}px;height:${gh}px"></span>
      </span>
      <span class="blr-ratio-name">${ratio.label}</span>
    `;

    btn.addEventListener("click", () => {
      const cur = currentArrangement();
      const selectedInfo = findBoardInfo(cur, selectedBoardIndex);

      // Manual selection mode: apply chosen aspect ratio to the selected board
      if (selectedInfo) {
        if (selectedInfo.row.type !== group) return;
        const next = R.setBoardRatio(cur, selectedBoardIndex, ratio.id);
        if (next !== cur) {
          pushArrangement(next, { keepSelection: true });
          showToast(`Board ${selectedBoardIndex} → ${ratio.label}`);
        }
        return;
      }

      // Default mode: toggle ratio availability for randomization
      const listKey = group === "single" ? "singleRatios" : "doubleRatios";
      const list = state[listKey];
      const exists = list.includes(ratio.id);
      if (exists) {
        if (list.length <= 1) {
          showToast(`Keep at least 1 ${group}-column ratio active`);
          return;
        }
        const nextList = list.filter((id) => id !== ratio.id);
        if (group === "double") {
          const hasNonLandscape = nextList.some((id) => {
            const spec = R.DOUBLE_RATIOS.find((r) => r.id === id);
            return spec && spec.w <= spec.h;
          });
          if (!hasNonLandscape) {
            showToast("Keep at least 1 portrait or square ratio active");
            return;
          }
        }
        state[listKey] = nextList;
      } else {
        state[listKey] = [...list, ratio.id];
      }
      syncRatioButtons();

      // Regenerate if any existing board now uses a disabled ratio
      const needsRegen =
        cur &&
        cur.rows.some((row) => {
          const allowed = row.type === "single" ? state.singleRatios : state.doubleRatios;
          return row.boards.some((b) => !allowed.includes(b.ratio));
        });
      if (needsRegen) {
        generateNext();
      }
    });

    return btn;
  }

  function selectBoard(boardIndex) {
    selectedBoardIndex = selectedBoardIndex === boardIndex ? null : boardIndex;

    if (selectedBoardIndex !== null) {
      if (tabsApi.getTab() !== "controls") {
        tabsApi.setTab("controls");
      }
      if (state.presetId !== "none" && secPresetsRef && secPresetsRef.el.classList.contains("is-collapsed")) {
        const head = secPresetsRef.el.querySelector(":scope > .if-section-head");
        if (head) head.click();
      }
      if (secRatiosRef && secRatiosRef.el.classList.contains("is-collapsed")) {
        const head = secRatiosRef.el.querySelector(":scope > .if-section-head");
        if (head) head.click();
      }
      if (state.presetId === "none") {
        requestAnimationFrame(() => {
          secRatiosRef?.el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
    }

    syncBoardSelectionUI();
  }

  function syncBoardSelectionUI() {
    const cur = currentArrangement();
    const info = findBoardInfo(cur, selectedBoardIndex);
    if (!info) selectedBoardIndex = null;

    stackEl.querySelectorAll(".blr-board").forEach((el) => {
      const idx = Number(el.dataset.boardIndex);
      const isSel = selectedBoardIndex !== null && idx === selectedBoardIndex;
      el.classList.toggle("is-selected", isSel);
      el.setAttribute("aria-pressed", String(isSel));
    });

    syncRatioButtons();
    syncPresetChips();
  }

  function syncCountModeUI() {
    const isFixed = state.countMode === "fixed";
    rangeControlsWrap.hidden = isFixed;
    fixedControlsWrap.hidden = !isFixed;
  }

  function syncPresetHighlights() {
    rangePresetBtns.forEach((btn) => {
      const match = Number(btn.dataset.min) === state.minBoards && Number(btn.dataset.max) === state.maxBoards;
      btn.classList.toggle("is-active", match);
    });
    fixedPresetBtns.forEach((btn) => {
      const match = Number(btn.dataset.count) === state.fixedBoards;
      btn.classList.toggle("is-active", match);
    });
  }

  function syncRatioButtons() {
    const cur = currentArrangement();
    const selectedInfo = findBoardInfo(cur, selectedBoardIndex);

    if (selectedInfo) {
      selectedBarEl.hidden = false;
      selectedLabelEl.textContent = `Board ${selectedInfo.board.index}`;
      singleRatioGroupEl.classList.toggle("is-disabled", selectedInfo.row.type !== "single");
      doubleRatioGroupEl.classList.toggle("is-disabled", selectedInfo.row.type !== "double");

      const sibling =
        selectedInfo.row.type === "double"
          ? selectedInfo.row.boards.find((b) => b.index !== selectedInfo.board.index)
          : null;
      const siblingIsLandscape = Boolean(sibling && sibling.w > sibling.h);

      singleRatioButtons.forEach((btn, id) => {
        const active = selectedInfo.row.type === "single" && selectedInfo.board.ratio === id;
        btn.disabled = false;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-board-active", active);
      });
      doubleRatioButtons.forEach((btn, id) => {
        const spec = R.DOUBLE_RATIOS.find((r) => r.id === id);
        const blocked = selectedInfo.row.type === "double" && siblingIsLandscape && Boolean(spec && spec.w > spec.h);
        const active = selectedInfo.row.type === "double" && selectedInfo.board.ratio === id;
        btn.disabled = blocked;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-board-active", active);
      });
      return;
    }

    selectedBarEl.hidden = true;
    singleRatioGroupEl.classList.remove("is-disabled");
    doubleRatioGroupEl.classList.remove("is-disabled");

    singleRatioButtons.forEach((btn, id) => {
      btn.disabled = false;
      btn.setAttribute("aria-pressed", String(state.singleRatios.includes(id)));
      btn.classList.remove("is-board-active");
    });
    doubleRatioButtons.forEach((btn, id) => {
      btn.disabled = false;
      btn.setAttribute("aria-pressed", String(state.doubleRatios.includes(id)));
      btn.classList.remove("is-board-active");
    });
  }

  // ---- Build Sidebar: Structure Tab ---------------------------------------
  let statBoardsEl;
  let statRowsEl;
  let statSingleEl;
  let statDoubleEl;
  let seqListEl;
  let seqBadgeEl;

  function buildStructureTab() {
    // 1. Summary Section
    const secSummary = IF.createSection({ title: "Layout Summary", defaultOpen: true });

    const statsGrid = document.createElement("div");
    statsGrid.className = "if-grid-2";

    const makeStat = (label) => {
      const card = document.createElement("div");
      card.className = "blr-stat-card";
      const lbl = document.createElement("span");
      lbl.className = "blr-stat-label";
      lbl.textContent = label;
      const val = document.createElement("span");
      val.className = "blr-stat-value";
      val.textContent = "0";
      card.append(lbl, val);
      return { card, val };
    };

    const sBoards = makeStat("Total Boards");
    const sRows = makeStat("Total Rows");
    const sSingle = makeStat("Single Rows");
    const sDouble = makeStat("Double Rows");

    statBoardsEl = sBoards.val;
    statRowsEl = sRows.val;
    statSingleEl = sSingle.val;
    statDoubleEl = sDouble.val;

    statsGrid.append(sBoards.card, sRows.card, sSingle.card, sDouble.card);
    secSummary.body.append(statsGrid);

    // 2. Row Sequence Section
    const secSeq = IF.createSection({ title: "Row Sequence", badge: "0", defaultOpen: true });
    seqBadgeEl = secSeq.el.querySelector(".if-section-badge");

    const addRowGrid = document.createElement("div");
    addRowGrid.className = "if-grid-2";

    const addSingleBtn = document.createElement("button");
    addSingleBtn.type = "button";
    addSingleBtn.className = "if-btn if-btn-secondary if-btn-sm if-btn-full";
    addSingleBtn.id = "btn-add-single";
    addSingleBtn.innerHTML = `${IF.ICONS.plus}<span>Single</span>`;
    addSingleBtn.addEventListener("click", () => addManualRow("single"));

    const addDoubleBtn = document.createElement("button");
    addDoubleBtn.type = "button";
    addDoubleBtn.className = "if-btn if-btn-secondary if-btn-sm if-btn-full";
    addDoubleBtn.id = "btn-add-double";
    addDoubleBtn.innerHTML = `${IF.ICONS.plus}<span>Double</span>`;
    addDoubleBtn.addEventListener("click", () => addManualRow("double"));

    addRowGrid.append(addSingleBtn, addDoubleBtn);

    seqListEl = document.createElement("div");
    seqListEl.className = "blr-seq-list";
    secSeq.body.append(addRowGrid, seqListEl);

    paneStructure.append(secSummary.el, secSeq.el);
  }

  function addManualRow(type) {
    const cur = currentArrangement();
    if (!cur) return;
    const next = R.addRow(cur, type, {
      doubleRatioMode: state.doubleRatioMode,
      singleRatios: state.singleRatios,
      doubleRatios: state.doubleRatios,
      presetId: state.presetId,
      enabledTagIds: currentEnabledTagIds(),
    });
    pushArrangement(next);
    const target = stackEl.querySelector(`.blr-row[data-row="${next.totalRows}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      stackEl.querySelectorAll(".blr-row.is-highlighted").forEach((el) => el.classList.remove("is-highlighted"));
      target.classList.add("is-highlighted");
      clearTimeout(highlightTimer);
      highlightTimer = setTimeout(() => target.classList.remove("is-highlighted"), 1200);
    }
  }

  // ---- Draggable Row Sequence Interaction ---------------------------------
  function attachRowDrag(rowEl, fromIndex) {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let holdTimer = null;
    let dragging = false;
    let moved = false;
    let ghost = null;
    let ghostOffsetY = 0;
    let ghostLeft = 0;
    let targetIndex = fromIndex;

    const clearDropIndicators = () => {
      seqListEl.querySelectorAll(".blr-seq-item").forEach((el) => {
        el.classList.remove("is-drop-before", "is-drop-after");
      });
    };

    const updateDropTarget = (clientY) => {
      const items = [...seqListEl.querySelectorAll(".blr-seq-item")];
      clearDropIndicators();

      let rawInsert = items.length;
      for (let i = 0; i < items.length; i++) {
        const rect = items[i].getBoundingClientRect();
        if (clientY < rect.top + rect.height / 2) {
          rawInsert = i;
          break;
        }
      }

      // Convert visual insertion slot into splice target index after removing fromIndex
      let nextIdx = rawInsert > fromIndex ? rawInsert - 1 : rawInsert;
      nextIdx = Math.max(0, Math.min(items.length - 1, nextIdx));
      targetIndex = nextIdx;

      if (rawInsert < items.length) {
        items[rawInsert].classList.add("is-drop-before");
      } else if (items.length > 0) {
        items[items.length - 1].classList.add("is-drop-after");
      }
    };

    const startDragging = (e) => {
      dragging = true;
      moved = true;
      const rect = rowEl.getBoundingClientRect();
      ghostOffsetY = e.clientY - rect.top;
      ghostLeft = rect.left;

      ghost = rowEl.cloneNode(true);
      ghost.className = "blr-seq-item blr-drag-ghost";
      ghost.style.width = `${rect.width}px`;
      ghost.style.left = `${ghostLeft}px`;
      ghost.style.top = `${e.clientY - ghostOffsetY}px`;
      document.body.appendChild(ghost);

      rowEl.classList.add("is-dragging");
      try {
        rowEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures
      }
      updateDropTarget(e.clientY);
    };

    const onPointerMove = (e) => {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!dragging) {
        if (Math.hypot(dx, dy) > 5) {
          if (e.pointerType === "mouse") {
            startDragging(e);
          } else {
            // Finger moved before press-and-hold completed -> cancel drag so sidebar scrolls
            cleanup();
            return;
          }
        }
        return;
      }

      e.preventDefault();
      if (ghost) {
        ghost.style.top = `${e.clientY - ghostOffsetY}px`;
      }
      updateDropTarget(e.clientY);
    };

    const finishDrag = (e) => {
      if (pointerId !== e.pointerId) return;
      const wasDragging = dragging;
      const finalTarget = targetIndex;
      cleanup();

      if (wasDragging && finalTarget !== fromIndex) {
        const res = R.reorderRow(currentArrangement(), fromIndex, finalTarget, { allowConsecutiveDouble: true });
        if (res.ok) {
          pushArrangement(res.arrangement);
        }
      }
    };

    const cleanup = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", cleanup);
      if (ghost) {
        ghost.remove();
        ghost = null;
      }
      rowEl.classList.remove("is-dragging");
      clearDropIndicators();
      pointerId = null;
      dragging = false;
    };

    rowEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".blr-seq-del")) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
      targetIndex = fromIndex;

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", finishDrag);
      window.addEventListener("pointercancel", cleanup);

      const onGrip = Boolean(e.target.closest(".blr-seq-grip"));
      if (e.pointerType !== "mouse" && !onGrip) {
        // Touch on row body: hold briefly to drag so normal swipes scroll the sidebar
        holdTimer = setTimeout(() => {
          if (pointerId === e.pointerId && !dragging) {
            startDragging(e);
          }
        }, 200);
      } else if (e.pointerType !== "mouse" && onGrip) {
        e.preventDefault();
        startDragging(e);
      }
    });

    rowEl.addEventListener(
      "touchmove",
      (e) => {
        if (dragging && e.cancelable) e.preventDefault();
      },
      { passive: false }
    );

    // Click (without drag) scrolls to and highlights the row on the stage
    rowEl.addEventListener("click", (e) => {
      if (e.target.closest(".blr-seq-del")) return;
      if (moved) {
        moved = false;
        return;
      }
      const target = stackEl.querySelector(`.blr-row[data-row="${fromIndex + 1}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        stackEl.querySelectorAll(".blr-row.is-highlighted").forEach((el) => el.classList.remove("is-highlighted"));
        target.classList.add("is-highlighted");
        clearTimeout(highlightTimer);
        highlightTimer = setTimeout(() => target.classList.remove("is-highlighted"), 1200);
      }
    });
  }

  // ---- Stage & Sidebar Rendering ------------------------------------------
  function applyVisualVars() {
    stackEl.style.setProperty("--board-gap", `${state.gap}px`);
    stackEl.style.setProperty("--board-radius", `${state.radius}px`);

    if (state.surface === "subtle") {
      stackEl.style.setProperty("--board-fill", "var(--background-tertiary)");
    } else if (state.surface === "elevated") {
      stackEl.style.setProperty("--board-fill", "var(--background-secondary)");
    } else {
      stackEl.style.setProperty("--board-fill", "transparent");
    }
  }

  function syncVisualToggles() {
    stackEl.classList.toggle("hide-labels", !state.showLabels);
    stackEl.classList.toggle("hide-guides", !state.showGuides);
    ctrlShowLabels.setChecked(state.showLabels);
    ctrlShowGuides.setChecked(state.showGuides);
  }

  function renderStage(arr, { animate = false } = {}) {
    if (!arr) return;
    tabRowCountEl.textContent = String(arr.totalRows);
    stackEl.classList.toggle("is-animating", animate);

    const frag = document.createDocumentFragment();
    let enterIndex = 0;

    arr.rows.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "blr-row";
      rowEl.dataset.row = String(row.rowIndex);
      rowEl.dataset.type = row.type;
      rowEl.setAttribute("role", "listitem");

      // Row marker rail
      const rail = document.createElement("div");
      rail.className = "blr-row-rail";
      rail.setAttribute("aria-hidden", "true");
      rail.innerHTML = `
        <span class="blr-row-num">${String(row.rowIndex).padStart(2, "0")}</span>
        <span class="blr-row-glyph">${row.type === "single" ? "<span></span>" : "<span></span><span></span>"}</span>
      `;

      // Boards grid
      const boardsWrap = document.createElement("div");
      boardsWrap.className = "blr-row-boards";
      if (row.type === "double" && row.boards.length === 2) {
        const [b1, b2] = row.boards;
        const r1 = b1.w / b1.h;
        const r2 = b2.w / b2.h;
        boardsWrap.style.gridTemplateColumns = `minmax(0, ${r1.toFixed(6)}fr) minmax(0, ${r2.toFixed(6)}fr)`;
      }

      row.boards.forEach((b) => {
        const boardBtn = document.createElement("button");
        boardBtn.type = "button";
        boardBtn.className = "blr-board";
        boardBtn.dataset.boardIndex = String(b.index);
        boardBtn.style.setProperty("--ratio-w", String(b.w));
        boardBtn.style.setProperty("--ratio-h", String(b.h));
        boardBtn.style.setProperty("--enter-idx", String(Math.min(enterIndex++, 16)));
        boardBtn.title = b.tag
          ? `Select Board ${b.index} (${b.tag}) to edit tag or aspect ratio`
          : `Select Board ${b.index} to choose its aspect ratio`;
        boardBtn.setAttribute(
          "aria-label",
          b.tag
            ? `Board ${b.index}, ${b.tag}, ${b.ratio}. Tap to select and edit.`
            : `Board ${b.index}, ${b.ratio}. Tap to select and choose aspect ratio.`
        );

        const isSelected = selectedBoardIndex === b.index;
        boardBtn.classList.toggle("is-selected", isSelected);
        boardBtn.setAttribute("aria-pressed", String(isSelected));

        boardBtn.innerHTML = b.tag
          ? `
          <span class="blr-board-ratio-chip">${b.ratio}</span>
          <span class="blr-board-num">Board ${b.index}</span>
          <span class="blr-board-title">${b.tag}</span>
        `
          : `
          <span class="blr-board-ratio-chip">${b.ratio}</span>
          <span class="blr-board-title">Board ${b.index}</span>
        `;

        boardBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          selectBoard(b.index);
        });

        boardsWrap.appendChild(boardBtn);
      });

      rowEl.append(rail, boardsWrap);
      frag.appendChild(rowEl);
    });

    stackEl.replaceChildren(frag);
    applyVisualVars();
    syncRatioButtons();
    syncPresetChips();
  }

  function renderStructureTab(arr) {
    if (!arr) return;

    statBoardsEl.textContent = String(arr.totalBoards);
    statRowsEl.textContent = String(arr.totalRows);
    statSingleEl.textContent = String(arr.singleRows);
    statDoubleEl.textContent = String(arr.doubleRows);
    seqBadgeEl.textContent = String(arr.totalRows);

    // Simplified draggable row sequence items (no R1/R2 or B1/B2 labels)
    const frag = document.createDocumentFragment();
    arr.rows.forEach((row, idx) => {
      const item = document.createElement("div");
      item.className = "blr-seq-item";
      item.setAttribute("role", "button");
      item.tabIndex = 0;
      item.dataset.rowIndex = String(idx);
      item.setAttribute(
        "aria-label",
        `${row.type === "single" ? "Single" : "Double"} row (${row.boards.map((b) => b.ratio).join(", ")}). Drag to reorder.`
      );

      const ratiosHtml = row.boards.map((b) => `<span class="blr-seq-pill">${b.ratio}</span>`).join("");
      const typeLabel = row.type === "single" ? "Single" : "Double";

      item.innerHTML = `
        <span class="blr-seq-left">
          <span class="blr-seq-grip" aria-hidden="true">${GRIP_ICON}</span>
          <span class="blr-seq-type">${typeLabel}</span>
        </span>
        <span class="blr-seq-right">
          <span class="blr-seq-ratios">${ratiosHtml}</span>
          <button type="button" class="blr-seq-del" title="Remove row" aria-label="Remove ${typeLabel.toLowerCase()} row"${arr.rows.length <= 1 ? " disabled" : ""}>${IF.ICONS.close}</button>
        </span>
      `;

      const delBtn = item.querySelector(".blr-seq-del");
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const cur = currentArrangement();
        const next = R.removeRow(cur, idx);
        if (next !== cur) {
          pushArrangement(next);
        }
      });

      attachRowDrag(item, idx);
      frag.appendChild(item);
    });
    seqListEl.replaceChildren(frag);
  }

  function syncToolbarHistory() {
    tbUndo.disabled = historyIndex <= 0;
    tbRedo.disabled = historyIndex >= history.length - 1;
  }

  function renderAll({ animate = false } = {}) {
    const arr = currentArrangement();
    renderStage(arr, { animate });
    renderStructureTab(arr);
    syncToolbarHistory();
  }

  // Click empty area of stage viewport to deselect board
  viewportEl.addEventListener("click", (e) => {
    if (selectedBoardIndex !== null && !e.target.closest(".blr-board")) {
      selectBoard(null);
    }
  });

  // ---- Export Popover & Actions -------------------------------------------
  function setExportOpen(open) {
    exportPopover.hidden = !open;
    tbExportToggle.setAttribute("aria-expanded", String(open));
  }

  tbExportToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setExportOpen(exportPopover.hidden);
  });

  document.addEventListener("pointerdown", (e) => {
    if (!exportPopover.hidden && !exportPopover.contains(e.target) && !tbExportToggle.contains(e.target)) {
      setExportOpen(false);
    }
  });

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(`${label} copied to clipboard`);
    }
  }

  function buildCurrentSVG() {
    const dark = document.documentElement.dataset.theme === "dark";
    return R.exportSVG(currentArrangement(), {
      width: 1200,
      padding: 32,
      gap: Math.round(state.gap * 1.75),
      radius: Math.round(state.radius * 1.5),
      showLabels: state.showLabels,
      dark,
    });
  }

  document.getElementById("exp-download-svg").addEventListener("click", () => {
    const arr = currentArrangement();
    if (!arr) return;
    const svg = buildCurrentSVG();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `board-layout-${arr.totalBoards}-boards.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
    showToast("Downloaded SVG wireframe");
  });

  document.getElementById("exp-copy-svg").addEventListener("click", () => {
    if (!currentArrangement()) return;
    copyText(buildCurrentSVG(), "SVG");
    setExportOpen(false);
  });

  document.getElementById("exp-copy-json").addEventListener("click", () => {
    const arr = currentArrangement();
    if (!arr) return;
    copyText(R.exportJSON(arr), "JSON spec");
    setExportOpen(false);
  });

  document.getElementById("exp-copy-text").addEventListener("click", () => {
    const arr = currentArrangement();
    if (!arr) return;
    copyText(R.exportTextSummary(arr), "Text diagram");
    setExportOpen(false);
  });

  // ---- Toolbar Events -----------------------------------------------------
  tbGenerate.addEventListener("click", () => generateNext({ scrollTop: true }));

  tbUndo.addEventListener("click", () => {
    if (historyIndex > 0) {
      historyIndex--;
      selectedBoardIndex = null;
      renderAll();
    }
  });

  tbRedo.addEventListener("click", () => {
    if (historyIndex < history.length - 1) {
      historyIndex++;
      selectedBoardIndex = null;
      renderAll();
    }
  });

  // ---- Keyboard Shortcuts -------------------------------------------------
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!exportPopover.hidden) {
        setExportOpen(false);
        tbExportToggle.focus();
        return;
      }
      if (selectedBoardIndex !== null) {
        selectBoard(null);
        return;
      }
    }

    const active = document.activeElement;
    const isInput = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable);
    if (isInput) return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) {
        if (historyIndex < history.length - 1) {
          historyIndex++;
          selectedBoardIndex = null;
          renderAll();
        }
      } else if (historyIndex > 0) {
        historyIndex--;
        selectedBoardIndex = null;
        renderAll();
      }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      generateNext({ scrollTop: true });
    } else if (e.key === " " && (!active || active === document.body)) {
      e.preventDefault();
      generateNext({ scrollTop: true });
    }
  });

  // ---- Boot ---------------------------------------------------------------
  buildControlsTab();
  buildStructureTab();
  syncVisualToggles();
  generateNext();
})();
