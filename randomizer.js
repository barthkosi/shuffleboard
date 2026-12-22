// Shuffleboard — Pure Layout Engine, Validator & Exporters
// Works both in browser (window.BoardRandomizer) and Node (module.exports).

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BoardRandomizer = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const MIN_BOARDS = 6;
  const MAX_BOARDS = 28;
  const DEFAULT_MIN_BOARDS = 8;
  const DEFAULT_MAX_BOARDS = 12;

  const SINGLE_RATIOS = Object.freeze([
    Object.freeze({ id: "16:9", label: "16:9", w: 16, h: 9, orientation: "Landscape" }),
    Object.freeze({ id: "5:4", label: "5:4", w: 5, h: 4, orientation: "Landscape" }),
    Object.freeze({ id: "2:1", label: "2:1", w: 2, h: 1, orientation: "Landscape" }),
  ]);

  const DOUBLE_RATIOS = Object.freeze([
    Object.freeze({ id: "4:5", label: "4:5", w: 4, h: 5, orientation: "Portrait" }),
    Object.freeze({ id: "5:7", label: "5:7", w: 5, h: 7, orientation: "Portrait" }),
    Object.freeze({ id: "1:1", label: "1:1", w: 1, h: 1, orientation: "Square" }),
    Object.freeze({ id: "5:4", label: "5:4", w: 5, h: 4, orientation: "Landscape" }),
    Object.freeze({ id: "7:5", label: "7:5", w: 7, h: 5, orientation: "Landscape" }),
  ]);

  const SINGLE_RATIO_MAP = Object.fromEntries(SINGLE_RATIOS.map((r) => [r.id, r]));
  const DOUBLE_RATIO_MAP = Object.fromEntries(DOUBLE_RATIOS.map((r) => [r.id, r]));
  const EXCLUDED_RATIOS = Object.freeze(["9:16"]);

  const PRESETS = Object.freeze([
    Object.freeze({
      id: "none",
      label: "No Preset",
      restrictFirstBoard: false,
      tags: Object.freeze([]),
    }),
    Object.freeze({
      id: "branding",
      label: "Branding",
      restrictFirstBoard: false,
      tags: Object.freeze([
        Object.freeze({ id: "logo", label: "Logo", once: true }),
        Object.freeze({ id: "color", label: "Color", once: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true }),
        Object.freeze({ id: "guidelines", label: "Guidelines", once: true }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "graphic", label: "Graphic", once: false }),
        Object.freeze({ id: "packaging", label: "Packaging", once: false }),
        Object.freeze({ id: "print", label: "Print", once: false }),
        Object.freeze({ id: "pattern", label: "Pattern", once: false }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false }),
        Object.freeze({ id: "photography", label: "Photography", once: false }),
        Object.freeze({ id: "social", label: "Social", once: false }),
      ]),
    }),
    Object.freeze({
      id: "web-design",
      label: "Web Design",
      restrictFirstBoard: true,
      tags: Object.freeze([
        Object.freeze({ id: "color", label: "Color", once: true, notFirst: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true, notFirst: true }),
        Object.freeze({ id: "design-system", label: "Design System", once: true, notFirst: true }),
        Object.freeze({ id: "navigation", label: "Navigation", once: true, notFirst: true }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "ui-element", label: "UI Element", once: false }),
        Object.freeze({ id: "graphic", label: "Graphic", once: false }),
        Object.freeze({ id: "page-section", label: "Page Section", once: false }),
        Object.freeze({ id: "mobile-view", label: "Mobile View", once: false }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false, notFirst: true }),
        Object.freeze({ id: "interaction", label: "Interaction", once: false, notFirst: true }),
        Object.freeze({ id: "data-widget", label: "Data / Widget", once: false, notFirst: true }),
      ]),
    }),
    Object.freeze({
      id: "mobile-app",
      label: "Mobile App",
      restrictFirstBoard: true,
      tags: Object.freeze([
        Object.freeze({ id: "app-icon", label: "App Icon", once: true }),
        Object.freeze({ id: "color", label: "Color", once: true, notFirst: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true, notFirst: true }),
        Object.freeze({ id: "onboarding", label: "Onboarding", once: true, notFirst: true }),
        Object.freeze({ id: "app-screen", label: "App Screen", once: false }),
        Object.freeze({ id: "ui-element", label: "UI Element", once: false }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "component", label: "Component", once: false, notFirst: true }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false, notFirst: true }),
        Object.freeze({ id: "graphic", label: "Graphic", once: false }),
        Object.freeze({ id: "interaction", label: "Interaction", once: false, notFirst: true }),
        Object.freeze({ id: "empty-state", label: "Empty State", once: false, notFirst: true }),
      ]),
    }),
    Object.freeze({
      id: "desktop-app",
      label: "Desktop App",
      restrictFirstBoard: true,
      tags: Object.freeze([
        Object.freeze({ id: "app-icon", label: "App Icon", once: true }),
        Object.freeze({ id: "color", label: "Color", once: true, notFirst: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true, notFirst: true }),
        Object.freeze({ id: "sidebar-nav", label: "Sidebar / Nav", once: true, notFirst: true }),
        Object.freeze({ id: "app-window", label: "App Window", once: false }),
        Object.freeze({ id: "ui-element", label: "UI Element", once: false }),
        Object.freeze({ id: "dashboard", label: "Dashboard", once: false }),
        Object.freeze({ id: "modal-panel", label: "Modal / Panel", once: false, notFirst: true }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "data-chart", label: "Data / Chart", once: false, notFirst: true }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false, notFirst: true }),
        Object.freeze({ id: "interaction", label: "Interaction", once: false, notFirst: true }),
      ]),
    }),
    Object.freeze({
      id: "web-branding",
      label: "Web + Branding",
      restrictFirstBoard: true,
      tags: Object.freeze([
        Object.freeze({ id: "logo", label: "Logo", once: true }),
        Object.freeze({ id: "color", label: "Color", once: true, notFirst: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true, notFirst: true }),
        Object.freeze({ id: "design-system", label: "Design System", once: true, notFirst: true }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "ui-element", label: "UI Element", once: false }),
        Object.freeze({ id: "graphic", label: "Graphic", once: false }),
        Object.freeze({ id: "page-section", label: "Page Section", once: false }),
        Object.freeze({ id: "mobile-view", label: "Mobile View", once: false }),
        Object.freeze({ id: "packaging", label: "Packaging", once: false, notFirst: true }),
        Object.freeze({ id: "print", label: "Print", once: false, notFirst: true }),
        Object.freeze({ id: "pattern", label: "Pattern", once: false, notFirst: true }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false, notFirst: true }),
        Object.freeze({ id: "photography", label: "Photography", once: false, notFirst: true }),
        Object.freeze({ id: "social", label: "Social", once: false, notFirst: true }),
        Object.freeze({ id: "interaction", label: "Interaction", once: false, notFirst: true }),
      ]),
    }),
    Object.freeze({
      id: "full-product-brand",
      label: "Full Product + Brand",
      restrictFirstBoard: true,
      tags: Object.freeze([
        Object.freeze({ id: "logo", label: "Logo", once: true }),
        Object.freeze({ id: "app-icon", label: "App Icon", once: true }),
        Object.freeze({ id: "color", label: "Color", once: true, notFirst: true }),
        Object.freeze({ id: "typography", label: "Typography", once: true, notFirst: true }),
        Object.freeze({ id: "design-system", label: "Design System", once: true, notFirst: true }),
        Object.freeze({ id: "web-screen", label: "Web Screen", once: false }),
        Object.freeze({ id: "mobile-screen", label: "Mobile Screen", once: false }),
        Object.freeze({ id: "desktop-window", label: "Desktop Window", once: false }),
        Object.freeze({ id: "ui-element", label: "UI Element", once: false }),
        Object.freeze({ id: "mockup", label: "Mockup", once: false }),
        Object.freeze({ id: "graphic", label: "Graphic", once: false }),
        Object.freeze({ id: "packaging", label: "Packaging", once: false, notFirst: true }),
        Object.freeze({ id: "print", label: "Print", once: false, notFirst: true }),
        Object.freeze({ id: "pattern", label: "Pattern", once: false, notFirst: true }),
        Object.freeze({ id: "iconography", label: "Iconography", once: false, notFirst: true }),
        Object.freeze({ id: "photography", label: "Photography", once: false, notFirst: true }),
        Object.freeze({ id: "social", label: "Social", once: false, notFirst: true }),
        Object.freeze({ id: "interaction", label: "Interaction", once: false, notFirst: true }),
      ]),
    }),
  ]);

  const PRESET_MAP = Object.fromEntries(PRESETS.map((p) => [p.id, p]));

  function clampInt(val, min, max) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  // Exact binomial coefficient C(n, k) for small integers (n <= 30)
  function nCr(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    const m = Math.min(k, n - k);
    let result = 1;
    for (let i = 1; i <= m; i++) {
      result = (result * (n - m + i)) / i;
    }
    return Math.round(result);
  }

  /**
   * Maximum number of double-column rows possible for `totalBoards` without
   * ever placing two double-column rows consecutively:
   *   s = N - 2d, and d <= s + 1  ==>  3d <= N + 1  ==>  d <= floor((N + 1) / 3)
   */
  function getMaxDoubleRows(totalBoards) {
    const n = clampInt(totalBoards, MIN_BOARDS, MAX_BOARDS);
    return Math.floor((n + 1) / 3);
  }

  /**
   * Enumerates all mathematically valid (single, double) counts for `totalBoards`
   * along with the exact number of non-consecutive row orderings C(s + 1, d).
   */
  function getValidRowCombinations(totalBoards) {
    const n = clampInt(totalBoards, MIN_BOARDS, MAX_BOARDS);
    const maxD = getMaxDoubleRows(n);
    const combos = [];
    for (let d = 0; d <= maxD; d++) {
      const s = n - 2 * d;
      const ways = nCr(s + 1, d);
      if (ways > 0) {
        combos.push({ single: s, double: d, totalRows: s + d, ways });
      }
    }
    return combos;
  }

  function pickOne(arr, rng = Math.random) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function randomInt(min, max, rng = Math.random) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  /**
   * Generates a valid sequence of "single" and "double" row types totaling
   * `totalBoards` boards, with zero consecutive "double" rows by construction.
   */
  function generateRowSequence(totalBoards, options = {}) {
    const { rowMix = "balanced", rng = Math.random } = options;
    const n = clampInt(totalBoards, MIN_BOARDS, MAX_BOARDS);
    const combos = getValidRowCombinations(n);

    // Weight valid (s, d) combinations by number of valid orderings, optionally
    // tilted toward single-heavy or double-heavy compositions.
    const weighted = combos.map((combo) => {
      let weight = combo.ways;
      if (rowMix === "single-heavy") {
        weight *= Math.pow(0.42, combo.double);
      } else if (rowMix === "double-heavy") {
        weight *= Math.pow(2.5, combo.double);
      }
      return { combo, weight: Math.max(weight, 0.0001) };
    });

    const totalWeight = weighted.reduce((acc, item) => acc + item.weight, 0);
    let r = rng() * totalWeight;
    let chosen = weighted[weighted.length - 1].combo;
    for (const item of weighted) {
      r -= item.weight;
      if (r <= 0) {
        chosen = item.combo;
        break;
      }
    }

    const { single: s, double: d } = chosen;

    // Place s single rows -> creates (s + 1) distinct slots where at most one
    // double row may be inserted. Selecting d distinct slots guarantees no two
    // double rows are ever adjacent.
    const slots = Array.from({ length: s + 1 }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    const chosenSlots = new Set(slots.slice(0, d));

    const sequence = [];
    for (let i = 0; i <= s; i++) {
      if (chosenSlots.has(i)) sequence.push("double");
      if (i < s) sequence.push("single");
    }
    return sequence;
  }

  function sanitizeSingleRatios(ids) {
    if (!Array.isArray(ids)) return SINGLE_RATIOS.slice();
    const valid = ids.map((id) => SINGLE_RATIO_MAP[id]).filter(Boolean);
    return valid.length > 0 ? valid : SINGLE_RATIOS.slice();
  }

  function sanitizeDoubleRatios(ids) {
    if (!Array.isArray(ids)) return DOUBLE_RATIOS.slice();
    const valid = ids.map((id) => DOUBLE_RATIO_MAP[id]).filter(Boolean);
    return valid.length > 0 ? valid : DOUBLE_RATIOS.slice();
  }

  function computeSignature(rows) {
    return rows
      .map((row) => {
        const tag = row.type === "single" ? "S" : "D";
        const ratios = row.boards.map((b) => (b.tag ? `${b.ratio}:${b.tag}` : b.ratio)).join(",");
        return `${tag}(${ratios})`;
      })
      .join("|");
  }

  function buildArrangementFromRows(rows, meta = {}) {
    let boardCounter = 0;
    let singleRows = 0;
    let doubleRows = 0;

    const normalizedRows = rows.map((row, idx) => {
      if (row.type === "single") singleRows++;
      else doubleRows++;

      const boards = row.boards.map((b) => {
        boardCounter++;
        const spec = row.type === "single" ? SINGLE_RATIO_MAP[b.ratio] : DOUBLE_RATIO_MAP[b.ratio];
        const boardObj = {
          index: boardCounter,
          ratio: spec ? spec.id : b.ratio,
          w: spec ? spec.w : b.w,
          h: spec ? spec.h : b.h,
          orientation: spec ? spec.orientation : b.orientation,
        };
        if (b.tag) boardObj.tag = b.tag;
        return boardObj;
      });

      return {
        rowIndex: idx + 1,
        type: row.type,
        boards,
      };
    });

    const arrangement = {
      id: meta.id || `arr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      totalBoards: boardCounter,
      totalRows: normalizedRows.length,
      singleRows,
      doubleRows,
      signature: computeSignature(normalizedRows),
      rows: normalizedRows,
    };

    return arrangement;
  }

  function shuffleArray(arr, rng = Math.random) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * Non-destructively assigns preset content tags across all boards in `arrangement`.
   * Tags marked `once: true` appear at most once (placed on random board slots);
   * remaining boards fill purely randomly from enabled repeatable tags (no ratio bias).
   */
  function assignContentTags(arrangement, options = {}) {
    if (!arrangement || !Array.isArray(arrangement.rows)) return arrangement;
    const { presetId = "none", enabledTagIds = null, rng = Math.random } = options;
    const preset = PRESET_MAP[presetId];

    if (!preset || preset.id === "none" || preset.tags.length === 0) {
      const cleared = arrangement.rows.map((row) => ({
        type: row.type,
        boards: row.boards.map((b) => {
          const copy = { ...b };
          delete copy.tag;
          return copy;
        }),
      }));
      return buildArrangementFromRows(cleared);
    }

    const activeTags =
      Array.isArray(enabledTagIds) && enabledTagIds.length > 0
        ? preset.tags.filter((t) => enabledTagIds.includes(t.id))
        : preset.tags.slice();
    const pool = activeTags.length > 0 ? activeTags : preset.tags.slice();

    const onceTags = pool.filter((t) => t.once);
    const repeatTags = pool.filter((t) => !t.once);
    const total = arrangement.totalBoards;
    const assigned = new Array(total);

    const firstEligible = preset.restrictFirstBoard ? pool.filter((t) => !t.notFirst) : [];
    let remainingOnce = onceTags.slice();
    let openSlots;

    if (preset.restrictFirstBoard && firstEligible.length > 0 && total > 0) {
      const firstTag = pickOne(firstEligible, rng);
      assigned[0] = firstTag.label;
      if (firstTag.once) {
        remainingOnce = remainingOnce.filter((t) => t.id !== firstTag.id);
      }
      openSlots = shuffleArray(
        Array.from({ length: total - 1 }, (_, i) => i + 1),
        rng
      );
    } else {
      openSlots = shuffleArray(
        Array.from({ length: total }, (_, i) => i),
        rng
      );
    }

    // Place remaining enabled once-only tags (at most once each) into random slots
    const shuffledOnce = shuffleArray(remainingOnce, rng);
    const onceCount = Math.min(openSlots.length, shuffledOnce.length);
    for (let i = 0; i < onceCount; i++) {
      assigned[openSlots[i]] = shuffledOnce[i].label;
    }

    // Fill all remaining board slots randomly from repeatable tags (or fallback to pool)
    const fillPool = repeatTags.length > 0 ? repeatTags : pool;
    for (let i = onceCount; i < openSlots.length; i++) {
      assigned[openSlots[i]] = pickOne(fillPool, rng).label;
    }

    let flatIdx = 0;
    const taggedRows = arrangement.rows.map((row) => ({
      type: row.type,
      boards: row.boards.map((b) => ({
        ...b,
        tag: assigned[flatIdx++],
      })),
    }));

    return buildArrangementFromRows(taggedRows);
  }

  /**
   * Explicitly sets a single board's content tag without altering layout geometry.
   */
  function setBoardTag(arrangement, boardIndex, tagLabel) {
    if (!arrangement || !Array.isArray(arrangement.rows)) return arrangement;
    let changed = false;
    const nextRows = arrangement.rows.map((row) => ({
      type: row.type,
      boards: row.boards.map((b) => {
        if (b.index === boardIndex) {
          const nextTag = tagLabel || undefined;
          if (b.tag !== nextTag) changed = true;
          const copy = { ...b };
          if (nextTag) copy.tag = nextTag;
          else delete copy.tag;
          return copy;
        }
        return { ...b };
      }),
    }));
    if (!changed) return arrangement;
    return buildArrangementFromRows(nextRows);
  }

  /**
   * Generates a complete randomized arrangement following all specification rules.
   */
  function generateArrangement(options = {}) {
    const {
      countMode = "range",
      minBoards = DEFAULT_MIN_BOARDS,
      maxBoards = DEFAULT_MAX_BOARDS,
      fixedBoards = 10,
      rowMix = "balanced",
      doubleRatioMode = "mix",
      singleRatios = SINGLE_RATIOS.map((r) => r.id),
      doubleRatios = DOUBLE_RATIOS.map((r) => r.id),
      presetId = "none",
      enabledTagIds = null,
      previousSignature = null,
      rng = Math.random,
    } = options;

    const safeMin = clampInt(minBoards, MIN_BOARDS, MAX_BOARDS);
    const safeMax = clampInt(Math.max(safeMin, maxBoards), MIN_BOARDS, MAX_BOARDS);
    const safeFixed = clampInt(fixedBoards, MIN_BOARDS, MAX_BOARDS);
    const isLandscape = (r) => r.w > r.h;
    const allowedSingle = sanitizeSingleRatios(singleRatios);
    const allowedDouble = sanitizeDoubleRatios(doubleRatios);
    const nonLandscapeDouble = allowedDouble.filter((r) => !isLandscape(r));
    const safeNonLandscape =
      nonLandscapeDouble.length > 0 ? nonLandscapeDouble : DOUBLE_RATIOS.filter((r) => !isLandscape(r));

    const validDoublePairs = [];
    if (doubleRatioMode === "mix") {
      allowedDouble.forEach((r1) => {
        allowedDouble.forEach((r2) => {
          if (!(isLandscape(r1) && isLandscape(r2))) {
            validDoublePairs.push([r1, r2]);
          }
        });
      });
      if (validDoublePairs.length === 0) {
        safeNonLandscape.forEach((r1) => {
          safeNonLandscape.forEach((r2) => validDoublePairs.push([r1, r2]));
        });
      }
    } else {
      safeNonLandscape.forEach((r) => validDoublePairs.push([r, r]));
    }

    let arrangement = null;
    const maxAttempts = previousSignature ? 16 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const targetBoards = countMode === "fixed" ? safeFixed : randomInt(safeMin, safeMax, rng);
      const sequence = generateRowSequence(targetBoards, { rowMix, rng });

      const rawRows = sequence.map((type) => {
        if (type === "single") {
          const r = pickOne(allowedSingle, rng);
          return {
            type: "single",
            boards: [{ ratio: r.id, w: r.w, h: r.h, orientation: r.orientation }],
          };
        }
        const [r1, r2] = pickOne(validDoublePairs, rng);
        return {
          type: "double",
          boards: [
            { ratio: r1.id, w: r1.w, h: r1.h, orientation: r1.orientation },
            { ratio: r2.id, w: r2.w, h: r2.h, orientation: r2.orientation },
          ],
        };
      });

      arrangement = buildArrangementFromRows(rawRows);
      if (presetId && presetId !== "none") {
        arrangement = assignContentTags(arrangement, { presetId, enabledTagIds, rng });
      }
      if (!previousSignature || arrangement.signature !== previousSignature) {
        break;
      }
    }

    const check = validateArrangement(arrangement);
    if (!check.valid) {
      throw new Error(`Invalid arrangement generated: ${check.errors.join("; ")}`);
    }

    return arrangement;
  }

  /**
   * Cycles a single board's aspect ratio within its row's valid allowed ratios.
   * When `syncDoubleRow` is true and the board is in a double row, updates both
   * boards in that row together.
   */
  function cycleBoardRatio(arrangement, boardIndex, options = {}) {
    const {
      singleRatios = SINGLE_RATIOS.map((r) => r.id),
      doubleRatios = DOUBLE_RATIOS.map((r) => r.id),
      syncDoubleRow = false,
    } = options;

    const allowedSingle = sanitizeSingleRatios(singleRatios);
    const allowedDouble = sanitizeDoubleRatios(doubleRatios);

    const nextRows = arrangement.rows.map((row) => {
      const hasBoard = row.boards.some((b) => b.index === boardIndex);
      if (!hasBoard) {
        return {
          type: row.type,
          boards: row.boards.map((b) => ({ ...b })),
        };
      }

      const pool = row.type === "single" ? allowedSingle : allowedDouble;
      const targetBoard = row.boards.find((b) => b.index === boardIndex);
      const currentIdx = pool.findIndex((r) => r.id === targetBoard.ratio);
      const nextRatio = pool[(currentIdx + 1) % pool.length];

      return {
        type: row.type,
        boards: row.boards.map((b) => {
          if (b.index === boardIndex || (syncDoubleRow && row.type === "double")) {
            return {
              ratio: nextRatio.id,
              w: nextRatio.w,
              h: nextRatio.h,
              orientation: nextRatio.orientation,
            };
          }
          return { ...b };
        }),
      };
    });

    return buildArrangementFromRows(nextRows);
  }

  /**
   * Explicitly sets a single board's aspect ratio to `ratioId` if allowed for its row type.
   */
  function setBoardRatio(arrangement, boardIndex, ratioId) {
    if (!arrangement || !Array.isArray(arrangement.rows)) return arrangement;

    let changed = false;
    const nextRows = arrangement.rows.map((row) => {
      const hasBoard = row.boards.some((b) => b.index === boardIndex);
      if (!hasBoard) {
        return {
          type: row.type,
          boards: row.boards.map((b) => ({ ...b })),
        };
      }

      const spec = row.type === "single" ? SINGLE_RATIO_MAP[ratioId] : DOUBLE_RATIO_MAP[ratioId];
      if (!spec) {
        return {
          type: row.type,
          boards: row.boards.map((b) => ({ ...b })),
        };
      }

      // Disallow pairing two landscape boards in the same double-column row
      if (row.type === "double" && spec.w > spec.h) {
        const sibling = row.boards.find((b) => b.index !== boardIndex);
        if (sibling && sibling.w > sibling.h) {
          return {
            type: row.type,
            boards: row.boards.map((b) => ({ ...b })),
          };
        }
      }

      return {
        type: row.type,
        boards: row.boards.map((b) => {
          if (b.index === boardIndex) {
            if (b.ratio !== spec.id) changed = true;
            return {
              ...b,
              ratio: spec.id,
              w: spec.w,
              h: spec.h,
              orientation: spec.orientation,
            };
          }
          return { ...b };
        }),
      };
    });

    if (!changed) return arrangement;
    return buildArrangementFromRows(nextRows);
  }

  /**
   * Checks whether moving a row from `fromIndex` to `toIndex` (0-based) keeps
   * the arrangement free of consecutive double-column rows.
   */
  function canReorderRow(arrangement, fromIndex, toIndex) {
    if (!arrangement || !Array.isArray(arrangement.rows)) return false;
    const len = arrangement.rows.length;
    if (fromIndex < 0 || fromIndex >= len || toIndex < 0 || toIndex >= len) return false;
    const copy = arrangement.rows.slice();
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    for (let i = 1; i < copy.length; i++) {
      if (copy[i].type === "double" && copy[i - 1].type === "double") {
        return false;
      }
    }
    return true;
  }

  /**
   * Moves a row from `fromIndex` to `toIndex` (0-based). Manual reordering
   * bypasses the consecutive double-column row restriction by default.
   */
  function reorderRow(arrangement, fromIndex, toIndex, options = {}) {
    const { allowConsecutiveDouble = true } = options;
    if (!arrangement || !Array.isArray(arrangement.rows)) {
      return { ok: false, error: "Invalid arrangement." };
    }
    const len = arrangement.rows.length;
    if (fromIndex < 0 || fromIndex >= len || toIndex < 0 || toIndex >= len) {
      return { ok: false, error: "Row index out of range." };
    }
    if (fromIndex === toIndex) {
      return { ok: true, arrangement };
    }
    if (!allowConsecutiveDouble && !canReorderRow(arrangement, fromIndex, toIndex)) {
      return { ok: false, error: "Double-column rows cannot be consecutive." };
    }

    const nextRows = arrangement.rows.map((row) => ({
      type: row.type,
      boards: row.boards.map((b) => ({ ...b })),
    }));
    const [moved] = nextRows.splice(fromIndex, 1);
    nextRows.splice(toIndex, 0, moved);

    return { ok: true, arrangement: buildArrangementFromRows(nextRows) };
  }

  /**
   * Manually appends a new single-column or double-column row using the active
   * aspect ratio and preset settings (bypasses generator stacking/count limits).
   */
  function addRow(arrangement, type, options = {}) {
    if (!arrangement || !Array.isArray(arrangement.rows)) return arrangement;
    if (type !== "single" && type !== "double") return arrangement;

    const {
      doubleRatioMode = "mix",
      singleRatios = SINGLE_RATIOS.map((r) => r.id),
      doubleRatios = DOUBLE_RATIOS.map((r) => r.id),
      presetId = "none",
      enabledTagIds = null,
      rng = Math.random,
    } = options;

    const isLandscape = (r) => r.w > r.h;
    const allowedSingle = sanitizeSingleRatios(singleRatios);
    const allowedDouble = sanitizeDoubleRatios(doubleRatios);
    const nonLandscapeDouble = allowedDouble.filter((r) => !isLandscape(r));
    const safeNonLandscape =
      nonLandscapeDouble.length > 0 ? nonLandscapeDouble : DOUBLE_RATIOS.filter((r) => !isLandscape(r));

    let newBoards;
    if (type === "single") {
      const r = pickOne(allowedSingle, rng);
      newBoards = [{ ratio: r.id, w: r.w, h: r.h, orientation: r.orientation }];
    } else {
      const validPairs = [];
      if (doubleRatioMode === "mix") {
        allowedDouble.forEach((r1) => {
          allowedDouble.forEach((r2) => {
            if (!(isLandscape(r1) && isLandscape(r2))) validPairs.push([r1, r2]);
          });
        });
        if (validPairs.length === 0) {
          safeNonLandscape.forEach((r1) => safeNonLandscape.forEach((r2) => validPairs.push([r1, r2])));
        }
      } else {
        safeNonLandscape.forEach((r) => validPairs.push([r, r]));
      }
      const [r1, r2] = pickOne(validPairs, rng);
      newBoards = [
        { ratio: r1.id, w: r1.w, h: r1.h, orientation: r1.orientation },
        { ratio: r2.id, w: r2.w, h: r2.h, orientation: r2.orientation },
      ];
    }

    // Assign content tag(s) if a preset is active, avoiding duplicating used 1x tags
    const preset = PRESET_MAP[presetId];
    if (preset && preset.id !== "none" && preset.tags.length > 0) {
      const usedLabels = new Set();
      arrangement.rows.forEach((row) => row.boards.forEach((b) => { if (b.tag) usedLabels.add(b.tag); }));

      const activeTags =
        Array.isArray(enabledTagIds) && enabledTagIds.length > 0
          ? preset.tags.filter((t) => enabledTagIds.includes(t.id))
          : preset.tags.slice();
      const pool = activeTags.length > 0 ? activeTags : preset.tags.slice();

      newBoards.forEach((b) => {
        const available = pool.filter((t) => !t.once || !usedLabels.has(t.label));
        const chosen = pickOne(available.length > 0 ? available : pool, rng);
        b.tag = chosen.label;
        usedLabels.add(chosen.label);
      });
    }

    const nextRows = arrangement.rows.map((row) => ({
      type: row.type,
      boards: row.boards.map((b) => ({ ...b })),
    }));
    nextRows.push({ type, boards: newBoards });

    return buildArrangementFromRows(nextRows);
  }

  /**
   * Manually removes the row at `rowIndex` (0-based), keeping at least 1 row.
   */
  function removeRow(arrangement, rowIndex) {
    if (!arrangement || !Array.isArray(arrangement.rows) || arrangement.rows.length <= 1) {
      return arrangement;
    }
    if (rowIndex < 0 || rowIndex >= arrangement.rows.length) return arrangement;

    const nextRows = arrangement.rows
      .filter((_, idx) => idx !== rowIndex)
      .map((row) => ({
        type: row.type,
        boards: row.boards.map((b) => ({ ...b })),
      }));

    return buildArrangementFromRows(nextRows);
  }

  /**
   * Strictly validates every rule in the Shuffleboard specification.
   */
  function validateArrangement(arrangement) {
    const errors = [];
    if (!arrangement || !Array.isArray(arrangement.rows)) {
      return { valid: false, errors: ["Arrangement is missing rows."] };
    }

    let boardCount = 0;
    let prevType = null;

    arrangement.rows.forEach((row, idx) => {
      const rowNum = idx + 1;
      if (row.type !== "single" && row.type !== "double") {
        errors.push(`Row ${rowNum} has invalid type "${row.type}".`);
        return;
      }

      if (row.type === "double" && prevType === "double") {
        errors.push(`Rows ${rowNum - 1} and ${rowNum} are consecutive double-column rows.`);
      }

      if (row.type === "single") {
        if (!Array.isArray(row.boards) || row.boards.length !== 1) {
          errors.push(`Single-column row ${rowNum} must contain exactly 1 board.`);
        } else {
          const b = row.boards[0];
          const spec = SINGLE_RATIO_MAP[b.ratio];
          if (!spec || spec.w <= spec.h) {
            errors.push(`Board ${b.index} in single row ${rowNum} has invalid ratio "${b.ratio}".`);
          }
          if (EXCLUDED_RATIOS.includes(b.ratio)) {
            errors.push(`Board ${b.index} uses excluded ratio "${b.ratio}".`);
          }
          boardCount++;
        }
      } else {
        if (!Array.isArray(row.boards) || row.boards.length !== 2) {
          errors.push(`Double-column row ${rowNum} must contain exactly 2 boards.`);
        } else {
          let landscapeCount = 0;
          row.boards.forEach((b) => {
            const spec = DOUBLE_RATIO_MAP[b.ratio];
            if (!spec) {
              errors.push(`Board ${b.index} in double row ${rowNum} has invalid ratio "${b.ratio}".`);
            } else if (spec.w > spec.h) {
              landscapeCount++;
            }
            if (EXCLUDED_RATIOS.includes(b.ratio)) {
              errors.push(`Board ${b.index} uses excluded ratio "${b.ratio}".`);
            }
            boardCount++;
          });
          if (landscapeCount >= 2) {
            errors.push(`Double-column row ${rowNum} cannot contain two landscape boards.`);
          }
        }
      }

      prevType = row.type;
    });

    if (boardCount < MIN_BOARDS || boardCount > MAX_BOARDS) {
      errors.push(`Total board count ${boardCount} is outside allowed range ${MIN_BOARDS}–${MAX_BOARDS}.`);
    }

    if (arrangement.totalBoards !== boardCount) {
      errors.push(`Reported totalBoards (${arrangement.totalBoards}) does not match actual count (${boardCount}).`);
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Exports the arrangement as a clean, Figma-ready vector SVG wireframe.
   */
  function exportSVG(arrangement, options = {}) {
    const {
      width = 1200,
      padding = 32,
      gap = 20,
      radius = 12,
      showLabels = true,
      dark = false,
      boardFill = null,
    } = options;

    const contentWidth = width - padding * 2;
    const bgColor = dark ? "#141414" : "#ffffff";
    const defaultFill = dark ? "#1f1f1f" : "#f4f4f5";
    const fill = boardFill || defaultFill;
    const strokeColor = dark ? "rgba(255,255,255,0.12)" : "rgba(20,20,20,0.10)";
    const textPrimary = dark ? "#ffffff" : "#141414";
    const textMuted = dark ? "rgba(255,255,255,0.55)" : "rgba(20,20,20,0.55)";

    let y = padding;
    const groups = [];

    arrangement.rows.forEach((row) => {
      if (row.type === "single") {
        const b = row.boards[0];
        const w = contentWidth;
        const h = Math.round(w * (b.h / b.w));
        const cx = padding + w / 2;
        const cy = y + h / 2;

        let inner = `<rect x="${padding}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${strokeColor}" stroke-width="1"/>`;
        if (showLabels) {
          inner += `\n      <text x="${padding + 16}" y="${y + 28}" text-anchor="start" font-family="Manrope, system-ui, sans-serif" font-size="14" font-weight="600" fill="${textMuted}">${b.ratio}</text>`;
          if (b.tag) {
            inner += `\n      <text x="${padding + w - 16}" y="${y + 28}" text-anchor="end" font-family="Manrope, system-ui, sans-serif" font-size="14" font-weight="500" fill="${textMuted}">Board ${b.index}</text>`;
            inner += `\n      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="22" font-weight="600" fill="${textPrimary}">${b.tag}</text>`;
          } else {
            inner += `\n      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="22" font-weight="600" fill="${textPrimary}">Board ${b.index}</text>`;
          }
        }
        groups.push(`  <g id="row-${row.rowIndex}" data-type="single">\n    <g id="board-${b.index}" data-ratio="${b.ratio}">\n      ${inner}\n    </g>\n  </g>`);
        y += h + gap;
      } else {
        const availW = contentWidth - gap;
        const [b1, b2] = row.boards;
        const r1 = b1.w / b1.h;
        const r2 = b2.w / b2.h;
        const sumR = r1 + r2;
        const rowH = Math.round(availW / sumR);
        const w1 = Math.round(availW * (r1 / sumR));
        const w2 = availW - w1;
        const widths = [w1, w2];
        const xs = [padding, padding + w1 + gap];

        const boardSvgs = row.boards.map((b, colIdx) => {
          const x = xs[colIdx];
          const w = widths[colIdx];
          const cx = x + w / 2;
          const cy = y + rowH / 2;

          let inner = `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" rx="${radius}" fill="${fill}" stroke="${strokeColor}" stroke-width="1"/>`;
          if (showLabels) {
            inner += `\n      <text x="${x + 16}" y="${y + 28}" text-anchor="start" font-family="Manrope, system-ui, sans-serif" font-size="14" font-weight="600" fill="${textMuted}">${b.ratio}</text>`;
            if (b.tag) {
              inner += `\n      <text x="${x + w - 16}" y="${y + 28}" text-anchor="end" font-family="Manrope, system-ui, sans-serif" font-size="14" font-weight="500" fill="${textMuted}">Board ${b.index}</text>`;
              inner += `\n      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="22" font-weight="600" fill="${textPrimary}">${b.tag}</text>`;
            } else {
              inner += `\n      <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="22" font-weight="600" fill="${textPrimary}">Board ${b.index}</text>`;
            }
          }
          return `    <g id="board-${b.index}" data-ratio="${b.ratio}">\n      ${inner}\n    </g>`;
        });

        groups.push(`  <g id="row-${row.rowIndex}" data-type="double">\n${boardSvgs.join("\n")}\n  </g>`);
        y += rowH + gap;
      }
    });

    const totalHeight = Math.max(padding * 2, y - gap + padding);

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}" fill="none">`,
      `  <rect width="${width}" height="${totalHeight}" fill="${bgColor}"/>`,
      ...groups,
      `</svg>`,
    ].join("\n");
  }

  /**
   * Exports a clean JSON specification of the arrangement.
   */
  function exportJSON(arrangement) {
    return JSON.stringify(
      {
        totalBoards: arrangement.totalBoards,
        totalRows: arrangement.totalRows,
        singleRows: arrangement.singleRows,
        doubleRows: arrangement.doubleRows,
        rows: arrangement.rows.map((row) => ({
          row: row.rowIndex,
          columns: row.type,
          boards: row.boards.map((b) => {
            const obj = {
              board: b.index,
              aspectRatio: b.ratio,
              orientation: b.orientation.toLowerCase(),
            };
            if (b.tag) obj.content = b.tag;
            return obj;
          }),
        })),
      },
      null,
      2
    );
  }

  /**
   * Exports an ASCII / plain-text visual layout diagram + summary.
   */
  function exportTextSummary(arrangement) {
    const lines = [
      `Board Layout — ${arrangement.totalBoards} boards (${arrangement.totalRows} rows: ${arrangement.singleRows} Single, ${arrangement.doubleRows} Double)`,
      "",
    ];

    arrangement.rows.forEach((row) => {
      if (row.type === "single") {
        const b = row.boards[0];
        const label = b.tag ? `Board ${b.index}: ${b.tag} (${b.ratio})` : `Board ${b.index} (${b.ratio})`;
        const innerW = Math.max(26, label.length + 4);
        const padL = Math.max(1, Math.floor((innerW - label.length) / 2));
        const padR = Math.max(1, innerW - label.length - padL);
        lines.push(`┌${"─".repeat(innerW)}┐`);
        lines.push(`│${" ".repeat(padL)}${label}${" ".repeat(padR)}│`);
        lines.push(`└${"─".repeat(innerW)}┘`);
      } else {
        const [b1, b2] = row.boards;
        const l1 = b1.tag ? `B${b1.index}: ${b1.tag} (${b1.ratio})` : `B${b1.index} (${b1.ratio})`;
        const l2 = b2.tag ? `B${b2.index}: ${b2.tag} (${b2.ratio})` : `B${b2.index} (${b2.ratio})`;
        const colW = Math.max(12, l1.length + 2, l2.length + 2);
        const fmt = (s) => {
          const pl = Math.max(0, Math.floor((colW - s.length) / 2));
          const pr = Math.max(0, colW - s.length - pl);
          return " ".repeat(pl) + s + " ".repeat(pr);
        };
        lines.push(`┌${"─".repeat(colW)}─┬─${"─".repeat(colW)}┐`);
        lines.push(`│${fmt(l1)} │ ${fmt(l2)}│`);
        lines.push(`└${"─".repeat(colW)}─┴─${"─".repeat(colW)}┘`);
      }
      lines.push("");
    });

    return lines.join("\n").trimEnd();
  }

  return {
    MIN_BOARDS,
    MAX_BOARDS,
    DEFAULT_MIN_BOARDS,
    DEFAULT_MAX_BOARDS,
    SINGLE_RATIOS,
    DOUBLE_RATIOS,
    EXCLUDED_RATIOS,
    PRESETS,
    nCr,
    getMaxDoubleRows,
    getValidRowCombinations,
    generateRowSequence,
    generateArrangement,
    assignContentTags,
    setBoardTag,
    cycleBoardRatio,
    setBoardRatio,
    canReorderRow,
    reorderRow,
    addRow,
    removeRow,
    validateArrangement,
    computeSignature,
    exportSVG,
    exportJSON,
    exportTextSummary,
  };
});
