// Competitive Hub : ids de décklists -> lignes "id|EVENT|AAAA-MM-JJ|auteur|rang|joueurs|leader|base|main|side" (JSON officiel "Copy JSON", fidèle à 100 %).
// Usage : mettre les ids (liens "See list" de la page événement) dans IDS, exécuter via javascript_tool sur une page swu-competitivehub.com,
//         copier la sortie dans <work>/decks_in.txt puis `python3 ingest_batch.py <work>/decks_in.txt`.  ~1 s par deck ; 15 ids max par appel.
await (async()=>{const IDS=[/*39987,39988*/];const out=[];const M={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
for(const id of IDS){const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-9999px;width:1200px;height:900px';fr.src='/decklist/'+id+'/';document.body.appendChild(fr);
 await new Promise(r=>fr.onload=r);let cap=null,btn=null;
 for(let k=0;k<30&&!btn;k++){await new Promise(r=>setTimeout(r,300));btn=[...fr.contentDocument.querySelectorAll('button')].find(b=>/Copy JSON/i.test(b.innerText))}
 if(!btn){out.push(id+'|NOBTN');fr.remove();continue}
 const t=fr.contentDocument.querySelector('main').innerText;
 const e=t.match(/QUALIFIER (.+?)\s*\n\s*· ([A-Z]{3}) (\d+), (\d{4})/)||[]; const a=t.match(/\n(.+?) · (\d+)(?:st|nd|rd|th) of (\d+) players/)||[];
 const date=e[4]?`${e[4]}-${String(M[e[2]]).padStart(2,'0')}-${String(e[3]).padStart(2,'0')}`:'';
 fr.contentWindow.navigator.clipboard.writeText=async x=>{cap=x};btn.click();await new Promise(r=>setTimeout(r,500));
 if(!cap){out.push(id+'|NOCAP');fr.remove();continue}
 const j=JSON.parse(cap);const f=z=>(Array.isArray(z)?z:[z]).map(q=>(q.id||q.card?.id)+':'+(q.count||1)).join(' ');
 out.push([id,e[1]||'',date,a[1]||'',a[2]||'',a[3]||'',f(j.leader),f(j.base),f(j.deck||j.main||[]),f(j.sideboard||j.side||[])].join('|'));fr.remove()}
return out.join('\n')})()
