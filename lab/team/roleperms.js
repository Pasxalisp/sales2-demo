/* «Δικαιώματα ρόλων» (29/11/2026): τι βλέπει και τι κάνει κάθε ρόλος. ΜΟΝΟ ο διαχειριστής (αυστηρά, απόφαση Πασχάλη).
   Ο κατάλογος (δικαιώματα, επιλογές, κλειδωμένα, «σύντομα»): js/perms.js. Οι τιμές και ο κανόνας: ο server
   (PL.adapter.org.rolePerms: matrix() · save(αλλαγές) · reset()). Οι αλλαγές μαζεύονται και αποθηκεύονται με κουμπί, με
   ερώτηση πριν· γράφονται στο ιστορικό (αναίρεση από το «Ιστορικό αλλαγών»). Εμφάνιση: lab/team/team.css («Δικαιώματα ρόλων»). */
(function () {
  const PL = window.PL, O = PL && PL.adapter && PL.adapter.org, P = window.PL_PERMS; if (!O || !O.me || !O.rolePerms || !P) return;
  const esc = PL.u.esc, me = O.me;
  const COLS = P.ROLES.concat([P.ADMIN]);
  const KEY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const st = { role: 'sales' };

  PL.register('roleperms', {
    title: 'Δικαιώματα ρόλων',
    render(el) {
      el.classList.add('tmpage', 'rppage');
      if (!me.admin) { el.innerHTML = '<h2>Χωρίς πρόσβαση</h2><p class="mu">Τα δικαιώματα ρόλων τα αλλάζει μόνο ο διαχειριστής.</p>'; return; }
      let M = O.rolePerms.matrix(), ch = {}, busy = false;
      const val = (r, k) => (ch[r] && k in ch[r] ? ch[r][k] : M[r][k]);
      const nCh = () => Object.values(ch).reduce((a, L) => a + Object.keys(L).length, 0);
      const name = (r) => (COLS.find((c) => c[0] === r) || ['', r])[1];
      /* μία γραμμή δικαιώματος για τον ρόλο που φαίνεται */
      function item(x) {
        const r = st.role, L = P.locked(r, x.k), v = L !== null ? L : val(r, x.k), soon = x.soon;
        if (L !== null) return `<div class="rpit rplk"><div class="rpt">${LOCK}<b>${esc(x.t)}</b><span class="rpv">${esc(x.o[L])}</span></div><p class="mu">${esc(x.lock.why || 'Κλειδωμένο.')}</p></div>`;
        const dirty = ch[r] && x.k in ch[r];
        const off = (i) => soon === true ? i > 0 : typeof soon === 'number' && i >= soon;
        return `<div class="rpit${dirty ? ' rpch' : ''}"><div class="rpt"><b>${esc(x.t)}</b>${dirty ? '<span class="rptag ch">άλλαξε</span>' : ''}${soon ? '<span class="rptag">σύντομα</span>' : ''}</div><p class="mu">${esc(x.d)}</p>` +
          `<div class="rpops" role="radiogroup" aria-label="${esc(x.t)}">${x.o.map((t, i) => `<button role="radio" aria-checked="${i === v}" class="${i === v ? 'on' : ''}" data-k="${esc(x.k)}" data-v="${i}"${off(i) ? ' disabled title="Σύντομα"' : ''}>${esc(t)}</button>`).join('')}</div>` +
          (x.need && v && !val(r, x.need) ? `<p class="rpneed">Θέλει και «${esc(P.BY[x.need].t)}», αλλιώς δεν βλέπει κανέναν.</p>` : '') +
          (soon ? `<p class="mu rpsoon">${soon === true ? 'Δεν δουλεύει ακόμα· έρχεται με το επόμενο κομμάτι.' : esc(x.o.slice(soon).join(', ')) + ': σύντομα· μέχρι τότε μετράει «' + esc(x.o[soon - 1]) + '».'}</p>` : '') + '</div>';
      }
      /* όλοι οι ρόλοι σε έναν πίνακα (μόνο ανάγνωση) */
      const summary = () => `<div class="rpsum"><table><thead><tr><th>Δικαίωμα</th>${COLS.map(([, t]) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>` +
        P.ITEMS.map((x) => `<tr><td>${esc(x.t)}</td>${COLS.map(([r]) => { const L = P.locked(r, x.k), v = L !== null ? L : val(r, x.k); return `<td class="${v ? '' : 'rp0'}">${L !== null ? '🔒 ' : ''}${esc(x.o[v])}</td>`; }).join('')}</tr>`).join('') +
        '</tbody></table></div><p class="mu">🔒 = κλειδωμένο (κανόνας που δεν αλλάζει). Ο διαχειριστής παίρνει ό,τι πλατύτερο από τον ρόλο του και τη στήλη «Διαχειριστής».</p>';
      function paint() {
        const n = nCh(), y = scrollY;
        el.innerHTML = `<div class="tmhead"><h2><span class="rpic">${KEY}</span>Δικαιώματα ρόλων</h2><p class="mu">Τα αλλάζει μόνο ο διαχειριστής. Ισχύουν για όλη την επιχείρηση.</p></div>` +
          `<div class="rproles" role="tablist">${COLS.map(([r, t]) => `<button role="tab" aria-selected="${r === st.role}" class="${r === st.role ? 'on' : ''}" data-r="${r}">${esc(t)}${ch[r] && Object.keys(ch[r]).length ? ' •' : ''}</button>`).join('')}<button role="tab" aria-selected="${st.role === 'sum'}" class="${st.role === 'sum' ? 'on' : ''}" data-r="sum">Σύνοψη</button></div>` +
          (st.role === 'sum' ? summary() : (st.role === 'admin' ? '<p class="mu rpnote">Ο διαχειριστής είναι επιπλέον του ρόλου του (π.χ. Πωλητής και διαχειριστής): εδώ ό,τι παίρνει παραπάνω.</p>' : '') +
            P.GROUPS.map(([g, L]) => `<h3 class="rpg">${esc(g)}</h3>` + L.map(([k]) => item(P.BY[k])).join('')).join('')) +
          `<div class="rpbar"><button class="pri" id="rpsave"${n && !busy ? '' : ' disabled'}>Αποθήκευση αλλαγών${n ? ' (' + n + ')' : ''}</button>${n ? '<button id="rpundo">Άκυρο</button>' : ''}</div>` +
          `<p class="rplinks">${O.history && PL.pages.history ? '<button id="rphis">Ιστορικό αλλαγών</button>' : ''}<button id="rprst">Επαναφορά αρχικών</button></p>` +
          (O.db ? '' : '<p class="mu tmfoot">Δοκιμαστική έκδοση: οι αλλαγές μένουν σε αυτή τη συσκευή.</p>');
        scrollTo(0, y);
      }
      paint();
      el.addEventListener('click', async (ev) => {
        const t = ev.target.closest('button'); if (!t || t.disabled) return;
        if (t.dataset.r) { st.role = t.dataset.r; paint(); scrollTo(0, 0); return; }
        if (t.dataset.k) { const r = st.role, k = t.dataset.k, v = +t.dataset.v; ch[r] = ch[r] || {};
          if (v === M[r][k]) delete ch[r][k]; else ch[r][k] = v; if (!Object.keys(ch[r]).length) delete ch[r]; paint(); return; }
        if (t.id === 'rpundo') { ch = {}; paint(); return; }
        if (t.id === 'rphis') { PL.nav.push('history'); return; }
        if (t.id === 'rpsave') {
          const L = []; Object.entries(ch).forEach(([r, X]) => Object.entries(X).forEach(([k, v]) => L.push('• ' + name(r) + ': ' + P.BY[k].t + ' → ' + P.BY[k].o[v])));
          if (!(await PL.dlg.confirm('Σίγουρα; Αλλάζουν τα δικαιώματα για όλους τους χρήστες με αυτούς τους ρόλους:\n' + L.join('\n'), 'Ναι, αποθήκευση'))) return;
          busy = true; paint();
          try { await O.rolePerms.save(ch); M = O.rolePerms.matrix(); ch = {}; PL.dlg.toast('Αποθηκεύτηκε· ισχύει από την επόμενη κίνηση κάθε χρήστη'); }
          catch (e) { PL.dlg.toast(e.message || 'Δεν αποθηκεύτηκε'); }
          busy = false; paint(); return;
        }
        if (t.id === 'rprst') {
          if (!(await PL.dlg.confirm('Να γυρίσουν όλα τα δικαιώματα ρόλων στις αρχικές τιμές; (Γράφεται στο ιστορικό, γυρνά πίσω με αναίρεση.)', 'Ναι, επαναφορά'))) return;
          try { await O.rolePerms.reset(); M = O.rolePerms.matrix(); ch = {}; PL.dlg.toast('Έγινε επαναφορά'); } catch (e) { PL.dlg.toast(e.message || 'Δεν έγινε'); }
          paint();
        }
      });
    },
  });
})();
