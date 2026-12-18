const media = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";
const full = "inset(0%)";
const edges = [
    "inset(0% 100% 0% 0%)", "inset(0% 0% 0% 100%)",
    "inset(0% 0% 100% 0%)", "inset(100% 0% 0% 0%)"
];

function edgeClip(row, { clientX: x, clientY: y }) {
    const { left, right, top, bottom } = row.getBoundingClientRect();
    const distances = [x - left, right - x, y - top, bottom - y];
    return edges[distances.indexOf(Math.min(...distances))];
}

// Clip the white lettering and blue fill together. The original controls stay live.
function makeLayer(row) {
    const layer = document.createElement("div");
    layer.className = "row-sweep";
    layer.setAttribute("aria-hidden", "true");
    layer.inert = true;
    for (const source of row.children) {
        const label = document.createElement("span");
        label.className = source.className;
        label.append(...source.cloneNode(true).childNodes);
        layer.append(label);
    }
    row.append(layer);
    return layer;
}

export function initDirectionalHover() {
    if (!Element.prototype.animate || !CSS.supports("selector(:has(*))")) return;
    const enabled = matchMedia(media);
    const style = document.createElement("style");
    style.textContent = `
        .row-sweep { display: none; }
        @media ${media} {
            .project-row { transition: none; }
            .project-panel:not(.is-open) > .project-row:has(> .row-sweep):not(:has(:focus-visible)) {
                background: transparent;
                color: inherit;
                --muted: inherit;
                --demo-color: var(--brand);
            }
            .project-panel:not(.is-open) > .project-row:not(:has(:focus-visible)) > .row-sweep {
                display: grid;
                position: absolute;
                inset: 0;
                grid-template-columns: inherit;
                column-gap: inherit;
                align-items: inherit;
                padding: inherit;
                pointer-events: none;
                user-select: none;
                background: var(--brand);
                color: white;
                --muted: white;
                --demo-color: white;
            }
            .row-sweep .project-demo { text-decoration: underline; text-underline-offset: .23em; }
        }
    `;
    document.head.append(style);

    for (const row of document.querySelectorAll(".project-row")) {
        let layer, motion;
        function sweep(event) {
            if (!enabled.matches || event.pointerType === "touch" ||
                row.closest(".is-open") || row.matches(":has(:focus-visible)")) return;
            const entering = event.type === "pointerenter";
            const edge = edgeClip(row, event);
            // Resume from the live clip if the pointer reverses before a sweep finishes.
            const from = layer ? getComputedStyle(layer).clipPath : entering ? edge : full;
            motion?.cancel();
            layer ??= makeLayer(row);
            motion = layer.animate({ clipPath: [from, entering ? full : edge] }, {
                duration: entering ? 210 : 160, easing: "cubic-bezier(.22,.7,.22,1)", fill: "both"
            });
            motion.onfinish = ({ target }) => {
                if (target !== motion) return;
                layer.remove();
                layer = motion = null;
            };
        }
        row.addEventListener("pointerenter", sweep);
        row.addEventListener("pointerleave", sweep);
    }
}
