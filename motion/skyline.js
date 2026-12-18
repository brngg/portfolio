const width = 144, height = 64, shore = 51;

// A small, hand-drawn grid. Zeroes cut windows, facets and bridge arches out of the ink.
function skyline() {
    const ink = new Float32Array(width * height);
    function block(x, y, w = 1, h = 1, value = 1) {
        for (; h > 0; h--, y++) ink.fill(value, y * width + x, y * width + x + w);
    }
    function tower(x, top, w, rows = 4) {
        block(x, top, w, shore - top);
        for (let y = top + 2; y < shore - 1; y += rows) {
            for (let i = x + 1; i < x + w - 1; i += 2) {
                if ((i * 7 + y * 3) % 11 > 3) block(i, y, 1, 1, 0);
            }
        }
    }

    // Waterfront and Manhattan's stepped rooflines.
    block(1, shore, 94);
    for (const building of [
        [3, 45, 5], [7, 38, 6], [11, 31, 5], [15, 36, 4],
        [28, 33, 6], [33, 24, 6], [38, 37, 8], [59, 29, 7],
        [65, 34, 6], [77, 37, 6], [81, 31, 4], [85, 40, 4], [88, 45, 6]
    ]) tower(...building);
    block(12, 28, 2, 3);
    block(34, 22, 4, 2);
    block(37, 19, 1, 3);
    block(61, 26, 4, 3);
    block(83, 27, 1, 4);

    // One World Trade Center, tapering glass and a split facade.
    block(23, 5, 1, 9);
    block(22, 12, 3, 2);
    block(20, 14, 7);
    block(21, 15, 5);
    for (let y = 16; y < shore; y++) {
        const flare = Math.floor((y - 16) / 11);
        block(20 - flare, y, 7 + 2 * flare);
        block(21 + Math.floor((y - 16) / 5), y, 1, 1, 0);
    }

    // Empire State Building setbacks, crown, mast and vertical window strips.
    block(51, 1, 1, 12);
    block(50, 8, 3, 5);
    block(49, 12, 5, 4);
    block(47, 15, 9, 25);
    block(45, 21, 13, 19);
    block(43, 35, 17, 16);
    for (let x = 46; x <= 56; x += 2) {
        const y = x === 46 || x === 56 ? 23 : 17;
        block(x, y, 1, 36 - y, 0);
    }
    block(47, 26, 9);
    block(50, 13, 3, 1, 0);

    // Chrysler Building's concentric arches.
    block(73, 12, 1, 10);
    for (let tier = 1; tier <= 4; tier++) {
        for (let i = -tier; i <= tier; i++) block(73 + i, 16 + 2 * tier + Math.abs(i), 1, 3);
        block(73, 17 + 2 * tier, 1, 1, 0);
    }
    tower(69, 29, 9, 3);
    block(68, 33, 11, 2);
    // Narrow white roof seams separate the foreground from the tall towers.
    for (const [x, y, w] of [[14, 42, 8], [27, 39, 6], [37, 43, 10], [51, 40, 12], [67, 44, 14]]) {
        block(x - 1, y - 1, w + 2, shore - y + 1, 0);
        tower(x, y, w, 3);
    }
    // Brooklyn Bridge. The cable dips are parabolas on the same integer grid.
    for (const x of [101, 130]) {
        block(x - 3, 31, 7, 20);
        block(x - 4, 32, 9, 2);
        block(x - 4, 50, 9, 2);
        for (const dx of [-2, 1]) {
            block(x + dx, 36, 2, 13, 0);
            block(x + (dx < 0 ? -1 : 1), 35, 1, 1, 0);
        }
    }
    for (let x = 88; x <= 142; x++) {
        const t = (x - 101) / 29;
        const y = Math.round(32 + (t < 0 || t > 1 ? 26 * Math.min(Math.abs(t), Math.abs(t - 1)) : 42 * t * (1 - t)));
        block(x, y);
        if (x % 3 === 0 && Math.abs(x - 101) > 3 && Math.abs(x - 130) > 3) block(x, y, 1, 45 - y);
    }
    block(86, 45, 57, 2);
    // Broken reflections and two birds above the East River.
    for (const [x, y] of [[90, 18], [99, 14]]) {
        block(x, y, 2);
        block(x + 2, y + 1);
        block(x + 3, y, 2);
    }
    for (const [x, len] of [[6, 9], [18, 14], [39, 20], [66, 12], [85, 5], [97, 9], [126, 9]]) {
        block(x, 54, len);
        block(x + 2, 56, Math.ceil(len / 2), 1, .7);
        if (len > 10) block(x + 4, 59, Math.floor(len / 3), 1, .45);
    }
    const cells = [];
    ink.forEach((alpha, index) => {
        if (!alpha) return;
        const x = index % width, y = Math.floor(index / width);
        const rise = .57 * x / width + .45 * Math.max(0, shore - y) / shore + .09 * Math.random();
        cells.push({x, y, alpha, rise, scatter: Math.random()});
    });
    return cells;
}

export function initSkyline() {
    const button = document.querySelector(".location");
    const brush = document.getElementById("pixel-matrix");
    if (!button || !brush || document.querySelector(".nyc-skyline")) return;

    const canvas = document.createElement("canvas");
    canvas.className = "nyc-skyline";
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `
        position: absolute; inset: 0; margin: auto;
        width: 84%; height: auto; max-height: calc(100% - 2 * var(--inset) - 3rem);
        object-fit: contain; image-rendering: pixelated; pointer-events: none;
    `;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    brush.after(canvas);
    const cells = skyline();
    ctx.fillStyle = getComputedStyle(brush).getPropertyValue("--brand").trim() || "#0000ff";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pressed = () => button.getAttribute("aria-pressed") === "true";
    let visible = false, hovered = false, focused = false, queued = false;
    let frame, timer, start, release, progress = 0;
    const clamp = x => Math.min(1, Math.max(0, x));

    function clear() {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        ctx.clearRect(0, 0, width, height);
        start = release = null;
    }

    function render(now) {
        const fade = release == null ? 0 : (now - release) / 600;
        if (fade >= 1) return clear();
        if (!fade) progress = reduced.matches ? 1 : clamp((now - start) / 900);
        ctx.clearRect(0, 0, width, height);
        for (const {x, y, alpha, rise, scatter} of cells) {
            ctx.globalAlpha = alpha * clamp((progress - rise) / .12) * clamp((1 - fade - .7 * scatter) / .3);
            ctx.fillRect(x, y, 1, 1);
        }
        if (progress < 1 || release != null) frame = requestAnimationFrame(render);
        else if (!reduced.matches) timer = setTimeout(dissolve, 1800);
    }

    function dissolve() {
        if (start == null || release != null) return;
        if (reduced.matches) return clear();
        release = performance.now();
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
    }

    function show() {
        if (!visible || document.hidden || brush.closest(".is-drawing")) return;
        queued = false;
        if (start != null && release == null) return;
        clear();
        start = performance.now();
        render(start);
    }

    function leave() {
        if (!hovered && !focused && !pressed()) dissolve();
    }

    button.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") { hovered = true; show(); }
    });
    button.addEventListener("pointerleave", () => { hovered = false; leave(); });
    button.addEventListener("focus", () => { focused = button.matches(":focus-visible"); if (focused) show(); });
    button.addEventListener("blur", () => { focused = false; leave(); });
    // The footer already owns the toggle. A tap offscreen queues just one reveal.
    button.addEventListener("click", () => {
        queued = pressed();
        if (queued) show();
        else dissolve();
    });
    brush.addEventListener("pointerenter", clear);
    brush.addEventListener("pointerdown", clear);
    reduced.addEventListener("change", clear);
    document.addEventListener("visibilitychange", clear);
    if ("IntersectionObserver" in window) {
        // Keep an offscreen tap queued until most of the skyline clears the fixed bars.
        const threshold = .6;
        new IntersectionObserver(([entry]) => {
            visible = entry.intersectionRatio >= threshold;
            if (!visible) clear();
            else if (queued || hovered || focused) show();
        }, { root: document, rootMargin: "-56px 0px -72px", threshold }).observe(canvas);
    } else {
        visible = true;
    }
}
