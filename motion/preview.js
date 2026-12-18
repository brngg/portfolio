export function initVideoPreview() {
    const link = document.querySelector('.preview[href$=".mp4"]');
    const image = link?.querySelector("img");
    const panel = link?.closest(".project-panel");
    const dialog = document.getElementById("preview-dialog");
    if (!image || !panel) return;

    const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const changes = new MutationObserver(update);
    const visibility = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) stop();
    }) : null;
    const fade = 160;
    let hovering = false;
    let video, intent, removal;

    function release() {
        clearTimeout(removal);
        if (!video) return;
        const old = video;
        video = null;
        old.remove();
        old.removeAttribute("src");
        old.load();
    }

    function stop(smooth = false) {
        hovering = false;
        clearTimeout(intent);
        changes.disconnect();
        visibility?.disconnect();
        if (!video) return;
        video.pause();
        if (!smooth || video.style.opacity !== "1") return release();
        video.style.opacity = "0";
        removal = setTimeout(release, fade);
    }

    function available() {
        return enabled.matches && !document.hidden && !dialog?.open && panel.classList.contains("is-open");
    }

    function update() {
        if (!hovering) return;
        if (!available()) return stop();
        // The pixel reveal owns the thumbnail's inline opacity until it finishes.
        if (intent || video || image.style.opacity) return;

        const clip = document.createElement("video");
        video = clip;
        clip.muted = true;
        clip.playsInline = true;
        clip.disablePictureInPicture = true;
        clip.setAttribute("aria-hidden", "true");
        clip.style.cssText = `
            position: absolute; inset: 0; width: 100%; height: 100%;
            object-fit: cover; border: 1px solid var(--line); pointer-events: none;
            opacity: 0; transition: opacity ${fade}ms ease;
        `;

        // Keep the thumbnail visible until the first frame and on autoplay denial.
        const fail = () => { if (video === clip) stop(); };
        clip.addEventListener("playing", () => {
            if (hovering && video === clip) clip.style.opacity = "1";
        });
        clip.addEventListener("error", fail);
        clip.addEventListener("ended", () => { if (video === clip) stop(true); });
        image.after(clip);
        clip.src = link.href;
        clip.play().catch(fail);
    }

    link.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse" || !available()) return;
        stop();
        hovering = true;
        changes.observe(panel, { attributeFilter: ["class"] });
        changes.observe(image, { attributeFilter: ["style"] });
        if (dialog) changes.observe(dialog, { attributeFilter: ["open"] });
        visibility?.observe(link);
        // Passing across the image on the way to another row shouldn't load a video.
        intent = setTimeout(() => { intent = null; update(); }, 120);
    });
    link.addEventListener("pointerleave", () => stop(true));
    link.addEventListener("pointercancel", () => stop());
    link.addEventListener("click", () => stop(), true);
    enabled.addEventListener("change", () => stop());
    document.addEventListener("visibilitychange", () => stop());
    window.addEventListener("blur", () => stop());
}
