export function initScrollProgress() {
    const bar = document.querySelector(".avatar-bar");
    if (!bar || bar.querySelector(".scroll-progress")) return;

    const line = document.createElement("span");
    line.className = "scroll-progress";
    line.setAttribute("aria-hidden", "true");
    const style = document.createElement("style");
    style.textContent = `
        .avatar-bar > .scroll-progress { display: none; }
        @media (prefers-reduced-motion: no-preference) {
            .avatar-bar.is-pinned > .scroll-progress {
                display: block;
                position: absolute;
                inset: auto 0 -1px;
                height: 2px;
                background: var(--brand);
                transform-origin: left;
                pointer-events: none;
            }
        }
    `;
    document.head.append(style);
    bar.append(line);

    let range = 0;
    function update() {
        const progress = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
        line.style.transform = `scaleX(${progress})`;
    }

    // Recalculate the range when a project or note changes height, not on every scroll.
    function measure() {
        const root = document.documentElement;
        range = root.scrollHeight - root.clientHeight;
        update();
    }
    new ResizeObserver(measure).observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("pageshow", measure);
    window.addEventListener("scroll", update, { passive: true });
    measure();
}
