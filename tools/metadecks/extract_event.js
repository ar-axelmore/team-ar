// Competitive Hub : slugs -> blocs tournois_raw (+ "@ids" des décklists) via fetch (rapide, sans iframe : les iframes gèlent Chrome). 19 événements en < 5 s.
// Résultat dans window.__o ; lire par tranches de 900 car. (limite d'affichage ≈ 1000 car. par appel), puis fichier -> python3 add_events.py add events_in.txt
await (async()=>{const S=[/*'planetary-qualifier-2026-12-06-...'*/];
const res=await Promise.all(S.map(async slug=>{const h=await (await fetch('/event/'+slug+'/')).text();const d=new DOMParser().parseFromString(h,'text/html');const m=d.querySelector('main');const t=m.textContent;const g=r=>(t.match(r)||[])[1]||'';
const nom=d.querySelector('h1').textContent.replace(/^Planetary Qualifier\s*/,'').replace(/(France|Germany|Spain|Italy|Belgium|United Kingdom|Czechia|Greece|Mexico|Philippines|Canada|United States)$/,'').trim();
const date=g(/Date(\d{4}\/\d\d\/\d\d)/).replace(/\//g,'-'),pl=g(/·(\d+) players/),top=+g(/Swiss \+ Top ?(\d+)/),type=g(/Type(.+?)·/),set=g(/Set ([A-Z0-9]+?)Location/);
let out=`#${nom}|${date}|${pl}|${top}|${slug}   <!--${type.trim()}|${set}-->`;const ids=[];const seen=new Set();
[...m.querySelectorAll('a[href*="/decklist/"]')].forEach(a=>{const tr=a.closest('tr');if(!tr)return;const r=+(tr.textContent.match(/^\s*(\d+)/)||[])[1];if(r&&r<=top&&!seen.has(r)){seen.add(r);out+=`\n${r} ${a.textContent.replace(/ - See list\s*$/,'').trim()}`;ids.push(a.getAttribute('href').split('/').filter(Boolean).pop())}});
return out+'\n@'+ids.join(',')}));window.__o=res.join('\n');return window.__o.length})()
