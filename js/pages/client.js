/* Καρτέλα πελάτη (διάταξη 28/12/2026). Πάνω το όνομα με Κλήση / Οδηγίες / Παραγγελία, από κάτω: κατάσταση (SOS, Τεχνικός, Σεμινάριο,
   Καμπάνια) → νούμερα → «Δουλεύει ήδη» → νέα επαφή → ιστορικό (τα σχόλια, τέρμα κάτω). Στη μεγάλη οθόνη δύο στήλες: αριστερά η
   επαφή, δεξιά τα νούμερα (css/client.css, .cvg). Οι πίνακες είναι γραμμές που ανοίγουν με πάτημα.
   Η φόρμα χτίζεται μία φορά, για να μη χάνεται ό,τι γράφεις όταν ανανεώνονται τα δεδομένα· τα υπόλοιπα ξαναζωγραφίζονται. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, D = PL.dlg, esc = u.esc, money = u.money, db = () => PL.adapter.db;
  const COLS = ['clients', 'prospects', 'notes', 'sos', 'tech', 'treq', 'treqstat', 'tnotes', 'balances', 'seminars', 'campaigns', 'xout', 'ndfix', 'deals', 'dealmsg', 'brands', 'cats', 'items', 'orders', 'plans'];
  const day = (d) => esc(u.fd(d)), dm = (d) => esc(u.fd(d).slice(0, 5));

  /* γραμμή που ανοίγει με πάτημα: τίτλος, σύνοψη, περιεχόμενο. Η συσκευή θυμάται ποιες άφησες ανοιχτές (αρχικά: στη μεγάλη οθόνη το
     Goldwell, στο κινητό καμία). */
  const FK = 'pl.card', CH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  let opened; try { opened = localStorage.getItem(FK); } catch (e) { opened = null; }
  opened = new Set(opened == null ? (PL.WIDE.matches ? ['gold'] : []) : opened.split(',').filter(Boolean));
  const fold = (k, title, part) => (part ? `<details class="cf" data-f="${k}"${opened.has(k) ? ' open' : ''}><summary><b>${title}</b><span>${part[0]}</span>${CH}</summary><div class="cfb">${part[1]}</div></details>` : '');
  const setOpen = (d) => { if (d.open === opened.has(d.dataset.f)) return; if (d.open) opened.add(d.dataset.f); else opened.delete(d.dataset.f); try { localStorage.setItem(FK, [...opened].join(',')); } catch (e) { /* ισχύει ως το κλείσιμο */ } };
  const stopped = (L) => `<em class="dn">${L.length === 1 ? 'Σταμάτησε' : 'Σταμάτησαν'}: ${esc(L.join(', '))}</em>`;

  /* ---- νούμερα: κάθε κομμάτι δίνει [σύνοψη για την κλειστή γραμμή, περιεχόμενο] ή null ---- */
  /* Goldwell: μπάρες φέτος / πέρσι ίδια περίοδο / πέρσι όλο, και πόσο έχει φτάσει φέτος (απόφαση Πασχάλη 21/11) */
  function goldPart(c) {
    const g = M.gold(c); if (!g) return null;
    const [ly, ty, fy] = g, y = M.yoy(c), mx = Math.max(ly, ty, fy || 0, 1);
    const row = (l, v, cls) => `<div class="cgr${cls ? ' ' + cls : ''}"><span>${l}</span><b>${money(v)}</b><i style="width:${Math.max(1, Math.round(v / mx * 100))}%"></i></div>`;
    return [y ? `<em class="${y.cls}">${y.txt} · ${M.dd(y)}</em>` : '', row('Φέτος', ty, 'now') + row('Πέρσι, ίδια περίοδο', ly) + (fy != null ? row('Πέρσι, όλη η χρονιά', fy, 'fy') : '') +
      (fy > 0 ? `<div class="cbf">Φέτος έχει φτάσει το <b>${Math.round(ty / fy * 100)}%</b> της περσινής χρονιάς</div>` : '')];
  }
  /* σημειώσεις για τον τζίρο (τι δεν μετράει, παλιό ποσό)· μέσα στο «Ανά μάρκα», ή κάτω από τα κουτάκια όταν δεν υπάρχουν μάρκες */
  const tzNotes = (c) => (c.ex ? `<div class="cbf">Έχουν αφαιρεθεί: ${esc(c.exn)} (αρχικός τζίρος ${money(c.tz0)})</div>` : '') +
    (c.tzold != null ? `<div class="cbf">Ο τζίρος ενημερώθηκε στο μεγαλύτερο ποσό (Goldwell φέτος· πριν ${money(c.tzold)})</div>` : '');
  function brandPart(c) {
    const B = S.get('brands', 'all'), d = B && B[c.i]; if (!d) return null;
    const r = Object.keys(d).filter((k) => Array.isArray(d[k]) && d[k].some((x) => Math.abs(+x || 0) >= 1)); if (!r.length) return null;
    r.sort((a, b) => (M.isEx(a) - M.isEx(b)) || (d[b][1] - d[a][1]));
    let A = 0, Bt = 0; r.forEach((k) => { if (!M.isEx(k)) { A += +d[k][0] || 0; Bt += +d[k][1] || 0; } });
    const gone = (k) => (+d[k][0] || 0) >= M.WORKED && (+d[k][1] || 0) < 1, L = r.filter(gone).map((k) => M.BRL[k] || k);
    return [L.length ? stopped(L) : u.many(r.length, 'μάρκα', 'μάρκες'), `<table class="ctab"><tr><th></th><th>Πέρσι</th><th>Φέτος</th></tr>` +
      r.map((k) => { const [a, b] = d[k].map((x) => +x || 0); return `<tr><td>${esc(M.BRL[k] || k)}${M.isEx(k) ? ' <span class="mu">✕</span>' : ''}${gone(k) ? ' <span class="dn">σταμάτησε</span>' : a < 1 && b >= 1 ? ' <span class="up">νέο</span>' : ''}</td><td>${money(a)}</td><td class="${b >= a ? 'up' : 'dn'}">${money(b)}</td></tr>`; }).join('') +
      `<tr><td><b>Γενικός τζίρος</b></td><td><b>${money(A)}</b></td><td class="${Bt >= A ? 'up' : 'dn'}"><b>${money(Bt)}</b></td></tr></table><div class="cbf">«Πέρσι» = ίδια περίοδος με φέτος · ✕ = δεν μετράει στον γενικό τζίρο · στοιχεία ${day(B._d || '')}</div>${tzNotes(c)}`];
  }
  function catPart(id) {
    const all = S.get('cats', 'all') || {}, d = all[id]; if (!d) return null;
    const r = M.CATN.filter((k) => Array.isArray(d[k]) && d[k].some((x) => x)); if (!r.length) return null;
    const v = (k) => d[k].map((x) => +x || 0), lost = (k) => { const [a, b, f] = v(k); return a > 0 && f >= M.WORKED && b <= 0; }, L = r.filter(lost).map((k) => M.CATL[k] || k);
    return [L.length ? stopped(L) : u.many(r.length, 'κατηγορία', 'κατηγορίες'), `<table class="ctab"><tr><th></th><th>Πέρσι</th><th>Φέτος</th><th>Όλο πέρσι</th></tr>` +
      r.map((k) => { const [a, b, f] = v(k); return `<tr><td>${esc(M.CATL[k] || k)}${lost(k) ? ' <span class="dn">σταμάτησε</span>' : a <= 0 && b > 0 ? ' <span class="up">νέο</span>' : ''}</td><td>${money(a)}</td><td class="${b >= a ? 'up' : 'dn'}">${money(b)}</td><td>${money(f)}</td></tr>`; }).join('') + `</table><div class="cbf">«Πέρσι» = ίδια περίοδος με φέτος · στοιχεία ${day(d.d || all._d || '')}</div>`];
  }
  function itemsPart(id) {
    const d = S.get('items', id); if (!d || !Array.isArray(d.it) || !d.it.length) return null;
    const all = d.it.filter((x) => (+x.qc || 0) > 0 || (+x.qp || 0) > 0 || (+x.tc || 0) > 0 || (+x.tp || 0) > 0 || (+x.qf || 0) > 0); if (!all.length) return null;
    const hasF = all.some((x) => x.qf != null), m = {};
    all.forEach((x) => { const g = x.g || 'Άλλα'; (m[g] = m[g] || { g, qc: 0, qp: 0, qf: 0, it: [] }); m[g].qc += +x.qc || 0; m[g].qp += +x.qp || 0; m[g].qf += +x.qf || 0; m[g].it.push(x); });
    const G = Object.values(m).sort((a, b) => (b.qc + b.qp) - (a.qc + a.qp)), nNow = all.filter((x) => (+x.qc || 0) > 0).length;
    const cell = (c, p, f) => `<td class="mu">${p || '—'}</td>${hasF ? `<td class="mu">${f || '—'}</td>` : ''}<td${c === 0 && (p > 0 || f > 0) ? ' class="dn"' : c > 0 && p === 0 && !f ? ' class="up"' : ''}>${c || '—'}</td>`;
    const rows = G.map((g) => `<tr class="cig"><td>${esc(g.g)}</td><td>${g.qp}</td>${hasF ? `<td>${g.qf}</td>` : ''}<td>${g.qc}</td></tr>` +
      g.it.sort((a, b) => ((+b.qc || 0) - (+a.qc || 0)) || ((+b.qp || 0) - (+a.qp || 0))).map((x) => `<tr class="cii"><td>${esc(x.n)}</td>${cell(+x.qc || 0, +x.qp || 0, +x.qf || 0)}</tr>`).join('')).join('');
    return [u.many(nNow, 'είδος', 'είδη') + ' φέτος', `<table class="ctab cit"><tr><th>Είδος</th><th>Πέρσι</th>${hasF ? '<th>Όλο πέρσι</th>' : ''}<th>Φέτος</th></tr>${rows}</table>` +
      `<div class="cbf"><span class="dn">Κόκκινο</span>: το έπαιρνε πέρσι, φέτος όχι · <span class="up">Πράσινο</span>: νέο φέτος · σε τεμάχια · «Πέρσι» = ίδια περίοδος με φέτος · στοιχεία ${day(d.d || '')}</div>`];
  }

  /* ---- με μια ματιά: Τζίρος, Goldwell φέτος, Υπόλοιπο σε κουτάκια δίπλα-δίπλα (απόφαση Πασχάλη 21/11) ---- */
  function glance(id, c) {
    const tz = M.tz(c), g = M.gold(c), y = M.yoy(c), b = S.get('balances', id), L = [];
    const box = (lbl, val, sub, cls) => `<div class="cgl${cls ? ' ' + cls : ''}"><span class="cgll">${lbl}</span><b>${val}</b>${sub ? `<span class="cgls">${sub}</span>` : ''}</div>`;
    if (tz !== 0) L.push(box('Τζίρος', u.eur(tz), 'σύνολο φέτος'));
    if (g && (g[0] || g[1])) L.push(box('Goldwell', u.eur(g[1]), y ? `<span class="${y.cls}">${y.txt}</span>` : ''));
    if (b) {
      const a = +b.amount || 0, o = +b.over || 0, d = +b.bounced || 0, when = b.d ? 'στις ' + u.fd(b.d).slice(0, 5) : '';
      if (Math.abs(a) < 1 && o < 1 && !d) L.push(box('Υπόλοιπο', '0 €', 'χωρίς χρέος', 'ok'));
      else L.push(box(a < 0 ? 'Πιστωτικό' : 'Χρέος', money(Math.abs(a)), [o > 0 ? `<span class="dn">υπέρβαση ${u.eur(o)}</span>` : '', d ? `<span class="dn">διαμαρτ. ${u.eur(d)}</span>` : '', when].filter(Boolean).join(' · '), a > 0 ? 'bad' : ''));
    }
    return L.length ? `<div class="cglance n${L.length}">${L.join('')}</div>` : '';
  }
  /* ---- μικρές γραμμές πληροφορίας ---- */
  const XOL = { closed: 'Έκλεισε', no: 'Δεν ενδιαφέρεται', later: 'Άλλη φορά' };
  function xoLine(id) {
    const x = S.get('xout', id); if (!x) return ''; const bl = !!M.out(id);
    return `<div class="warn" style="margin-top:6px">${bl ? '⛔' : '↩️'} Βγήκε από πρόγραμμα: <b>${esc(XOL[x.r] || x.r)}</b> (${u.fd(x.d)})${bl ? '. Δεν προτείνεται σε νέα προγράμματα.' : ''} <button class="tap" data-xorest="${id}" style="margin-top:6px;padding:4px 10px">${bl ? 'Να ξαναμπαίνει' : 'Απόκρυψη σημείωσης'}</button></div>`;
  }
  /* οι 6 πιο πρόσφατες παραγγελίες */
  function ordPart(id) {
    const A = Object.entries(S.all('orders')).filter(([, o]) => o.cid === id).sort((a, b) => String(b[1].date || '').localeCompare(String(a[1].date || '')) || String(b[1].ts || 0).localeCompare(String(a[1].ts || 0))); if (!A.length) return null;
    return [(A.length > 1 ? A.length + ' · τελευταία ' : '') + dm(A[0][1].date), A.slice(0, 6).map(([k, o]) => { const s = PL.orders.sums(o);
      return `<div class="oi" data-oo="${esc(k)}"><span>${day(o.date)} · ${PL.orders.badge(o)}</span><span>${u.many((o.lines || []).length, 'είδος', 'είδη')} · ${money(s.t)}</span></div>`; }).join('')];
  }
  /* προσωρινός: αν μοιάζει με κανονικό πελάτη (π.χ. πέρασε στο orders), πρόταση ένωσης· αλλιώς ένωση με το χέρι */
  const prospPanel = (id) => { const m = PL.prospects.matches().find((x) => x.pid === id), mc = m && M.byId(m.cid);
    return `<div class="warn">${mc ? `Μάλλον πέρασε στο orders ως <b>${esc(mc.name)}</b>${mc.code ? ' (κωδ. ' + esc(mc.code) + ')' : ''} · ${esc(m.why)}.<p style="margin:8px 0"><button class="pri" data-pmy="${esc(mc.i)}">Ένωση</button> <button data-pmn="${esc(mc.i)}">Όχι, άλλος</button></p>` : ''}🆕 Προσωρινός πελάτης (δεν έχει περάσει στο orders). Όταν περάσει, θα σου προταθεί η ένωση στην Αρχική. Ή ένωσέ τον τώρα με τον κανονικό:<input id="pmc" list="dcl" placeholder="Όνομα του κανονικού πελάτη…" style="margin-top:6px"><datalist id="dcl">${M.clients().map((c) => `<option value="${esc(c.name)} · ${esc(c.city)} · ${c.i}">`).join('')}</datalist><p style="margin:8px 0 0"><button id="pmg">Ένωση</button> <button id="pdel">Διαγραφή</button></p></div>`; };

  /* ---- πάνω μέρος ---- */
  /* σήμα στη θέση του εικονιδίου Σεμινάριο / Καμπάνια (actions.js): ⏳ περιμένει · ✅ επιβεβαιώθηκε / την πήρε */
  const MARK = { wait: '⏳', ok: '✅' };
  /* 🎉 γραμμή γιορτής: μία μέρα, πολλές πιθανές, καμία, ή «δεν γιορτάζει» (με το χέρι)· όλη η γραμμή ανοίγει την επιλογή */
  function ndLine(c, up, fx, today) {
    const N = PL.names, hand = fx ? ' · με το χέρι' : '';
    if (!up.length) return (fx ? 'Δεν γιορτάζει' : 'Γιορτή: όρισέ την') + hand;
    const now = up[0].day === today ? ' <b class="up">σήμερα!</b>' : '';
    if (up.length === 1) return `Γιορτάζει ${dm(up[0].day)}, ${esc(N.label(up[0].f))}${now}${hand}`;
    return `${esc(N.given(c))}: γιορτάζει πιθανόν ${up.map((x) => dm(x.day)).join(' · ')}${now}`;
  }
  /* επιλογή γιορτής: «16/11 · Αγίου Ματθαίου: Ιφιγένεια, Ματθαίος» (έως 6 ονόματα) */
  const ndOpt = (x) => { const f = x.f, s = f.s.slice(0, 6).join(', ') + (f.s.length > 6 ? '…' : '');
    return `<option value="${esc(f.k)}">${dm(x.day)} · ${esc(f.t ? f.t + ': ' + s : s)}</option>`; };
  /* Τεχνικός (27/11/2026, js/treq.js). Ο τεχνικός: κατηγορίες ✓ φέτος/πέρσι και τα αιτήματα για αυτόν τον πελάτη.
     Ο πωλητής: τα αιτήματα (βήμα, σχόλια τεχνικού) και οι σημειώσεις του τεχνικού για τον πελάτη (tnotes, μόνο ανάγνωση). */
  function techBox(id) {
    if (!PL.treq.on()) return '';
    const TR = PL.treq, L = TR.ofClient(id), tech = TR.techSide(), lead = TR.isLead(), tn = S.get('tnotes', id);
    if (!L.length && !(tn && (tn.entries || []).length)) return '';
    const req = L.map(([rid, r]) => `<div class="trli" data-treq="${esc(rid)}"><div class="row"><b>${esc(u.fd(r.sent).slice(0, 5))} · ${esc(lead ? (r.sname || '').split(' ')[0] + ' → ' + (r.tname || '').split(' ')[0] : tech ? 'από ' + (r.sname || '') : (r.tname || 'Τεχνικός'))}</b><span class="trp ${TR.cls(r)}">${esc(TR.label(r))}</span></div>` +
      (r.note ? `<div class="mu">${esc(r.note)}</div>` : '') + (r.rep ? `<div class="trrep"><div><b>Σχόλια τεχνικού · ${esc(u.fd(r.rep.at.slice(0, 10)).slice(0, 5))}</b>${esc(r.rep.t)}</div></div>` : '') + '</div>').join('');
    const notes = !tech && tn ? (tn.entries || []).map((x) => `<div class="ent"><b>${day(x.d)}</b> ${x.products ? `<span class="pr">${esc(x.products)}</span>` : ''}<div>${esc(x.text)}</div>${x.todo ? `<div><b>Να πω:</b> ${esc(x.todo)}</div>` : ''}</div>`).join('') : '';
    /* ο πωλητής: κλειστή γραμμή μαζί με τα νούμερα· ο τεχνικός: ανοιχτό κουτί, είναι η δουλειά του */
    const body = (tech && L[0] ? `<h3>Τι δουλεύει</h3>${TR.catsTable(L[0][1].c)}<h3>Αιτήματα</h3>` : '') + req + (notes ? `<h3>Σημειώσεις τεχνικού · ${esc(tn.tname || '')}</h3>${notes}` : '') +
      ((S.get('treqstat', 'all') || {}).old ? '<button class="shlink" data-trold="1">Παλιότερα αιτήματα ›</button>' : '');
    if (!tech) return fold('tech', 'Τεχνικός', [L.length ? esc(TR.label(L[0][1])) : 'σημειώσεις', body]);
    return `<div class="cbox"><div class="cbh">🧰 Αιτήματα</div>${body}</div>`;
  }

  /* όνομα, επικοινωνία, διεύθυνση, γιορτή */
  function headHtml(id, c) {
    const I = PL.icon, map = PL.call.mapUrl(c), N = PL.names, T0 = N.today(), fx = N.fixOf(id), up = N.upcoming(c, T0);
    const b = (at, ic, l) => `<button class="cat" ${at} aria-label="${l}">${ic}<span>${l}</span></button>`;
    return `<div class="cvh"><h2>${S.get('sos', id) ? '⭐ ' : ''}${N.badge(c)}${PL.prospects.tag(c)}${esc(c.name)}</h2><div class="cact">` +
      b(`data-callc="${esc(id)}"${PL.call.tels(c).length ? '' : ' disabled'}`, I.phone, 'Κλήση') +
      (map ? `<a class="cat" href="${esc(map)}" target="_blank" rel="noopener" aria-label="Οδηγίες">${I.pin}<span>Οδηγίες</span></a>` : b('disabled', I.pin, 'Οδηγίες')) +
      /* ο τεχνικός: μόνο Κλήση και Οδηγίες (χωρίς Παραγγελία, SOS, λίστα τεχνικού, σεμινάριο, καμπάνια) */
      (PL.can('orders') ? b('id="ordb"', I.cart, 'Παραγγελία') : '') + '</div></div>' +
      `<div class="cad"><span>${esc(c.addr)}${c.addr && c.city ? ', ' : ''}${esc(c.city)} ${esc(c.zip)}</span><span>κωδ. ${esc(c.prospect ? 'ΝΕΟΣ' : (c.codes || [c.code]).join(', '))}${c.afm ? ' · ΑΦΜ ' + esc(c.afm) : ''}${PL.can('money') && PL.vat.of(c).r !== +PL.vat.table().base ? ' · ΦΠΑ ' + PL.vat.of(c).r + '%' : ''}${c.alt ? ' · επίσης: ' + esc(c.alt.join(' · ')) : ''}</span>` +
      `<label class="cnd">🎉 <span>${ndLine(c, up, fx, T0)}</span> ✎<select id="ndsel" aria-label="Αλλαγή γιορτής"><option value="" selected disabled>Διάλεξε γιορτή</option>` +
      `${fx ? '<option value="*">↺ Αυτόματα, από το όνομα</option>' : ''}${fx !== '-' ? '<option value="-">🚫 Δεν γιορτάζει</option>' : ''}` +
      `${up.length > 1 ? `<optgroup label="Από το όνομα">${up.map(ndOpt).join('')}</optgroup>` : ''}` +
      `<optgroup label="Όλες οι μέρες">${N.year(+T0.slice(0, 4)).map(ndOpt).join('')}</optgroup></select></label></div>`;
  }
  /* κατάσταση: μικρά κουμπιά που ανάβουν, και ό,τι χρειάζεται προσοχή */
  function stateHtml(id, c) {
    const SOS = !!S.get('sos', id), T = S.get('tech', id), A = PL.actions, sem = A.seminar.state(id), cmp = A.campaign.state(id), I = PL.icon;
    const b = (k, on, cls, ic, l) => `<button class="cchip${on ? ' ' + cls : ''}" id="${k}" aria-pressed="${!!on}">${ic}${l}</button>`;
    return (PL.can('sos') ? `<div class="cchips">${b('sosb', SOS, 'sos', I.star, 'SOS')}${b('techb', T, 'tech', I.tech16, 'Τεχνικός')}${b('semb', sem, 'sem', MARK[sem] || I.cap, 'Σεμινάριο')}${b('campb', cmp, 'camp', MARK[cmp] || I.pct, 'Καμπάνια')}</div>` : '') +
      (T && T.note ? `<div class="debt">Τεχνικός: ${esc(T.note)}</div>` : '') + A.seminar.line(id) + A.campaign.line(id) + xoLine(id) + (c.prospect ? prospPanel(id) : '');
  }
  const numbersHtml = (id, c) => { const br = brandPart(c), rows = fold('gold', 'Goldwell', goldPart(c)) + fold('brand', 'Ανά μάρκα', br) + fold('cat', 'Ανά κατηγορία', catPart(id)) + fold('items', 'Τι παίρνει', itemsPart(id)) + fold('ord', 'Παραγγελίες', ordPart(id)), tb = techBox(id), side = PL.treq.on() && PL.treq.techSide();
    return glance(id, c) + (br ? '' : tzNotes(c)) + PL.deals.line(id) + (side ? tb : '') + (rows || (tb && !side) ? `<div class="cfl">${rows}${side ? '' : tb}</div>` : ''); };
  const worksHtml = (id) => `<h3>Δουλεύει ήδη</h3><div class="cpr">${M.PR.map((p) => `<button class="chip ${M.works(id).includes(p) ? 'on' : ''}" data-w="${p}">${p}</button>`).join('')}</div>`;

  const formHtml = () => `<h3>Νέα επαφή</h3><div class="cform">
 <div class="cpr">${M.PR.map((p) => `<button class="chip" data-p="${p}">${p}</button>`).join('')}</div><input id="fp" placeholder="Προϊόντα που συζητήθηκαν…" aria-label="Προϊόντα που συζητήθηκαν">
 <textarea id="ft" rows="2" placeholder="Τι συζητήσαμε…" aria-label="Τι συζητήσαμε"></textarea>
 <textarea id="fo" rows="1" placeholder="Να πω την επόμενη φορά…" aria-label="Να πω την επόμενη φορά"></textarea>
 <div class="cfn"><label for="fn">Εκκρεμότητα</label><span><input id="fn" type="date"><input id="fnt" type="time" aria-label="Ώρα"></span></div></div>
 <div class="csv"><button class="pri" id="sv">Αποθήκευση</button> <span class="mu" id="svmsg"></span></div>`;

  const histHtml = (id) => { const e = M.entries(id);
    return '<h3>Ιστορικό</h3>' + (e.length ? e.map((x) => `<div class="ent"><button data-del="${PL.notes.keyOf(x)}" aria-label="Διαγραφή καταγραφής">✕</button><b>${day(x.d)}</b> ${x.products ? `<span class="pr">${esc(x.products)}</span>` : ''}<div>${esc(x.text)}</div>${x.todo ? `<div><b>Να πω:</b> ${esc(x.todo)}</div>` : ''}${x.next ? `<div class="mu">Επόμενη: ${day(x.next)}</div>` : ''}</div>`).join('') : '<p class="mu">Καμία καταγραφή ακόμα.</p>'); };

  /* Βάζει τον πελάτη στο ανοιχτό πρόγραμμα της πόλης του, μετά την τελευταία στάση της ίδιας πόλης. */
  async function addToPlan(cid) {
    const c = M.byId(cid); if (!c) { D.toast('Δεν έγινε.'); return; }
    const L = Object.entries(S.all('plans')).filter(([, p]) => !p.closed && !(p.stops || []).every((s) => s.done)).sort((a, b) => String(b[1].created).localeCompare(String(a[1].created)));
    const hit = L.find(([, p]) => (p.cities || []).includes(c.city));
    if (!hit) { D.toast('Δεν υπάρχει ανοιχτό πρόγραμμα για ' + c.city + '. Φτιάξε πρώτα πρόγραμμα με «+».'); return; }
    const [pid, p] = hit, stops = (p.stops || []).slice();
    if (stops.some((s) => s.id === cid)) { D.toast('Ο «' + c.name + '» είναι ήδη στο πρόγραμμα ' + PL.plans.planName(p) + '.'); return; }
    let at = -1; stops.forEach((s, k) => { if (M.byId(s.id) && M.byId(s.id).city === c.city) at = k; });
    const st = { id: cid, why: 'Προστέθηκε από εσένα', say: [], done: false, added: true };
    if (at >= 0) stops.splice(at + 1, 0, st); else stops.push(st);
    try { const doc = Object.assign({}, p, { stops }); await db().set('plans/' + pid, doc); D.toast('✓ Ο «' + c.name + '» μπήκε στο πρόγραμμα ' + PL.plans.planName(p) + '.'); }
    catch (e) { D.toast('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'); }
  }
  const focusEl = (el) => { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => { try { el.focus(); } catch (x) { /* τίποτα */ } }, 350); };

  PL.register('client', {
    title: 'Καρτέλα πελάτη',
    nova: (params) => PL.menu((M.byId(params.id) || {}).name || 'Πελάτης', [
      { e: '📝', label: 'Σημείωση', d: 'τι συζητήσατε, τι να πεις την επόμενη φορά', fn: () => focusEl(document.getElementById('ft')) },
      ...(PL.can('plans') ? [{ e: '📋', label: 'Στο πρόγραμμα', d: 'μπαίνει στο ανοιχτό πρόγραμμα της πόλης του', fn: () => addToPlan(params.id) }] : []),
      { e: '⏰', label: 'Υπενθύμιση', d: 'ημερομηνία και ώρα για εκκρεμότητα', fn: () => focusEl(document.getElementById('fn')) },
    ]),
    render(el, params) {
      const id = params.id;
      el.innerHTML = `<div class="cv"><div id="top"></div><div class="cvg"><div class="cvl"><div id="cst"></div><div id="cwk"></div><div id="form">${formHtml()}</div><div id="hist"></div></div><div id="cnm"></div></div></div>`;
      const $ = (s) => el.querySelector(s);
      const paintTop = () => { const c = M.byId(id); const keep = $('#pmc') && $('#pmc').value;
        $('#top').innerHTML = c ? headHtml(id, c) : '<div class="warn"><b>Δεν βρέθηκε ο πελάτης</b>Ίσως δεν έχουν φορτώσει ακόμα τα δεδομένα.</div>';
        $('#cst').innerHTML = c ? stateHtml(id, c) : ''; $('#cnm').innerHTML = c ? numbersHtml(id, c) : ''; $('#cwk').innerHTML = c ? worksHtml(id) : ''; if (keep && $('#pmc')) $('#pmc').value = keep; };
      /* τα προϊόντα της νέας επαφής: τα κουτάκια δείχνουν ό,τι γράφει το πεδίο· τα κείμενα ψηλώνουν όσο γράφεις */
      const named = () => $('#fp').value.split(',').map((x) => x.trim()).filter(Boolean);
      const paintForm = () => { const L = named(); el.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', L.includes(b.dataset.p))); ['#ft', '#fo'].forEach((q) => { const t = $(q); t.style.height = ''; if (t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 2 + 'px'; }); };
      $('#form').addEventListener('input', paintForm);
      el.addEventListener('toggle', (ev) => { if (ev.target.dataset.f) setOpen(ev.target); }, true);
      const paintHist = () => { $('#hist').innerHTML = histHtml(id); };
      COLS.forEach((c) => S.use(c));
      paintTop(); paintHist();
      const offs = COLS.map((c) => S.on(c, () => { if (c === 'notes') paintHist(); paintTop(); }));
      const closeAfter = () => { PL.nav.back(); };

      /* 🎉 αλλαγή γιορτής: '*' = πίσω στο όνομα, '-' = δεν γιορτάζει, αλλιώς το κλειδί της γιορτής */
      el.addEventListener('change', async (ev) => {
        if (ev.target.id !== 'ndsel') return;
        const v = ev.target.value, c = M.byId(id); if (!c) return;
        try { await PL.names.setFix(c, v === '*' ? '' : v); D.toast(v === '*' ? '🎉 Η γιορτή βγαίνει πάλι από το όνομα' : v === '-' ? '🎉 Δεν θα εμφανίζεται στις γιορτές' : '🎉 Γιορτάζει: ' + PL.names.label(PL.names.byKey(v))); }
        catch (e) { D.toast('Δεν αποθηκεύτηκε: ' + (e && e.message || e)); paintTop(); }
      });
      el.addEventListener('click', async (ev) => {
        const t = ev.target, c = M.byId(id);
        try {
          if (t.closest('#sosb')) {
            if (S.get('sos', id)) { await db().remove('sos/' + id); D.toast('Αφαιρέθηκε το SOS'); }
            else { await db().set('sos/' + id, { on: true, d: u.today() }); D.toast('⭐ SOS: θα μπει πρώτος στο επόμενο πρόγραμμα της πόλης του'); }
          }
          else if (t.closest('#techb')) {
            if (S.get('tech', id)) { if (!await D.confirm('Να αφαιρεθεί ο «' + (c ? c.name : '') + '» από τη λίστα τεχνικής υποστήριξης;', 'Ναι, αφαίρεση')) return; await db().remove('tech/' + id); D.toast('Αφαιρέθηκε από τη λίστα τεχνικού'); }
            else if (!PL.treq.canAdd()) D.toast(PL.treq.NEED_MATE);
            else { await db().set('tech/' + id, { d: u.today(), note: '' }); D.toast('Μπήκε στη λίστα τεχνικής υποστήριξης'); }
          }
          else if (t.closest('#semb')) await PL.actions.seminar.pick(id);
          else if (t.closest('#campb')) await PL.actions.campaign.pick(id);
          else if (t.closest('#ordb')) await PL.orders.openFor(id);
          else if (t.closest('[data-oo]')) PL.nav.push('order', { id: t.closest('[data-oo]').dataset.oo });
          else if (t.closest('[data-treq]')) PL.nav.push('treq', { id: t.closest('[data-treq]').dataset.treq });
          else if (t.dataset.trold) PL.nav.push(PL.can('techlist') ? 'techlist' : 'treqs', { tab: 'done', q: c.name });
          else if (PL.deals.click(t)) { /* Συμφωνία: μήνυμα / ενημερώθηκε */ }
          else if (t.dataset.xorest) {
            if (M.out(id) && !await D.confirm('Να ξαναμπαίνει ο «' + (c ? c.name : '') + '» στα προγράμματα;', 'Ναι', 'Άκυρο')) return;
            await PL.plans.clearExit(id);
          }
          else if (t.id === 'pmg' || t.dataset.pmy) {
            const tid = t.dataset.pmy || $('#pmc').value.split(' · ').pop(), tc = M.byId(tid);
            if (!tc || tc.prospect) { D.toast('Διάλεξε κανονικό πελάτη από τη λίστα'); return; }
            if (!await D.confirm('Να ενωθεί ο προσωρινός πελάτης με τον «' + tc.name + '»; Ό,τι έχει (σημειώσεις, επισκέψεις, προγράμματα, ραντεβού, SOS, εκκρεμότητες…) θα περάσει σε αυτόν και ο προσωρινός θα διαγραφεί.', 'Ναι, ένωση')) return;
            await PL.prospects.merge(id, tid); D.toast('Ενώθηκε με «' + tc.name + '»'); closeAfter();
          }
          else if (t.dataset.pmn) { await PL.prospects.dismiss(id, t.dataset.pmn); }
          else if (t.id === 'pdel') {
            if (!await D.confirm('Να διαγραφεί ο προσωρινός πελάτης «' + (c ? c.name : '') + '» μαζί με τις σημειώσεις του;')) return;
            try { await db().remove('notes/' + id); } catch (e) { /* δεν υπήρχε */ }
            await db().remove('prospects/' + id); closeAfter();
          }
          else if (t.dataset.w && PL.treq.on() && PL.treq.techSide() && PL.treq.worked(id).includes(t.dataset.w)) D.toast('Το δουλεύει κατά τα στοιχεία της εταιρείας');
          else if (t.dataset.w) { const w = t.dataset.w; await PL.notes.update(id, (d) => { const k = d.works.indexOf(w); k >= 0 ? d.works.splice(k, 1) : d.works.push(w); }); }
          else if (t.dataset.p) {
            const f = $('#fp'), a = named(), k = a.indexOf(t.dataset.p);
            if (k < 0) a.push(t.dataset.p); else a.splice(k, 1); f.value = a.join(', ');
            f.dispatchEvent(new Event('input', { bubbles: true }));   /* μετράει ως γραμμένο: κρατιέται αν φύγεις χωρίς αποθήκευση (drafts.js) */
          }
          else if (t.id === 'sv') {
            const p = $('#fp').value.trim(), x = $('#ft').value.trim(), o = $('#fo').value.trim(), n = $('#fn').value, ntm = $('#fnt').value || '';
            if (!p && !x && !o) { $('#svmsg').textContent = 'Γράψε κάτι πρώτα.'; return; }
            t.disabled = true;
            const entry = Object.assign({ d: u.today(), products: p, text: x, todo: o, next: n }, n && ntm ? { nt: ntm } : {});
            await PL.drafts.saving(el, PL.notes.add(id, entry), 'fp ft fo fn fnt');
            ['#fp', '#ft', '#fo', '#fn', '#fnt'].forEach((s) => { $(s).value = ''; }); paintForm();
            $('#svmsg').textContent = 'Αποθηκεύτηκε.'; t.disabled = false;
          }
          else if (t.dataset.del !== undefined) {
            const entry = PL.notes.byKey(id, t.dataset.del); if (!entry) return;
            if (!await D.confirm('Να διαγραφεί αυτή η καταγραφή από το ιστορικό;')) return;
            await PL.trash.note(id, entry, 'Σημείωση · ' + ((M.byId(id) || {}).name || ''));   // στον κάδο, με «Αναίρεση»
          }
        } catch (e) { const m = $('#svmsg'); if (m) m.textContent = 'Δεν αποθηκεύτηκε: ' + ((e && e.message) || e); const b = $('#sv'); if (b) b.disabled = false; }
      });
      return () => { offs.forEach((f) => f()); };
    },
  });
})();
