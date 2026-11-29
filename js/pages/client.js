/* Καρτέλα πελάτη. Μεταφορά από την παλιά σελίδα (detail, prospPanel, goldDetail, brandDetail, catDetail, itemsDetail).
   Τρία κομμάτια: πάνω (στοιχεία και νούμερα), φόρμα νέας επαφής (χτίζεται μία φορά, για να μη χάνεται
   ό,τι γράφεις όταν ανανεώνονται τα δεδομένα) και ιστορικό. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, D = PL.dlg, esc = u.esc, money = u.money, db = () => PL.adapter.db;
  const COLS = ['clients', 'prospects', 'notes', 'sos', 'tech', 'treq', 'tnotes', 'balances', 'seminars', 'campaigns', 'xout', 'ndfix', 'deals', 'dealmsg', 'brands', 'cats', 'items', 'orders', 'plans'];
  const SM = 'font-weight:400;font-size:calc(13*var(--u))';

  /* ---- τμήματα με νούμερα ---- */
  /* Goldwell: κουτί με μπάρες φέτος / πέρσι ίδια περίοδο / πέρσι όλο, και πόσο έχει φτάσει φέτος (απόφαση Πασχάλη 21/11) */
  function goldDetail(c) {
    const g = M.gold(c); if (!g) return '';
    const [ly, ty, fy] = g, y = M.yoy(c), mx = Math.max(ly, ty, fy || 0, 1);
    const row = (l, v, cls) => `<div class="cgr${cls ? ' ' + cls : ''}"><span>${l}</span><b>${money(v)}</b><i style="width:${Math.max(1, Math.round(v / mx * 100))}%"></i></div>`;
    return `<div class="cbox cgold"><div class="cbh"><b>Goldwell</b>${y ? `<span class="cpill ${y.cls}">${y.txt} · ${M.dd(y)}</span>` : ''}</div>` +
      row('Φέτος', ty, 'now') + row('Πέρσι, ίδια περίοδο', ly) + (fy != null ? row('Πέρσι, όλη η χρονιά', fy, 'fy') : '') +
      (fy > 0 ? `<div class="cbf">Φέτος έχει φτάσει το <b>${Math.round(ty / fy * 100)}%</b> της περσινής χρονιάς</div>` : '') + '</div>';
  }
  function brandDetail(id) {
    const B = S.get('brands', 'all'), d = B && B[id]; if (!d) return '';
    const r = Object.keys(d).filter((k) => Array.isArray(d[k]) && d[k].some((x) => Math.abs(+x || 0) >= 1)); if (!r.length) return '';
    r.sort((a, b) => (M.EXB.includes(a) - M.EXB.includes(b)) || (d[b][1] - d[a][1]));
    let A = 0, Bt = 0; r.forEach((k) => { if (!M.EXB.includes(k)) { A += +d[k][0] || 0; Bt += +d[k][1] || 0; } });
    return `<div class="cbox"><div class="cbh"><b>Ανά μάρκα</b><span class="mu" style="${SM}">${esc(u.fd(B._d || ''))}</span></div><div style="overflow-x:auto"><table class="ctab"><tr><th></th><th>Πέρσι ίδια περ.</th><th>Φέτος</th></tr>` +
      r.map((k) => { const [a, b] = d[k].map((x) => +x || 0); return `<tr><td>${esc(M.BRL[k] || k)}${M.EXB.includes(k) ? ' <span class="mu">✕</span>' : ''}${a >= M.WORKED && b < 1 ? ' <span class="dn">σταμάτησε</span>' : a < 1 && b >= 1 ? ' <span class="up">νέο</span>' : ''}</td><td>${money(a)}</td><td class="${b >= a ? 'up' : 'dn'}">${money(b)}</td></tr>`; }).join('') +
      `<tr><td><b>Γενικός τζίρος</b></td><td><b>${money(A)}</b></td><td class="${Bt >= A ? 'up' : 'dn'}"><b>${money(Bt)}</b></td></tr></table></div><div class="mu" style="font-size:calc(12*var(--u))">✕ = δεν μετράει στον γενικό τζίρο</div></div>`;
  }
  function catDetail(id) {
    const all = S.get('cats', 'all') || {}, d = all[id]; if (!d) return '';
    const r = M.CATN.filter((k) => Array.isArray(d[k]) && d[k].some((x) => x)); if (!r.length) return '';
    return `<div class="cbox"><div class="cbh"><b>Ανά κατηγορία</b><span class="mu" style="${SM}">${esc(u.fd(d.d || all._d || ''))}</span></div><div style="overflow-x:auto"><table class="ctab"><tr><th></th><th>Πέρσι ίδια περ.</th><th>Φέτος</th><th>Όλο πέρσι</th></tr>` +
      r.map((k) => { const [a, b, f] = d[k].map((x) => +x || 0), lost = a > 0 && f >= M.WORKED && b <= 0, nw = a <= 0 && b > 0; return `<tr><td>${esc(M.CATL[k] || k)}${lost ? ' <span class="dn">σταμάτησε</span>' : nw ? ' <span class="up">νέο</span>' : ''}</td><td>${money(a)}</td><td class="${b >= a ? 'up' : 'dn'}">${money(b)}</td><td>${money(f)}</td></tr>`; }).join('') + '</table></div></div>';
  }
  function itemsDetail(id) {
    const d = S.get('items', id); if (!d || !Array.isArray(d.it) || !d.it.length) return '';
    const all = d.it.filter((x) => (+x.qc || 0) > 0 || (+x.qp || 0) > 0 || (+x.tc || 0) > 0 || (+x.tp || 0) > 0 || (+x.qf || 0) > 0); if (!all.length) return '';
    const hasF = all.some((x) => x.qf != null), m = {};
    all.forEach((x) => { const g = x.g || 'Άλλα'; (m[g] = m[g] || { g, qc: 0, qp: 0, qf: 0, it: [] }); m[g].qc += +x.qc || 0; m[g].qp += +x.qp || 0; m[g].qf += +x.qf || 0; m[g].it.push(x); });
    const G = Object.values(m).sort((a, b) => (b.qc + b.qp) - (a.qc + a.qp)), nNow = all.filter((x) => (+x.qc || 0) > 0).length;
    const cell = (c, p, f) => { const st = c === 0 && (p > 0 || f > 0) ? 'color:var(--rd);font-weight:600' : c > 0 && p === 0 && !f ? 'color:var(--ac);font-weight:600' : '';
      return `<td style="text-align:right;color:var(--mu)">${p || '—'}</td>${hasF ? `<td style="text-align:right;color:var(--mu)">${f || '—'}</td>` : ''}<td style="text-align:right;${st}">${c || '—'}</td>`; };
    const rows = G.map((g) => `<tr style="background:var(--ac2)"><td style="white-space:normal"><b>${esc(g.g)}</b></td><td style="text-align:right"><b>${g.qp}</b></td>${hasF ? `<td style="text-align:right"><b>${g.qf}</b></td>` : ''}<td style="text-align:right"><b>${g.qc}</b></td></tr>` +
      g.it.sort((a, b) => ((+b.qc || 0) - (+a.qc || 0)) || ((+b.qp || 0) - (+a.qp || 0))).map((x) => `<tr><td style="white-space:normal;padding-left:14px">${esc(x.n)}</td>${cell(+x.qc || 0, +x.qp || 0, +x.qf || 0)}</tr>`).join('')).join('');
    return `<details class="cbox"><summary style="cursor:pointer;font-weight:600">🧴 Τι παίρνει: πέρσι / φέτος (${nNow} είδη φέτος σε ${G.filter((g) => g.qc > 0).length} κατηγορίες)<span class="mu" style="${SM}"> · σύστημα ${esc(d.d || '')}</span></summary>` +
      `<div style="overflow-x:auto"><table class="ctab"><thead><tr><th style="text-align:left">Κατηγορία / είδος</th><th style="text-align:right">Πέρσι<br><span style="font-weight:400">ίδια περίοδος</span></th>${hasF ? '<th style="text-align:right">Πέρσι<br><span style="font-weight:400">όλο το έτος</span></th>' : ''}<th style="text-align:right">Φέτος<br><span style="font-weight:400">τεμ.</span></th></tr></thead><tbody>${rows}</tbody></table></div>` +
      `<p class="mu" style="font-size:calc(12*var(--u));margin:6px 0 0"><span style="color:var(--rd);font-weight:600">Κόκκινο</span>: το έπαιρνε πέρσι, φέτος όχι · <span style="color:var(--ac);font-weight:600">Πράσινο</span>: νέο φέτος${hasF ? ' · Τεμάχια' : ''}</p></details>`;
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
    return `<div class="warn" style="margin-top:6px">${bl ? '⛔' : '↩️'} Βγήκε από πρόγραμμα: <b>${esc(XOL[x.r] || x.r)}</b> (${u.fd(x.d)})${bl ? '. Δεν προτείνεται σε νέα προγράμματα.' : ''} <button data-xorest="${id}" style="margin-top:6px;padding:4px 10px">${bl ? 'Να ξαναμπαίνει' : 'Απόκρυψη σημείωσης'}</button></div>`;
  }
  function ordLine(id) {
    const L = Object.entries(S.all('orders')).filter(([, o]) => o.cid === id).sort((a, b) => String(b[1].ts || 0).localeCompare(String(a[1].ts || 0))).slice(0, 6); if (!L.length) return '';
    return '<div class="cbox ordl"><div class="cbh"><b>🛒 Πρόχειρες παραγγελίες</b></div>' + L.map(([k, o]) => { const s = PL.orders.split(o);
      return `<div class="oi" data-oo="${esc(k)}"><span>${esc(u.fd(o.date))} · 📝 Πρόχειρη</span><span>${s.P.length} είδη${s.G.length ? ' + ' + s.G.length + ' δώρα' : ''} · ${money(s.sp.n)}</span></div>`; }).join('') + '</div>';
  }
  /* προσωρινός: αν μοιάζει με κανονικό πελάτη (π.χ. πέρασε στο orders), πρόταση ένωσης· αλλιώς ένωση με το χέρι */
  const prospPanel = (id) => { const m = PL.prospects.matches().find((x) => x.pid === id), mc = m && M.byId(m.cid);
    return `<div class="warn">${mc ? `Μάλλον πέρασε στο orders ως <b>${esc(mc.name)}</b>${mc.code ? ' (κωδ. ' + esc(mc.code) + ')' : ''} · ${esc(m.why)}.<p style="margin:8px 0"><button class="pri" data-pmy="${esc(mc.i)}">Ένωση</button> <button data-pmn="${esc(mc.i)}">Όχι, άλλος</button></p>` : ''}🆕 Προσωρινός πελάτης (δεν έχει περάσει στο orders). Όταν περάσει, θα σου προταθεί η ένωση στην Αρχική. Ή ένωσέ τον τώρα με τον κανονικό:<input id="pmc" list="dcl" placeholder="γράψε το όνομα του κανονικού πελάτη…" style="margin-top:6px"><datalist id="dcl">${M.clients().map((c) => `<option value="${esc(c.name)} · ${esc(c.city)} · ${c.i}">`).join('')}</datalist><p style="margin:8px 0 0"><button id="pmg">Ένωση</button> <button id="pdel">Διαγραφή</button></p></div>`; };

  /* ---- πάνω μέρος ---- */
  /* σεμινάριο / καμπάνια (actions.js): ⏳ περιμένει · ✅ επιβεβαιώθηκε / την πήρε */
  const MARK = { '': '', wait: ' ⏳', ok: ' ✅', in: '' };
  /* 🎉 γραμμή γιορτής: μία μέρα («Γιορτάζει: Αγίου Δημητρίου (26/10)»), πολλές πιθανές («Διονύσιος: πιθανόν 24/8 · 3/10 · 17/12»),
     καμία, ή «δεν γιορτάζει» (με το χέρι) */
  function ndLine(c, up, fx, today) {
    const N = PL.names, dm = (d) => esc(u.fd(d).slice(0, 5)), hand = fx ? ' · ορίστηκε με το χέρι' : '';
    if (!up.length) return (fx ? 'Δεν γιορτάζει' : 'Γιορτή: δεν βρέθηκε από το όνομα') + hand;
    const now = up[0].day === today ? ' · <b class="up">σήμερα!</b>' : '';
    if (up.length === 1) return `Γιορτάζει: ${esc(N.label(up[0].f))} (${esc(u.fd(up[0].day))})${now}${hand}`;
    return `${esc(N.given(c))}: γιορτάζει πιθανόν ${up.map((x) => dm(x.day)).join(' · ')}${now} <span class="mu">(διάλεξε τη σωστή με «✎ Αλλαγή γιορτής»)</span>`;
  }
  /* επιλογή γιορτής: «16/11 · Αγίου Ματθαίου: Ιφιγένεια, Ματθαίος» (έως 6 ονόματα) */
  const ndOpt = (x, dm) => { const f = x.f, s = f.s.slice(0, 6).join(', ') + (f.s.length > 6 ? '…' : '');
    return `<option value="${esc(f.k)}">${esc(dm(x.day))} · ${esc(f.t ? f.t + ': ' + s : s)}</option>`; };
  /* Τεχνικός (27/11/2026, js/treq.js). Ο τεχνικός: κατηγορίες ✓ φέτος/πέρσι και τα αιτήματα για αυτόν τον πελάτη.
     Ο πωλητής: τα αιτήματα (βήμα, σχόλια τεχνικού) και οι σημειώσεις του τεχνικού για τον πελάτη (tnotes, μόνο ανάγνωση). */
  function techBox(id) {
    if (!PL.treq.on()) return '';
    const TR = PL.treq, L = TR.ofClient(id), tech = TR.techSide(), lead = TR.isLead(), tn = S.get('tnotes', id);
    if (!L.length && !(tn && (tn.entries || []).length)) return '';
    const req = L.map(([rid, r]) => `<div class="trli" data-treq="${esc(rid)}"><div class="row"><b>${esc(u.fd(r.sent).slice(0, 5))} · ${esc(lead ? (r.sname || '').split(' ')[0] + ' → ' + (r.tname || '').split(' ')[0] : tech ? 'από ' + (r.sname || '') : (r.tname || 'Τεχνικός'))}</b><span class="trp ${TR.cls(r)}">${esc(TR.label(r))}</span></div>` +
      (r.note ? `<div class="mu">${esc(r.note)}</div>` : '') + (r.rep ? `<div class="trrep"><div><b>Σχόλια τεχνικού · ${esc(u.fd(r.rep.at.slice(0, 10)).slice(0, 5))}</b>${esc(r.rep.t)}</div></div>` : '') + '</div>').join('');
    const notes = !tech && tn ? (tn.entries || []).map((x) => `<div class="ent"><b>${esc(x.d)}</b> ${x.products ? `<span class="pr">${esc(x.products)}</span>` : ''}<div>${esc(x.text)}</div>${x.todo ? `<div><b>Να πω:</b> ${esc(x.todo)}</div>` : ''}</div>`).join('') : '';
    return `<div class="cbox"><div class="cbh">🧰 ${tech ? 'Αιτήματα' : 'Τεχνικός'}</div>` + (tech && L[0] ? `<h3 style="margin-top:4px">Τι δουλεύει</h3>${TR.catsTable(L[0][1].c)}<h3>Αιτήματα</h3>` : '') + req +
      (notes ? `<h3>Σημειώσεις τεχνικού · ${esc(tn.tname || '')}</h3>${notes}` : '') + '</div>';
  }

  function topHtml(id, c) {
    const SOS = !!S.get('sos', id), T = S.get('tech', id), A = PL.actions, sem = A.seminar.state(id), cmp = A.campaign.state(id), I = PL.icon, map = PL.call.mapUrl(c);
    const N = PL.names, T0 = N.today(), Y = +T0.slice(0, 4), fx = N.fixOf(id), up = N.upcoming(c, T0), dm = (d) => u.fd(d).slice(0, 5);
    return `<h2 style="margin:4px 0 2px">${SOS ? '⭐ ' : ''}${PL.names.badge(c)}${PL.prospects.tag(c)}${esc(c.name)}</h2>` +
      `<div class="mu">${esc(c.addr)}${c.addr && c.city ? ', ' : ''}${esc(c.city)} ${esc(c.zip)}${' · κωδ. ' + esc(c.prospect ? 'ΝΕΟΣ' : (c.codes || [c.code]).join(', '))}</div>` +
      `<div class="cact"><button class="cat" data-callc="${esc(id)}"${PL.call.tels(c).length ? '' : ' disabled'}>${I.phone}<span>Κλήση</span></button>` +
      (map ? `<a class="cat" href="${esc(map)}" target="_blank" rel="noopener">${I.pin}<span>Οδηγίες</span></a>` : `<button class="cat" disabled>${I.pin}<span>Οδηγίες</span></button>`) +
      /* ο τεχνικός: μόνο Κλήση και Οδηγίες (χωρίς Παραγγελία, SOS, λίστα τεχνικού, σεμινάριο, καμπάνια) */
      (PL.can('orders') ? `<button class="cat" id="ordb">${I.cart}<span>Παραγγελία</span></button>` : '') + '</div>' +
      (PL.can('sos') ? `<div class="cchips"><button class="cchip${SOS ? ' sos' : ''}" id="sosb" aria-pressed="${SOS}">${I.star}SOS</button>` +
      `<button class="cchip${T ? ' tech' : ''}" id="techb" aria-pressed="${!!T}">${I.tech16}Τεχνικός</button>` +
      `<button class="cchip${sem ? ' sem' : ''}" id="semb" aria-pressed="${!!sem}">${I.cap}Σεμινάριο${MARK[sem]}</button>` +
      `<button class="cchip${cmp ? ' camp' : ''}" id="campb" aria-pressed="${!!cmp}">${I.pct}Καμπάνια${MARK[cmp]}</button></div>` : '') +
      `${T && T.note ? `<div class="mu">Τεχνικός: ${esc(T.note)}</div>` : ''}` +
      `<div class="cnd"><span>🎉 ${ndLine(c, up, fx, T0)}</span>` +
      `<label class="ndbtn">✎ ${up.length || fx ? 'Αλλαγή' : 'Ορισμός'}<select id="ndsel" aria-label="Αλλαγή γιορτής"><option value="" selected disabled>Διάλεξε γιορτή</option>` +
      `${fx ? '<option value="*">↺ Αυτόματα, από το όνομα</option>' : ''}${fx !== '-' ? '<option value="-">🚫 Δεν γιορτάζει</option>' : ''}` +
      `${up.length > 1 ? `<optgroup label="Από το όνομα">${up.map((x) => ndOpt(x, dm)).join('')}</optgroup>` : ''}` +
      `<optgroup label="Όλες οι μέρες">${N.year(Y).map((x) => ndOpt(x, dm)).join('')}</optgroup></select></label></div>` +
      `${c.alt ? `<div class="mu">Επίσης: ${esc(c.alt.join(' · '))}</div>` : ''}${glance(id, c)}${techBox(id)}` +
      `${c.ex ? `<div class="mu">Έχουν αφαιρεθεί: ${esc(c.exn)} (αρχικός τζίρος ${money(c.tz0)})</div>` : ''}` +
      `${c.tzold != null ? `<div class="mu">Ο τζίρος ενημερώθηκε στο μεγαλύτερο ποσό (Goldwell φέτος· πριν ${money(c.tzold)})</div>` : ''}` +
      `${A.seminar.line(id)}${A.campaign.line(id)}${xoLine(id)}${PL.deals.line(id)}${goldDetail(c)}${ordLine(id)}${brandDetail(id)}${catDetail(id)}${itemsDetail(id)}` +
      `${c.prospect ? prospPanel(id) : ''}<h3>Δουλεύει ήδη</h3><div class="chips" style="flex-wrap:wrap">${M.PR.map((p) => `<button class="chip ${M.works(id).includes(p) ? 'on' : ''}" data-w="${p}">${p}</button>`).join('')}</div>`;
  }

  const formHtml = () => `<h3>Νέα επαφή</h3>
 <label>Προϊόντα που συζητήθηκαν</label><div class="chips" style="flex-wrap:wrap">${M.PR.map((p) => `<button class="chip" data-p="${p}">${p}</button>`).join('')}</div><input id="fp">
 <label>Τι συζητήσαμε</label><textarea id="ft" rows="3"></textarea>
 <label>Να πω την επόμενη φορά</label><textarea id="fo" rows="2"></textarea>
 <label>Εκκρεμότητα για</label><div style="display:flex;gap:6px"><input id="fn" type="date" style="flex:1"><input id="fnt" type="time" style="flex:none;width:120px" aria-label="Ώρα"></div>
 <p><button class="pri" id="sv">Αποθήκευση</button> <span class="mu" id="svmsg"></span></p>`;

  const histHtml = (id) => { const e = M.entries(id);
    return '<h3>Ιστορικό</h3>' + (e.length ? e.map((x, k) => `<div class="ent"><b>${esc(x.d)}</b> ${x.products ? `<span class="pr">${esc(x.products)}</span>` : ''}<div>${esc(x.text)}</div>${x.todo ? `<div><b>Να πω:</b> ${esc(x.todo)}</div>` : ''}${x.next ? `<div class="mu">Επόμενη: ${esc(x.next)}</div>` : ''}<button data-del="${k}" style="padding:2px 8px;font-size:calc(12*var(--u))">διαγραφή</button></div>`).join('') : '<p class="mu">Καμία καταγραφή ακόμα.</p>'); };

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
    try { const doc = Object.assign({}, p, { stops }); await db().set('plans/' + pid, doc); S.put('plans', pid, doc); D.toast('✓ Ο «' + c.name + '» μπήκε στο πρόγραμμα ' + PL.plans.planName(p) + '.'); }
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
      el.innerHTML = `<div id="top"></div><div id="form">${formHtml()}</div><div id="hist"></div>`;
      const $ = (s) => el.querySelector(s);
      const paintTop = () => { const c = M.byId(id); const keep = $('#pmc') && $('#pmc').value;
        $('#top').innerHTML = c ? topHtml(id, c) : '<div class="warn"><b>Δεν βρέθηκε ο πελάτης</b>Ίσως δεν έχουν φορτώσει ακόμα τα δεδομένα.</div>'; if (keep && $('#pmc')) $('#pmc').value = keep; };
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
            const f = $('#fp'), a = f.value.split(',').map((s) => s.trim()).filter(Boolean);
            if (!a.includes(t.dataset.p)) a.push(t.dataset.p); f.value = a.join(', ');
            f.dispatchEvent(new Event('input', { bubbles: true }));   /* μετράει ως γραμμένο: κρατιέται αν φύγεις χωρίς αποθήκευση (drafts.js) */
          }
          else if (t.id === 'sv') {
            const p = $('#fp').value.trim(), x = $('#ft').value.trim(), o = $('#fo').value.trim(), n = $('#fn').value, ntm = $('#fnt').value || '';
            if (!p && !x && !o) { $('#svmsg').textContent = 'Γράψε κάτι πρώτα.'; return; }
            t.disabled = true;
            const entry = Object.assign({ d: u.today(), products: p, text: x, todo: o, next: n }, n && ntm ? { nt: ntm } : {});
            await PL.notes.add(id, entry);
            ['#fp', '#ft', '#fo', '#fn', '#fnt'].forEach((s) => { $(s).value = ''; });
            $('#svmsg').textContent = 'Αποθηκεύτηκε.'; t.disabled = false;
          }
          else if (t.dataset.del !== undefined) {
            if (!await D.confirm('Να διαγραφεί αυτή η καταγραφή από το ιστορικό;')) return;
            await PL.trash.note(id, M.entries(id)[+t.dataset.del], 'Σημείωση · ' + ((M.byId(id) || {}).name || ''));   // στον κάδο, με «Αναίρεση»
          }
        } catch (e) { const m = $('#svmsg'); if (m) m.textContent = 'Δεν αποθηκεύτηκε: ' + ((e && e.message) || e); const b = $('#sv'); if (b) b.disabled = false; }
      });
      return () => { offs.forEach((f) => f()); };
    },
  });
})();
