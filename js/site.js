/* Team AR - en-tête et pied de page communs.
   Chaque page déclare <body data-page="calendrier"> et deux conteneurs #site-header / #site-footer. */
(function () {
  var PAGES = [
    ['calendrier', 'Calendrier', 'calendrier.html'],
    ['actualites', 'Actualités', 'actualites_swu.html'],
    ['meta', 'Méta', 'swu_ranking_meta.html'],
    ['ressources', 'Ressources', 'ressources.html']
  ];
  var declared = document.body.getAttribute('data-page');
  var legacy = declared === null;   // anciennes pages : on déduit la rubrique depuis le nom du fichier
  var file = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  var cur = declared || (/^evenements_swu/.test(file) ? 'calendrier' : /^actualites/.test(file) ? 'actualites' : /^(swu_ranking|swu_decks|deck_type)/.test(file) ? 'meta' : '');
  if (legacy) {
    document.documentElement.classList.add('legacy-chrome');
    document.body.style.paddingTop = '0'; document.body.style.paddingBottom = '0';
  }

  /* Thème : Système / Clair / Sombre. Le choix est gardé dans ce navigateur (localStorage « theme »).
     <html data-theme="light|dark"> est posé ici ; les pages principales le posent aussi dans <head> (évite le flash). */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var LOCK = document.body.getAttribute('data-theme-lock');   // ancienne page évènements : reste sombre, pas de sélecteur
  function getPref() { try { var t = localStorage.getItem('theme'); return t === 'light' || t === 'dark' ? t : 'system'; } catch (e) { return 'system'; } }
  function applyTheme() {
    var p = LOCK || getPref(), light = p === 'light' || (p === 'system' && mq && mq.matches);
    document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
    var sw = document.querySelectorAll('.theme-switch button');
    for (var i = 0; i < sw.length; i++) sw[i].setAttribute('aria-pressed', sw[i].getAttribute('data-theme') === p ? 'true' : 'false');
  }
  function setPref(v) { try { if (v === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', v); } catch (e) {} applyTheme(); }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', applyTheme); else if (mq.addListener) mq.addListener(applyTheme); }
  var ICONS = {
    system: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    light: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
  };
  var LABELS = { system: 'Thème du système', light: 'Thème clair', dark: 'Thème sombre' };
  function switchHtml() {
    if (LOCK) return '';
    return '<div class="theme-switch" role="group" aria-label="Thème d\'affichage">' + ['system', 'light', 'dark'].map(function (k) {
      return '<button type="button" data-theme="' + k + '" aria-pressed="false" aria-label="' + LABELS[k] + '" title="' + LABELS[k] + '">' + ICONS[k] + '</button>';
    }).join('') + '</div>';
  }
  applyTheme();
  function link(p, extra) { return '<a href="' + p[2] + '"' + (p[0] === cur ? ' aria-current="page"' : '') + (extra || '') + '>' + p[1] + '</a>'; }
  var h = document.getElementById('site-header');
  if (h) {
    h.className = 'site-header' + (legacy ? ' legacy' : '');
    h.innerHTML = '<div class="wrap bar"><a class="brand" href="index.html"><img src="alliance_rebelle_logo.jpg" alt="Logo Alliance Rebelle" width="40" height="40">Team AR</a>' +
      '<nav class="nav" aria-label="Navigation principale">' + PAGES.map(function (p) { return link(p); }).join('') + '</nav>' + switchHtml() +
      '<button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="mmenu" aria-label="Ouvrir le menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div>' +
      '<nav class="mobile-menu" id="mmenu" aria-label="Menu mobile"><a href="index.html">Accueil</a>' + PAGES.map(function (p) { return link(p); }).join('') + (LOCK ? '' : '<span class="theme-label">Thème</span>') + switchHtml() + '</nav>';
    var b = document.getElementById('burger'), m = document.getElementById('mmenu');
    h.addEventListener('click', function (e) { var t = e.target.closest ? e.target.closest('.theme-switch button') : null; if (t) setPref(t.getAttribute('data-theme')); });
    b.addEventListener('click', function () { var o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  }
  applyTheme();
  var f = document.getElementById('site-footer');
  if (f) {
    f.className = 'site-footer' + (legacy ? ' legacy' : '');
    f.innerHTML = '<div class="wrap"><div class="cols"><div class="about"><a class="brand" href="index.html" style="font-size:20px"><img src="alliance_rebelle_logo.jpg" alt="Logo Alliance Rebelle" width="36" height="36">Team AR</a><p>Toute l\'info Star Wars Unlimited, par l\'Alliance Rebelle.</p></div>' +
      '<nav aria-label="Pied de page"><h2>Le site</h2>' + PAGES.map(function (p) { return link(p); }).join('') + '<a href="a_propos.html"' + (cur === 'apropos' ? ' aria-current="page"' : '') + '>À propos</a></nav></div>' +
      '<p class="legal">AR-team is in no way affiliated with Disney or Fantasy Flight Games. Star Wars characters, cards, logos, and art are property of Disney and/or Fantasy Flight Games.</p></div>';
  }
})();
