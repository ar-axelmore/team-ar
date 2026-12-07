<script>(function(){var tb=document.getElementById('arch-body');if(!tb)return;var rows=[].slice.call(tb.rows);rows.forEach(function(r,i){r._i=i});var ths=[].slice.call(document.querySelectorAll('th.sortable')),cur={k:0,d:-1};
function mark(){ths.forEach(function(t,j){var b=t.textContent.replace(/ [▲▼]$/,'');t.textContent=b+(cur.k===j?(cur.d>0?' ▲':' ▼'):'')})}
ths.forEach(function(t,j){t.addEventListener('click',function(){if(cur.k===j)cur.d=-cur.d;else{cur.k=j;cur.d=-1}
rows.slice().sort(function(a,b){var u=+a.cells[3+j].dataset.v,v=+b.cells[3+j].dataset.v;return (u-v)*cur.d||a._i-b._i}).forEach(function(r){tb.appendChild(r)});mark()})});mark()})();</script>
