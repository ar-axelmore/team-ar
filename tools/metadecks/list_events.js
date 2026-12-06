// Page https://www.swu-competitivehub.com/tournaments-results/ (choisir « range » = 1 month ou 2 weeks, « All players ») -> slugs des PQ Premier (hors limited/eternal).
// Usage : exécuter via javascript_tool, coller dans slugs.txt, puis `python3 add_events.py new < slugs.txt` (garde les nouveaux, non encore dans tournois_raw.txt).
(()=>[...new Set([...document.querySelectorAll('main a[href*="/event/"]')].map(a=>a.pathname.split('/').filter(Boolean).pop()))].filter(s=>/^planetary-qualifier-\d{4}-/.test(s)).join('\n'))()
