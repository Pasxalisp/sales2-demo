/* ΠΡΟΣΑΡΜΟΓΕΑΣ — το ΜΟΝΟ σημείο που μιλάει με βάση, Claude, αρχεία και χρήστη.
   Όλο το υπόλοιπο πρόγραμμα καλεί PL.adapter.* και δεν ξέρει πού ζουν τα δεδομένα.
   Σήμερα: claude.ai (db / sample / downloads / user). Αύριο: αλλάζει μόνο αυτό το αρχείο
   (π.χ. Supabase + δικό μας server για το Claude). Αν δεν υπάρχει claude.ai → τοπική μνήμη (δοκιμές).
   Δοκιμαστική έκδοση σε δική της σελίδα: το js/demo-seed.js ορίζει window.PL_LOCAL = {key, seed:{path: doc}}.
   Τότε η τοπική μνήμη ξεκινά από τα ψεύτικα δεδομένα και οι αλλαγές του χρήστη φυλάγονται στη συσκευή (localStorage).
   Με βάση δεδομένων (db.html, lab/supa/session.js): το PL_LOCAL.remote γράφει κάθε αλλαγή στη βάση και φέρνει τις αλλαγές
   άλλης συσκευής (listen)· now(διαδρομή) = τι ισχύει τώρα· far(συλλογή) = υπόσχεση για όσες δεν έρχονται στο άνοιγμα. Τα δεδομένα φορτώνουν πριν ξεκινήσει η εφαρμογή (window.PL_BOOT).
   Πολλοί χρήστες (PL.adapter.org): χρήστες, ομάδες, ποιος βλέπει ποιον και τα δεδομένα ενός πωλητή για τον υπεύθυνο/διευθυντή.
   Σήμερα υπάρχει μόνο στη δοκιμαστική (lab/team/session.js, PL_LOCAL.org)· στο claude.ai είναι null. Στην κανονική έκδοση
   θα τα δίνει ο server (π.χ. Supabase): org.me, teams(), team(id), sellers(tid), data(uid) → {all, get}, users(), saveUser(x), login/logout. */
(function () {
  const PL = (window.PL = window.PL || {});
  let db = null, sample = null, dl = null, uid = null, mode = 'local';
  const mem = new Map();            // path -> object   (μόνο για τοπική λειτουργία)
  const memWatch = new Set();       // {col, cb}

  const parts = (p) => p.split('/');
  const colOf = (p) => parts(p).slice(0, -1).join('/'), idOf = (p) => parts(p).pop();
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const snapDocs = (s) => s.docs.map((d) => Object.assign({ id: d.id }, d.data()));

  /* claude.ai (30/12/2026): κάθε αλλαγή φαίνεται αμέσως παντού, όπως και με λογαριασμούς, και φεύγει στη βάση με τη σειρά που έγινε.
     Όσο ταξιδεύει (WAIT) ισχύει αυτή, ό,τι κι αν δείχνει ακόμα η βάση· αν τελικά δεν γραφτεί, η εικόνα γυρνά πίσω και ο καλών παίρνει λάθος.
     Έτσι δύο γρήγορες αλλαγές στο ίδιο έγγραφο με αδύναμο σήμα δεν σβήνουν η μία την άλλη. Όταν μια αλλαγή δεν σταλεί μόνη της επειδή ήρθε νεότερη
     που την περιέχει, «αποθηκεύτηκε» ή «δεν αποθηκεύτηκε» λέγεται και για τις δύο μαζί, από τη νεότερη. */
  const WAIT = new Map();           // διαδρομή → { doc: έγγραφο ή null (σβήσιμο) }
  const LANE = new Map();           // διαδρομή → η τελευταία εγγραφή της στη σειρά
  const COL = new Map();            // συλλογή → { docs: Map id → έγγραφο (όπως το είπε η βάση), all: ήρθε ολόκληρη, cbs }
  const cloudShow = (col) => {
    const w = COL.get(col); if (!w || !w.docs) return;   // δεν ήρθε ακόμα η πρώτη εικόνα: οι αλλαγές μπαίνουν μαζί της
    const m = new Map(w.docs);
    WAIT.forEach((j, p) => { if (colOf(p) !== col) return; if (j.doc === null) m.delete(idOf(p)); else m.set(idOf(p), j.doc); });
    const L = [...m].map(([id, d]) => Object.assign({ id }, d));
    w.cbs.forEach((cb) => cb(L, w.all));
  };
  /* στιγμιαίο πρόβλημα της πλατφόρμας («unavailable»): μία δεύτερη προσπάθεια σε λίγο, όπως το ζητά η ίδια (κάθε εγγραφή γράφει ολόκληρο το έγγραφο,
     άρα δύο φορές είναι το ίδιο με μία) */
  const again = (f) => f().catch((e) => { if (!e || e.code !== 'unavailable') throw e; return new Promise((r) => setTimeout(r, 400 + Math.random() * 800)).then(f); });
  function cloudWrite(path, doc, run) {
    const col = colOf(path), job = { doc: doc === null ? null : clone(doc) };
    WAIT.set(path, job); cloudShow(col);
    const newer = () => { const n = WAIT.get(path); return n && n !== job ? n : null; };
    const go = async () => {   // επιστρέφει τη νεότερη, αν εκείνη αποφασίζει
      if (newer()) return newer();
      try { await run(job.doc); } catch (e) { if (newer()) return newer(); WAIT.delete(path); cloudShow(col); throw e; }
      const w = COL.get(col); if (w && w.docs) { if (job.doc === null) w.docs.delete(idOf(path)); else w.docs.set(idOf(path), job.doc); }
      if (!newer()) WAIT.delete(path);
      return null;
    };
    const turn = (LANE.get(path) || Promise.resolve()).catch(() => {}).then(go); LANE.set(path, turn);
    job.done = turn.then((n) => (n ? n.done : undefined));
    return job.done;
  }

  /* Τοπική έκδοση με αποθήκευση: κρατάμε μόνο τις αλλαγές πάνω από τα ψεύτικα δεδομένα (path -> doc | null). */
  const LOCAL = window.PL_LOCAL || null;
  let over = {};
  const loadLocal = () => {
    Object.entries(LOCAL.seed || {}).forEach(([p, v]) => mem.set(p, v));
    try { over = JSON.parse(localStorage.getItem(LOCAL.key) || '{}') || {}; } catch (e) { over = {}; }
    Object.entries(over).forEach(([p, v]) => { if (v === null) mem.delete(p); else mem.set(p, v); });
  };
  const keep = (path) => {
    if (!LOCAL) return;
    over[path] = mem.has(path) ? mem.get(path) : null;
    try { localStorage.setItem(LOCAL.key, JSON.stringify(over)); } catch (e) { /* γεμάτη ή κλειστή μνήμη: μένει μόνο για αυτή τη συνεδρία */ }
  };

  const memList = (col) => [...mem.entries()]
    .filter(([p]) => colOf(p) === col)
    .map(([p, v]) => Object.assign({ id: parts(p).pop() }, v));
  const notify = (path) => memWatch.forEach((w) => { if (w.col === colOf(path)) w.cb(memList(w.col)); });
  /* μία αλλαγή στη μνήμη: ενημερώνει τις σελίδες και τη φυλάει (βάση ή συσκευή). Αν η βάση την απορρίψει, μπαίνει ξανά ό,τι ισχύει
     (remote.now) και ο καλών παίρνει λάθος. */
  const memChanged = async (path) => {
    notify(path);
    if (!(LOCAL && LOCAL.remote)) { keep(path); return; }
    try { await LOCAL.remote.put(path, mem.has(path) ? mem.get(path) : null); } catch (e) { fromRemote([[path, LOCAL.remote.now(path)]]); throw e; }
  };
  /* αλλαγές από άλλη συσκευή (μόνο με βάση), L = [[διαδρομή, έγγραφο ή null]]: μπαίνουν στη μνήμη χωρίς να ξαναγραφτούν. Πρώτα όλες, και μετά κάθε συλλογή
     ενημερώνει τις σελίδες μία φορά (μια ενημέρωση από το orders είναι εκατοντάδες έγγραφα) */
  const fromRemote = (L) => {
    const cols = new Set();
    L.forEach(([path, d]) => {
      if (PL.u.canon(d) === PL.u.canon(mem.has(path) ? mem.get(path) : null)) return;
      if (d === null || d === undefined) mem.delete(path); else mem.set(path, d);
      cols.add(colOf(path));
    });
    cols.forEach((c) => notify(c + '/'));
  };

  const ready = (async () => {
    try {
      if (window.claude && claude.use) {
        db = await claude.use('db');
        const user = await claude.use('user');
        sample = await claude.use('sample');
        dl = await claude.use('downloads');
        uid = user ? await user.id() : null;
      }
    } catch (e) { /* μένει τοπικά */ }
    mode = db ? 'cloud' : 'local';
    if (!db && window.PL_BOOT) { try { await window.PL_BOOT; } catch (e) { /* χωρίς σύνδεση με τη βάση: η σελίδα το λέει (db.html) */ } }
    if (!db && LOCAL) { loadLocal(); if (LOCAL.remote) LOCAL.remote.listen(fromRemote); }
    PL.bus && PL.bus.emit('adapter', mode);
    return mode;
  })();

  PL.adapter = {
    ready,
    mode: () => mode,
    userId: () => uid,
    /* η χρονιά που τρέχει (js/year.js): του ημερολογίου· το δημόσιο demo με τα σταθερά ψεύτικα στοιχεία δηλώνει τη δική του (PL_LOCAL.year) */
    year: () => (LOCAL && LOCAL.year) || new Date().getFullYear(),
    org: (LOCAL && LOCAL.org) || null,
    /* Ένας χρήστης χωρίς server (Sales 2.0 στο claude.ai): ο ίδιος περνά την ενημέρωση από το orders και κρατά αντίγραφο
       (Ρυθμίσεις → Δεδομένα, js/pages/data.js). Με λογαριασμούς ή στο δοκιμαστικό τα κάνει ο server. */
    solo: () => mode === 'cloud',

    /* Κάθε εγγραφή ανακοινώνεται στο PL.bus ('write', διαδρομή) — π.χ. για τη μέτρηση χρήσης. */
    db: {
      async get(path) {
        if (!db) return mem.has(path) ? mem.get(path) : null;
        if (WAIT.has(path)) return clone(WAIT.get(path).doc);
        const s = await again(() => db.doc(path).get());
        return s.exists ? s.data() : null;
      },
      async set(path, obj) {
        PL.bus.emit('write', path);
        if (!db) { mem.set(path, clone(obj)); await memChanged(path); return; }
        await cloudWrite(path, obj, (d) => again(() => db.doc(path).set(d)));
      },
      async remove(path) {
        PL.bus.emit('write', path);
        if (!db) { mem.delete(path); await memChanged(path); return; }
        await cloudWrite(path, null, () => again(() => db.doc(path).delete()));
      },
      async list(col) {
        if (!db) return memList(col);
        return snapDocs(await again(() => db.collection(col).get()));
      },
      /* Συνδρομή: μία φορά ανά συλλογή, επιστρέφει συνάρτηση διακοπής. cb(έγγραφα, όλα)· όλα = false: στο claude.ai οι πρώτες εικόνες μιας συλλογής
         μπορεί να είναι μερικές (metadata.fromCache), η ολόκληρη έρχεται αμέσως μετά (αν αργήσει 3″, διαβάζεται χωριστά, complete). Αν κοπεί η σύνδεση με
         την πλατφόρμα, ανοίγει ξανά μόνη της. */
      watch(col, cb, err) {
        if (!db) {
          const w = { col, cb }, far = LOCAL && LOCAL.remote && LOCAL.remote.far(col); memWatch.add(w);   // far: συλλογή που δεν έρχεται στο άνοιγμα (ράφι κλειστής χρονιάς, js/year.js)
          if (far) far.then((m) => { Object.keys(m).forEach((id) => mem.set(col + '/' + id, m[id])); cb(memList(col)); }); else cb(memList(col));
          return () => memWatch.delete(w);
        }
        let w = COL.get(col), off = null, gone = false, tries = 0; if (!w) COL.set(col, (w = { docs: null, all: false, cbs: new Set() })); w.cbs.add(cb);
        const open = () => {
          off = db.collection(col).onSnapshot((s) => {
            const L = s.docs.map((d) => [d.id, d.data()]), part = !!(s.metadata && s.metadata.fromCache); tries = 0;
            if (part && w.all) L.forEach(([id, d]) => w.docs.set(id, d)); else w.docs = new Map(L);   // μερική εικόνα πάνω από ολόκληρη: δεν βγάζει όσα λείπουν
            if (!part) w.all = true; else if (!w.all && !w.late) w.late = setTimeout(() => PL.adapter.db.complete(col).catch(() => {}), 3000);
            cloudShow(col);
          }, (e) => { if (gone) return; if (e && e.code === 'unavailable') setTimeout(() => { if (!gone) open(); }, Math.min(60, 2 ** ++tries) * 1000); else if (err) err(e); });
        };
        open();
        return () => { gone = true; w.cbs.delete(cb); off(); };
      },
      /* ολόκληρη η συλλογή, σίγουρα: αν η συνδρομή της δεν την έχει φέρει ακόμα ολόκληρη, διαβάζεται τώρα μία φορά */
      async complete(col) {
        const w = COL.get(col); if (!w || w.all) return;
        const L = (await again(() => db.collection(col).get())).docs; if (w.all) return;
        w.docs = new Map(L.map((d) => [d.id, d.data()])); w.all = true; cloudShow(col);
      },
      /* Εξαγωγή / εισαγωγή όλης της βάσης ως ένα αρχείο (όπως το dedomena.json) — προστίθεται στο βήμα 2. */
    },

    ai: {
      available: () => !!sample,
      async ask(input, opts) {
        if (!sample) throw { code: 'not_granted', message: 'Το Claude δεν είναι διαθέσιμο εδώ.' };
        return sample(input, opts);
      },
      async json(input, opts) {
        if (!sample) throw { code: 'not_granted', message: 'Το Claude δεν είναι διαθέσιμο εδώ.' };
        return sample.json(input, opts);
      },
      limits: async () => (sample && sample.limits ? sample.limits() : null),
    },

    /* Λήψη αρχείου: στο claude.ai μέσω downloads· σε δική μας σελίδα με απλή λήψη του browser. */
    files: {
      available: () => !!dl || mode === 'local',
      async save(filename, data) {
        if (dl) return dl.save({ filename, data });
        if (mode !== 'local') throw { code: 'not_granted', message: 'Η λήψη αρχείων δεν είναι διαθέσιμη εδώ.' };
        const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
        const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      },
    },
  };
})();
