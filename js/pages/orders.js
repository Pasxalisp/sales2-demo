/* «Παραγγελίες»: λίστα όπως η «Κατάσταση παραστατικών» του orders (Ημερομηνία, Πελάτης, Ποσότητα, Καθαρή αξία, Σύνολο, Κατάσταση)
   με φίλτρα κατάστασης/πελάτη και «Νέα παραγγελία». Η παραγγελία ανοίγει σε όλη την οθόνη. Δεν υπάρχει αποστολή στο orders. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, esc = u.esc, O = () => PL.orders;
  const FK = 'pl.ordersFilter';
  PL.register('orders', {
    title: 'Παραγγελίες',
    render(el) {
      let f = 'all'; try { f = localStorage.getItem(FK) || 'all'; } catch (e) { /* τίποτα */ }
      el.innerHTML = `<div class="page-head"><h1>🛒 Παραγγελίες</h1><button class="pri" id="onew">+ Νέα παραγγελία</button></div>
        <div class="ol-f"><span class="seg" id="ost">${[['all', 'Όλες'], ['draft', O().ST.draft], ['ready', O().ST.ready], ['locked', O().ST.locked]].map(([k, t]) => `<button data-f="${k}">${t}</button>`).join('')}</span>
          <input id="oq" placeholder="Πελάτης…" aria-label="Αναζήτηση πελάτη" autocomplete="off"></div>
        <div id="obody"></div><p class="mu f">Εδώ ετοιμάζεις την παραγγελία. Δεν στέλνεται πουθενά: με το «Κείμενο για το orders» την περνάς εσύ στο σύστημα.</p>`;
      ['orders', 'clients', 'prospects', 'ocat', 'items'].forEach((c) => S.use(c));
      const paint = () => {
        el.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === f));
        const q = u.nn(el.querySelector('#oq').value || '').trim();
        const E = Object.entries(S.all('orders')).map(([k, o]) => ({ k, o, c: M.byId(o.cid) }))
          .filter((x) => (f === 'all' || O().status(x.o) === f) && (!q || u.nn((x.c ? x.c.name + ' ' + (x.c.code || '') : x.o.name || '')).includes(q)))
          .sort((a, b) => String(b.o.date || '').localeCompare(String(a.o.date || '')) || String(b.o.ts || '').localeCompare(String(a.o.ts || '')));
        el.querySelector('#obody').innerHTML = E.length ? `<div class="ol-tb"><table class="od-t ol-t"><thead><tr><th style="width:96px">Ημερ/νία</th><th>Πελάτης</th><th class="num" style="width:80px">Ποσότητα</th><th class="num" style="width:110px">Καθαρή αξία</th><th class="num" style="width:110px">Σύνολο</th><th style="width:150px">Κατάσταση</th></tr></thead><tbody>` +
          E.map(({ k, o, c }) => { const s = O().sums(o.lines);
            return `<tr data-oo="${esc(k)}"><td>${esc(u.fd(o.date))}</td><td>${PL.prospects.tag(c)}${esc(c ? (c.code ? c.code + ' | ' : '') + c.name : o.name || '—')}</td><td class="num">${s.q}${s.g ? ' +' + s.g : ''}</td><td class="num">${u.money(s.n)}</td><td class="num"><b>${u.money(s.t)}</b></td><td>${O().badge(o)}</td></tr>`; }).join('') + '</tbody></table></div>'
          : `<p class="mu">${Object.keys(S.all('orders')).length ? 'Καμία παραγγελία με αυτά τα φίλτρα.' : 'Δεν υπάρχουν παραγγελίες ακόμα.'}</p>`;
      };
      paint(); const off = S.on('orders', paint);
      el.querySelector('#oq').addEventListener('input', paint);
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { f = b.dataset.f; try { localStorage.setItem(FK, f); } catch (er) { /* τίποτα */ } paint(); return; }
        if (e.target.closest('#onew')) { PL.nav.push('order', {}); return; }
        const o = e.target.closest('[data-oo]'); if (o) PL.nav.push('order', { id: o.dataset.oo }); });
      return off;
    },
  });
})();
