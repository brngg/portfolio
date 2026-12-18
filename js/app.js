(function () {
    const cursor = document.getElementById("cursor");
    const pixelCanvas = document.getElementById("pixel-matrix");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function initCursor() {
        if (!cursor) return;
        const enabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
        const hide = () => cursor.classList.remove("is-visible");
        function follow(event) {
            if (!enabled.matches || event.pointerType !== "mouse") return hide();
            cursor.style.translate = event.clientX + "px " + event.clientY + "px";
            cursor.classList.add("is-visible");
        }

        document.addEventListener("pointermove", follow, { passive: true });
        document.addEventListener("pointerdown", follow, { passive: true });
        document.documentElement.addEventListener("pointerleave", hide);
        document.addEventListener("pointercancel", hide);
        window.addEventListener("blur", hide);
        enabled.addEventListener("change", hide);
    }

    function initAvatar() {
        const avatar = document.querySelector(".ascii-avatar");
        const bar = document.querySelector(".avatar-bar");
        if (!avatar) {
            return () => {};
        }

        let reaction = "";
        let idle = false;
        let hoveringGitHub = false;
        let idleTimer, reactionTimer;
        const github = 'a[href^="https://github.com/"]';

        function update() {
            let face = "[o_O]";
            if (!prefersReducedMotion.matches) {
                if (document.querySelector(".drawing.is-drawing")) face = "[^_^]";
                else if (reaction) face = reaction;
                else if (hoveringGitHub || document.activeElement?.matches(github)) face = "[•_•]";
                else if (idle) face = "[-_-]";
            }
            avatar.dataset.face = face;
        }

        function wake() {
            if (idle) {
                idle = false;
                update();
            }
            window.clearTimeout(idleTimer);
            if (!prefersReducedMotion.matches) {
                idleTimer = window.setTimeout(() => {
                    idle = true;
                    update();
                }, 20000);
            }
        }

        function react(face) {
            reaction = face;
            update();
            window.clearTimeout(reactionTimer);
            reactionTimer = window.setTimeout(() => {
                reaction = "";
                update();
            }, 1500);
        }

        document.querySelectorAll(github).forEach(link => {
            link.addEventListener("pointerenter", () => { hoveringGitHub = true; update(); });
            link.addEventListener("pointerleave", () => { hoveringGitHub = false; update(); });
            link.addEventListener("focus", update);
            link.addEventListener("blur", update);
        });
        document.addEventListener("emailcopied", () => react("[^o^]"));
        document.addEventListener("toggle", event => {
            if (event.target.matches(".project-note") && event.target.open) react("[^_^]");
        }, true);
        document.addEventListener("click", event => {
            if (event.target.closest('[data-project-toggle][aria-expanded="true"]')) react("[>_<]");
        });
        const offset = document.querySelector(".avatar-offset");
        if (bar && offset && "IntersectionObserver" in window) {
            new IntersectionObserver(([entry]) => {
                bar.classList.toggle("is-pinned", !entry.isIntersecting);
            }).observe(offset);
        }
        for (const event of ["pointermove", "pointerdown", "keydown", "scroll"]) {
            document.addEventListener(event, wake, { passive: true });
        }
        prefersReducedMotion.addEventListener("change", () => { wake(); update(); });
        wake();
        update();
        return update;
    }

    function initPixelMatrix(updateAvatar) {
        if (!pixelCanvas) {
            return;
        }

        const context = pixelCanvas.getContext("2d");

        if (!context) {
            return;
        }

        const resolution = 64;
        const drawing = pixelCanvas.closest(".drawing");
        const coordinates = drawing.querySelector("[data-coordinates]");
        const pixels = drawing.querySelector("[data-pixels]");
        const painted = new Set();
        let columns = 0;
        let rows = 0;
        let grid = [];
        let mouseX = -1;
        let mouseY = -1;
        let isDrawing = false;
        let frame = 0;

        function setDrawing(active) {
            if (isDrawing === active) return;
            isDrawing = active;
            drawing.classList.toggle("is-drawing", active);
            updateAvatar();
        }

        function resetReadout() {
            painted.clear();
            if (pixels) pixels.textContent = "0000 PX";
            if (coordinates) coordinates.textContent = "";
        }

        function initCanvas() {
            window.cancelAnimationFrame(frame);
            frame = 0;
            setDrawing(false);
            resetReadout();
            const aspect = pixelCanvas.clientHeight / Math.max(1, pixelCanvas.clientWidth);
            pixelCanvas.width = resolution;
            pixelCanvas.height = Math.max(1, Math.floor(resolution * aspect));

            columns = pixelCanvas.width;
            rows = pixelCanvas.height;
            grid = new Array(columns).fill(0).map(() => new Array(rows).fill(0));
        }

        function updatePointerPosition(event) {
            const rect = pixelCanvas.getBoundingClientRect();
            const scaleX = pixelCanvas.width / rect.width;
            const scaleY = pixelCanvas.height / rect.height;

            const x = Math.floor((event.clientX - rect.left) * scaleX);
            const y = Math.floor((event.clientY - rect.top) * scaleY);
            // A touch pointer can remain captured after a drag crosses the canvas edge.
            if (x < 0 || x >= columns || y < 0 || y >= rows) {
                stopDrawing();
                return;
            }
            if (coordinates && (!isDrawing || x !== mouseX || y !== mouseY)) {
                coordinates.textContent = `X ${String(x).padStart(3, "0")}  Y ${String(y).padStart(3, "0")}`;
            }
            mouseX = x;
            mouseY = y;
            setDrawing(true);
            if (!frame) {
                frame = window.requestAnimationFrame(animate);
            }
        }

        function drawBrush() {
            if (!isDrawing || mouseX < 0 || mouseX >= columns || mouseY < 0 || mouseY >= rows) {
                return;
            }

            const brushWidth = 3;
            const brushHeight = 3;
            const previousCount = painted.size;

            for (let x = -brushWidth; x <= brushWidth; x += 1) {
                for (let y = -brushHeight; y <= brushHeight; y += 1) {
                    const cellX = mouseX + x;
                    const cellY = mouseY + y;
                    const isInsideBrush = x * x + y * y <= brushWidth * brushHeight;

                    if (isInsideBrush && cellX >= 0 && cellX < columns && cellY >= 0 && cellY < rows && Math.random() > 0.1) {
                        grid[cellX][cellY] = 255;
                        painted.add(cellY * columns + cellX);
                    }
                }
            }
            if (pixels && painted.size !== previousCount) {
                pixels.textContent = `${String(painted.size).padStart(4, "0")} PX`;
            }
        }

        function animate() {
            context.clearRect(0, 0, pixelCanvas.width, pixelCanvas.height);

            drawBrush();
            let hasTrail = false;

            for (let x = 0; x < columns; x += 1) {
                for (let y = 0; y < rows; y += 1) {
                    if (grid[x][y] > 0) {
                        const alpha = grid[x][y] / 255;
                        context.fillStyle = "rgba(0, 0, 255, " + alpha + ")";
                        context.fillRect(x, y, 1, 1);

                        hasTrail = true;
                        grid[x][y] = prefersReducedMotion.matches ? 0 : Math.max(0, grid[x][y] - Math.random() * 12);
                    }
                }
            }

            // Stop redrawing once all of the original brush pixels have faded.
            if (!hasTrail && !isDrawing) resetReadout();
            frame = hasTrail && !prefersReducedMotion.matches ? window.requestAnimationFrame(animate) : 0;
        }

        function stopDrawing() {
            setDrawing(false);
            if (prefersReducedMotion.matches) {
                initCanvas();
            }
        }

        pixelCanvas.addEventListener("pointermove", updatePointerPosition);
        pixelCanvas.addEventListener("pointerdown", updatePointerPosition);
        pixelCanvas.addEventListener("pointerleave", stopDrawing);
        pixelCanvas.addEventListener("pointercancel", stopDrawing);
        window.addEventListener("blur", stopDrawing);
        prefersReducedMotion.addEventListener("change", initCanvas);
        new ResizeObserver(initCanvas).observe(pixelCanvas);
        initCanvas();
    }

    function scrambleText(description, bootPrefix, delay = 0) {
        const scrambleCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789[]{}<>/_-+=*#";
        if (!description || prefersReducedMotion.matches) {
            return;
        }

        // Keep the real text in the layout and accessibility tree during the effect.
        const finalText = description.textContent.trim();
        const overlay = document.createElement("span");
        overlay.className = "project-scramble";
        overlay.setAttribute("aria-hidden", "true");
        const startedAt = performance.now() + delay;
        const duration = 520;
        const bootPhase = 0.32;
        let frame;

        function finish() {
            window.cancelAnimationFrame(frame);
            overlay.remove();
            description.classList.remove("is-scrambling");
        }

        function getNoiseCharacter(character) {
            if (character === " " || /[.,:;-]/.test(character)) {
                return character;
            }

            return scrambleCharacters[Math.floor(Math.random() * scrambleCharacters.length)];
        }

        function drawFrame(timestamp) {
            if (timestamp >= startedAt + duration || prefersReducedMotion.matches) {
                finish();
                return;
            }

            frame = window.requestAnimationFrame(drawFrame);
            if (timestamp < startedAt) {
                return;
            }

            if (!overlay.isConnected) {
                description.append(overlay);
                description.classList.add("is-scrambling");
            }

            const progress = (timestamp - startedAt) / duration;
            const resolveProgress = Math.max((progress - bootPhase) / (1 - bootPhase), 0);
            const easedProgress = 1 - Math.pow(1 - resolveProgress, 3);

            overlay.textContent = Array.from(finalText, (character, index) => {
                if (progress < bootPhase) {
                    return bootPrefix[index] || getNoiseCharacter(character);
                }

                if (character === " ") {
                    return character;
                }

                const revealThreshold = ((index * 37) % finalText.length) / finalText.length;

                if (easedProgress >= revealThreshold) {
                    return character;
                }

                return getNoiseCharacter(character);
            }).join("");
        }

        if (delay) frame = window.requestAnimationFrame(drawFrame);
        else drawFrame(startedAt);
        return finish;
    }

    function initProjectPanels() {
        let active = null;
        let stopScramble = null;
        const noteProjects = new Map();

        function setExpanded({ toggle, panel, detail, note }, expanded) {
            toggle.setAttribute("aria-expanded", String(expanded));
            detail.setAttribute("aria-hidden", String(!expanded));
            detail.inert = !expanded;
            panel.classList.toggle("is-open", expanded);
            if (!expanded && note) note.open = false;
        }

        // A preceding panel can collapse above the one the visitor just chose.
        function keepProjectInView(item) {
            if (active !== item || document.querySelector("dialog[open]")) return;
            const bounds = item.panel.getBoundingClientRect();
            const footerTop = document.querySelector(".site-footer").getBoundingClientRect().top;
            const barBottom = document.querySelector(".avatar-bar").getBoundingClientRect().bottom;
            if (item.note?.open) {
                // Avoid a second smooth scroll fighting the browser's fragment navigation.
                const target = bounds.height > footerTop - barBottom ? item.note : item.panel;
                target.scrollIntoView({ block: "start", behavior: "instant" });
            } else if (bounds.top < barBottom || bounds.bottom > footerTop) {
                item.panel.scrollIntoView({ block: "start" });
            }
        }

        function selectProject(item) {
            if (active === item) return;
            stopScramble?.();
            if (active) setExpanded(active, false);
            active = item;
            if (!item) return;

            setExpanded(item, true);
            const description = item.detail.querySelector(".project-description-reveal");
            stopScramble = scrambleText(description, "> PROJECT_BRIEF::READ ", 80);
        }

        document.querySelectorAll("[data-project-toggle]").forEach((toggle) => {
            const panel = toggle.closest(".project-panel");
            const detail = document.getElementById(toggle.getAttribute("aria-controls"));
            if (!panel || !detail) {
                return;
            }

            const note = detail.querySelector(".project-note");
            const item = { toggle, panel, detail, note };
            if (note) noteProjects.set("#" + note.id, item);
            setExpanded(item, false);
            // CSS grid handles both the transition and any later text reflow.
            detail.hidden = false;

            detail.addEventListener("transitionend", event => {
                if (event.target === detail && event.propertyName === "grid-template-rows") keepProjectInView(item);
            });

            toggle.addEventListener("click", () => {
                selectProject(active === item ? null : item);
                if (active && prefersReducedMotion.matches) keepProjectInView(item);
            });
        });

        // Keep bookmarks from the former notes section working.
        function openLinkedNote() {
            if (location.hash === "#notes") {
                history.replaceState(history.state, "", "#projects");
                document.getElementById("projects").scrollIntoView();
                return;
            }
            const item = noteProjects.get(location.hash);
            if (!item) return;
            item.note.open = true;
            selectProject(item);
            window.requestAnimationFrame(() => keepProjectInView(item));
        }
        window.addEventListener("hashchange", openLinkedNote);
        window.addEventListener("load", openLinkedNote, { once: true });
    }

    function initPreviews() {
        const dialog = document.getElementById("preview-dialog");
        if (!dialog?.showModal) return;
        const content = document.getElementById("preview-content");
        const title = document.getElementById("preview-title");

        document.querySelectorAll(".preview").forEach(link => {
            link.addEventListener("click", event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                const still = link.querySelector("img");
                const isVideo = link.pathname.endsWith(".mp4");
                const media = document.createElement(isVideo ? "video" : "img");
                title.textContent = link.nextElementSibling.textContent;
                if (isVideo) {
                    media.controls = true;
                    media.playsInline = true;
                    media.muted = true;
                    media.poster = still.src;
                    media.setAttribute("aria-label", still.alt);
                } else {
                    media.alt = still.alt;
                }
                media.src = link.href;
                content.replaceChildren(media);
                dialog.showModal();
                if (isVideo) media.play().catch(() => { /* Native controls remain available. */ });
            });
        });
        dialog.addEventListener("close", () => content.replaceChildren());
        dialog.addEventListener("click", event => {
            if (event.target === dialog) dialog.close();
        });
    }

    function initNotes() {
        document.querySelectorAll(".project-note").forEach(note => {
            const paragraphs = [...note.querySelectorAll(".note-body p")];
            let stops = [];
            let observer;

            function reveal() {
                observer?.disconnect();
                if (!note.open || prefersReducedMotion.matches) return;
                stops = paragraphs.map((paragraph, index) =>
                    scrambleText(paragraph, index === 0 ? "> ENGINEERING_NOTE::READ " : "")
                );
            }

            note.addEventListener("toggle", () => {
                // Keep the visible note shareable without scrolling away from the project.
                const hash = "#" + note.id;
                if (note.open && location.hash !== hash) {
                    history.replaceState(history.state, "", hash);
                } else if (!note.open && location.hash === hash) {
                    history.replaceState(history.state, "", "#projects");
                }
                observer?.disconnect();
                stops.forEach(stop => stop?.());
                stops = [];
                if (!note.open || prefersReducedMotion.matches) return;

                // Start the reveal when the note text reaches the viewport.
                if ("IntersectionObserver" in window) {
                    observer = new IntersectionObserver(([entry]) => {
                        if (entry.isIntersecting) reveal();
                    }, { rootMargin: "-56px 0px -90px", threshold: 0.1 });
                    observer.observe(paragraphs[0]);
                } else {
                    reveal();
                }
            });
        });
    }

    function initFooter() {
        const locationButton = document.querySelector(".location");
        locationButton.addEventListener("click", () => {
            const pressed = locationButton.getAttribute("aria-pressed") === "true";
            locationButton.setAttribute("aria-pressed", String(!pressed));
        });
        const button = document.getElementById("copy-email");
        const message = document.getElementById("copy-message");
        const email = document.querySelector(".contact-email a").pathname;
        let clearMessage;
        button.addEventListener("click", async () => {
            window.clearTimeout(clearMessage);
            try {
                await navigator.clipboard.writeText(email);
                message.textContent = "Email copied";
                document.dispatchEvent(new Event("emailcopied"));
            } catch {
                message.textContent = email;
            }
            clearMessage = window.setTimeout(() => { message.textContent = ""; }, 3000);
        });
    }

    initCursor();
    const updateAvatar = initAvatar();
    initPixelMatrix(updateAvatar);
    initNotes();
    initProjectPanels();
    initPreviews();
    initFooter();
})();
