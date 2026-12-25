(() => {
    "use strict";

    const { strands, games } = window.TURING_PLAY;
    const $  = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];

    const search   = $("#search");
    const strand   = $("#strand");
    const duration = $("#duration");
    const ksButtons = $$("[data-ks]");
    const host     = $("#sections");

    const state = { q: "", ks: "all", strand: "all", duration: "all" };

    /* ---------- Build the page from the catalogue ---------- */
    function el(tag, props = {}, ...children) {
        const node = Object.assign(document.createElement(tag), props);
        node.append(...children.filter(Boolean));
        return node;
    }

    function icon(name) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", "icon");
        svg.setAttribute("aria-hidden", "true");
        const use = document.createElementNS(ns, "use");
        use.setAttribute("href", `#i-${name}`);
        svg.append(use);
        return svg;
    }

    const bucket = m => m == null ? "unset" : m <= 30 ? "short" : m <= 45 ? "medium" : "long";
    const plural = n => `${n} ${n === 1 ? "activity" : "activities"}`;

    function card(game, group) {
        const facts = el("ul", { className: "facts" },
            game.keyStages.length
                ? el("li", { textContent: game.keyStages.length > 1
                    ? `${game.keyStages[0]}–${game.keyStages.at(-1).slice(2)}`
                    : game.keyStages[0] })
                : el("li", { className: "unset", textContent: "Key stage not set" }),
            game.minutes
                ? el("li", {}, icon("clock"), `${game.minutes} min`)
                : el("li", { className: "unset", textContent: "Length not set" }),
            game.status === "draft" && el("li", { textContent: "Draft" }));

        const notesId = `notes-${game.id}`;
        const notes = game.teacherNotes && el("p", { className: "notes", id: notesId, hidden: true, textContent: game.teacherNotes });
        const toggle = notes && el("button", { type: "button", className: "notes-toggle" }, "Teacher notes", icon("chevron"));
        if (toggle) {
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-controls", notesId);
            toggle.addEventListener("click", () => {
                notes.hidden = !notes.hidden;
                toggle.setAttribute("aria-expanded", String(!notes.hidden));
            });
        }

        const launch = el("a", { className: "btn launch", textContent: "Play" });
        launch.setAttribute("href", game.href);
        launch.setAttribute("aria-label", `Play ${game.title}`);

        const art = el("img", { alt: "", width: 400, height: 300, loading: "lazy", src: game.art });
        const artBox = el("div", { className: "art" }, art);
        artBox.style.setProperty("--tint", game.tint);

        const node = el("article", { className: "card" },
            artBox,
            el("div", { className: "card-body" },
                el("h3", { textContent: game.title }),
                el("p", { className: "card-desc", textContent: game.description }),
                facts,
                el("p", { className: "strand-name", textContent: group.title })),
            el("div", { className: "card-actions" }, launch, toggle),
            notes || el("div"));

        game.node = node;
        game.launch = launch;
        game.haystack = [game.title, game.title.replace(/\./g, ""), game.description, game.tags, group.title].join(" ").toLowerCase();
        return node;
    }

    const sections = strands.map(group => {
        const members = games.filter(g => g.strand === group.id);
        const count = el("span", { className: "strand-count" });
        const heading = el("h2", { id: `strand-${group.id}`, textContent: group.title });
        const node = el("section", { className: "strand" },
            el("div", { className: "strand-head" }, heading, count, el("p", { textContent: group.description })),
            el("div", { className: "grid" }, ...members.map(g => card(g, group))));
        node.setAttribute("aria-labelledby", heading.id);
        host.append(node);
        strand.append(new Option(group.title, group.id));
        return { node, count, members };
    });

    $("#draft-banner").hidden = !games.some(g => g.status === "draft");

    /* ---------- Search and filters ---------- */
    const matches = g =>
        (!state.q || g.haystack.includes(state.q)) &&
        (state.ks === "all" || g.keyStages.includes(state.ks)) &&
        (state.strand === "all" || g.strand === state.strand) &&
        (state.duration === "all" || bucket(g.minutes) === state.duration);

    function apply() {
        let total = 0;
        sections.forEach(({ node, count, members }) => {
            let shown = 0;
            members.forEach(g => {
                const ok = matches(g);
                g.node.hidden = !ok;
                if (ok) shown++;
            });
            node.hidden = shown === 0;
            count.textContent = plural(shown);
            total += shown;
        });
        $("#readout").textContent = total === games.length
            ? plural(total)
            : `Showing ${total} of ${plural(games.length)}`;
        $("#empty").hidden = total !== 0;
        $("#surprise").disabled = total === 0;
    }

    function setKeyStage(value) {
        state.ks = value;
        ksButtons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ks === value)));
    }

    function reset() {
        search.value = state.q = "";
        strand.value = state.strand = "all";
        duration.value = state.duration = "all";
        setKeyStage("all");
        apply();
    }

    search.addEventListener("input", () => { state.q = search.value.trim().toLowerCase(); apply(); });
    strand.addEventListener("change", () => { state.strand = strand.value; apply(); });
    duration.addEventListener("change", () => { state.duration = duration.value; apply(); });
    ksButtons.forEach(b => b.addEventListener("click", () => { setKeyStage(b.dataset.ks); apply(); }));
    $("#reset").addEventListener("click", () => { reset(); search.focus(); });

    /* ---------- Surprise me: picks from what is currently shown ---------- */
    $("#surprise").addEventListener("click", () => {
        const pool = games.filter(matches);
        if (pool.length) location.href = pool[Math.floor(Math.random() * pool.length)].launch.getAttribute("href");
    });

    /* ---------- Menu drawer (tablet and mobile) ---------- */
    const sidebar = $("#sidebar");
    const opener = $("#menu-open");
    const backdrop = $("#backdrop");
    const narrow = matchMedia("(max-width: 1023px)");

    function setMenu(open, restoreFocus = true) {
        const wasOpen = sidebar.classList.contains("is-open");
        sidebar.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-is-open", open);
        backdrop.hidden = !open;
        opener.setAttribute("aria-expanded", String(open));
        $("#main").inert = $(".topbar").inert = open;
        if (open) $("#menu-close").focus();
        else if (wasOpen && restoreFocus) opener.focus();
    }

    opener.addEventListener("click", () => setMenu(true));
    $("#menu-close").addEventListener("click", () => setMenu(false));
    backdrop.addEventListener("click", () => setMenu(false));
    narrow.addEventListener("change", () => setMenu(false, false));

    /* ---------- Keyboard ---------- */
    document.addEventListener("keydown", e => {
        const active = document.activeElement;
        const menuOpen = sidebar.classList.contains("is-open");

        if (e.key === "Escape" && menuOpen) { setMenu(false); return; }
        if (menuOpen) return;

        const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
        if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            search.focus();
            return;
        }
        if (e.key === "Escape" && active === search) {
            search.value = state.q = "";
            apply();
            search.blur();
            return;
        }
        /* Up and down arrows step through the visible activities */
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            const links = games.filter(g => !g.node.hidden).map(g => g.launch);
            const i = links.indexOf(active);
            if (!links.length || (i === -1 && active !== search)) return;
            e.preventDefault();
            if (e.key === "ArrowDown") (links[i + 1] || links.at(-1)).focus();
            else (i <= 0 ? search : links[i - 1]).focus();
        }
    });

    apply();
})();
