// V2 — interactions : langue FR/EN, thème, aperçu flottant, lightbox, reveal au scroll
(function () {
    "use strict";

    // --- Langue FR / EN : détection auto au premier chargement ---
    var lang = null;
    try { lang = localStorage.getItem("v2-lang"); } catch (e) {}
    var autoDetected = false;
    if (!lang) {
        autoDetected = true;
        lang = ((navigator.language || "fr").slice(0, 2).toLowerCase() === "fr") ? "fr" : "en";
    }
    if (!window.translations || !translations[lang]) lang = "fr";

    function applyLanguage(l) {
        if (!window.translations || !translations[l]) return;
        lang = l;
        var dict = translations[l];
        document.querySelectorAll("[data-i18n]").forEach(function (el) {
            var v = dict[el.getAttribute("data-i18n")];
            if (v !== undefined) el.textContent = v;
        });
        document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
            var v = dict[el.getAttribute("data-i18n-html")];
            if (v !== undefined) el.innerHTML = v;
        });
        document.documentElement.setAttribute("lang", l);
        try { localStorage.setItem("v2-lang", l); } catch (e) {}
        // Le CV pointe vers le PDF de la langue active
        document.querySelectorAll("#cv-link, .cv-link").forEach(function (a) {
            a.setAttribute("href", "cv/CV-" + l.toUpperCase() + ".pdf");
        });
        document.querySelectorAll("[data-lang-btn]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-lang-btn") === l);
        });
        var lt = document.getElementById("lang-toggle");
        if (lt && dict["lang.toggle"]) lt.textContent = dict["lang.toggle"];
        var bt = document.getElementById("banner-text");
        var bs = document.getElementById("banner-switch");
        if (bt) bt.textContent = dict["banner.text"];
        if (bs) bs.textContent = dict["banner.switch"];
        themeLabel();
    }

    document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
        btn.addEventListener("click", function () { applyLanguage(btn.getAttribute("data-lang-btn")); });
    });
    var langToggle = document.getElementById("lang-toggle");
    if (langToggle) {
        langToggle.addEventListener("click", function () {
            applyLanguage(lang === "fr" ? "en" : "fr");
        });
    }
    applyLanguage(lang);

    // --- Bannière de langue : visible seulement si la langue a été auto-détectée ---
    var banner = document.getElementById("lang-banner");
    if (banner) {
        if (autoDetected) {
            banner.classList.add("show");
            setTimeout(function () { banner.classList.remove("show"); }, 12000);
        }
        document.getElementById("banner-close").addEventListener("click", function () {
            banner.classList.remove("show");
        });
        document.getElementById("banner-switch").addEventListener("click", function () {
            applyLanguage(lang === "fr" ? "en" : "fr");
            banner.classList.remove("show");
        });
    }

    // --- Thème clair / sombre (pill soleil/lune, comme l'ancien site) ---
    var root = document.documentElement;
    var themeBtns = document.querySelectorAll("[data-theme-btn]");
    try {
        var saved = localStorage.getItem("v2-theme");
        if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
    } catch (e) {}
    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        try { localStorage.setItem("v2-theme", theme); } catch (e) {}
        themeBtns.forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-theme-btn") === theme);
        });
    }
    function themeLabel() {
        if (!themeBtns || !window.translations || !translations[lang]) return;
        themeBtns.forEach(function (b) {
            var k = b.getAttribute("data-theme-btn") === "dark" ? "theme.dark" : "theme.light";
            if (translations[lang][k]) b.setAttribute("aria-label", translations[lang][k]);
        });
    }
    themeBtns.forEach(function (btn) {
        btn.addEventListener("click", function () { applyTheme(btn.getAttribute("data-theme-btn")); });
    });
    applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    themeLabel();

    // --- Aperçu flottant au survol des lignes de projets (desktop uniquement) ---
    var pane = document.querySelector(".preview-pane");
    var fine = window.matchMedia("(pointer: fine)").matches;
    if (pane && fine) {
        var items = document.querySelectorAll(".work[data-img]");
        var x = 0, y = 0, tx = 0, ty = 0, raf = null;

        function loop() {
            x += (tx - x) * 0.18;
            y += (ty - y) * 0.18;
            pane.style.left = (x + 24) + "px";
            pane.style.top = (y - 100) + "px";
            if (pane.classList.contains("visible")) raf = requestAnimationFrame(loop);
        }
        function setPane(url) {
            pane.style.backgroundImage = "url('" + url + "')";
            pane.classList.add("visible");
            if (!raf) raf = requestAnimationFrame(loop);
        }
        function hidePane() {
            pane.classList.remove("visible");
            if (raf) { cancelAnimationFrame(raf); raf = null; }
        }
        items.forEach(function (item) {
            item.addEventListener("mouseenter", function () {
                setPane(item.getAttribute("data-img"));
            });
            item.addEventListener("mouseleave", hidePane);
            item.addEventListener("mousemove", function (e) {
                tx = e.clientX; ty = e.clientY;
            });
            // Les vignettes de la galerie (projet déplié) pilotent aussi l'aperçu
            item.querySelectorAll(".work-gallery span").forEach(function (span) {
                var m = /url\(["']?([^"')]+)["']?\)/.exec(span.style.backgroundImage || "");
                if (m) {
                    span.addEventListener("mouseenter", function () { setPane(m[1]); });
                    span.addEventListener("mouseleave", hidePane);
                }
            });
        });
        // Dès qu'on scrolle, l'aperçu ne suit plus le curseur
        window.addEventListener("scroll", hidePane, { passive: true });
        window.addEventListener("wheel", hidePane, { passive: true });
        window.addEventListener("touchmove", hidePane, { passive: true });
    }

    // --- Apparition au scroll ---
    var targets = document.querySelectorAll(".section, .work, .hero-sub, .hero-meta, .about-text, .skills");
    targets.forEach(function (el) { el.classList.add("reveal"); });
    if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });
        targets.forEach(function (el) { io.observe(el); });
    } else {
        targets.forEach(function (el) { el.classList.add("in"); });
    }

    // --- Lightbox : images des galeries en grand ---
    var lb = document.getElementById("lightbox");
    var lbImg = document.getElementById("lb-img");
    var lbCount = document.getElementById("lb-count");
    var gallery = [];   // liste des URLs de la galerie en cours
    var index = 0;

    function urlOf(el) {
        var m = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || "");
        return m ? m[1] : null;
    }
    function show(i) {
        if (!gallery.length) return;
        index = (i + gallery.length) % gallery.length;
        lbImg.src = gallery[index];
        lbCount.textContent = (index + 1) + " / " + gallery.length;
    }
    function openLb(urls, i) {
        gallery = urls; show(i);
        lb.classList.add("open");
        document.body.style.overflow = "hidden";
    }
    function closeLb() {
        lb.classList.remove("open");
        document.body.style.overflow = "";
    }
    document.querySelectorAll(".work-gallery").forEach(function (g) {
        var spans = Array.prototype.slice.call(g.querySelectorAll("span"));
        var urls = spans.map(urlOf).filter(Boolean);
        spans.forEach(function (span, i) {
            span.addEventListener("click", function () { openLb(urls, i); });
        });
    });
    if (lb) {
        document.getElementById("lb-close").addEventListener("click", closeLb);
        document.getElementById("lb-prev").addEventListener("click", function () { show(index - 1); });
        document.getElementById("lb-next").addEventListener("click", function () { show(index + 1); });
        lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
        document.addEventListener("keydown", function (e) {
            if (!lb.classList.contains("open")) return;
            if (e.key === "Escape") closeLb();
            if (e.key === "ArrowLeft") show(index - 1);
            if (e.key === "ArrowRight") show(index + 1);
        });
    }

    // --- Scrollspy : section active dans la sidebar ---
    var navLinks = document.querySelectorAll(".side-nav a");
    var spyMap = {};
    navLinks.forEach(function (a) {
        var id = a.getAttribute("href").slice(1);
        var sec = document.getElementById(id);
        if (sec) spyMap[id] = a;
    });
    if ("IntersectionObserver" in window && Object.keys(spyMap).length) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                var a = spyMap[entry.target.id];
                if (!a) return;
                if (entry.isIntersecting) {
                    navLinks.forEach(function (x) { x.classList.remove("current"); });
                    a.classList.add("current");
                }
            });
        }, { rootMargin: "-30% 0px -60% 0px" });
        Object.keys(spyMap).forEach(function (id) { spy.observe(document.getElementById(id)); });
    }

    // --- Une seule <details> ouverte à la fois par liste ---
    document.querySelectorAll(".work-list").forEach(function (list) {
        list.addEventListener("toggle", function (e) {
            if (pane) { pane.classList.remove("visible"); if (raf) { cancelAnimationFrame(raf); raf = null; } }
            if (e.target.open) {
                list.querySelectorAll("details[open]").forEach(function (d) {
                    if (d !== e.target) d.open = false;
                });
            }
        }, true);
    });
})();
