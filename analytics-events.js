// ============================================
// MESURE GA4 — ce que fait vraiment un visiteur
// --------------------------------------------
// Objectif : distinguer un recruteur d'un robot. On mesure ce qui a du sens
// sur un portfolio : quel projet il ouvre, s'il prend le CV, s'il écrit,
// quelles sections il regarde, et dans quelle langue il lit.
//
// Autonome : ne touche pas à script.js, se branche sur ce qui existe déjà
// (.modal-overlay.active, liens cv/, mailto:, sections, boutons de langue).
// Aucun envoi si gtag est absent (bloqueur de pub) : tout est neutralisé.
// ============================================
(function () {
    'use strict';

    // sans balise GA, rien ne part : on ne casse jamais la page
    function envoyer(nom, params) {
        try {
            if (typeof window.gtag === 'function') {
                window.gtag('event', nom, params || {});
            }
        } catch (e) { /* la mesure ne doit jamais gêner la visite */ }
    }

    // --- 1. ouverture d'un projet (modale) -------------------------------
    // Les modales s'ouvrent par ajout de la classe « active » sur
    // .modal-overlay : on surveille cet attribut, sans relire script.js.
    const projetsVus = new Set();
    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
        new MutationObserver(function (mutations) {
            mutations.forEach(function (m) {
                if (m.attributeName !== 'class') return;
                const ouvert = overlay.classList.contains('active');
                const id = (overlay.id || '').replace(/^modal-/, '') || 'inconnu';
                if (ouvert && !projetsVus.has(id)) {
                    projetsVus.add(id);           // une fois par visite et par projet
                    envoyer('projet_ouvert', {
                        projet: id,
                        titre: (overlay.querySelector('.modal-header h2, h2') || {}).textContent || id
                    });
                }
            });
        }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
    });

    // --- 2. clic sur le CV et sur le contact ------------------------------
    document.addEventListener('click', function (evt) {
        const cible = evt.target;
        if (!cible || typeof cible.closest !== 'function') return;
        const lien = cible.closest('a, button');
        if (!lien) return;
        const href = (lien.getAttribute('href') || '').split('?')[0];
        // le lien du CV est relatif (« cv/CV-FR.pdf ») ou absolu selon la page :
        // on ne teste que le motif, sans exiger de slash de tête
        if (/(^|\/)cv\/CV-(FR|EN)\.pdf$/i.test(href)) {
            envoyer('cv_telecharge', {
                fichier: href.split('/').pop(),
                langue: document.documentElement.lang || ''
            });
        } else if (href.indexOf('mailto:') === 0) {
            envoyer('contact_clique', { section: 'portfolio' });
        } else if (lien.id === 'lang-fr' || lien.id === 'lang-en' ||
                   (lien.dataset && (lien.dataset.lang === 'fr' || lien.dataset.lang === 'en'))) {
            envoyer('langue_changee', { langue: lien.dataset.lang || lien.id.replace('lang-', '') });
        }
    }, true);

    // --- 3. sections réellement regardées ---------------------------------
    // Un « section_vue » ne part qu'après 2 s de présence à l'écran : un
    // passage de robot à 3 s ne valide rien, un humain qui lit oui.
    const sectionsVues = new Set();
    const cibles = ['home', 'about', 'projects-produit', 'contact'];
    if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(function (entrees) {
            entrees.forEach(function (e) {
                if (!e.isIntersecting || sectionsVues.has(e.target.id)) return;
                const id = e.target.id;
                setTimeout(function () {
                    const visible = e.target.getBoundingClientRect();
                    const encore = visible.bottom > 0 && visible.top < window.innerHeight;
                    if (!encore || sectionsVues.has(id)) return;
                    sectionsVues.add(id);
                    envoyer('section_vue', { section: id });
                }, 2000);
            });
        }, { threshold: 0.5 });
        cibles.forEach(function (id) {
            const el = document.getElementById(id);
            if (el) obs.observe(el);
        });
    }

    // --- 4. provenance du visiteur ----------------------------------------
    // Sans UTM (clic depuis Gmail, LinkedIn…), on garde au moins la page
    // d'arrivée et le référent, pour trier les visites a posteriori.
    envoyer('visite_portfolio', {
        referent: document.referrer || 'direct',
        langue: (navigator.language || '').slice(0, 2),
        mobile: window.matchMedia('(max-width: 760px)').matches
    });
})();
