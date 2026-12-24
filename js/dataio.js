/* ΜΕΤΡΗΣΗ / ΕΞΑΓΩΓΗ (λήψη αντιγράφου) / ΕΙΣΑΓΩΓΗ δεδομένων — ένα αρχείο JSON όπως το dedomena.json.
   Μέτρηση, λήψη αντιγράφου και ενημέρωση από το orders (readUpdate / applyUpdate) έχουν κουμπί ΜΟΝΟ όταν ο χρήστης είναι
   μόνος του, χωρίς server (PL.adapter.solo(): Sales 2.0 στο claude.ai — απόφαση 10/12/2026)· με λογαριασμούς τα κάνει η βάση.
   Η πλήρης εισαγωγή (importData) δεν έχει κουμπί: μένει για τα τεστ και για επαναφορά από αντίγραφο σε ανάγκη (μόνο από το Claude).
   Μιλάει μόνο με PL.adapter (δεν ξέρει πού ζει η βάση). */
(function () {
  const PL = window.PL;
  const COLS = ['balances','balnotes','brands','campaigns','cats','deals','dealmsg','extra','flash','items','manual','month','ndfix','notes','ocat','orders','pdrafts','plans','prospects','route','seminars','settings','sos','tasks','tech','trash','visits','wish','xout','zskip'];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let baseDelay = 600;
  async function retry(fn) {
    for (let a = 0; ; a++) {
      try { return await fn(); }
      catch (e) {
        const c = e && e.code;
        if (a < 8 && (c === 'resource_exhausted' || c === 'unavailable')) { await sleep(baseDelay * Math.min(2 ** a, 16) + Math.random() * baseDelay); continue; }
        throw e;
      }
    }
  }
  async function pool(jobs, n, onDone) {
    let i = 0, done = 0;
    await Promise.all(Array.from({ length: n }, async () => {
      while (i < jobs.length) { const j = jobs[i++]; await j(); onDone && onDone(++done, jobs.length); }
    }));
  }

  PL.dataio = {
    COLS,

    /* όσο τρέχει εισαγωγή, οι δουλειές παρασκηνίου δεν γράφουν (busy > 0) */
    busy: 0,

    /* data = {_meta, συλλογή:{id:{...}}}, clients = [{i,...}]. Οι πελάτες παίρνουν πεδίο owner (ο πωλητής).
       Γράφει ΜΟΝΟ ό,τι λείπει (ίδιο id = ήδη γραμμένο) και δεν σταματά σε σφάλμα: τα αποτυχημένα επιστρέφονται.
       Έτσι μπορεί να ξανατρέξει με ασφάλεια μέχρι να ολοκληρωθεί.  opts.delay = βάση αναμονής σε ms. */
    async importData(data, clients, onProgress, opts) {
      PL.dataio.busy++;
      try {
        if (opts && opts.delay != null) baseDelay = opts.delay;
        const db = PL.adapter.db, owner = PL.adapter.userId();
        const want = []; // {path, doc}
        (clients || []).forEach((c) => want.push({ col: 'clients', id: c.i, doc: Object.assign({}, c, { owner }) }));
        COLS.forEach((col) => Object.entries(data[col] || {}).forEach(([id, doc]) => want.push({ col, id, doc })));
        const have = {};
        for (const col of ['clients'].concat(COLS)) have[col] = new Set((await retry(() => db.list(col))).map((d) => d.id));
        const todo = want.filter((w) => !have[w.col].has(w.id));
        const failed = []; let written = 0;
        const jobs = todo.map((w) => async () => {
          try { await retry(() => db.set(w.col + '/' + w.id, w.doc)); written++; }
          catch (e) { failed.push({ path: w.col + '/' + w.id, code: (e && e.code) || '', message: (e && e.message) || String(e) }); }
        });
        await pool(jobs, 3, onProgress && ((d, t) => onProgress(d, t)));
        if (!failed.length) await retry(() => db.set('sys/import', { at: new Date().toISOString(), source: (data._meta && data._meta.source) || '', backupDate: (data._meta && data._meta.date) || '', owner, docs: want.length }));
        return { total: want.length, already: want.length - todo.length, written, failed };
      } finally { PL.dataio.busy--; }
    },

    /* ΕΝΗΜΕΡΩΣΗ ΑΠΟ ΤΟ ORDERS (απόφαση 27/11/2026, έκδοση 80): αρχείο που φτιάχνει το Claude από το orders και ο χρήστης
       το διαλέγει στις Ρυθμίσεις → «Εισαγωγή ενημέρωσης». Μορφή: {_meta:{kind:'sales2-update', date, note}, docs:{'items/c031':{…}, …}}.
       Γράφει (αντικαθιστά) ΜΟΝΟ τα έγγραφα με τους αριθμούς του orders (UPD_COLS) και στο τέλος το sys/sync.
       Αν το αρχείο έχει οτιδήποτε άλλο (σημειώσεις, επισκέψεις, πελάτες…), απορρίπτεται ολόκληρο πριν γραφτεί τίποτα.
       Ξανατρέχει με ασφάλεια: ίδιο αρχείο = ίδιο αποτέλεσμα. */
    UPD_KIND: 'sales2-update',
    UPD_COLS: ['balances', 'brands', 'cats', 'deals', 'flash', 'items', 'ocat'],
    readUpdate(text) {
      let f;
      try { f = JSON.parse(text); } catch (e) { throw { message: 'Το αρχείο δεν διαβάζεται.' }; }
      if (!f || !f._meta || f._meta.kind !== PL.dataio.UPD_KIND || !f.docs || typeof f.docs !== 'object') throw { message: 'Δεν είναι αρχείο ενημέρωσης του Sales 2.0.' };
      const paths = Object.keys(f.docs);
      if (!paths.length) throw { message: 'Το αρχείο δεν έχει εγγραφές.' };
      const okPath = (p) => { const s = p.split('/'); return s.length === 2 && !!s[1] && (PL.dataio.UPD_COLS.includes(s[0]) || p === 'sys/sync'); };
      const bad = paths.filter((p) => !okPath(p) || !f.docs[p] || typeof f.docs[p] !== 'object' || Array.isArray(f.docs[p]));
      if (bad.length) throw { message: 'Το αρχείο έχει εγγραφές που δεν επιτρέπονται (' + bad.slice(0, 3).join(', ') + '). Δεν γράφτηκε τίποτα.' };
      const by = {}; paths.forEach((p) => { const c = p.split('/')[0]; by[c] = (by[c] || 0) + 1; });
      return { date: String(f._meta.date || ''), note: String(f._meta.note || ''), docs: f.docs, by, total: paths.length };
    },
    async applyUpdate(u, onProgress) {
      PL.dataio.busy++;
      try {
        const db = PL.adapter.db, paths = Object.keys(u.docs).filter((p) => p !== 'sys/sync'), failed = [];
        let written = 0;
        const jobs = paths.map((p) => async () => {
          try { await retry(() => db.set(p, u.docs[p])); written++; }
          catch (e) { failed.push({ path: p, message: (e && e.message) || String(e) }); }
        });
        await pool(jobs, 3, onProgress && ((d, t) => onProgress(d, t)));
        /* sys/sync μόνο όταν γράφτηκαν όλα: έτσι η ημερομηνία ενημέρωσης δεν λέει ποτέ ψέματα */
        if (!failed.length && u.docs['sys/sync']) { await retry(() => db.set('sys/sync', u.docs['sys/sync'])); written++; }
        return { total: u.total, written, failed };
      } finally { PL.dataio.busy--; }
    },

    /* Μέτρηση ζωντανά από τη βάση. */
    async count() {
      const db = PL.adapter.db, out = { cols: {}, docs: 0, collections: 0, clients: 0 };
      out.clients = (await db.list('clients')).length;
      for (const col of COLS) {
        const n = (await db.list(col)).length;
        out.cols[col] = n; out.docs += n; if (n) out.collections++;
      }
      return out;
    },

    async exportAll() {
      const db = PL.adapter.db, out = { _meta: { date: new Date().toISOString().slice(0, 10), counts: {} }, clients: [] };
      out.clients = (await db.list('clients')).map((d) => d);
      for (const col of COLS) {
        const rows = await db.list(col); out[col] = {};
        rows.forEach((r) => { const id = r.id; const x = Object.assign({}, r); delete x.id; out[col][id] = x; });
        out._meta.counts[col] = rows.length;
      }
      return out;
    },

    /* Διαβάζει ένα αρχείο του exportAll → { date, docs: {'συλλογή/id': έγγραφο} } (Διαχείριση → «Εισαγωγή αντιγράφου», lab/team/import.js).
       Μένουν έξω: το «πότε έγινε αντίγραφο» (settings/backup) και το id/owner των πελατών, που τα βάζει ο server. */
    readBackup(text) {
      let f; try { f = JSON.parse(text); } catch (e) { throw { message: 'Το αρχείο δεν διαβάζεται.' }; }
      if (!f || !f._meta || !f._meta.counts || !Array.isArray(f.clients)) throw { message: 'Δεν είναι αντίγραφο του Sales 2.0. Βγάλ’ το από ⚙️ Ρυθμίσεις → Λήψη αντιγράφου.' };
      const docs = {};
      f.clients.forEach((c) => { const id = c && (c.id || c.i); if (!id) return; const x = Object.assign({}, c); delete x.id; delete x.owner; docs['clients/' + id] = x; });
      COLS.forEach((col) => Object.entries(f[col] || {}).forEach(([id, x]) => { if (x && typeof x === 'object' && col + '/' + id !== 'settings/backup') docs[col + '/' + id] = x; }));
      if (!Object.keys(docs).length) throw { message: 'Το αντίγραφο είναι άδειο.' };
      return { date: String(f._meta.date || ''), docs };
    },

    /* Ό,τι αρχείο κι αν διαλέξει ο διαχειριστής (lab/team/import.js): ενημέρωση από το orders → { upd: true, date, docs }, αλλιώς αντίγραφο.
       Το sys/sync μένει έξω: αφορά μόνο το Sales 2.0 (στη βάση το «πότε» το γράφει το ιστορικό). */
    readFile(text) {
      let k = ''; try { k = JSON.parse(text)._meta.kind; } catch (e) { /* το μήνυμα το δίνει το readBackup */ }
      if (k !== PL.dataio.UPD_KIND) return PL.dataio.readBackup(text);
      const f = PL.dataio.readUpdate(text), docs = Object.assign({}, f.docs); delete docs['sys/sync'];
      return { upd: true, date: f.date, docs };
    },

    /* Πλήρες αντίγραφο ασφαλείας σε αρχείο. Η ημερομηνία του φυλάγεται στη βάση (settings/backup) μόνο αν η λήψη έγινε,
       ώστε να βγαίνει η κόκκινη τελεία (⚙️ Αρχικής, Ρυθμίσεις) όταν περάσουν BACKUP_DAYS μέρες. */
    BACKUP_DAYS: 7,
    async backup() {
      const all = await PL.dataio.exportAll();
      await PL.adapter.files.save('pelatologio-' + all._meta.date + '.json', JSON.stringify(all));
      const doc = { d: all._meta.date };
      PL.store.put('settings', 'backup', doc);
      try { await PL.adapter.db.set('settings/backup', doc); } catch (e) { /* το αρχείο κατέβηκε· η ημερομηνία ξαναγράφεται την επόμενη φορά */ }
      return all._meta.date;
    },
    /* Θέλει αντίγραφο: δεν έχει γίνει ποτέ ή πέρασαν BACKUP_DAYS μέρες (κόκκινη τελεία στο ⚙️ της Αρχικής και στις Ρυθμίσεις). */
    backupDue() { const a = PL.dataio.backupAge(); return a == null || a >= PL.dataio.BACKUP_DAYS; },
    /* Μέρες από το τελευταίο αντίγραφο (null = ποτέ). */
    backupAge() {
      const b = PL.store.get('settings', 'backup'); if (!b || !b.d) return null;
      return Math.max(0, Math.round((Date.parse(PL.u.today()) - Date.parse(b.d)) / 864e5));
    },
  };
})();
