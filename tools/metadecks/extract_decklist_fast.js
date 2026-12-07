// Competitive Hub : ids de décklists -> lignes compactes "id|rang|auteur|leader|base|main|side" via fetch (RSC de la page, ~0,3 s/deck, 100 ids sans souci).
// Carte = 1 lettre de set + 3 chiffres du numéro + quantité (ex. I0042 = IC27_004 x2). Résultat stocké dans window.__d ; le lire par tranches de 900 car. (limite d'affichage ~1000 car. par appel).
// Décodage : python3 decode_fast.py <lignes> -> format de ingest_batch.py.
await (async()=>{const IDS=[/*39802*/];const SM={HMW:'H',JTL:'J',LAW:'L',SEC:'S',ASH:'A',LOF:'O',IC27:'I',SOR:'R',IBH:'B',TWI:'T',SHD:'D'};
const enc=(c,n)=>{const s=SM[c.set];if(!s)return 'X'+c.set+'_'+c.numero+':'+n+';';return s+String(c.numero).padStart(3,'0')+n};
const bal=(t,i)=>{let d=0,s=false;for(let k=i;k<t.length;k++){const ch=t[k];if(s){if(ch=='\\')k++;else if(ch=='"')s=false}else if(ch=='"')s=true;else if(ch=='{')d++;else if(ch=='}'){d--;if(!d)return t.slice(i,k+1)}}};
const out=await Promise.all(IDS.map(async id=>{try{const h=await (await fetch('/decklist/'+id+'/')).text();let t='';const re=/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;let m;while((m=re.exec(h)))t+=JSON.parse(m[1]);
 const a=t.match(/"children":"([^"]+?) · (\d+)(?:st|nd|rd|th) of (\d+) players"/)||[];const j=JSON.parse(bal(t,t.indexOf('{',t.indexOf('"affiche":'))));const d=j.deck||j;
 const L=x=>(Array.isArray(x)?x:[x]).map(q=>enc(q.carte||q,q.quantite||1)).join('');
 return [id,a[2]||'',(a[1]||'').replace(/\|/g,' '),L(d.leader),L(d.base),L(d.deck),L(d.sideboard||[])].join('|')}catch(e){return id+'|ERR '+e}}));
window.__d=out.join('\n');return window.__d.length})()
