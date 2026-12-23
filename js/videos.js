/* Fil de vidéos : lit videos.json (mis à jour par tools/videos/fetch_videos.py) et remplit chaque <div data-videos>.
   Chaque vidéo porte une langue ("fr" ou "en"). Le choix de langue (Toutes / Français / English) est mémorisé dans ce navigateur et appliqué aussi à l'accueil.
   Attributs : data-limit="3" (nombre de vidéos), data-chips (filtres par langue et par chaîne), data-more="actualites_swu.html#videos" (lien « Toutes les vidéos »). */
(function () {
  var boxes = document.querySelectorAll('[data-videos]');
  if (!boxes.length) return;
  var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('fr', { numeric: 'auto' }) : null;

  function ago(iso) {
    var t = Date.parse(iso); if (!t) return '';
    var d = (t - Date.now()) / 1000, a = Math.abs(d);
    if (!rtf) return new Date(t).toLocaleDateString('fr-FR');
    if (a < 3600) return rtf.format(Math.round(d / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(d / 3600), 'hour');
    if (a < 86400 * 30) return rtf.format(Math.round(d / 86400), 'day');
    if (a < 86400 * 365) return rtf.format(Math.round(d / (86400 * 30)), 'month');
    return rtf.format(Math.round(d / (86400 * 365)), 'year');
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function empty(box, msg) { box.textContent = ''; box.appendChild(el('div', 'vid-empty', msg)); }

  function card(v) {
    var a = el('a', 'vid-card'); a.href = v.url; a.target = '_blank'; a.rel = 'noopener';
    var img = el('img'); img.src = v.thumb; img.alt = ''; img.loading = 'lazy'; img.width = 320; img.height = 180;
    a.appendChild(img); a.appendChild(el('div', 'vid-t', v.title));
    a.appendChild(el('div', 'vid-m', v.channel + ' · ' + ago(v.published)));
    return a;
  }

  var LANGS = [['', 'Toutes'], ['fr', 'Français'], ['en', 'English']];
  function savedLang() { try { var l = localStorage.getItem('vidLang'); return l === 'fr' || l === 'en' ? l : ''; } catch (e) { return ''; } }
  function saveLang(l) { try { localStorage.setItem('vidLang', l); } catch (e) {} }

  fetch('videos.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    var vids = (data && data.videos) || [];
    boxes.forEach(function (box) {
      var limit = parseInt(box.getAttribute('data-limit'), 10) || 12, filter = '', lang = savedLang();
      if (!vids.length) return empty(box, 'Les vidéos arrivent bientôt.');
      var chipsBox = null, grid = el('div', 'vid-grid' + (limit <= 3 ? ' few' : ''));
      function inLang(v) { return !lang || (v.lang || 'en') === lang; }
      function draw() {
        grid.textContent = '';
        var list = vids.filter(function (v) { return inLang(v) && (!filter || v.channel === filter); }).slice(0, limit);
        if (!list.length) { grid.appendChild(el('div', 'vid-empty', 'Aucune vidéo dans cette langue pour le moment.')); return; }
        list.forEach(function (v) { grid.appendChild(card(v)); });
      }
      box.textContent = '';
      if (box.hasAttribute('data-chips')) {
        var langBox = el('div', 'vid-chips'); langBox.setAttribute('role', 'group'); langBox.setAttribute('aria-label', 'Filtrer par langue');
        chipsBox = el('div', 'vid-chips'); chipsBox.setAttribute('role', 'group'); chipsBox.setAttribute('aria-label', 'Filtrer par chaîne');
        var drawChannels = function () {
          chipsBox.textContent = '';
          var names = ['']; vids.forEach(function (v) { if (inLang(v) && names.indexOf(v.channel) < 0) names.push(v.channel); });
          if (names.indexOf(filter) < 0) filter = '';
          names.forEach(function (n) {
            var b = el('button', 'vid-chip', n || 'Toutes les chaînes'); b.type = 'button'; b.setAttribute('aria-pressed', n === filter ? 'true' : 'false');
            b.addEventListener('click', function () {
              filter = n; chipsBox.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw();
            });
            chipsBox.appendChild(b);
          });
        };
        LANGS.forEach(function (l) {
          var b = el('button', 'vid-chip', l[1]); b.type = 'button'; b.setAttribute('aria-pressed', l[0] === lang ? 'true' : 'false');
          b.addEventListener('click', function () {
            lang = l[0]; saveLang(lang);
            langBox.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            drawChannels(); draw();
          });
          langBox.appendChild(b);
        });
        drawChannels();
        box.appendChild(langBox); box.appendChild(chipsBox);
      }
      box.appendChild(grid); draw();
      var more = box.getAttribute('data-more');
      if (more) { var m = el('a', 'vid-more', 'Toutes les vidéos →'); m.href = more; box.appendChild(m); }
    });
  }).catch(function () { boxes.forEach(function (b) { empty(b, 'Les vidéos ne sont pas disponibles pour le moment.'); }); });
})();
