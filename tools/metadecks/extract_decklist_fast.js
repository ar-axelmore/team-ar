// Competitive Hub : ids de décklists -> lignes compactes "id|rang|auteur|leader|base|main|side" via fetch (champ "json" = JSON officiel déjà présent dans la page, ~0,3 s/deck).
// Carte = 1 lettre de set + 3 chiffres + quantité (ex. I0042 = IC27_004 x2). Résultat dans window.__d / window.__L (lignes).
// Lancer en tâche de fond (100 ids ≈ 30 s > limite 45 s d'un appel), puis lire par tranches de 5 lignes (limite d'affichage ≈ 1000 car. par appel) :
//   (()=>{const IDS=[...];/*corps ci-dessous, fin :*/ window.__res=[];(async()=>{for(let i=0;i<IDS.length;i+=10)window.__res.push(...await Promise.all(IDS.slice(i,i+10).map(one)));window.__L=window.__res;window.__fin=true})();return 'started'})()
// Puis : window.__L.slice(0,5).join('\n') ... ; écrire dans fast_in.txt ; python3 decode_fast.py fast_in.txt > decks_in.txt ; python3 ingest_batch.py decks_in.txt
// Contrôle de saisie : main = 50 à 63 cartes, side = 10 (somme des quantités) ; ids en erreur : relancer (champ json parfois en référence "$2f" -> géré ci-dessous).
const SM={HMW:'H',JTL:'J',LAW:'L',SEC:'S',ASH:'A',LOF:'O',IC27:'I',SOR:'R',IBH:'B',TWI:'T',SHD:'D'};
const enc=q=>{const m=String(q.id).match(/^([A-Z0-9]+)_(\d{3})$/);return m&&SM[m[1]]?SM[m[1]]+m[2]+q.count:'X'+q.id+':'+q.count+';'};
const bal=(t,i)=>{let d=0,s=false;for(let k=i;k<t.length;k++){const ch=t[k];if(s){if(ch=='\\')k++;else if(ch=='"')s=false}else if(ch=='"')s=true;else if(ch=='{')d++;else if(ch=='}'){d--;if(!d)return t.slice(i,k+1)}}};
const one=async id=>{for(let tr=0;tr<3;tr++){try{const h=await (await fetch('/decklist/'+id+'/')).text();let t='';const re=/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;let m;while((m=re.exec(h)))t+=JSON.parse(m[1]);
 const a=t.match(/"children":"([^"]+?) · (\d+)(?:st|nd|rd|th) of (\d+) players"/)||[];const aff=JSON.parse(bal(t,t.indexOf('{',t.indexOf('"affiche":'))));let js=aff.json;
 const r=String(js).match(/^\$([0-9a-f]+)$/);if(r){const mm=new RegExp(r[1]+':T[0-9a-f]+,\\{').exec(t);js=bal(t,mm.index+mm[0].length-1)}
 const j=JSON.parse(js);const L=x=>(Array.isArray(x)?x:[x]).map(enc).join('');
 return [id,a[2]||'',(a[1]||'').replace(/\|/g,' '),L(j.leader),L(j.base),L(j.deck),L(j.sideboard||[])].join('|')}catch(e){if(tr==2)return id+'|ERR '+e;await new Promise(r=>setTimeout(r,800))}}};
