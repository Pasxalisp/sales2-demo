/* «ΣΤΟΙΧΕΙΑ ΠΕΛΑΤΩΝ» και «ΦΠΑ ΑΝΑ ΠΕΡΙΟΧΗ» (28/12/2026, στη θέση της «Διόρθωση πελάτη»).
   Κανόνας Πασχάλη: στοιχεία πελάτη αλλάζει όποιος έχει το δικαίωμα «Αλλάζει στοιχεία πελάτη» από τον ρόλο του (π.χ. λογιστήριο), στους
   πελάτες που βλέπει· ποσοστά ΦΠΑ ανά περιοχή μόνο ο διαχειριστής· υπόλοιπο όποιος έχει «Διορθώνει υπόλοιπα». Εδώ μόνο οθόνες: όλα τα
   γράφει και τα ελέγχει ο server (org.fixClient, org.saveVat). Τα ποσοστά: js/vat.js. Εμφάνιση: lab/team/team.css. */
(function () {
  const PL = window.PL, O = PL.adapter && PL.adapter.org, me = O && O.me; if (!me || !O.fixClient) return;
  const u = PL.u, esc = u.esc, V = PL.vat, after = PL.teamFigures.after;
  const LENS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  const FIELDS = [['name', 'Επωνυμία', 'w'], ['addr', 'Διεύθυνση', 'w'], ['city', 'Πόλη'], ['zip', 'Τ.Κ.'], ['area', 'Περιοχή'], ['afm', 'ΑΦΜ'], ['t1', 'Τηλέφωνο'], ['t2', 'Κινητό']];
  const LABEL = Object.assign(Object.fromEntries(FIELDS.map(([k, l]) => [k, l])), { vat: 'ΦΠΑ' });
  const ATTR = { zip: 'type="tel" maxlength="6"', afm: 'type="tel"', t1: 'type="tel"', t2: 'type="tel"', city: 'list="fxcity"' };
  const deny = (el) => { el.innerHTML = '<h2>Χωρίς πρόσβαση</h2><p class="mu">Στοιχεία πελατών αλλάζει όποιος έχει το δικαίωμα «Αλλάζει στοιχεία πελάτη».</p>'; };
  const cnt = (n) => n + (n === 1 ? ' πελάτης' : ' πελάτες');
  const num = (v) => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? Math.round(n * 100) / 100 : null; };
  /* όλοι οι πελάτες που βλέπει: {uid: πωλητής, id, c: στοιχεία, who: όνομα πωλητή, s: κείμενο αναζήτησης} */
  const load = () => O.sellers().flatMap((x) => { const src = O.data(x.id); return !src ? [] : Object.entries(src.all('clients')).map(([id, c]) =>
    ({ uid: x.id, id, c, who: x.name, s: u.nn([c.name, c.city].concat(c.alt || []).join(' ')) })); });

  /* ---------- Στοιχεία πελατών ---------- */
  const st = { q: '', uid: '', id: '' };   // μένουν όταν γυρνάς από άλλη σελίδα
  PL.register('fixc', {
    title: 'Στοιχεία πελατών',
    render(el, params) {
      if (PL.perm('cle') < 1) return deny(el);
      el.classList.add('tmpage');
      if (params && params.id) Object.assign(st, { q: '', uid: params.uid, id: params.id });
      return after(el, () => {
        let L = load(), hand = null, open = !st.id;   // hand: ποσοστό με το χέρι στη φόρμα (null = από τον Τ.Κ.) · open: φαίνονται τα αποτελέσματα (κινητό)
        const $ = (s) => el.querySelector(s), cur = () => L.find((x) => x.uid === st.uid && x.id === st.id);
        const cities = [...new Set(L.map((x) => x.c.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'el'));
        el.innerHTML = '<div class="tmhead"><h2>Στοιχεία πελατών</h2></div>' + (L.length ? `<div class="fxcols"><div><label class="fxq">${LENS}<input type="search" id="fxq" placeholder="Όνομα, κωδικός ή ΑΦΜ" aria-label="Αναζήτηση πελάτη" autocomplete="off" value="${esc(st.q)}"></label><div id="fxr"></div></div><div id="fxf"></div></div><datalist id="fxcity">${cities.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`
          : '<p class="mu">Δεν βλέπεις πελάτες. Ο διαχειριστής πρέπει να δώσει στον ρόλο σου και το «Βλέπει πελάτες».</p>');
        if (!L.length) return null;
        const find = (q) => { const W = u.nn(q).split(/\s+/).filter(Boolean), d = u.nn(q).replace(/\s/g, ''); if (d.length < 2) return [];
          return L.filter((x) => W.every((w) => x.s.includes(w)) || (x.c.codes || [x.c.code]).some((k) => k && u.nn(k).startsWith(d)) || (/^\d{3,}$/.test(d) && String(x.c.afm || '').includes(d)))
            .sort((a, b) => String(a.c.name).localeCompare(String(b.c.name), 'el')); };
        const paintList = () => { const R = find(st.q), b = $('#fxr'); b.classList.toggle('shut', !open);
          b.innerHTML = st.q.trim().length < 2 ? (st.id ? '' : `<p class="mu">${cnt(L.length)}. Γράψε όνομα, κωδικό ή ΑΦΜ.</p>`) : R.length ? `<div class="fxb fxl">${R.slice(0, 40).map((x) =>
            `<button data-pick="${esc(x.uid)}|${esc(x.id)}"${x.uid === st.uid && x.id === st.id ? ' class="on"' : ''}><b>${esc(x.c.name)}</b><small>${esc([x.c.city, x.c.code && 'κωδ. ' + x.c.code, x.who].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>${R.length > 40 ? `<p class="mu">και άλλοι ${R.length - 40}, γράψε λίγο ακόμα</p>` : ''}` : '<p class="mu">Κανένας πελάτης.</p>'; };
        /* η φόρμα */
        const val = (k) => { const i = $(`[data-f="${k}"]`); return i ? i.value.trim() : ''; };
        const patch = () => { const c = cur().c, p = {}; FIELDS.forEach(([k]) => { if (val(k) !== String(c[k] || '')) p[k] = val(k); }); if (hand !== (c.vat == null ? null : +c.vat)) p.vat = hand; return p; };
        const vbox = () => { const c = { zip: val('zip'), vat: hand }, v = V.of(c);
          $('#fxv').innerHTML = `<b class="fxp">${v.r}%</b><span><b>${v.hand ? 'ΦΠΑ με το χέρι' : esc(v.zone || 'ΦΠΑ')}</b><small>${v.hand ? `από τον Τ.Κ. βγαίνει ${v.auto}%` : V.zip(c) ? 'μπήκε μόνο του από τον Τ.Κ.' : 'δεν έχει σωστό Τ.Κ., μπαίνει το συνηθισμένο'}</small></span><button type="button" id="fxva">Αλλαγή</button>`;
          $('#fxs').disabled = !Object.keys(patch()).length; };
        const say = (k, v) => (k === 'vat' ? (v === '' ? 'από τον Τ.Κ.' : v + '%') : v === '' ? 'κενό' : v);
        const lastFix = (c) => { if (!c.fx) return ''; const d = new Date(c.fx.at);
          return `<p class="mu fxnote">Τελευταία αλλαγή ${d.getDate()}/${d.getMonth() + 1}, ${esc(c.fx.by)}: ${c.fx.ch.map(([k, a, b]) => esc(`${LABEL[k] || k} ${say(k, a)} → ${say(k, b)}`)).join(' · ')}</p>`; };
        const balance = (x) => { const b = O.data(x.uid).get('balances', x.id) || {};
          return `<details class="fxb fxbal"><summary>Υπόλοιπο <b>${u.money(+b.amount || 0)}</b></summary><p class="mu">${+b.over ? `Υπέρβαση ${u.money(b.over)}. ` : ''}Τα υπόλοιπα τα ενημερώνει αυτόματα το λογιστήριο, εδώ μόνο για διόρθωση λάθους.</p>` +
            `<label>Σωστό υπόλοιπο (€)<input id="fxamt" inputmode="decimal" value="${esc(String(+b.amount || 0).replace('.', ','))}"></label><button id="fxbal">Αποθήκευση υπολοίπου</button>` +
            (O.db ? '' : '<label>Δοκιμή: κατάθεση από το λογιστήριο (€)<input id="fxdep" inputmode="decimal" placeholder="π.χ. 500"></label><button id="fxdepb">Καταχώριση κατάθεσης</button>') + '</details>'; };
        const paintForm = () => { const x = cur(), f = $('#fxf'); if (!x) { f.innerHTML = ''; return; } const c = x.c; hand = c.vat == null ? null : +c.vat;
          f.innerHTML = `<section class="fxb"><div class="fxh"><b>${esc(c.name)}</b><small>${esc([c.code && 'κωδ. ' + c.code, x.who].filter(Boolean).join(' · '))}</small></div>` +
            `<div class="fxg">${FIELDS.map(([k, l, w]) => `<label${w ? ' class="w"' : ''}>${l}<input data-f="${k}" ${ATTR[k] || ''} value="${esc(c[k] || '')}" autocomplete="off"></label>`).join('')}</div><div class="fxv" id="fxv"></div>${lastFix(c)}` +
            `<button class="pri" id="fxs">Αποθήκευση</button></section>` + (PL.perm('bale') >= 1 ? balance(x) : ''); vbox(); };
        const fresh = () => { L = load(); paintList(); paintForm(); };
        paintList(); paintForm();
        el.addEventListener('input', (ev) => { if (ev.target.id === 'fxq') { st.q = ev.target.value; open = true; paintList(); } else if (ev.target.dataset.f) vbox(); });
        el.addEventListener('click', async (ev) => {
          const pick = ev.target.closest('[data-pick]');
          if (pick) { const [uid, id] = pick.dataset.pick.split('|');
            if (cur() && Object.keys(patch()).length && !(await PL.dlg.confirm('Οι αλλαγές στον «' + cur().c.name + '» δεν αποθηκεύτηκαν. Να τις αφήσω;', 'Ναι, άλλος πελάτης', 'Πίσω'))) return;
            Object.assign(st, { uid, id }); open = false; paintList(); paintForm(); return; }
          const id = ev.target.id, x = cur(); if (!x) return;
          if (id === 'fxva') { const a = V.of({ zip: val('zip') }).auto, R = [...new Set([+V.table().base].concat(V.table().zones.map((z) => +z.r), 0))].sort((p, q) => q - p);
            const set = (v) => () => { hand = v; vbox(); }, on = (v) => (hand === v ? '✓' : '·');
            PL.menu.open('ΦΠΑ πελάτη', [{ e: on(null), label: 'Από τον Τ.Κ.', d: `τώρα ${a}%`, fn: set(null) }].concat(R.map((r) => ({ e: on(r), label: r + '%', d: r ? 'με το χέρι' : 'χωρίς ΦΠΑ', fn: set(r) })))); return; }
          if (id === 'fxs') { const p = patch();
            if ('name' in p && !p.name) { PL.dlg.toast('Η επωνυμία δεν μένει κενή'); return; }
            if (p.zip && !V.zip(p)) { PL.dlg.toast('Ο Τ.Κ. έχει 5 ψηφία'); return; }
            if (p.city) p.city = cities.find((z) => u.nn(z) === u.nn(p.city)) || p.city;   // ίδια πόλη, ίδια γραφή: αλλιώς ο πελάτης χάνεται από την πόλη του στα προγράμματα
            ev.target.disabled = true;
            try { await O.fixClient(x.uid, x.id, { client: p }); PL.dlg.toast('Αποθηκεύτηκε'); fresh(); } catch (e) { PL.dlg.toast(e.message || 'Δεν αποθηκεύτηκε'); vbox(); } return; }
          if (id === 'fxbal' || id === 'fxdepb') { const b = O.data(x.uid).get('balances', x.id) || {}, dep = id === 'fxdepb', v = num($(dep ? '#fxdep' : '#fxamt').value), was = +b.amount || 0;
            if (v == null || (dep && v <= 0)) { PL.dlg.toast('Γράψε ποσό'); return; }
            const amount = dep ? Math.round((was - v) * 100) / 100 : v, over = Math.max(0, Math.round(((+b.over || 0) - (was - amount)) * 100) / 100);
            if (!dep && !(await PL.dlg.confirm('Να γίνει το υπόλοιπο του «' + x.c.name + '» ' + u.money(amount) + ';', 'Ναι, διόρθωση'))) return;
            try { await O.fixClient(x.uid, x.id, { balance: { amount, over, d: u.today() } }); PL.dlg.toast(dep ? `Κατάθεση ${u.money(v)} · υπόλοιπο ${u.money(amount)}` : 'Το υπόλοιπο διορθώθηκε'); fresh(); } catch (e) { PL.dlg.toast(e.message || 'Δεν αποθηκεύτηκε'); } }
        });
        return null;
      });
    },
  });

  /* ---------- ΦΠΑ ανά περιοχή ---------- */
  const zipText = (z) => 'Τ.Κ. ' + String(z).replace(/\d+/g, (n) => n.padEnd(5, 'x'));   // «82» → «Τ.Κ. 82xxx»
  PL.register('vatz', {
    title: 'ΦΠΑ ανά περιοχή',
    render(el) {
      if (PL.perm('cle') < 1) return deny(el);
      el.classList.add('tmpage');
      return after(el, () => {
        const L = load(), ADMIN = !!me.admin && !!O.saveVat; let ed = null;   // ed: ο πίνακας που γράφεται (μόνο ο διαχειριστής)· was = η ημερομηνία του πριν
        const $ = (s) => el.querySelector(s), today = u.today();
        const card = (t) => { const n = {}; let hands = 0; L.forEach((x) => { const v = V.of(x.c, null, t); if (v.hand) hands++; else n[v.zone] = (n[v.zone] || 0) + 1; });
          const row = (b, s, r, g) => `<div class="fxz"><span><b>${esc(b)}</b><small>${esc(s)}</small></span><b class="fxzp${g ? ' g' : ''}">${r}%</b></div>`;
          return `<section class="fxb fxl">${row('Όλη η υπόλοιπη Ελλάδα', cnt(n[''] || 0), t.base, 1)}${t.zones.map((z) => row(z.n, zipText(z.z) + (n[z.n] ? ' · ' + cnt(n[z.n]) : ''), z.r)).join('')}${hands ? `<div class="fxz"><span><small>${hands === 1 ? '1 πελάτης έχει' : hands + ' πελάτες έχουν'} ποσοστό με το χέρι</small></span></div>` : ''}</section>` +
            `<p class="mu fxnote">Ισχύει από ${esc(u.fd(t.from))}${t.src ? ' · ' + esc(t.src) : ''}</p>${ADMIN ? `<button data-ed="${esc(t.from)}"${t.from <= today ? ' class="pri"' : ''}>${t.from <= today ? 'Αλλαγή ποσοστού' : 'Διόρθωση ή ακύρωση'}</button>` : ''}`; };
        const form = () => `<section class="fxb fxe"><div class="fxz"><span><b>Όλη η υπόλοιπη Ελλάδα</b></span><label class="fxpc"><input id="vzb" type="number" inputmode="decimal" value="${ed.base}" aria-label="Ποσοστό">%</label></div>` +
          ed.zones.map((z, i) => `<div class="fxz" data-i="${i}"><span><input data-zf="n" value="${esc(z.n)}" placeholder="Όνομα περιοχής" aria-label="Περιοχή"><input data-zf="z" value="${esc(z.z)}" placeholder="Τ.Κ., π.χ. 84" aria-label="Τ.Κ."></span><label class="fxpc"><input data-zf="r" type="number" inputmode="decimal" value="${z.r}" aria-label="Ποσοστό">%</label><button class="fxx" data-zx="${i}" aria-label="Αφαίρεση περιοχής">✕</button></div>`).join('') +
          `<button id="vza">+ Περιοχή</button><div class="fxg"><label>Ισχύει από<input type="date" id="vzd" value="${esc(ed.from)}"></label><label>Πού το λέει<input id="vzs" value="${esc(ed.src || '')}" placeholder="π.χ. εγκύκλιος"></label></div>` +
          `<p class="mu">Τ.Κ.: «84» πιάνει όλους τους 84xxx. Πολλοί με κόμμα, διαστήματα με παύλα, εξαιρέσεις με «εκτός».</p><div class="fxact"><button class="pri" id="vzok">Αποθήκευση</button><button id="vzno">Άκυρο</button>${ed.was > today ? '<button class="dn" id="vzdel">Να μη γίνει η αλλαγή</button>' : ''}</div></section>`;
        const paint = () => { const T = V.table(), next = V.list().filter((x) => x.from > today), bad = V.check(L);
          el.innerHTML = '<div class="tmhead"><h2>ΦΠΑ ανά περιοχή</h2><p class="mu">Ο πελάτης παίρνει ποσοστό από τον Τ.Κ. του.</p></div>' + (ed ? form() : card(T) + next.map((t) => `<h3 class="fxsub">Από ${esc(u.fd(t.from))}</h3>` + card(t)).join('') +
            `<h3 class="fxsub">Θέλουν έλεγχο (${bad.length})</h3>` + (bad.length ? `<div class="fxb fxl">${bad.map((x) => `<button data-pick="${esc(x.uid)}|${esc(x.id)}"><b>${esc(x.c.name)}</b><small>${esc([x.c.city, x.c.zip ? 'Τ.Κ. ' + x.c.zip : '', x.who].filter(Boolean).join(' · '))}</small><small class="dn">${esc(x.why)}</small></button>`).join('')}</div>` : '<p class="mu">Κανένας.</p>')); };
        /* ό,τι γράφει η φόρμα → ο πίνακας· λάθος → μήνυμα */
        const read = () => { ed.base = num($('#vzb').value); ed.from = $('#vzd').value; ed.src = $('#vzs').value.trim();
          el.querySelectorAll('[data-i]').forEach((d) => { const z = ed.zones[+d.dataset.i], f = (k) => d.querySelector(`[data-zf="${k}"]`).value.trim(); z.n = f('n'); z.z = f('z'); z.r = num(f('r')); }); };
        const wrong = () => { const pc = (r) => r != null && r >= 0 && r <= 30, z = ed.zones.find((x) => !x.n || !V.valid(x.z) || !pc(x.r)), names = ed.zones.map((x) => x.n);
          return !pc(ed.base) ? 'Γράψε το ποσοστό για την υπόλοιπη Ελλάδα' : z ? (!z.n ? 'Μια περιοχή δεν έχει όνομα' : !V.valid(z.z) ? `Δεν διαβάζω τους Τ.Κ. στο «${z.n}»` : `Γράψε το ποσοστό στο «${z.n}»`)
            : new Set(names).size < names.length ? 'Δύο περιοχές έχουν το ίδιο όνομα' : !/^\d{4}-\d\d-\d\d$/.test(ed.from) || ed.from < V.list()[0].from ? 'Γράψε από πότε ισχύει (όχι πριν από ' + u.fd(V.list()[0].from) + ')' : ''; };
        const save = async (v, msg, yes) => { if (!(await PL.dlg.confirm(msg, yes))) return; try { await O.saveVat({ v }); ed = null; PL.dlg.toast('Αποθηκεύτηκε'); paint(); scrollTo(0, 0); } catch (e) { PL.dlg.toast(e.message || 'Δεν αποθηκεύτηκε'); } };
        paint();
        el.addEventListener('click', async (ev) => {
          const t = ev.target.closest('button'); if (!t) return;
          if (t.dataset.pick) { const [uid, id] = t.dataset.pick.split('|'); PL.nav.push('fixc', { uid, id }); return; }
          if (!ADMIN) return;
          if (t.dataset.ed) { const x = V.list().find((z) => z.from === t.dataset.ed); ed = JSON.parse(JSON.stringify(x)); ed.was = x.from; if (x.from <= today) ed.from = today; paint(); return; }
          if (!ed) return;
          if (t.id === 'vzno') { ed = null; paint(); return; }
          if (t.id === 'vza') { read(); ed.zones.push({ n: '', z: '', r: ed.zones.length ? ed.zones[0].r : 17 }); paint(); return; }
          if (t.dataset.zx) { read(); ed.zones.splice(+t.dataset.zx, 1); paint(); return; }
          const rest = (f) => V.list().filter((x) => x.from !== f && !(ed.was > today && x.from === ed.was));   // η μελλοντική που διορθώνεται φεύγει από την παλιά της ημερομηνία
          if (t.id === 'vzdel') { save(rest(''), `Να μη γίνει η αλλαγή που ήταν για ${u.fd(ed.was)};`, 'Ναι, ακύρωσέ την'); return; }
          if (t.id === 'vzok') { read(); const w = wrong(); if (w) { PL.dlg.toast(w); return; }
            const { was, ...x } = ed, n = L.filter((y) => V.of(y.c, x.from).r !== V.of(y.c, null, x).r).length;
            save(rest(x.from).concat(x).sort((p, q) => (p.from < q.from ? -1 : 1)), `Από ${u.fd(x.from)} αλλάζει το ΦΠΑ σε ${cnt(n)}. Να αποθηκευτεί;`, 'Ναι, αποθήκευση'); }
        });
        return PL.store.on('vat', () => { if (!ed) paint(); });
      });
    },
  });
})();
