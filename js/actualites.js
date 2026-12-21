/* Page Actualités : filtre des articles par type (ajouté à partir des lignes du tableau, qui restent la source des données). */
(function () {
  var table = document.querySelector('#articles table');
  if (!table) return;
  var rows = [].slice.call(table.querySelectorAll('tbody tr'));
  var types = [];
  rows.forEach(function (r) { var b = r.querySelector('.type-badge'); if (b && types.indexOf(b.textContent.trim()) < 0) types.push(b.textContent.trim()); });
  if (types.length < 2) return;
  var box = document.createElement('div'); box.className = 'art-filters'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Filtrer les articles par type');
  function btn(label) { var b = document.createElement('button'); b.type = 'button'; b.className = 'art-chip'; b.textContent = label; b.setAttribute('aria-pressed', 'false'); return b; }
  var all = btn('Tous'); all.setAttribute('aria-pressed', 'true'); box.appendChild(all);
  types.forEach(function (t) { box.appendChild(btn(t)); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var t = b === all ? '' : b.textContent;
    [].forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    rows.forEach(function (r) { var bd = r.querySelector('.type-badge'); r.hidden = !!t && !(bd && bd.textContent.trim() === t); });
  });
  table.parentNode.insertBefore(box, table);
})();
