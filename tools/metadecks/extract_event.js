// Competitive Hub : slugs d'événements (PQ Premier) -> blocs au format tournois_raw.txt + ligne "@ids" (ids de décklists du top cut, par rang).
// Usage : mettre les slugs dans SLUGS, exécuter via javascript_tool sur une page swu-competitivehub.com (≈12 événements par appel), coller le résultat dans <work>/events_in.txt,
//         puis `python3 add_events.py events_in.txt` (ajoute les blocs à tournois_raw.txt et sort la liste des décklists à récupérer).
await (async()=>{const SLUGS=[/*'planetary-qualifier-2026-11-29-city-comics-leipzig'*/];const res=[];
for(const slug of SLUGS){const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-9999px;width:1200px;height:900px';fr.src='/event/'+slug+'/';document.body.appendChild(fr);
 await new Promise(r=>fr.onload=r);let t='';
 for(let k=0;k<30;k++){await new Promise(r=>setTimeout(r,300));const m=fr.contentDocument.querySelector('main');t=m?m.innerText:'';if(/Results\s+Results/.test(t)||/No results/i.test(t))break}
 const g=r=>(t.match(r)||[])[1]||'';
 const nom=fr.contentDocument.querySelector('h1').innerText.replace(/^Planetary Qualifier\s*/,'').trim();
 const date=g(/DATE\s+(\d{4}\/\d\d\/\d\d)/).replace(/\//g,'-'); const pl=g(/·(\d+) players/); const top=+g(/Swiss \+ Top ?(\d+)/);
 const type=g(/TYPE\s+(.+?)·/), set=g(/·\s*Set (\w+)/);
 let out=`#${nom}|${date}|${pl}|${top}|${slug}   <!--${type.trim()}|${set}-->`;
 const re=/^(\d+)\s*\n\s*\n?\s*(.+?) - See list/gm; let m;
 while((m=re.exec(t))) if(+m[1]<=top) out+=`\n${m[1]} ${m[2]}`;
 const ids=[...fr.contentDocument.querySelectorAll('main a[href*="/decklist/"]')].map(a=>a.getAttribute('href').split('/').filter(Boolean).pop()).slice(0,top);
 res.push(out+'\n@'+ids.join(',')); fr.remove()}
return res.join('\n')})()
