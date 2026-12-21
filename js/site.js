/* Team AR - en-tête et pied de page communs.
   Chaque page déclare <body data-page="calendrier"> et deux conteneurs #site-header / #site-footer. */
(function () {
  var DISCORD_URL = '';   // volontairement vide : le Discord reste privé
  var WHATSAPP_URL = '';  // volontairement vide : le groupe WhatsApp reste privé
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
  function link(p, extra) { return '<a href="' + p[2] + '"' + (p[0] === cur ? ' aria-current="page"' : '') + (extra || '') + '>' + p[1] + '</a>'; }
  var chat = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  var phone = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';
  var actions = '';
  if (WHATSAPP_URL) actions += '<a class="icon-btn" href="' + WHATSAPP_URL + '" aria-label="Rejoindre le groupe WhatsApp" title="WhatsApp">' + phone + '</a>';
  if (DISCORD_URL) actions += '<a class="icon-btn red" href="' + DISCORD_URL + '" aria-label="Rejoindre le Discord" title="Discord">' + chat + '</a>';
  var h = document.getElementById('site-header');
  if (h) {
    h.className = 'site-header' + (legacy ? ' legacy' : '');
    h.innerHTML = '<div class="wrap bar"><a class="brand" href="index.html"><img src="alliance_rebelle_logo.jpg" alt="Logo Alliance Rebelle" width="40" height="40">Team AR</a>' +
      '<nav class="nav" aria-label="Navigation principale">' + PAGES.map(function (p) { return link(p); }).join('') + '</nav>' +
      (actions ? '<div class="actions">' + actions + '</div>' : '') +
      '<button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="mmenu" aria-label="Ouvrir le menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div>' +
      '<nav class="mobile-menu" id="mmenu" aria-label="Menu mobile"><a href="index.html">Accueil</a>' + PAGES.map(function (p) { return link(p); }).join('') + '</nav>';
    var b = document.getElementById('burger'), m = document.getElementById('mmenu');
    b.addEventListener('click', function () { var o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  }
  var f = document.getElementById('site-footer');
  if (f) {
    f.className = 'site-footer' + (legacy ? ' legacy' : '');
    f.innerHTML = '<div class="wrap"><div class="cols"><div class="about"><a class="brand" href="index.html" style="font-size:20px"><img src="alliance_rebelle_logo.jpg" alt="Logo Alliance Rebelle" width="36" height="36">Team AR</a><p>Toute l\'info Star Wars Unlimited, par l\'Alliance Rebelle.</p></div>' +
      '<nav aria-label="Pied de page"><h2>Le site</h2>' + PAGES.map(function (p) { return link(p); }).join('') + '<a href="a_propos.html"' + (cur === 'apropos' ? ' aria-current="page"' : '') + '>À propos</a></nav></div>' +
      '<p class="legal">AR-team is in no way affiliated with Disney or Fantasy Flight Games. Star Wars characters, cards, logos, and art are property of Disney and/or Fantasy Flight Games.</p></div>';
  }
})();
