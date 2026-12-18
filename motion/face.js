export function initFaceGaze() {
    const avatar = document.querySelector(".ascii-avatar");
    if (!avatar || avatar.querySelector(".face-gaze")) return;

    // Keep the original pseudo-element in the layout and let every reaction take priority.
    const resting = '.ascii-avatar.following[data-face="[o_O]"]';
    const style = document.createElement("style");
    style.textContent = `
        .ascii-avatar.following { position: relative; }
        .ascii-avatar > .face-gaze {
            position: absolute;
            right: 0;
            visibility: hidden;
            pointer-events: none;
            white-space: nowrap;
        }
        ${resting}::after { visibility: hidden; }
        ${resting} > .face-gaze { visibility: visible; }
        .face-gaze > span {
            display: inline-block;
            transform: translate(var(--eye-x, 0px), var(--eye-y, 0px));
            transition: transform 125ms ease-out;
        }
    `;
    document.head.append(style);

    const face = document.createElement("span");
    face.className = "face-gaze";
    face.setAttribute("aria-hidden", "true");
    face.innerHTML = "[<span>o</span>_<span>O</span>]";
    avatar.append(face);

    const enabled = matchMedia("(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let pointer;

    function look() {
        frame = 0;
        const box = face.getBoundingClientRect();
        const dx = pointer.clientX - box.left - box.width / 2;
        const dy = pointer.clientY - box.top - box.height / 2;
        // Limit travel to two pixels and soften changes as the cursor crosses the face.
        const scale = 2 / Math.hypot(dx, dy, 56);
        face.style.setProperty("--eye-x", Math.round(dx * scale) + "px");
        face.style.setProperty("--eye-y", Math.round(dy * scale) + "px");
    }

    function schedule() {
        if (pointer && !frame) frame = requestAnimationFrame(look);
    }

    function reset() {
        if (!pointer) return;
        cancelAnimationFrame(frame);
        frame = 0;
        pointer = null;
        avatar.classList.remove("following");
        face.removeAttribute("style");
    }

    function track(event) {
        if (!enabled.matches || event.pointerType !== "mouse") return reset();
        if (!pointer) avatar.classList.add("following");
        pointer = event;
        schedule();
    }

    document.addEventListener("pointermove", track, { passive: true });
    document.addEventListener("pointerdown", track, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    enabled.addEventListener("change", reset);
}
