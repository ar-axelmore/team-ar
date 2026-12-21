/* Accueil : prochains évènements + date de mise à jour, lus dans swu_events_data.json (rien n'est écrit en dur). */
(function () {
  var box = document.getElementById('next-events');
  var upd = document.querySelectorAll('[data-events-updated]');
  var KIND = { weekly: 'Weekly', showdown: 'Store Showdown', planetary: 'Planetary Qualifier', sector: 'Sector Qualifier', regional: 'Regional Qualifier', galactic: 'Galactic Championship', prerelease: 'Avant-première' };
  var BIG = { planetary: 1, sector: 1, regional: 1, galactic: 1 };

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function when(e) {
    var d = new Date(e.date + 'T12:00:00'); if (isNaN(d)) return e.date;
    var o = { weekday: 'long', day: 'numeric', month: 'long' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    var s = d.toLocaleDateString('fr-FR', o); return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function item(kicker, e) {
    var it = el('span', 'next-item');
    it.appendChild(el('span', 'next-kicker', kicker));
    it.appendChild(el('span', 'next-name', (KIND[e.type] ? KIND[e.type] + ' · ' : '') + e.name));
    var where = [e.shop_or_organizer, e.location].filter(Boolean).join(', ');
    it.appendChild(el('span', 'next-when', when(e) + (where ? ' · ' + where : '')));
    return it;
  }

  fetch('swu_events_data.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    if (data && data.meta && data.meta.last_updated) {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data.meta.last_updated);
      if (m) upd.forEach(function (n) { n.textContent = 'Mis à jour le ' + m[3] + '/' + m[2] + '/' + m[1]; });
    }
    if (!box) return;
    var t = today();
    var next = (data.events || []).filter(function (e) { return e.date >= t && e.type !== 'release' && e.type !== 'training'; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    if (!next.length) return;
    box.appendChild(item('Prochain évènement', next[0]));
    var big = next.filter(function (e) { return BIG[e.type]; })[0];
    if (big && big !== next[0]) box.appendChild(item('Prochain qualifier', big));
    box.appendChild(el('span', 'next-all', 'Toutes les dates →'));
    box.hidden = false;
  }).catch(function () { /* la carte reste masquée */ });
})();
