export function initNameMotion() {
    const name = document.getElementById("name");
    if (!name?.animate) return () => {};

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    // Keep the original heading, text nodes and explicit line break.
    const lines = [...name.childNodes].filter(node =>
        node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    ).map(text => {
        const line = document.createElement("span");
        line.style.display = "inline-block";
        text.replaceWith(line);
        line.append(text);
        return line;
    });

    let animations = [];
    let observer;
    function cancel() {
        observer?.disconnect();
        animations.forEach(animation => animation.cancel());
        animations = [];
    }

    function replay() {
        cancel();
        if (reduced.matches) return;

        // Move the clip edge opposite the type. The extra .2em clears the g in Cheng.
        animations = lines.map((line, index) => line.animate([
            { transform: "translateY(calc(100% + .2em))", clipPath: "inset(-.2em -.2em 100%)" },
            { transform: "translateY(0)", clipPath: "inset(-.2em)" },
        ], {
            duration: 510,
            delay: index * 80,
            easing: "cubic-bezier(.22,.8,.22,1)",
            fill: "backwards",
        }));

        // A smooth jump back from the archive can outlast the animation.
        if (name.getBoundingClientRect().bottom <= 0 && "IntersectionObserver" in window) {
            animations.forEach(animation => animation.pause());
            observer = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                observer.disconnect();
                animations.forEach(animation => animation.play());
            }, { rootMargin: "-56px 0px 0px" });
            observer.observe(name);
        }
    }

    reduced.addEventListener("change", cancel);
    document.querySelectorAll('a[href="#profile"]').forEach(link => {
        link.addEventListener("click", event => {
            if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) replay();
        });
    });
    if (!location.hash || location.hash === "#profile") replay();
    return replay;
}
