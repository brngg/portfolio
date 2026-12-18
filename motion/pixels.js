const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function smooth(value) {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
}

// Paint one tiny, pixelated canvas above the real image. Each square goes from
// paper to blue or a sampled color, then fades out as the sharp photo fades in.
function playBuild(image) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.className = "pixel-build";
    canvas.setAttribute("aria-hidden", "true");
    let frame, observer;
    let stopped = false;

    function stop() {
        stopped = true;
        observer?.disconnect();
        image.removeEventListener("load", prepare);
        image.removeEventListener("error", stop);
        cancelAnimationFrame(frame);
        image.style.removeProperty("opacity");
        canvas.remove();
    }

    function prepare() {
        if (stopped || !image.naturalWidth) return stop();
        const width = canvas.width = 48;
        const height = canvas.height = Math.round(width * image.naturalHeight / image.naturalWidth);
        ctx.drawImage(image, 0, 0, width, height);
        let colors;
        try {
            colors = ctx.getImageData(0, 0, width, height).data;
        } catch {
            // A remote preview without canvas access should still show normally.
            return stop();
        }
        const output = ctx.createImageData(width, height);
        const pixels = output.data;
        const cells = Array.from({length: width * height}, (_, i) => ({
            delay: .41 * (i % width) / width + .07 * Math.floor(i / width) / height + .14 * Math.random(),
            blue: Math.random() < .42 ? 1 : .14
        }));
        image.after(canvas);

        function begin(delay) {
            observer?.disconnect();
            if (stopped) return;
            const start = performance.now() + delay;
            function draw(now) {
                const progress = Math.max(0, (now - start) / 760);
                if (progress >= 1) return stop();
                image.style.opacity = 1 - Math.pow(1 - progress, 2);
                for (let i = 0; i < cells.length; i++) {
                    const t = progress - cells[i].delay;
                    const fill = smooth(t / .095);
                    const tint = cells[i].blue * (1 - smooth((t - .07) / .13));
                    const opacity = 1 - smooth((t - .13) / .25);
                    const j = i * 4;
                    const paper = 255 * (1 - fill);
                    const color = fill * (1 - tint);
                    pixels[j] = paper + color * colors[j];
                    pixels[j + 1] = paper + color * colors[j + 1];
                    pixels[j + 2] = paper + color * colors[j + 2] + 255 * fill * tint;
                    pixels[j + 3] = 255 * (.88 + .12 * fill) * opacity;
                }
                ctx.putImageData(output, 0, 0);
                frame = requestAnimationFrame(draw);
            }
            draw(start);
        }

        // The preview stacks below the text on phones. Wait for it to clear the footer.
        if (matchMedia("(max-width: 767px)").matches && "IntersectionObserver" in window) {
            ctx.clearRect(0, 0, width, height);
            observer = new IntersectionObserver(([entry]) => {
                if (entry.intersectionRatio >= .15) begin(0);
            }, {root: document, rootMargin: "0px 0px -60px", threshold: .15});
            observer.observe(image);
        } else {
            begin(55);
        }
    }

    image.style.opacity = 0;
    if (image.complete) prepare();
    else {
        image.addEventListener("load", prepare, {once: true});
        image.addEventListener("error", stop, {once: true});
    }
    return stop;
}

export function initImageMotion() {
    let cancel;
    const activeImage = () => document.querySelector(".project-panel.is-open .preview img");
    function refresh() {
        cancel?.();
        const image = activeImage();
        cancel = image && !reduced.matches ? playBuild(image) : null;
    }

    // Watch the same buttons used for mouse, keyboard and linked engineering notes.
    const panels = new MutationObserver(refresh);
    document.querySelectorAll("[data-project-toggle]").forEach(button => {
        panels.observe(button, {attributes: true, attributeFilter: ["aria-expanded"]});
    });
    reduced.addEventListener("change", refresh);
    refresh();
}
