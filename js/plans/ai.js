/* Σημειώσεις προγράμματος από το Claude (μόνο όπου υπάρχει, π.χ. claude.ai): χτίζει τις γραμμές πελατών και το αίτημα,
   και διαβάζει την απάντηση. Δεν αποφασίζει το Claude ποιοι μπαίνουν (το κάνει η μηχανή)· γράφει μόνο why και say.
   Το καλεί το rules.js (E.generate / E.suggestOne), που χωρίς Claude γράφει τις σημειώσεις με κανόνες. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, E = PL.plans;
  const r0 = (x) => Math.round(+x || 0);

  /* R: η χρονιά από όπου βγαίνουν τα ποσά (M.ref: στην αρχή της χρονιάς η περσινή, το λέει και το αίτημα) */
  const brandLine = (id, R) => R.brands(id).map((x) => (M.BRL[x.k] || x.k) + ' ' + r0(x.a) + '→' + r0(x.b)).join('; ');
  const catLine = (id, R) => R.cats(id).filter((x) => x.a || x.b || x.f).map((x) => (M.CATL[x.k] || x.k) + ' ' + r0(x.a) + '→' + r0(x.b) + (r0(x.f) !== r0(x.a) ? ' (όλο πέρσι ' + r0(x.f) + ')' : '') + (x.st === 'lost' ? ' ΣΤΑΜΑΤΗΣΕ' : '')).join('; ');
  const itemsLine = (id, R) => {
    const it = R.items(id); if (!it.length) return '';
    const gs = {}; it.forEach((x) => { if ((+x.tc || 0) > 0) { const g = x.g || 'Άλλα'; gs[g] = (gs[g] || 0) + (+x.tc || 0); } });
    const gtx = Object.entries(gs).sort((a, b) => b[1] - a[1]).map(([g, v]) => g + ' ' + r0(v) + '€').join(', ');
    const now = it.filter((x) => (+x.tc || 0) > 0).sort((a, b) => b.tc - a.tc).slice(0, 10).map((x) => x.n + ' (' + (x.qc || 0) + ')');
    const lost = it.filter((x) => (+x.tc || 0) <= 0 && (+x.tp || 0) > 0).sort((a, b) => b.tp - a.tp).slice(0, 6).map((x) => x.n);
    return (gtx ? 'φέτος ανά κατηγορία: ' + gtx + ' | ' : '') + (now.length ? 'είδη φέτος: ' + now.join(', ') : '') + (lost.length ? ' | πέρσι ναι, φέτος όχι: ' + lost.join(', ') : '');
  };
  const dealTag = (id) => { const x = M.dealsAll()[id]; if (!x || !x.goal) return ''; const i = M.deal(x); return 'ΣΥΜΦΩΝΙΑ ' + r0(x.goal) + '€: έχει κάνει ' + r0(i.pct) + '%' + (i.done ? ' (ΤΗΝ ΠΙΑΣΕ)' : ', μένουν ' + r0(i.left) + '€' + (i.ahead < 0 ? ' — ΠΙΣΩ από τον ρυθμό κατά ' + r0(-i.ahead) + '€' : '')); };

  /* Μία γραμμή πελάτη. tag = ετικέτες ειδικών περιπτώσεων. */
  const row = (c, t, tag) => {
    const R = M.ref(), g = R.gold(c), nt = S.get('notes', c.i) || {}, es = (nt.entries || []).slice(0, 3);
    const last = es.map((x) => (`[${x.d}] ${x.text || ''}${x.products ? ' (προϊόντα: ' + x.products + ')' : ''}${x.todo ? ' — ΝΑ ΠΩ: ' + x.todo : ''}${x.next ? ' — επόμενη επαφή: ' + x.next + (x.next <= t ? ' (ΕΧΕΙ ΛΗΞΕΙ)' : '') : ''}`).slice(0, 300)).join(' ; ');
    return [c.i, (tag ? '[' + tag + '] ' : '') + c.name + ((c.alt || []).length ? ' / ' + c.alt.join(' / ') : ''), c.city, (c.addr || '') + (E.areaOf(c) ? ' (' + E.areaOf(c) + ')' : ''), 'τζίρος ' + r0(R.tz(c)) + '€',
      g ? 'Goldwell φέτος ' + r0(g[1]) + ' / πέρσι ίδια περίοδο ' + r0(g[0]) + ' / πέρσι όλο ' + r0(g[2]) : 'Goldwell: —', 'δουλεύει: ' + (M.works(c.i).join(', ') || '—'),
      'κατηγορίες πέρσι→φέτος: ' + (catLine(c.i, R) || '—'), 'μάρκες πέρσι→φέτος: ' + (brandLine(c.i, R) || '—'), itemsLine(c.i, R) || 'είδη: —', last || 'καμία σημείωση'].join(' | ');
  };
  E.row = row;

  const tagOf = (c, ctx) => {
    const id = c.i, t = [];
    if (S.get('sos', id)) t.push('SOS — ΕΠΕΙΓΩΝ');
    const dt = dealTag(id); if (dt) t.push(dt);
    if (E.manual(id) && !M.active(c)) t.push('ΤΟΝ ΕΧΕΙ ΒΑΛΕΙ Ο ΠΩΛΗΤΗΣ ΧΕΙΡΟΚΙΝΗΤΑ ΣΕ ΠΡΟΓΡΑΜΜΑ — να μπαίνει πάντα');
    if (M.bal.owes(id)) { const b = E.owB(id); t.push('ΧΡΩΣΤΑΕΙ ' + r0(b.a) + '€' + (b.o >= 1 ? ', ληξιπρόθεσμα ' + r0(b.o) + '€' : '') + (b.x > 0 ? ', ακάλυπτες' : '') + ' — να μπει οπωσδήποτε για είσπραξη'); }
    const tc = S.get('tech', id); if (tc) t.push('ΧΡΕΙΑΖΕΤΑΙ ΤΕΧΝΙΚΟ' + (tc.note ? ': ' + tc.note : ''));
    if (c.prospect) t.push('ΝΕΟΣ ΠΡΟΣΩΠΙΝΟΣ ΠΕΛΑΤΗΣ, τηλ ' + (c.t1 || '—'));
    else if (ctx.zset.has(id)) t.push('ΧΩΡΙΣ ΤΖΙΡΟ');
    else if (ctx.recentTouch.has(id)) t.push('ΠΡΟΣΦΑΤΗ ΕΠΑΦΗ ΧΩΡΙΣ ΤΖΙΡΟ (' + ctx.touch[id] + ')');
    return t.join(', ');
  };

  /* στην αρχή της χρονιάς τα ποσά των γραμμών είναι της περσινής: να γράψει τις χρονιές με το όνομά τους */
  const yearNote = () => { const R = M.ref(); return R === M ? '' : `\nΠΡΟΣΟΧΗ: το ${M.year()} μόλις άρχισε. Σε όλες τις γραμμές «φέτος» σημαίνει ολόκληρο το ${R.year()} και «πέρσι» το ${R.year() - 1}· στα κείμενά σου γράψε τις χρονιές με αριθμό (π.χ. «το ${R.year()}»), όχι «φέτος» ή «πέρσι».`; };

  /* Σημειώσεις για τους πελάτες all → {notes: {id: {why, say}}, note}. onProgress(k, N). */
  E.aiNotes = async function (cities, all, ctx, onProgress) {
    const t = u.today(), d = new Date(), days = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
    const rows = all.map((c) => row(c, t, tagOf(c, ctx))).join('\n');
    const prompt = `Είσαι βοηθός πωλητή προϊόντων κομμωτηρίου με κατηγορίες: Topchic, Colorance, Gloss tones, Silklift, Subbrand, Dualsenses, Styling, Elumen. Ετοίμασε σημειώσεις για πρόγραμμα επισκέψεων στις περιοχές: ${cities.join(', ')}. Σήμερα είναι ${t} (${days[d.getDay()]}).
Η λίστα έχει ΗΔΗ τους πελάτες που θα επισκεφθεί.${ctx.mode === 'new' ? ' Είναι πρόγραμμα ΜΟΝΟ για όσους δεν επισκέφθηκε αυτόν τον μήνα.' : ctx.mode === 'rest' ? ' Είναι δεύτερο πρόγραμμα για την ίδια περιοχή, με όσους ΔΕΝ μπήκαν στο ενεργό πρόγραμμα.' : ''} ΔΕΝ επιλέγεις εσύ· πρέπει να εμφανίζονται ΟΛΟΙ, ακριβώς μία φορά ο καθένας.
Μορφή γραμμής: id | όνομα | πόλη | διεύθυνση | τζίρος φέτος | Goldwell φέτος / πέρσι | δουλεύει ήδη | κατηγορίες πέρσι ίδια περίοδο→φέτος | τελευταίες σημειώσεις. Χρησιμοποίησε τις κατηγορίες: αν κάποια «ΣΤΑΜΑΤΗΣΕ» ή πέφτει πολύ, πες στον πωλητή να ρωτήσει γιατί και να την ξαναπροτείνει· αν αγοράζει κάτι νέο, πρότεινε συμπληρωματική κατηγορία (νεότερη πρώτη).
Για κάθε πελάτη γράψε why (μία πρόταση με πραγματικά στοιχεία) και say (2-4 σύντομα σημεία τι να πει, μόνο με βάση τα δεδομένα). Μην επινοείς γεγονότα ή ποσά. Ο τζίρος δεν περιλαμβάνει Kerasilk και Moroccanoil, και η σύγκριση με πέρσι αφορά μόνο Goldwell.${yearNote()}
Ειδικές περιπτώσεις: οι [SOS — ΕΠΕΙΓΩΝ] τους σημείωσε ο πωλητής ως επείγοντες· βάλ' τους πρώτους στην πόλη τους. Οι [ΝΕΟΣ ΠΡΟΣΩΠΙΝΟΣ ΠΕΛΑΤΗΣ] είναι νέοι (τηλεφώνησε ή επισκέψου για ραντεβού). Οι [ΧΩΡΙΣ ΤΖΙΡΟ] δεν αγοράζουν· πρότεινε 1-2 προϊόντα να δοκιμάσουν. Οι [ΠΡΟΣΦΑΤΗ ΕΠΑΦΗ ΧΩΡΙΣ ΤΖΙΡΟ] δεν έχουν τζίρο αλλά ο πωλητής τους είδε ή μίλησε μαζί τους τους τελευταίους 6 μήνες· στηρίξου στις σημειώσεις του για το why/say και βοήθησέ τον να κλείσει πρώτη παραγγελία.
Η σειρά της διαδρομής γίνεται αυτόματα κατά διεύθυνση, οπότε μην ασχοληθείς με αυτήν· στο why τόνισε όσους έχουν εκκρεμότητα που έχει λήξει ή «ΝΑ ΠΩ» και όσους με μεγάλο τζίρο πέφτουν σε σχέση με πέρσι.
Απάντησε ΜΟΝΟ με JSON: {"stops":[{"customer_id":"","why":"","say":[""]}],"note":""}. Στο note γράψε μία σύντομη σημείωση μόνο αν κάτι είναι σημαντικό.

ΠΕΛΑΤΕΣ:
${rows}`;
    const N = all.length;
    const r = await PL.adapter.ai.json(prompt, { modelTier: 'default', cache: false, onText: ({ text }) => { onProgress && onProgress(Math.min(N, (String(text).match(/"customer_id"/g) || []).length), N); } });
    const ids = new Set(all.map((c) => c.i)), notes = {};
    ((r && r.stops) || []).forEach((s) => { if (ids.has(s.customer_id) && !notes[s.customer_id] && s.why) notes[s.customer_id] = { why: s.why, say: Array.isArray(s.say) ? s.say : [] }; });
    return { notes, note: (r && r.note) || '' };
  };

  /* Νέα πρόταση για πελάτη χωρίς τζίρο που αντικαθιστά άλλον (🔄). */
  E.aiOne = async (c) => {
    const r = await PL.adapter.ai.json(`Είσαι βοηθός πωλητή προϊόντων κομμωτηρίου (κατηγορίες: Topchic, Colorance, Gloss tones, Silklift, Subbrand, Dualsenses, Styling, Elumen). Ο πελάτης παρακάτω δεν αγοράζει (χωρίς τζίρο) και ο πωλητής θα τον επισκεφθεί για να τον ξανανοίξει. Γράψε why (μία πρόταση με τα πραγματικά στοιχεία) και say (2-3 σύντομα σημεία, π.χ. 1-2 προϊόντα να δοκιμάσει). Μην επινοείς γεγονότα ή ποσά.${yearNote()} Απάντησε ΜΟΝΟ με JSON: {"why":"","say":[""]}\n\n${row(c, u.today(), 'ΧΩΡΙΣ ΤΖΙΡΟ')}`, { modelTier: 'quick', cache: false });
    return { why: (r && r.why) || '', say: Array.isArray(r && r.say) ? r.say : [] };
  };
})();
