<script>(function(){var tb=document.getElementById('arch-body');if(!tb)return;var rows=[].slice.call(tb.rows);rows.forEach(function(r,i){r._i=i});var ths=[].slice.call(document.querySelectorAll('th.sortable')),cur={k:0,d:-1},F={win:false,top:false};
function mark(){ths.forEach(function(t,j){var b=t.textContent.replace(/ [▲▼]$/,'');t.textContent=b+(cur.k===j?(cur.d>0?' ▲':' ▼'):'')})}
function apply(){rows.forEach(function(r){var top=+r.cells[4].dataset.v,win=+r.cells[5].dataset.v;r.style.display=((!F.win||win>=1)&&(!F.top||top>=2))?'':'none'})}
ths.forEach(function(t,j){t.addEventListener('click',function(){if(cur.k===j)cur.d=-cur.d;else{cur.k=j;cur.d=-1}
rows.slice().sort(function(a,b){var u=+a.cells[3+j].dataset.v,v=+b.cells[3+j].dataset.v;return (u-v)*cur.d||a._i-b._i}).forEach(function(r){tb.appendChild(r)});mark()})});
[].slice.call(document.querySelectorAll('.fbtn')).forEach(function(b){b.addEventListener('click',function(){F[b.dataset.f]=!F[b.dataset.f];b.setAttribute('aria-pressed',String(F[b.dataset.f]));apply()})});mark()})();</script>
