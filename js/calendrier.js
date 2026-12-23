/* Team AR - page Calendrier. Lit swu_events_data.json (la même source que l'ancienne page évènements). */
(function () {
  'use strict';
  var DATA_URL = 'swu_events_data.json';
  var RESULTS_URL = 'https://www.swu-competitivehub.com/tournaments-results/';
  var PAGE_SIZE = 12;
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var MSHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var DOW = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  var RANK = { galactic: 0, regional: 1, sector: 2, planetary: 3, showdown: 4, weekly: 5 };
  var LABEL = { galactic: 'Galactic', regional: 'Regional', sector: 'Sector', planetary: 'Planetary', showdown: 'Showdown', weekly: 'Weekly' };
  var DOT = { galactic: '#8fd3ff', regional: '#d4af37', sector: 'var(--sector)', planetary: '#cd7f32', showdown: 'var(--showdown)', weekly: '#5a626e' };
  /* Poids visuel par niveau : plus le tournoi est important, plus la ligne est grande et colorée. */
  var TIER = {
    galactic: { bg: 'var(--tb-galactic)', bd: '10px', col: '#8fd3ff', sz: '24px', w: 800, tc: 'var(--tt-galactic)', mc: 'var(--tm-galactic)', pad: '28px', pbg: 'linear-gradient(135deg,#e8f6ff,#8fd3ff 50%,#4aa3e0)', pfg: '#04121f' },
    regional: { bg: 'var(--tb-regional)', bd: '8px', col: '#d4af37', sz: '21px', w: 800, tc: 'var(--tt-regional)', mc: 'var(--tm-regional)', pad: '22px', pbg: 'linear-gradient(135deg,#f3d27a,#d4af37 55%,#a67c1a)', pfg: '#1f1500' },
    sector: { bg: 'var(--tb-sector)', bd: '7px', col: '#c0c5cc', sz: '19px', w: 700, tc: 'var(--tt-sector)', mc: 'var(--tm-sector)', pad: '18px', pbg: 'linear-gradient(135deg,#f2f4f7,#c0c5cc 55%,#8e949c)', pfg: '#0f1216' },
    planetary: { bg: 'var(--tb-planetary)', bd: '5px', col: '#cd7f32', sz: '17px', w: 700, tc: 'var(--tt-planetary)', mc: 'var(--tm-planetary)', pad: '16px', pbg: 'linear-gradient(135deg,#e9b384,#cd7f32 55%,#8a4f1d)', pfg: '#1f1005' },
    showdown: { bg: 'var(--tb-showdown)', bd: '4px', col: '#e6e8eb', sz: '16px', w: 700, tc: 'var(--tt-showdown)', mc: 'var(--tm-showdown)', pad: '14px', pbg: '#e6e8eb', pfg: '#0f1216' },
    weekly: { bg: 'var(--tb-weekly)', bd: '2px', col: 'var(--line)', sz: '15px', w: 500, tc: 'var(--tt-weekly)', mc: 'var(--tm-weekly)', pad: '12px', pbg: 'transparent', pfg: 'var(--muted-2)' }
  };
  var LOGO = { galactic: 'img/tiers/galactic.png', regional: 'img/tiers/regional.png', sector: 'img/tiers/sector.png', planetary: 'img/tiers/planetary.png' };
  /* Adresses des boutiques (absentes du JSON, reprises de l'ancienne page évènements). */
  var ADDR = { 'Au Beau Jeu': '127 rue du Molinel, 59000 Lille', 'Rocambole': '36 rue de la Clef, 59800 Lille' };
  var DISTS = [['all', 'Toutes distances', 99999], ['lille', 'Lille (moins de 30 min)', 30], ['h1', 'Moins de 1 h', 60], ['h3', 'Moins de 3 h', 180]];
  var LAYOUTS = [['detail', 'Détaillée'], ['compact', 'Compacte'], ['frise', 'Frise']];

  var $app = document.getElementById('app');
  var S = { layout: 'detail', view: 'list', types: {}, dist: 'all', shop: 'all', open: false, q: '', panel: false, sel: null, fold: {}, page: 0, month: null, day: null };
  var EV = [], META = {}, TODAY = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function isoToday() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function fmtDate(iso) { var a = iso.split('-'); return a[2] + '/' + a[1] + '/' + a[0]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function monthName(k) { var a = k.split('-'); return cap(MONTHS[+a[1] - 1]) + ' ' + a[0]; }
  function cleanShop(s) { return (s || '').replace('Faches', 'Fâches'); }

  /* ---------- Normalisation d'un évènement du JSON ---------- */
  function minsOf(e) {
    var n = (e.distance_note || '') + '';
    if (/Eurostar/i.test(n)) return 90;
    if (/hors zone/i.test(n)) return /Pologne|Sector Europe/i.test(n) ? 900 : 9000;
    var m = /~?\s*(\d+)\s*h\s*(\d{2})?/.exec(n);
    if (m) return +m[1] * 60 + (m[2] ? +m[2] : 0);
    m = /~?\s*(\d+)\s*min/.exec(n);
    if (m) return +m[1];
    if (!n || /^Lille/i.test(n)) return 5;
    return 9999;
  }
  function tripOf(e) {
    if (/Eurostar/i.test(e.distance_note || '')) return 'Eurostar ~1h30';
    var m = e.mins;
    if (m >= 9000) return 'Hors zone';
    if (m >= 600) return 'Hors zone, voyage long';
    if (m <= 15) return '~15 min';
    if (m < 60) return '~' + m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return '~' + h + 'h' + (r ? p2(r) : '');
  }
  function endOf(e) {
    var m = /\((\d{1,2})-(\d{1,2})\/(\d{2})\)/.exec(e.name);
    if (m) return e.date.slice(0, 4) + '-' + m[3] + '-' + p2(+m[2]);
    m = /(\d{1,2})-(\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/.exec(e.name);
    if (m) return e.date.slice(0, 4) + '-' + p2(MONTHS.indexOf(m[3]) + 1) + '-' + p2(+m[2]);
    return e.date;
  }
  function priceOf(e) {
    var p = e.price; if (!p) return 'Non communiqué';
    var m = /(\d+(?:[.,]\d+)?)\s*€|€\s*(\d+(?:[.,]\d+)?)/.exec(p);
    if (!m) return 'Non communiqué';
    var v = parseFloat((m[1] || m[2]).replace(',', '.'));
    return (v % 1 ? v.toFixed(2).replace('.', ',') : String(v)) + ' €';
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (x) { return ''; } }
  function normalize(e) {
    if (!(e.type in RANK)) return null;
    var tm = /(\d{1,2})h(\d{2})/.exec(e.name);
    var title = e.name.replace(/\s*\d{1,2}h\d{2}\s*$/, '').replace(/\s*\(\d{1,2}-\d{1,2}\/\d{2}\)/, '').replace(/\s*—\s*\d{1,2}-\d{1,2} .*$/, '').replace(/\s*—\s*/g, ' - ').trim();
    var d = new Date(e.date + 'T00:00:00');
    var shop = cleanShop(e.shop_or_organizer);
    var loc = (e.location || '');
    var city = loc.replace(/\s*\(.*\)\s*$/, '').replace(/^\d+ .*?,\s*/, '');
    var paren = /\(([^)]*)\)/.exec(loc);
    var addr = ADDR[shop] || (/^\d+ /.test(loc) ? loc.replace(/,\s*[^,]*$/, '') + ', ' + city : (paren && /\d/.test(paren[1]) ? paren[1].replace(/^[^,]*,\s*/, '') + ', ' + city : ''));
    var isOrg = /^(FFG|FFG \/ Fanfinity)$/.test(shop);
    var pl = e.places || {}, st = 'na', placesTxt = 'Places n/d';
    if (pl.status === 'full') { st = 'full'; placesTxt = 'Complet'; }
    else if ((pl.status === 'ok' || pl.status === 'low') && pl.enrolled != null) { st = 'open'; placesTxt = pl.enrolled + '/' + pl.capacity + ' inscrits'; }
    var url = e.registration_url || e.info_url || '';
    var o = {
      id: e.id || (e.date + e.name), iso: e.date, end: endOf(e), type: e.type, title: title, time: tm ? tm[1] + 'h' + tm[2] : '',
      dow: DOW[d.getDay()], dnum: p2(d.getDate()), mon: MSHORT[d.getMonth()], mkey: e.date.slice(0, 7),
      shop: isOrg ? '' : shop, venue: (isOrg || !shop ? '' : shop + ', ') + city, city: city, addr: addr,
      format: e.format || '', price: priceOf(e), st: st, places: placesTxt, url: url, host: hostOf(e.info_url || url),
      cta: e.registration_url ? 'S\'inscrire' : 'Voir', isNew: !!e.is_new, mins: 0, note: e.distance_note || ''
    };
    o.mins = minsOf(e); o.trip = tripOf(o);
    o.details = [o.time, o.format, o.price !== 'Non communiqué' ? o.price : ''].filter(Boolean).join(' · ');
    return o;
  }
  function cmp(a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : (RANK[a.type] - RANK[b.type]) || a.title.localeCompare(b.title, 'fr'); }

  /* ---------- Export agenda (.ics) ---------- */
  function ymd(iso) { return iso.replace(/-/g, ''); }
  function icsOf(list) {
    var items = list.map(function (e) {
      var s;
      if (e.time) { var h = +e.time.slice(0, 2), mm = e.time.slice(3); s = 'DTSTART:' + ymd(e.iso) + 'T' + p2(h) + mm + '00\r\nDTEND:' + ymd(e.end) + 'T' + p2(Math.min(23, h + (e.iso === e.end ? 3 : 0))) + mm + '00'; }
      else { var d = new Date(e.end + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); s = 'DTSTART;VALUE=DATE:' + ymd(e.iso) + '\r\nDTEND;VALUE=DATE:' + ymd(d.toISOString().slice(0, 10)); }
      return 'BEGIN:VEVENT\r\nUID:' + e.id + '@team-ar\r\nSUMMARY:' + e.title.replace(/[,;]/g, ' ') + '\r\nLOCATION:' + (e.venue + (e.addr && e.venue.indexOf(e.addr) < 0 ? ', ' + e.addr : '')).replace(/[,;]/g, ' ') + '\r\n' + s + '\r\nEND:VEVENT';
    });
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Team AR//Calendrier//FR\r\n' + items.join('\r\n') + '\r\nEND:VCALENDAR');
  }
  function slug(t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  /* ---------- Filtres ---------- */
  function filtered() {
    var tk = Object.keys(S.types).filter(function (k) { return S.types[k]; });
    var max = DISTS.filter(function (d) { return d[0] === S.dist; })[0][2];
    var q = S.q.trim().toLowerCase();
    return EV.filter(function (e) {
      return (!tk.length || S.types[e.type]) && e.mins <= max && (S.shop === 'all' || e.shop === S.shop) && (!S.open || e.st !== 'full') &&
        (!q || (e.title + ' ' + e.venue + ' ' + e.details + ' ' + e.shop).toLowerCase().indexOf(q) >= 0);
    });
  }
  function activeCount() {
    return Object.keys(S.types).filter(function (k) { return S.types[k]; }).length + (S.dist !== 'all') + (S.shop !== 'all') + (S.open ? 1 : 0) + (S.q.trim() ? 1 : 0);
  }
  function sigOf() { return JSON.stringify([S.types, S.dist, S.shop, S.open, S.q]); }
  var lastSig = '';

  /* ---------- Rendu ---------- */
  var CHEV = '<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b93a0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:{r}"><path d="M6 9l6 6 6-6"/></svg>';
  var CALICO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>';
  function typePill(e) {
    var t = TIER[e.type];
    var logo = LOGO[e.type] ? '<img src="' + LOGO[e.type] + '" alt="" width="16" height="16" style="object-fit:contain">' : '';
    return '<span class="pill" style="background:' + t.pbg + ';color:' + t.pfg + ';border-color:' + (e.type === 'weekly' ? '#2f353e' : t.col) + '">' + logo + LABEL[e.type] + '</span>';
  }
  function dateTxt(e) { return e.iso === e.end ? e.dow + ' ' + e.dnum + ' ' + e.mon : e.dow + ' ' + e.dnum + ' ' + e.mon + ' → ' + e.end.slice(8) + ' ' + MSHORT[+e.end.slice(5, 7) - 1]; }
  function detailHTML(e) {
    var lieu = e.venue + (e.addr && e.venue.indexOf(e.addr) < 0 ? ' (' + e.addr + ')' : '');
    return '<div class="det"><dl><div><dt>Lieu</dt><dd>' + esc(lieu) + '</dd></div><div><dt>Format</dt><dd>' + esc(e.format || 'Non communiqué') + '</dd></div><div><dt>Prix</dt><dd>' + esc(e.price) + '</dd></div><div><dt>Places</dt><dd>' + esc(e.places === 'Places n/d' ? 'Non communiqué' : e.places) + '</dd></div><div><dt>Depuis Lille</dt><dd>' + esc(e.trip) + '</dd></div></dl>' +
      '<div class="acts"><a class="btn" href="' + icsOf([e]) + '" download="' + slug(e.title) + '.ics">' + CALICO + 'Ajouter à mon agenda</a>' + (e.url ? '<a class="link" style="font-size:14px;font-weight:600" href="' + esc(e.url) + '" target="_blank" rel="noopener">Voir sur ' + esc(e.host || 'le site') + '</a>' : '') + '</div></div>';
  }
  function titleBtn(e) {
    var open = S.sel === e.id;
    return '<button type="button" class="ttl" data-act="sel" data-id="' + esc(e.id) + '" aria-expanded="' + open + '" title="Voir le détail"><span class="t">' + esc(e.title) + '</span>' + CHEV.replace('{r}', open ? 'rotate(180deg)' : 'none') + '</button>' + (e.isNew ? '<span class="new">NEW</span>' : '');
  }
  function ctaHTML(e) {
    if (!e.url) return '<span></span>';
    return '<a class="cta' + (e.st === 'full' ? ' ghost' : '') + '" href="' + esc(e.url) + '" target="_blank" rel="noopener">' + (e.st === 'full' ? 'Voir' : e.cta) + '</a>';
  }
  function rowHTML(e) {
    var t = TIER[e.type], det = S.sel === e.id ? detailHTML(e) : '';
    var base = 'border-left:' + t.bd + ' solid ' + t.col + ';background:' + t.bg + ';padding:' + t.pad + ';';
    var title = '<span style="font-size:' + t.sz + ';font-weight:' + t.w + ';color:' + t.tc + ';line-height:1.25">' + titleBtn(e) + '</span>';
    var meta = '<span style="font-size:14px;color:' + t.mc + '">' + esc(e.venue) + (e.details ? ' · ' + esc(e.details) : '') + '</span>';
    if (S.layout === 'compact') {
      return '<li class="r-compact" style="' + base + 'grid-template-columns:96px 100px minmax(0,1fr) auto auto"><span style="font-size:14px;font-weight:700;color:' + t.mc + '">' + esc(e.dow + ' ' + e.dnum + ' ' + e.mon) + '</span>' + typePill(e) +
        '<span style="min-width:0">' + title + '<br>' + meta + '</span><span class="pl ' + e.st + '">' + esc(e.places) + '</span>' + ctaHTML(e) + det + '</li>';
    }
    if (S.layout === 'frise') {
      return '<li class="r-frise" style="' + base + 'grid-template-columns:72px minmax(0,1fr)"><span style="font-size:14px;font-weight:700;color:' + t.mc + '">' + esc(e.dow + ' ' + e.dnum) + '<br><span style="font-weight:500">' + esc(e.mon) + '</span></span><span style="display:flex;flex-direction:column;gap:6px;min-width:0"><span>' + typePill(e) + '</span>' + title + meta +
        '<span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="pl ' + e.st + '">' + esc(e.places) + '</span>' + ctaHTML(e) + '</span></span>' + det + '</li>';
    }
    var logo = LOGO[e.type] ? '<img src="' + LOGO[e.type] + '" alt="" height="40" style="height:40px;width:auto;object-fit:contain">' : '';
    return '<li class="r-detail" style="' + base + 'grid-template-columns:96px minmax(0,1fr) auto auto"><span style="font-size:14px;font-weight:700;color:' + t.mc + '">' + esc(e.dow + ' ' + e.dnum) + '<br><span style="font-weight:500">' + esc(e.mon) + '</span></span>' +
      '<span style="display:flex;flex-direction:column;gap:6px;min-width:0"><span style="display:flex;gap:10px;align-items:center">' + logo + typePill(e) + '</span>' + title + meta + '</span><span class="pl ' + e.st + '">' + esc(e.places) + '</span>' + ctaHTML(e) + det + '</li>';
  }
  function upcoming(list) {
    return list.filter(function (e) { return RANK[e.type] <= 4 && e.end >= TODAY; }).slice(0, 5);
  }
  function upHTML(list) {
    var up = upcoming(list); if (!up.length) return '';
    return '<section aria-labelledby="h-up" style="margin-bottom:8px"><div class="up-head"><h2 id="h-up">À venir</h2><span class="up-nav"><button type="button" class="btn" data-act="car" data-d="-1" aria-label="Évènements précédents">←</button> <button type="button" class="btn" data-act="car" data-d="1" aria-label="Évènements suivants">→</button></span></div>' +
      '<div class="up-track" id="track">' + up.map(function (e) {
        var t = TIER[e.type];
        return '<a class="up-card" href="#ev-' + esc(slug(e.id)) + '" data-act="jump" data-id="' + esc(e.id) + '" style="border-left-color:' + t.col + ';background:' + t.bg + '"><span class="d">' + esc(dateTxt(e)) + (e.time ? ' · ' + esc(e.time) : '') + '</span><b>' + esc(e.title) + '</b><span class="m">' + esc(e.venue) + '</span><span style="display:flex;gap:8px;align-items:center;margin-top:4px">' + typePill(e) + '<span class="pl ' + e.st + '">' + esc(e.places) + '</span></span></a>';
      }).join('') + '</div></section>';
  }
  function barHTML() {
    var present = Object.keys(RANK).filter(function (k) { return EV.some(function (e) { return e.type === k; }); });
    var n = activeCount();
    var chips = present.map(function (k) { return '<button type="button" class="chip" data-act="type" data-k="' + k + '" aria-pressed="' + !!S.types[k] + '"><span class="dot" style="background:' + DOT[k] + '"></span>' + LABEL[k] + '</button>'; }).join('');
    var seg = LAYOUTS.map(function (l) { return '<button type="button" data-act="layout" data-k="' + l[0] + '" aria-pressed="' + (S.view === 'list' && S.layout === l[0]) + '">' + l[1] + '</button>'; }).join('') +
      '<button type="button" data-act="month" aria-pressed="' + (S.view === 'month') + '">' + CALICO + 'Mois</button>';
    var shops = {}; EV.forEach(function (e) { if (e.shop) shops[e.shop] = 1; });
    var adv = S.panel ? '<section class="adv" aria-label="Filtres avancés"><label for="rech">Recherche<input id="rech" type="search" value="' + esc(S.q) + '" placeholder="Ville, boutique ou nom de l\'évènement" data-act="q"></label>' +
      '<label for="dist">Distance depuis Lille<select id="dist" data-act="dist">' + DISTS.map(function (d) { return '<option value="' + d[0] + '"' + (S.dist === d[0] ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select></label>' +
      '<label for="shop">Boutique<select id="shop" data-act="shop"><option value="all">Toutes</option>' + Object.keys(shops).sort().map(function (s) { return '<option' + (S.shop === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
      '<label class="chk" for="open"><input type="checkbox" id="open" data-act="open"' + (S.open ? ' checked' : '') + '>Masquer les évènements complets</label></section>' : '';
    return '<div class="bar2"><div class="grow"><button type="button" class="btn" data-act="panel" aria-expanded="' + S.panel + '" aria-label="Filtres' + (n ? ' (' + n + ' actifs)' : '') + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>Filtres' + (n ? '<span class="badge-n">' + n + '</span>' : '') + '</button>' + chips + '</div><div class="seg" role="group" aria-label="Affichage">' + seg + '</div></div>' + adv;
  }
  function listHTML(base, past) {
    var shown = base.length, n = activeCount();
    var summary = '<div class="summary"><span>' + shown + ' évènement' + (shown > 1 ? 's' : '') + (n ? ' avec ces filtres' : ' à venir') + '</span>' + (n ? '<button type="button" class="clear" data-act="clear">Tout effacer</button>' : '') + '</div>';
    if (!shown) return summary + '<p class="empty">Aucun évènement ne correspond à ces filtres.</p>';
    var pages = Math.max(1, Math.ceil(shown / PAGE_SIZE)); if (S.page > pages - 1) S.page = pages - 1;
    var slice = base.slice(S.page * PAGE_SIZE, (S.page + 1) * PAGE_SIZE);
    var groups = [], last = '';
    slice.forEach(function (e) { if (e.mkey !== last) { groups.push({ k: e.mkey, items: [] }); last = e.mkey; } groups[groups.length - 1].items.push(e); });
    var html = groups.map(function (g) {
      var open = !S.fold[g.k];
      var total = base.filter(function (e) { return e.mkey === g.k; }).length;
      return '<div class="mh"><h2 style="margin:0"><button type="button" data-act="fold" data-k="' + g.k + '" aria-expanded="' + open + '">' + CHEV.replace('{r}', open ? 'none' : 'rotate(-90deg)').replace('width="14" height="14"', 'width="18" height="18"') + monthName(g.k) + '<span class="n">' + total + '</span></button></h2></div>' +
        (open ? '<ul class="ev">' + g.items.map(function (e) { return rowHTML(e).replace('<li ', '<li id="ev-' + esc(slug(e.id)) + '" '); }).join('') + '</ul>' : '');
    }).join('');
    var pager = '';
    if (pages > 1) {
      pager = '<nav class="pager" aria-label="Pagination"><button type="button" data-act="page" data-p="' + (S.page - 1) + '"' + (S.page === 0 ? ' disabled' : '') + ' aria-label="Page précédente">←</button>';
      for (var i = 0; i < pages; i++) pager += '<button type="button" data-act="page" data-p="' + i + '"' + (i === S.page ? ' aria-current="page"' : '') + ' aria-label="Page ' + (i + 1) + '">' + (i + 1) + '</button>';
      pager += '<button type="button" data-act="page" data-p="' + (S.page + 1) + '"' + (S.page === pages - 1 ? ' disabled' : '') + ' aria-label="Page suivante">→</button></nav>';
    }
    return summary + html + pager;
  }
  function pastHTML(past) {
    if (!past.length) return '';
    return '<details class="past"><summary><span>Évènements passés <span class="n" style="margin-left:8px;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--line);color:var(--text-2)">' + past.length + '</span></span><span aria-hidden="true" style="color:var(--muted)">▾</span></summary><ul>' +
      past.slice().reverse().map(function (e) { return '<li><span style="font-size:14px;font-weight:600;color:var(--muted);min-width:72px">' + esc(e.dow + ' ' + e.dnum + '/' + e.iso.slice(5, 7)) + '</span>' + typePill(e) + '<span style="flex:1 1 180px;min-width:0;font-size:15px">' + esc(e.title) + '</span>' + (RANK[e.type] <= 3 ? '<a class="link" style="font-size:14px;font-weight:600" href="' + RESULTS_URL + '" target="_blank" rel="noopener">Voir les résultats</a>' : '') + '</li>'; }).join('') + '</ul></details>';
  }
  function monthHTML(base) {
    var months = []; base.forEach(function (e) { if (months.indexOf(e.mkey) < 0) months.push(e.mkey); });
    if (!months.length) return '<p class="empty">Aucun évènement ne correspond à ces filtres.</p>';
    if (!S.month || months.indexOf(S.month) < 0) S.month = months[0];
    var mi = months.indexOf(S.month), y = +S.month.slice(0, 4), m = +S.month.slice(5) - 1;
    var first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    var cells = '';
    ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].forEach(function (d) { cells += '<span class="dn">' + d + '</span>'; });
    for (var i = 0; i < lead; i++) cells += '<span class="cell off"></span>';
    for (var d = 1; d <= days; d++) {
      var iso = S.month + '-' + p2(d), evs = base.filter(function (e) { return e.iso <= iso && iso <= e.end; });
      cells += evs.length ? '<button type="button" class="cell" data-act="day" data-d="' + iso + '" aria-pressed="' + (S.day === iso) + '" aria-label="' + d + ' ' + MONTHS[m] + ', ' + evs.length + ' évènement' + (evs.length > 1 ? 's' : '') + '"><span class="dd">' + d + '</span><span class="dots">' + evs.map(function (e) { return '<span class="dot" style="background:' + DOT[e.type] + '"></span>'; }).join('') + '</span></button>' : '<span class="cell"><span class="dd" style="color:var(--muted-2)">' + d + '</span></span>';
    }
    var list = base.filter(function (e) { return e.mkey === S.month && (!S.day || (e.iso <= S.day && S.day <= e.end)); });
    var aside = list.map(function (e) {
      var t = TIER[e.type];
      return '<div class="it" style="border-left-color:' + t.col + '"><span style="font-size:12px;font-weight:700;color:var(--muted)">' + esc(dateTxt(e)) + '</span><span style="font-size:' + (e.type === 'weekly' ? '15px' : '17px') + ';font-weight:' + t.w + ';color:var(--title)">' + titleBtn(e) + '</span><span style="font-size:14px;color:var(--muted)">' + esc(e.venue) + '</span><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + typePill(e) + '<span class="pl ' + e.st + '">' + esc(e.places) + '</span></span>' + ctaHTML(e) + (S.sel === e.id ? detailHTML(e) : '') + '</div>';
    }).join('') || '<p class="empty" style="padding:16px">Aucun évènement annoncé.</p>';
    return '<div class="mois-nav"><h2>' + monthName(S.month) + '</h2><span><button type="button" class="btn" data-act="mnav" data-d="-1" aria-label="Mois précédent"' + (mi === 0 ? ' disabled' : '') + '>←</button> <button type="button" class="btn" data-act="mnav" data-d="1" aria-label="Mois suivant"' + (mi === months.length - 1 ? ' disabled' : '') + '>→</button></span></div>' +
      '<div class="mois"><div class="grid7">' + cells + '</div><aside class="aside" aria-label="Évènements du mois"><h3>' + (S.day ? esc(fmtDate(S.day)) + ' <button type="button" class="clear" data-act="day" data-d="" style="background:none;border:0;color:var(--blue-2);font-size:13px;font-weight:600;text-decoration:underline">Tout le mois</button>' : 'Tout le mois') + '</h3>' + aside + '</aside></div>';
  }
  function footHTML(base) {
    var mj = META.last_updated ? 'Mis à jour le ' + fmtDate(META.last_updated) + ' · ' : '';
    return '<p class="foot-line">' + mj + '<a class="link" href="' + icsOf(base) + '" download="calendrier-team-ar.ics">Exporter vers mon agenda</a> · <a class="link" href="evenements_swu.html">Voir qui y va (inscriptions de la team)</a> · <a class="link" href="a_propos.html">Sources et légende</a></p>';
  }
  function render() {
    var sig = sigOf(); if (sig !== lastSig) { S.page = 0; S.day = null; lastSig = sig; }
    var all = filtered().sort(cmp), base = all.filter(function (e) { return e.end >= TODAY; }), past = all.filter(function (e) { return e.end < TODAY; });
    var keepFocus = document.activeElement && document.activeElement.id, pos = document.activeElement && document.activeElement.selectionStart;
    var scroll = document.getElementById('track') ? document.getElementById('track').scrollLeft : 0;
    $app.innerHTML = upHTML(EV.slice().sort(cmp)) + barHTML() + (S.view === 'month' ? monthHTML(all) : listHTML(base, past) + pastHTML(past)) + footHTML(base);
    if (document.getElementById('track')) document.getElementById('track').scrollLeft = scroll;
    if (keepFocus) { var f = document.getElementById(keepFocus); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (x) {} } }
  }

  /* ---------- Évènements ---------- */
  $app.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]'); if (!t) return;
    var a = t.getAttribute('data-act');
    if (a === 'q' || a === 'dist' || a === 'shop' || a === 'open') return;
    if (a === 'sel') { S.sel = S.sel === t.getAttribute('data-id') ? null : t.getAttribute('data-id'); }
    else if (a === 'type') { S.types[t.getAttribute('data-k')] = !S.types[t.getAttribute('data-k')]; }
    else if (a === 'layout') { S.view = 'list'; S.layout = t.getAttribute('data-k'); }
    else if (a === 'month') { S.view = 'month'; S.day = null; }
    else if (a === 'panel') { S.panel = !S.panel; }
    else if (a === 'clear') { S.types = {}; S.dist = 'all'; S.shop = 'all'; S.open = false; S.q = ''; }
    else if (a === 'fold') { var k = t.getAttribute('data-k'); S.fold[k] = !S.fold[k]; }
    else if (a === 'page') { S.page = +t.getAttribute('data-p'); }
    else if (a === 'day') { S.day = t.getAttribute('data-d') || null; }
    else if (a === 'mnav') {
      var ms = []; filtered().forEach(function (e) { if (ms.indexOf(e.mkey) < 0) ms.push(e.mkey); }); ms.sort();
      var i = ms.indexOf(S.month) + (+t.getAttribute('data-d')); if (i >= 0 && i < ms.length) { S.month = ms[i]; S.day = null; }
    }
    else if (a === 'car') { var tr = document.getElementById('track'); tr.scrollBy({ left: (+t.getAttribute('data-d')) * (tr.firstElementChild.offsetWidth + 16), behavior: 'smooth' }); return; }
    else if (a === 'jump') {
      ev.preventDefault(); var id = t.getAttribute('data-id'), e = EV.filter(function (x) { return x.id === id; })[0];
      S.view = 'list'; S.types = {}; S.dist = 'all'; S.shop = 'all'; S.open = false; S.q = ''; S.sel = id; S.fold[e.mkey] = false;
      var idx = filtered().filter(function (x) { return x.end >= TODAY; }).sort(cmp).map(function (x) { return x.id; }).indexOf(id); S.page = Math.max(0, Math.floor(idx / PAGE_SIZE)); lastSig = sigOf();
      render(); var el = document.getElementById('ev-' + slug(id)); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
    }
    render();
  });
  $app.addEventListener('input', function (ev) { if (ev.target.getAttribute('data-act') === 'q') { S.q = ev.target.value; render(); } });
  $app.addEventListener('change', function (ev) {
    var a = ev.target.getAttribute('data-act');
    if (a === 'dist') S.dist = ev.target.value; else if (a === 'shop') S.shop = ev.target.value; else if (a === 'open') S.open = ev.target.checked; else return;
    render();
  });

  fetch(DATA_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    META = d.meta || {}; TODAY = isoToday();
    EV = (d.events || []).map(normalize).filter(Boolean);
    render();
  }).catch(function () {
    $app.innerHTML = '<p class="empty">Impossible de charger le calendrier. Les évènements restent consultables sur <a class="link" href="evenements_swu.html">l\'ancienne page</a>.</p>';
  });
})();
