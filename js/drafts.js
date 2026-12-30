/* ΜΙΣΟΓΡΑΜΜΕΝΑ ΚΕΙΜΕΝΑ: ό,τι έγραψε ο χρήστης σε πεδίο και δεν αποθήκευσε, δεν χάνεται όταν φεύγει από τη σελίδα
   (Πίσω, άλλος πελάτης στο τάμπλετ, γύρισμα οθόνης, κλείσιμο εφαρμογής). Όταν ξανανοίξει την ίδια σελίδα
   (ίδια σελίδα + ίδιες παράμετροι, π.χ. ίδια καρτέλα πελάτη) το κείμενο ξαναμπαίνει στη θέση του.
   - Κρατά μόνο πεδία κειμένου με id που ΑΓΓΙΞΕ ο χρήστης (συμβάν input), όχι τιμές που έβαλε η σελίδα. Πεδίο με το ίδιο id για πολλές
     εγγραφές (π.χ. ώρα ραντεβού σε κάθε στάση) έχει και data-dk = ποια εγγραφή, ώστε να μην μπει το κείμενο του ενός στον άλλον.
   - Ό,τι αποθηκεύτηκε δεν ξαναγυρνά: η σελίδα γράφει με await PL.drafts.saving(el, εγγραφή, 'πεδία') (30/12/2026). Όσο η εγγραφή ταξιδεύει τα πεδία
     μετρούν ως αποθηκευμένα (φεύγοντας από τη σελίδα δεν μένουν «μισογραμμένα», αλλιώς η ίδια σημείωση γραφόταν δύο φορές)· αν αποτύχει,
     ξαναγίνονται μισογραμμένα, κι ας έχει κλείσει η σελίδα.
   - Φυλάγεται στη συσκευή (localStorage, μόνο για ευκολία) και σβήνεται μετά από 7 μέρες.
   Το καλεί μόνο το core.js (mount/unmount σελίδας). */
(function () {
  const PL = window.PL;
  const KEY = 'pl.drafts', DAYS = 7;
  /* κείμενα και ημερομηνίες· όχι αναζητήσεις (type=search) και αριθμοί-ρυθμίσεις (type=number) */
  const TXT = 'textarea,input:not([type]),input[type=text],input[type=tel],input[type=email],input[type=url],input[type=date],input[type=time]';
  let all = {};
  try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { all = {}; }
  const old = Date.now() - DAYS * 864e5;
  Object.keys(all).forEach((k) => { if (!all[k] || !(all[k].t > old)) delete all[k]; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* μένει στη μνήμη για αυτή τη συνεδρία */ } };
  const keyOf = (e) => e.id + '|' + JSON.stringify(e.params || {});
  /* πεδίο ↔ το όνομά του εδώ: id, ή id@εγγραφή */
  const nameOf = (t) => t.id + (t.dataset.dk ? '@' + t.dataset.dk : '');
  const field = (el, id) => { const f = el.querySelector('#' + CSS.escape(id.split('@')[0])); return f && f.matches(TXT) && nameOf(f) === id ? f : null; };
  const pages = new Set();   // όσες σελίδες είναι ανοιχτές τώρα

  /* Παρακολουθεί μια σελίδα που μόλις φτιάχτηκε· επιστρέφει { off(): τη φυλάει, keep(closing): φυλάει χωρίς να σταματά (closing: κλείνει η εφαρμογή) }. */
  function track(el, e) {
    const k = keyOf(e), dirty = new Set(), done = new Set(), sent = new Map(), want = Object.assign({}, (all[k] || {}).f);   // sent: πεδίο → η τιμή που αποθηκεύεται τώρα
    const onInput = (ev) => { const t = ev.target; if (t.id && t.matches && t.matches(TXT)) dirty.add(nameOf(t)); };
    el.addEventListener('input', onInput, true);

    /* Επαναφορά: κάποια πεδία εμφανίζονται λίγο μετά (όταν φορτώσουν τα δεδομένα), γι' αυτό κοιτάμε για λίγα δευτερόλεπτα.
       Κάθε πεδίο επανέρχεται ΜΙΑ φορά· αν η σελίδα το ξαναφτιάξει (π.χ. μετά από αποθήκευση), δεν ξαναμπαίνει. */
    let told = false, obs = null, stop = null;
    const apply = () => {
      Object.keys(want).forEach((id) => {
        if (done.has(id) || dirty.has(id)) return;
        const f = field(el, id); if (!f) return;
        done.add(id);
        if (f.value === want[id]) return;
        f.value = want[id]; dirty.add(id);
        f.dispatchEvent(new Event('input', { bubbles: true }));
        if (!told) { told = true; setTimeout(() => PL.dlg && PL.dlg.toast('Κράτησα ό,τι είχες γράψει'), 0); }
      });
      if (done.size === Object.keys(want).length) end();
    };
    const end = () => { if (obs) obs.disconnect(); obs = null; clearTimeout(stop); };
    if (Object.keys(want).length) {
      apply();
      if (done.size < Object.keys(want).length) { obs = new MutationObserver(apply); obs.observe(el, { childList: true, subtree: true }); stop = setTimeout(end, 4000); }
    }

    const keep = (closing) => {
      const f = {}, lost = closing && PL.adapter.solo();   // στο claude.ai δεν υπάρχει φύλαξη στη συσκευή: αν κλείσει όσο ταξιδεύει, καλύτερα να ξαναφανεί
      dirty.forEach((id) => { const x = field(el, id); if (x && x.value.trim() && (lost || sent.get(id) !== x.value)) f[id] = x.value; });
      /* Πεδία που είχαν μείνει από πριν και η σελίδα δεν τα έδειξε (π.χ. κλειστή ενότητα που δεν φτιάχτηκε) δεν χάνονται. */
      Object.keys(want).forEach((id) => { if (!done.has(id) && !dirty.has(id)) f[id] = want[id]; });
      if (Object.keys(f).length) all[k] = { t: Date.now(), f }; else delete all[k];
      save();
    };
    /* job: η εγγραφή (υπόσχεση)· only: ποια πεδία γράφει ('fp ft fo'· χωρίς αυτό, όλα της σελίδας). Γυρνά ό,τι γυρνά η εγγραφή, ή το λάθος της. */
    async function saving(job, only) {
      const v = new Map(), ids = only && only.split(' '); dirty.forEach((id) => { const x = (!ids || ids.includes(id.split('@')[0])) && field(el, id); if (x) { v.set(id, x.value); sent.set(id, x.value); } });
      const free = () => v.forEach((t, id) => { if (sent.get(id) === t) sent.delete(id); });
      try { const r = await job; free(); v.forEach((t, id) => { const x = field(el, id); if (!x || !x.value || x.value === t) dirty.delete(id); }); return r; }
      catch (err) { free();
        if (!pages.has(me)) { const f = Object.fromEntries([...v].filter(([, t]) => t.trim())); if (Object.keys(f).length) { all[k] = { t: Date.now(), f: Object.assign({}, (all[k] || {}).f, f) }; save(); PL.dlg.toast('Δεν αποθηκεύτηκε. Κράτησα ό,τι είχες γράψει.'); } }
        throw err; }
    }
    const me = { el, keep, saving, off() { end(); keep(); el.removeEventListener('input', onInput, true); pages.delete(me); } };
    pages.add(me); return me;
  }

  PL.drafts = { track, saving(el, job, only) { const p = [...pages].find((x) => x.el === el); return p ? p.saving(job, only) : job; } };
})();
