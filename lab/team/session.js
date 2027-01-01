/* ΔΟΚΙΜΑΣΤΙΚΟ «Χρήστες και ρόλοι» (lab/team/, μόνο στη δοκιμαστική έκδοση — όχι στο Sales 2.0).
   Παίζει τον ρόλο του SERVER μέσα στη συσκευή: είσοδος, ποιος βλέπει τι, ποια δεδομένα δίνονται σε κάθε χρήστη.
   Τρέχει ΠΡΙΝ από τον adapter. Στην έκδοση με βάση (db.html) τα ίδια τα κάνει η βάση με τους κανόνες της (lab/supa/session.js,
   supabase/schema.sql): αλλάζει μόνο αυτό το αρχείο και ο adapter· οι σελίδες και οι υπολογισμοί μένουν ίδιοι.

   Δικαιώματα (29/11/2026): ΟΛΑ από τον πίνακα ρόλων του js/perms.js (PL_PERMS) — οι αρχικές τιμές και οι αλλαγές του διαχειριστή
   (σελίδα «Δικαιώματα ρόλων», φυλάγονται στο '<key>:org'.rperms). lv(χρήστης, δικαίωμα) = ό,τι ισχύει γι' αυτόν.
   - Κάθε πελάτης ανήκει σε έναν πωλητή: owner = κωδικός πωλητή (όπως στο orders). Ο πωλητής παίρνει τους δικούς του και ό,τι
     κρέμεται από αυτούς (σημειώσεις, επισκέψεις, υπόλοιπα, συμφωνίες, τζίροι, είδη, προγράμματα, εκκρεμότητες…).
   - Τα δεδομένα άλλου πωλητή: κάθε συλλογή με το δικαίωμά της (PL_PERMS.collPerm: πελάτες → «Βλέπει πελάτες», υπόλοιπα → «Βλέπει
     υπόλοιπα», συμφωνίες, προγράμματα) και την έκτασή του (της ομάδας του / όλων). Μόνο ανάγνωση.
   - Εγγραφές στα δικά του: σημειώσεις/επισκέψεις θέλουν «Γράφει σημειώσεις», παραγγελίες «Ετοιμάζει παραγγελίες», προγράμματα
     «Προγράμματα επισκέψεων» (PL_PERMS.writePerm).
   - Κλειδωμένα (PL_PERMS.lockPerm): στοιχεία πελάτη μόνο ο διαχειριστής (fixClient, διόρθωση λάθους)· υπόλοιπα ο διαχειριστής και το
     λογιστήριο (στην κανονική έκδοση αυτόματα· εδώ «Κατάθεση» από τη Διαχείριση για δοκιμή).
   - Νούμερα από το orders (PL_PERMS.serverOnly: είδη, κατηγορίες, μάρκες, συμφωνίες, FLASH): κανένας χρήστης δεν τα γράφει (04/12, Σ2).
   - Τεχνικός: δεν έχει πελάτες, ποσά, παραγγελίες ή καμπάνιες. Παίρνει ΜΟΝΟ τα αιτήματα που βλέπει («Βλέπει αιτήματα») και από
     αυτά «πελάτες» (μόνο όνομα, διεύθυνση, τηλέφωνα), τις δικές του σημειώσεις, τα σεμινάρια με τους πελάτες των αιτημάτων του.
     Ο πωλητής βλέπει τις σημειώσεις του τεχνικού για τους πελάτες του (tnotes).
   - Αιτήματα τεχνικού (treq) είναι ΚΟΙΝΑ: νέο στέλνει όποιος έχει «Στέλνει αίτημα» προς ενεργό τεχνικό· ο πωλητής του αιτήματος
     αλλάζει ό,τι θέλει (όχι πελάτη/πωλητή)· με «Αποδέχεται…» αλλάζει κατάσταση, ραντεβού, αναφορά όποιος το βλέπει (ο τεχνικός του,
     ο διαχειριστής)· με «Μοιράζει αιτήματα» αλλάζει τον τεχνικό όποιος το βλέπει. Κανείς δεν το σβήνει (ακύρωση = «cancel»).
   - Σεμινάρια είναι ΚΟΙΝΑ (seminars/{id} = {title, date, time, notes, created, by, reg: {πελάτης: {sid, sname, name, city, t, n, st}}}):
     στοιχεία/νέο/διαγραφή με «Φτιάχνει σεμινάρια» του ρόλου· δηλώσεις με «Δηλώνει
     κομμωτήρια», ο καθένας μόνο τις δικές του· των άλλων με «Βλέπει δηλώσεις άλλων» (μόνο ονόματα / πλήρη της ομάδας / πλήρη όλων).
   - Διαχείριση: χρήστες «Χρήστες» (τη σημαία «διαχειριστής» μόνο ο διαχειριστής), χρήση
     «Βλέπει χρήση», πίνακας ρόλων ΜΟΝΟ ο διαχειριστής.
   - Ιστορικό (29/11): κάθε αλλαγή (έγγραφα, σεμινάρια, αιτήματα, χρήστες, δικαιώματα) με ποιος/πότε/πώς ήταν πριν, και αναίρεση από
     όποιον έχει «Ιστορικό αλλαγών» (org.history). Εδώ στο '<key>:audit', τα τελευταία 300.
   Αποθήκευση στη συσκευή: αλλαγές κάθε χρήστη στο '<key>:<id>', χρήστες και πίνακας ρόλων στο '<key>:org', είσοδος στο '<key>:session',
   κοινά (αιτήματα, σεμινάρια) στο '<key>:shared'. */
(function () {
  const BASE = window.PL_LOCAL, P = window.PL_PERMS; if (!BASE || !BASE.seed || !P) return;
  const SEED = BASE.seed, NS = BASE.key || 'sales2-demo', PASS = 'demo';
  const ls = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* χωρίς αποθήκευση: μένει για αυτή τη συνεδρία */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* τίποτα */ } },
  };
  const col = (p) => p.slice(0, p.lastIndexOf('/')), idOf = (p) => p.slice(p.lastIndexOf('/') + 1);
  const ROLES = Object.fromEntries(P.ROLES);
  const TECHS = new Set(P.TECHS);                                               // χωρίς πελάτες, ποσά, παραγγελίες

  /* ---- πίνακες χρηστών και ομάδων (σπόρος + αλλαγές στο org) ---- */
  const tables = {};   // ο σπόρος δεν αλλάζει: κάθε πίνακας μία φορά (αλλιώς η Αρχική του διευθυντή άνοιγε σε 2″)
  const table = (c) => tables[c] || (tables[c] = Object.entries(SEED).filter(([p]) => col(p) === c).map(([p, d]) => Object.assign({ id: idOf(p) }, d)));
  const TEAMS = table('teams');
  const orgDoc = () => ls.get(NS + ':org') || {};
  let usersOf = { raw: null };   // ζητιούνται για κάθε πελάτη (δικαιώματα): ξαναχτίζονται μόνο αν άλλαξε το κείμενό τους στη συσκευή (30/12/2026)
  function org0() {
    let raw = ''; try { raw = localStorage.getItem(NS + ':org') || ''; } catch (e) { /* τίποτα */ }
    if (usersOf.raw !== raw) { const o = orgDoc(), ch = o.users || {};
      usersOf = { raw, rperms: o.rperms || {}, L: table('users').map((x) => Object.assign({}, x, ch[x.id] || {})).concat(Object.entries(ch).filter(([id]) => !SEED['users/' + id]).map(([id, d]) => Object.assign({ id }, d))) }; }
    return usersOf;
  }
  const users = () => org0().L.map((x) => Object.assign({}, x));
  const user = (id) => { const x = org0().L.find((z) => z.id === id); return x ? Object.assign({}, x) : null; };

  /* ---- δικαιώματα: ο πίνακας ρόλων (αλλαγές του διαχειριστή πάνω στα αρχικά) ---- */
  const RM = () => org0().rperms;
  const lv = (uid, k) => P.lvl(RM(), user(uid), k);
  /* ποιων χρηστών τα δεδομένα αφορά η έκταση ενός δικαιώματος (της ομάδας του / όλων)· «μόνο τα δικά του» = κανενός άλλου */
  function ids(uid, k) {
    const s = P.scope(RM(), user(uid), k), x = user(uid);
    if (s === 'all') return new Set(users().filter((z) => z.active).map((z) => z.id));
    if (s === 'team' && x && x.team) return new Set(users().filter((z) => z.active && z.team === x.team).map((z) => z.id));
    return new Set();
  }
  /* βλέπει ο viewer το έγγραφο path του owner; (τα δικά του πάντα) */
  const sees = (viewer, owner, path) => { if (viewer === owner) return true; const k = P.collPerm(path); return !!k && ids(viewer, k).has(owner); };
  const semOk = (uid) => { const x = user(uid); return !!x && x.active !== false && lv(uid, 'semc') >= 1; };
  const useOk = (uid) => { const x = user(uid); return !!x && lv(uid, 'use') >= 1; };
  const NOPE = 'Ο ρόλος σου δεν επιτρέπει αυτή την αλλαγή.';

  /* ---- ιστορικό: ποιος άλλαξε τι, πότε και πώς ήταν πριν (για αναίρεση). Οι συνεχόμενες αλλαγές της ίδιας παραγγελίας ή προγράμματος από τον
     ίδιο είναι μία γραμμή (n: πόσες, till: ως πότε)· ίδιος κανόνας με το private.doc_history_log της βάσης ---- */
  const AUDIT_MAX = 300, IN_ROW = new Set(['orders', 'pdrafts', 'plans', 'month', 'route']);
  function audit(e, after) {
    const L = ls.get(NS + ':audit') || [], at = new Date().toISOString(), by = me ? me.id : '', min = (t) => (Date.parse(at) - Date.parse(t)) / 6e4;
    if (e.kind === 'doc' && e.op === 'edit' && after && IN_ROW.has(col(e.path)) && (e.before || {}).st === after.st) {
      const p = L.find((z) => z.kind === 'doc' && z.uid === e.uid && z.path === e.path);
      if (p && p.by === by && (p.op === 'new' || p.op === 'edit') && !p.undone && min(p.till || p.at) < 30 && min(p.at) < 180) { p.n = (p.n || 1) + 1; p.till = at; ls.set(NS + ':audit', L); return; }
    }
    L.unshift(Object.assign({ id: at + '_' + Math.random().toString(36).slice(2, 7), at, by }, e));
    ls.set(NS + ':audit', L.slice(0, AUDIT_MAX));
  }
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);

  /* ---- τι δικαιούται κάθε χρήστης ---- */
  const KEYED = new Set(['clients', 'prospects', 'notes', 'balances', 'balnotes', 'items', 'manual', 'visits', 'xout', 'ndfix', 'zskip', 'tech', 'sos', 'dealmsg', 'geo']);
  const MAPS = /^(deals|cats|brands)\//;   // ένα έγγραφο για όλους τους πελάτες (και κάθε κλειστής χρονιάς, js/year.js)
  const PERSONAL = new Set(['month', 'extra', 'route', 'wish', 'pdrafts']);   // του αρχικού χρήστη των ψεύτικων δεδομένων
  const SERVER = new Set(['users', 'teams', 'usage']);                          // μόνο μέσω της «org» παρακάτω
  const FIRST = (table('users').find((x) => x.main) || table('users').find((x) => x.admin) || {}).id;   // σε αυτόν ανήκουν τα προσωπικά έγγραφα του σπόρου (main, 30/11)
  const SHARED = new Set(['treq', 'seminars']);                                 // κοινά (στο '<key>:shared')
  const TECH_FIELDS = ['st', 'appt', 'rep'], META = ['log', 'upd', 'by'];     // ό,τι αλλάζει ο τεχνικός σε ένα αίτημα· και πάντα το ίχνος της αλλαγής
  const shared = () => ls.get(NS + ':shared') || {};

  /* ---- αιτήματα τεχνικού: σπόρος + κοινές αλλαγές όλων των χρηστών σε αυτή τη συσκευή ---- */
  const treqAll = () => { const m = {}; Object.entries(SEED).forEach(([p, d]) => { if (col(p) === 'treq') m[idOf(p)] = d; });
    Object.entries(shared()).forEach(([p, d]) => { if (col(p) !== 'treq') return; if (d === null) delete m[idOf(p)]; else m[idOf(p)] = d; });
    return m; };
  /* τα αιτήματα που βλέπει ο uid: όσα έστειλε ή του έστειλαν, και με «Βλέπει αιτήματα» της ομάδας του (πωλητή της ομάδας) ή όλα */
  const treqSees = (uid, d) => { if (d.sid === uid || d.tid === uid) return lv(uid, 'trv') >= 1; return ids(uid, 'trv').has(d.sid); };
  const treqMine = (uid) => Object.entries(treqAll()).filter(([, d]) => treqSees(uid, d));
  /* Τι έρχεται στο άνοιγμα (28/12/2026, ίδιος κανόνας με τη βάση, my_views): τα ανοιχτά, όσα άλλαξαν τις τελευταίες 30 μέρες, όσα είναι
     ακόμα στη λίστα «Τεχνική υποστήριξη» του πωλητή (δεν τα είδε), και το τελευταίο κάθε πελάτη (κατηγορίες και σχόλια στην καρτέλα)· ο
     πωλητής των δικών του, ο τεχνικός όσων βλέπει. Τα υπόλοιπα τα ζητά η καρτέλα «Ολοκληρωμένα» (org.treqDone)· εδώ μόνο ο
     αριθμός τους (treqstat/all). */
  const treqEnd = (r) => r.st === 'done' || r.st === 'cancel';
  function treqHot(uid) {
    const T = TECHS.has((user(uid) || {}).role), lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), seen = new Set(), all = treqMine(uid);
    const mine = ls.get(NS + ':' + uid) || {}, listed = (cid) => { const k = 'tech/' + cid, d = k in mine ? mine[k] : SEED[k]; return d && d.rid; };
    const L = all.sort((a, b) => ((a[1].sent || '') + (a[1].upd || '') < (b[1].sent || '') + (b[1].upd || '') ? 1 : -1)).filter(([rid, r]) => {
      const own = T || r.sid === uid, last = own && !seen.has(r.cid); if (own) seen.add(r.cid);
      return !treqEnd(r) || (r.upd || r.sent || '') >= lim || last || (r.sid === uid && listed(r.cid) === rid); });
    const o = { 'treqstat/all': { old: all.length - L.length } }; L.forEach(([rid, r]) => { o['treq/' + rid] = r; }); return o;
  }
  const isTech = (id) => { const t = user(id); return !!t && t.role === 'tech' && t.active !== false; };
  /* ο κανόνας του server για κάθε εγγραφή αιτήματος (βλ. πάνω)· επιστρέφει true ή το λόγο της άρνησης */
  function treqOk(prev, next, uid) {
    if (!next) return NOPE;
    if (!prev) return next.sid === uid && lv(uid, 'trs') >= 1 && isTech(next.tid) ? true : NOPE;
    if (prev.sid !== next.sid || prev.cid !== next.cid || !treqSees(uid, prev)) return NOPE;
    const diff = Object.keys(Object.assign({}, prev, next)).filter((k) => !same(prev[k], next[k]));
    if (diff.includes('tid') && !isTech(next.tid)) return NOPE;
    if (uid === prev.sid) return true;
    const ok = diff.every((k) => META.includes(k) || ((k === 'tid' || k === 'tname') && lv(uid, 'trx') >= 1) || (TECH_FIELDS.includes(k) && lv(uid, 'tra') >= 1));
    return ok && diff.some((k) => !META.includes(k)) ? true : NOPE;
  }
  /* ο τεχνικός «βλέπει» τον πελάτη μόνο μέσα από τα αιτήματά του: στοιχεία από το πιο πρόσφατο αίτημα, χωρίς ποσά */
  const techClient = (cid, r) => ({ i: cid, code: r.c.code || '', name: r.c.name, addr: r.c.addr || '', city: r.c.city || '', area: r.c.area || '', zip: r.c.zip || '', t1: r.c.t1 || '', t2: r.c.t2 || '', owner: '' });
  /* σημειώσεις ενός τεχνικού για έναν πελάτη: σπόρος (tnseed) + ό,τι έγραψε ο ίδιος σε αυτή τη συσκευή */
  const techNotes = (tid, cid) => { const ch = ls.get(NS + ':' + tid) || {}, k = 'notes/' + cid;
    return k in ch ? ch[k] : SEED['tnseed/' + tid + '_' + cid] || null; };

  /* ---- σεμινάρια: σπόρος (cust/conf όλων) → κοινά έγγραφα με δηλώσεις ανά πελάτη· + αλλαγές στο '<key>:shared' ---- */
  const byCode = (code) => users().find((x) => x.code && x.code === code && !TECHS.has(x.role)) || null;
  const cliOf = (uid, cid) => { const ch = ls.get(NS + ':' + uid) || {}, k = (c) => c + '/' + cid; return ch[k('clients')] || SEED[k('clients')] || ch[k('prospects')] || SEED[k('prospects')] || null; };
  /* στοιχεία της δήλωσης από τον πελάτη: του πωλητή από το πελατολόγιό του, του τεχνικού από τα αιτήματά του */
  const regOf = (sid, cid, n, st) => { const x = user(sid) || {}, r = TECHS.has(x.role) ? (treqMine(sid).find(([, d]) => d.cid === cid) || [])[1] : null, c = (r && r.c) || cliOf(sid, cid) || {};
    return { sid, sname: x.name || '', name: c.name || '', city: c.city || '', t: c.t2 || c.t1 || '', n: Math.max(1, +n || 1), st }; };
  function semAll() {
    const m = {};
    Object.entries(SEED).forEach(([p, d]) => { if (col(p) !== 'seminars') return; const reg = {};
      (d.cust || []).forEach((cid) => { const o = byCode((SEED['clients/' + cid] || SEED['prospects/' + cid] || {}).owner); if (o) reg[cid] = regOf(o.id, cid, (d.n || {})[cid], (d.conf || []).includes(cid) ? 'conf' : 'pend'); });
      const x = Object.assign({}, d, { reg }); delete x.cust; delete x.conf; delete x.n; m[idOf(p)] = x; });
    Object.entries(shared()).forEach(([p, d]) => { if (col(p) !== 'seminars') return; if (d === null) delete m[idOf(p)]; else m[idOf(p)] = d; });
    return m;
  }
  /* τι βλέπει ο uid από ένα σεμινάριο· mineFn(cid, δήλωση) = «δικός του» (πωλητής: ό,τι δήλωσε· τεχνικός: πελάτες των αιτημάτων του) */
  function semView(uid, x, mineFn) {
    const me0 = user(uid) || {}, sv = P.scope(RM(), me0, 'semv'), full = (r) => sv === 'all' || (sv === 'team' && !!me0.team && (user(r.sid) || {}).team === me0.team);
    const v = { title: x.title || '', date: x.date || '', time: x.time || '', notes: x.notes || '', created: x.created || '', by: x.by || '', cust: [], conf: [], n: {}, others: [] };
    Object.entries(x.reg || {}).forEach(([cid, r]) => {
      if (mineFn(cid, r)) { v.cust.push(cid); if (r.st === 'conf') v.conf.push(cid); v.n[cid] = r.n || 1; return; }
      if (sv === 'none') return;
      v.others.push(full(r) ? { name: r.name, n: r.n || 1, sname: r.sname, city: r.city, t: r.t, st: r.st, full: 1 } : { name: r.name, n: r.n || 1, sname: r.sname });
    });
    v.others.sort((a, b) => String(a.city || '').localeCompare(String(b.city || ''), 'el') || String(a.name).localeCompare(String(b.name), 'el'));
    return v;
  }
  const semMine = (uid) => { const x = user(uid) || {}; if (!TECHS.has(x.role)) return (cid, r) => r.sid === uid; const cids = new Set(treqMine(uid).map(([, d]) => d.cid)); return (cid) => cids.has(cid); };
  /* εγγραφή σεμιναρίου από τον uid (d = η όψη του, null = διαγραφή): στοιχεία/νέο/διαγραφή μόνο με δικαίωμα· δηλώσεις μόνο οι δικές
     του (με «Δηλώνει κομμωτήρια»)· δήλωση άλλου για τον ίδιο πελάτη μένει όπως είναι */
  function semPut(uid, id, d) {
    const sh = shared(), prev = semAll()[id] || null;
    const no = 'Σεμινάρια φτιάχνει και αλλάζει όποιος το έχει από τον ρόλο του.';
    if (d === null) { if (!prev) return; if (!semOk(uid)) throw new Error(no); sh['semgone/' + id] = prev; sh['seminars/' + id] = null; ls.set(NS + ':shared', sh); audit({ kind: 'seminar', ref: id, op: 'del', before: prev, after: null }); return; }
    const base = prev || sh['semgone/' + id] || null;   // επαναφορά από τον κάδο: γυρνούν και οι δηλώσεις των άλλων
    const F = ['title', 'date', 'time', 'notes'];
    if (!prev && !semOk(uid)) throw new Error(no);
    if (prev && F.some((k) => (prev[k] || '') !== (d[k] || '')) && !semOk(uid)) throw new Error(no);
    const reg = {}; Object.entries((base && base.reg) || {}).forEach(([cid, r]) => { if (r.sid !== uid) reg[cid] = r; });
    (d.cust || []).forEach((cid) => { if (!reg[cid]) reg[cid] = regOf(uid, cid, (d.n || {})[cid], (d.conf || []).includes(cid) ? 'conf' : 'pend'); });
    const mine = (o) => JSON.stringify(Object.entries((o && o.reg) || {}).filter(([, r]) => r.sid === uid).map(([cid, r]) => [cid, r.n, r.st]).sort());
    if (mine(base) !== mine({ reg }) && lv(uid, 'semr') < 1) throw new Error('Ο ρόλος σου δεν δηλώνει κομμωτήρια σε σεμινάρια.');
    const out = { title: d.title || '', date: d.date || '', time: d.time || '', notes: d.notes || '', created: (base && base.created) || d.created || '', by: (base && base.by) || uid, reg };
    if (same(prev, out)) return;
    sh['seminars/' + id] = out; delete sh['semgone/' + id]; ls.set(NS + ':shared', sh);
    audit({ kind: 'seminar', ref: id, op: prev ? 'edit' : 'new', before: prev, after: out });
  }

  function techSeed(u) {
    const out = {}, cids = new Map();
    treqMine(u.id).sort((a, b) => ((a[1].sent || '') < (b[1].sent || '') ? -1 : 1)).forEach(([, r]) => { cids.set(r.cid, r); });
    Object.assign(out, treqHot(u.id));
    cids.forEach((r, cid) => { out['clients/' + cid] = techClient(cid, r); const n = SEED['tnseed/' + u.id + '_' + cid]; if (n) out['notes/' + cid] = n; });
    Object.entries(semAll()).forEach(([id, x]) => { out['seminars/' + id] = semView(u.id, x, semMine(u.id)); });
    /* καμπάνιες της εταιρείας: ο τεχνικός τις βλέπει (τίτλος, λήξη, προϊόντα, όροι) χωρίς τους πελάτες των πωλητών (29/11) */
    Object.entries(SEED).forEach(([p, d]) => { if (col(p) === 'campaigns') out[p] = Object.assign({}, d, { cust: {} }); });
    if (SEED['settings/card']) out['settings/card'] = Object.assign({}, SEED['settings/card'], { name: u.name, email: u.email, title: ROLES[u.role] });
    return out;
  }

  function seedFor(uid) {
    const u = user(uid), out = {}, mine = new Set();
    if (!u) return out;
    if (TECHS.has(u.role)) return techSeed(u);
    Object.entries(SEED).forEach(([p, d]) => { const c = col(p); if ((c === 'clients' || c === 'prospects') && u.code && d.owner === u.code) mine.add(idOf(p)); });
    Object.entries(SEED).forEach(([p, d]) => {
      const c = col(p);
      if (SERVER.has(c) || SHARED.has(c) || c === 'tnseed') return;   /* κοινά: παρακάτω, με τον κανόνα τους */
      if (KEYED.has(c.split('/')[0])) { if (mine.has(idOf(p))) out[p] = d; return; }
      if (MAPS.test(p)) { const m = {}; Object.entries(d).forEach(([k, v]) => { if (k[0] === '_' || mine.has(k)) m[k] = v; }); out[p] = m; return; }
      if (c === 'tasks' || c === 'orders') { if (mine.has(d.cid)) out[p] = d; return; }
      if (c === 'plans') { const stops = (d.stops || []).filter((s) => mine.has(s.id)); if (stops.length) out[p] = Object.assign({}, d, { stops }); return; }
      if (c === 'campaigns') { const cu = {}; Object.entries(d.cust || {}).forEach(([k, v]) => { if (mine.has(k)) cu[k] = v; }); out[p] = Object.assign({}, d, { cust: cu }); return; }
      if (PERSONAL.has(c)) { if (uid === FIRST) out[p] = d; return; }
      if (p === 'settings/card') { out[p] = Object.assign({}, d, { name: u.name, email: u.email }); return; }
      if (p === 'settings/trips') { out[p] = uid === FIRST ? d : Object.assign({}, d, { base: cityOf(mine) || d.base }); return; }
      if (c === 'flash') { out[p] = Object.assign({}, d, { me: u.code || '' }); return; }
      out[p] = d;   /* κοινά για όλους: κατάλογος ειδών, στόχοι, FLASH της εταιρείας */
    });
    /* αιτήματα τεχνικού που βλέπει, ο συνεργαζόμενος τεχνικός του και οι σημειώσεις των τεχνικών για τους πελάτες του */
    Object.assign(out, treqHot(uid));
    Object.entries(semAll()).forEach(([id, x]) => { out['seminars/' + id] = semView(uid, x, semMine(uid)); });
    if (u.tmate) out['settings/techmate'] = { tid: u.tmate };
    if (orgDoc().vat) out['vat/all'] = orgDoc().vat;   // ποσοστά ΦΠΑ που άλλαξε ο διαχειριστής (js/vat.js)
    const sent = treqMine(uid).filter(([, r]) => r.sid === uid), tids = new Set(sent.map(([, r]) => r.tid));
    mine.forEach((cid) => { tids.forEach((tid) => { const n = techNotes(tid, cid); if (n && (n.entries || []).length) out['tnotes/' + cid] = { tid, tname: (user(tid) || {}).name || '', entries: n.entries }; }); });
    return out;
  }
  /* η πόλη με τους περισσότερους πελάτες του (αφετηρία ταξιδιών) */
  function cityOf(mine) { const n = {}; mine.forEach((id) => { const c = SEED['clients/' + id]; if (c && c.city) n[c.city] = (n[c.city] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; }
  /* τα δεδομένα του uid όπως τα βλέπει ο viewer (μαζί με τις αλλαγές του uid σε αυτή τη συσκευή) → πηγή {all, get} όπως το PL.store */
  function source(uid, viewer) {
    const m = {}, put = (p, d) => { if (!sees(viewer, uid, p)) return; (m[col(p)] = m[col(p)] || {})[idOf(p)] = d; };
    Object.entries(seedFor(uid)).forEach(([p, d]) => put(p, d));
    Object.entries(ls.get(NS + ':' + uid) || {}).forEach(([p, d]) => { if (d !== null) put(p, d); else if (m[col(p)]) delete m[col(p)][idOf(p)]; });
    return { all: (c) => m[c] || {}, get: (c, id) => (m[c] || {})[id], loaded: () => true };
  }
  /* ένα έγγραφο του uid όπως είναι τώρα (για το «πριν» του ιστορικού) */
  const docNow = (uid, path) => { const o = ls.get(NS + ':' + uid) || {}; return path in o ? o[path] : seedFor(uid)[path] === undefined ? null : seedFor(uid)[path]; };

  const sid = ls.get(NS + ':session'), me = sid && user(sid) && user(sid).active ? user(sid) : null;
  /* ποιους πωλητές βλέπει ο συνδεδεμένος (οθόνες ομάδας): όσων βλέπει τους πελάτες («Βλέπει πελάτες»: ομάδα / όλοι) και ο ίδιος */
  const visible = () => { if (!me) return []; const S = ids(me.id, 'cl');
    return users().filter((x) => x.active && x.role !== 'director' && !TECHS.has(x.role) && x.code && (x.id === me.id || S.has(x.id))); };

  /* ---- χρήση εφαρμογής: ένα έγγραφο ανά χρήστη και μέρα {u, d, p: {σελίδα: [φορές, δευτερόλεπτα]}, a: {ενέργεια: φορές}, last}.
     Ο server τα κρατά USAGE_DAYS μέρες· διαβάζει όποιος έχει «Βλέπει χρήση». Εδώ: σπόρος + ό,τι μετρήθηκε σε αυτή τη συσκευή. */
  const USAGE_DAYS = 90;
  const addUse = (x, y) => {
    const o = { u: x.u, d: x.d, p: Object.assign({}, x.p), a: Object.assign({}, x.a), last: x.last > y.last ? x.last : y.last, away: (x.away || '') > (y.away || '') ? x.away || '' : y.away || '' };
    Object.entries(y.p || {}).forEach(([k, [n, s]]) => { const c = o.p[k] || [0, 0]; o.p[k] = [c[0] + n, c[1] + s]; });
    Object.entries(y.a || {}).forEach(([k, n]) => { o.a[k] = (o.a[k] || 0) + n; });
    return o;
  };
  const usage = {
    record(delta) {
      if (!me) return;
      const all = ls.get(NS + ':usage') || {}, k = me.id + '_' + delta.d, lim = new Date(Date.now() - USAGE_DAYS * 864e5).toISOString().slice(0, 10);
      all[k] = addUse(all[k] || { u: me.id, d: delta.d, p: {}, a: {}, last: '' }, delta);
      Object.keys(all).forEach((x) => { if (all[x].d < lim) delete all[x]; });
      ls.set(NS + ':usage', all);
    },
    all() {
      if (!me || !useOk(me.id)) return [];
      const m = {}; table('usage').forEach((x) => { m[x.u + '_' + x.d] = x; });
      Object.entries(ls.get(NS + ':usage') || {}).forEach(([k, x]) => { m[k] = m[k] ? addUse(m[k], x) : x; });
      return Object.values(m);
    },
  };

  /* ---- χρήστες (org) ---- */
  const putUser = (o, x) => { const d = Object.assign({}, x); delete d.id; o.users = Object.assign({}, o.users, { [x.id]: d }); };
  /* ---- ιστορικό: λίστα (οι γραμμές που περιγράφει το lab/history/history.js, όπως το history_list της βάσης) και αναίρεση ---- */
  const nameIn = (x) => (x && (x.name || x.title || x.cname || (x.c && x.c.name) || (x.cities || [])[0])) || '';
  function histRow(e) {
    const o = user(e.kind === 'user' ? e.ref : e.uid), b = user(e.by), d = e.kind === 'doc' ? cliOf(e.uid, idOf(e.path)) || docNow(e.uid, e.path) || e.before : e.after || e.before;
    return { id: e.id, at: e.at, till: e.till || null, n: e.n || 1, many: 1, kind: e.kind, user: o ? o.id : '', owner: o ? o.name : '', by_name: b ? b.name : 'σύστημα', path: e.path || e.ref, op: e.op, undone: !!e.undone,
      undo: e.op !== 'undo' && !e.undone, name: nameIn(d), info: null };
  }
  /* όσα βλέπει ο συνδεδεμένος: ο διαχειριστής όλα· οι άλλοι ό,τι βλέπουν και αλλού, και αλλαγές χρηστών μόνο με «Χρήστες» (ίδιο με doc_history_read και audit_sees) */
  const histSees = (e) => me.admin || (e.kind === 'doc' ? sees(me.id, e.uid, e.path) : e.kind === 'seminar' ? true : e.kind === 'treq' ? treqSees(me.id, e.after || e.before || {}) : e.kind === 'user' && lv(me.id, 'usr') >= 1);
  /* Αν το ίδιο έγγραφο/σεμινάριο/αίτημα/χρήστης άλλαξε ξανά μετά (και η νεότερη αλλαγή δεν έχει αναιρεθεί), η αναίρεση σταματά με `later`· με force προχωρά. */
  function undo(id, force) {
    const L = ls.get(NS + ':audit') || [], e = L.find((z) => z.id === id);
    if (!e || !histSees(e)) throw new Error('Δεν βρέθηκε η αλλαγή.');
    if (!me.admin && ((e.kind === 'seminar' && !semOk(me.id)) || (e.kind === 'user' && ((e.before || {}).admin || (user(e.ref) || {}).admin)))) throw new Error(NOPE);
    if (e.undone) throw new Error('Έχει ήδη αναιρεθεί.');
    const later = force ? 0 : L.filter((z) => z.at > e.at && z.kind === e.kind && (e.kind === 'doc' ? z.uid === e.uid && z.path === e.path : z.ref === e.ref) && z.op !== 'undo' && !z.undone).length;
    if (later) throw Object.assign(new Error('Από τότε έχει αλλάξει ξανά (' + later + (later === 1 ? ' φορά' : ' φορές') + '). Αν αναιρέσεις αυτή την αλλαγή, θα χαθούν και οι νεότερες.'), { later: true });
    let now = null;
    if (e.kind === 'doc') { const o = ls.get(NS + ':' + e.uid) || {}; now = docNow(e.uid, e.path); o[e.path] = e.before === undefined ? null : e.before; ls.set(NS + ':' + e.uid, o); if (me && e.uid === me.id) tellMine(e.path, o[e.path]); }
    else if (e.kind === 'seminar' || e.kind === 'treq') {
      const sh = shared(), p = (e.kind === 'seminar' ? 'seminars/' : 'treq/') + e.ref;
      now = e.kind === 'seminar' ? semAll()[e.ref] || null : treqAll()[e.ref] || null;
      sh[p] = e.before === undefined ? null : e.before; if (e.kind === 'seminar' && e.before) delete sh['semgone/' + e.ref];
      ls.set(NS + ':shared', sh);
    } else if (e.kind === 'user') { const o = orgDoc(); now = user(e.ref); putUser(o, e.before ? Object.assign({ id: e.ref }, e.before) : Object.assign({ id: e.ref }, e.after, { active: false })); ls.set(NS + ':org', o); }
    else if (e.kind === 'rperms') { const o = orgDoc(); now = o.rperms || {}; o.rperms = e.before || {}; ls.set(NS + ':org', o); }
    else if (e.kind === 'vat') { const o = orgDoc(); now = o.vat || null; if (e.before) o.vat = e.before; else delete o.vat; ls.set(NS + ':org', o); tellMine('vat/all', o.vat || null); }
    const L2 = ls.get(NS + ':audit') || []; const i = L2.findIndex((z) => z.id === id); if (i >= 0) L2[i].undone = true; ls.set(NS + ':audit', L2);
    audit({ kind: e.kind, ref: e.ref, uid: e.uid, path: e.path, op: 'undo', before: now, after: e.before === undefined ? null : e.before, of: id });
  }

  /* Η «org»: ό,τι στην κανονική έκδοση θα ζητούσε ο adapter από τον server. Ο adapter την εκθέτει ως PL.adapter.org. */
  const org = {
    ROLES,
    me,
    /* τι ισχύει για τον συνδεδεμένο σε ένα δικαίωμα του πίνακα ρόλων (θέση επιλογής, 0 = Όχι) */
    /* τι βλέπει ο συνδεδεμένος: στην εφαρμογή ΜΟΝΟ ο ρόλος του· τα παραπάνω του διαχειριστή μόνο στη Διαχείριση (30/11).
       Οι κανόνες του «server» εδώ (lv) μένουν με τον διαχειριστή, όπως στη βάση. */
    lvl: (k) => (me ? P.lvl(RM(), window.PL_ADMINAPP ? user(me.id) : Object.assign({}, user(me.id), { admin: false }), k) : 0),
    teams: () => TEAMS.slice(),
    team: (id) => TEAMS.find((t) => t.id === id) || null,
    /* πωλητές που βλέπει ο συνδεδεμένος (υπεύθυνος πρώτος, μετά αλφαβητικά)· με tid: μόνο αυτής της ομάδας */
    sellers: (tid) => visible().filter((x) => !tid || x.team === tid)
      .sort((a, b) => (a.role === 'lead') !== (b.role === 'lead') ? (a.role === 'lead' ? -1 : 1) : a.name.localeCompare(b.name, 'el')),
    /* δεδομένα ενός πωλητή, ό,τι από αυτά δικαιούται ο συνδεδεμένος (αλλιώς null) */
    data: (uid) => (visible().some((x) => x.id === uid) ? source(uid, me.id) : null),
    /* τεχνικοί (για τον «συνεργαζόμενο τεχνικό» του πωλητή και το «Μοιράζει αιτήματα») */
    techs: () => users().filter((x) => x.active && x.role === 'tech').map((x) => ({ id: x.id, name: x.name })),
    /* ολοκληρωμένα και ακυρωμένα αιτήματα που βλέπω, από–έως (ΕΕΕΕ-ΜΜ-ΗΗ, '' = χωρίς όριο): [[id, αίτημα]] */
    treqDone: async (from, to) => treqMine(me.id).filter(([, r]) => treqEnd(r) && (r.upd || '') >= from && (!to || (r.upd || '') < to)),
    /* ένωση προσωρινού με κανονικό πελάτη (js/prospects.js): τα αιτήματά μου και οι σημειώσεις των τεχνικών περνούν στον κανονικό (στη βάση: treq_move) */
    async treqMove(from, to) {
      const c = cliOf(me.id, to), sh = shared(); if (!c || !cliOf(me.id, from)) throw new Error(NOPE);
      const L = Object.entries(treqAll()).filter(([, r]) => r.sid === me.id && r.cid === from), pick = {}; ['code', 'name', 'addr', 'city', 'area', 'zip', 't1', 't2'].forEach((k) => { pick[k] = c[k] || ''; });
      new Set(L.map(([, r]) => r.tid)).forEach((tid) => { const a = techNotes(tid, from), b = techNotes(tid, to), o = ls.get(NS + ':' + tid) || {}; if (!a) return;
        o['notes/' + to] = b ? Object.assign({}, b, { entries: b.entries.concat(a.entries || []).sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : 0)) }) : Object.assign({}, a, { name: c.name }); o['notes/' + from] = null; ls.set(NS + ':' + tid, o); });
      L.forEach(([rid, r]) => { sh['treq/' + rid] = Object.assign({}, r, { cid: to, c: Object.assign({}, r.c, pick) }); audit({ kind: 'treq', ref: rid, op: 'edit', before: r, after: sh['treq/' + rid] }); });
      if (L.length) { ls.set(NS + ':shared', sh); L.forEach(([rid]) => tellMine('treq/' + rid, sh['treq/' + rid])); }
    },
    semOk: () => !!me && semOk(me.id),   // φτιάχνει σεμινάρια: από τον ρόλο («Δικαιώματα ρόλων»· ειδικά ανά χρήστη: καταργήθηκαν 1/12)
    /* ---- πίνακας ρόλων: ΜΟΝΟ ο διαχειριστής ---- */
    rolePerms: {
      matrix() { const M = RM(), out = {}; P.ROLES.concat([P.ADMIN]).forEach(([r]) => { out[r] = {}; P.ITEMS.forEach((x) => { out[r][x.k] = P.cell(M, r, x.k); }); }); return out; },
      /* changes = {ρόλος: {δικαίωμα: θέση}}· τα κλειδωμένα δεν αλλάζουν */
      save(changes) {
        if (!me || !me.admin) throw new Error('Τα δικαιώματα ρόλων τα αλλάζει μόνο ο διαχειριστής.');
        const o = orgDoc(), before = o.rperms || {}, M = JSON.parse(JSON.stringify(before));
        Object.entries(changes || {}).forEach(([r, L]) => { if (!(r in ROLES) && r !== P.ADMIN[0]) throw new Error('Άγνωστος ρόλος.');
          Object.entries(L || {}).forEach(([k, v]) => { const x = P.BY[k]; if (!x || P.locked(r, k) !== null || !Number.isInteger(v) || v < 0 || v >= x.o.length) throw new Error('Μη έγκυρη τιμή.'); (M[r] = M[r] || {})[k] = v; }); });
        if (same(before, M)) return;
        o.rperms = M; ls.set(NS + ':org', o); audit({ kind: 'rperms', ref: 'roles', op: 'edit', before, after: M });
      },
      /* όλα πίσω στα αρχικά */
      reset() { if (!me || !me.admin) throw new Error('Τα δικαιώματα ρόλων τα αλλάζει μόνο ο διαχειριστής.'); const o = orgDoc(), before = o.rperms || {}; if (!Object.keys(before).length) return; delete o.rperms; ls.set(NS + ':org', o); audit({ kind: 'rperms', ref: 'roles', op: 'edit', before, after: {} }); },
    },
    /* ---- στοιχεία πελάτη («Αλλάζει στοιχεία πελάτη», μόνο σε πελάτες που βλέπει και μόνο τα πεδία του PL_PERMS.CLIENT_FIELDS· ίδιο με
       το client_fix της βάσης) και υπόλοιπα («Διορθώνει υπόλοιπα») ---- */
    fixClient(uid, cid, patch) {
      if (!me || (patch.client && (lv(me.id, 'cle') < 1 || !(me.admin || uid === me.id || ids(me.id, 'cl').has(uid)))) || (patch.balance && lv(me.id, 'bale') < 1)) throw new Error(NOPE);
      const src = source(uid, uid), o = ls.get(NS + ':' + uid) || {};
      const put = (p, d) => { audit({ kind: 'doc', uid, path: p, op: docNow(uid, p) ? 'edit' : 'new', before: docNow(uid, p) }); o[p] = d; };
      if (patch.client) { const c = src.get('clients', cid); if (!c) throw new Error('Δεν βρέθηκε ο πελάτης.'); const n = P.clientFix(c, patch.client, me.name); if (n) put('clients/' + cid, n); }
      if (patch.balance) put('balances/' + cid, Object.assign({}, src.get('balances', cid) || {}, patch.balance));
      ls.set(NS + ':' + uid, o);
      if (uid === me.id) ['clients/' + cid, 'balances/' + cid].forEach((p) => { if (p in o) tellMine(p, o[p]); });
    },
    /* ---- ποσοστά ΦΠΑ ανά περιοχή (js/vat.js): μόνο ο διαχειριστής· d = {v: [πίνακες]} ---- */
    saveVat(d) {
      if (!me || !me.admin) throw new Error('Τα ποσοστά ΦΠΑ τα αλλάζει μόνο ο διαχειριστής.');
      const o = orgDoc(), before = o.vat || null; if (same(before, d)) return;
      o.vat = d; ls.set(NS + ':org', o); audit({ kind: 'vat', ref: 'all', op: 'edit', before, after: d }); tellMine('vat/all', d);
    },
    /* ---- ιστορικό («Ιστορικό αλλαγών») ---- */
    history: {
      people: () => (me && lv(me.id, 'his') >= 1 ? users().map((x) => ({ id: x.id, name: x.name })) : []),
      async list(o) {
        if (!me || lv(me.id, 'his') < 1) return [];
        const f = window.PL.u.nn, has = (t) => f(t).includes(f(o.q));
        return (ls.get(NS + ':audit') || []).filter(histSees).map(histRow).filter((r) => (!o.user || r.user === o.user) && (!o.upto || r.at < o.upto)
          && (!o.q || has(r.name) || has(r.owner) || has(r.by_name) || (o.cols || []).includes(r.kind === 'doc' ? col(r.path) : r.kind))).slice(0, o.lim);
      },
      async undo(id, force) { if (!me || lv(me.id, 'his') < 1) throw new Error('Αναίρεση κάνει όποιος έχει «Ιστορικό αλλαγών».'); undo(id, force); },
    },
    /* ---- διαχείριση ---- */
    usage,
    users: () => (me && (lv(me.id, 'usr') >= 1 || useOk(me.id)) ? users() : []),
    canUsers: () => !!me && lv(me.id, 'usr') >= 1,
    clientCounts: () => { const n = {}; Object.entries(SEED).forEach(([p, d]) => { const c = col(p); if ((c === 'clients' || c === 'prospects') && d.owner) n[d.owner] = (n[d.owner] || 0) + 1; }); return n; },
    saveUser: (x) => {
      if (!me || lv(me.id, 'usr') < 1) throw new Error('Χρήστες αλλάζει όποιος έχει «Χρήστες».');
      const prev = user(x.id);
      if (!me.admin && ((prev && prev.admin) || !!x.admin !== !!(prev && prev.admin))) throw new Error('Τον διαχειριστή και τη σημαία «διαχειριστής» τα αλλάζει μόνο ο διαχειριστής.');
      if (!(x.role in ROLES)) throw new Error('Άγνωστος ρόλος.');
      const o = orgDoc(), before = prev ? Object.assign({}, prev) : null; if (before) delete before.id;
      const after = Object.assign({}, x); delete after.id;
      if (same(before, after)) return;
      putUser(o, x); ls.set(NS + ':org', o); audit({ kind: 'user', ref: x.id, op: prev ? 'edit' : 'new', before, after });
    },
    resetUsers: () => { const o = orgDoc(); delete o.users; ls.set(NS + ':org', o); location.reload(); },
    /* ---- είσοδος (όλοι οι δοκιμαστικοί λογαριασμοί έχουν κωδικό «demo») ---- */
    quick: () => ['u3', 'u2', 'u1', (users().find((x) => x.admin) || {}).id, 'u18', 'u14', 'u16'].map(user).filter((x) => x && x.active),   // 4ος: ο λογαριασμός Διαχειριστή (χωριστός από 30/11), 5ος: Λογιστήριο (28/12)
    hint: 'Όλοι οι δοκιμαστικοί λογαριασμοί έχουν κωδικό <b>demo</b>.',
    check: (email, pass) => { const x = users().find((z) => z.email.toLowerCase() === String(email).trim().toLowerCase()); return x && x.active && pass === PASS ? x : null; },
    login: (uid) => { ls.set(NS + ':session', uid); location.reload(); },
    logout: () => { ls.del(NS + ':session'); location.reload(); },
  };
  /* Εγγραφές (ρόλος του server): τα κοινά στο '<key>:shared' με τον κανόνα τους (treqOk, semPut), τα κλειδωμένα μόνο μέσω fixClient,
     τα υπόλοιπα στις αλλαγές του χρήστη (με το δικαίωμα της συλλογής). Όλες στο ιστορικό.
     Αλλαγή από άλλη καρτέλα του browser (π.χ. πωλητής εδώ, τεχνικός ή διαχειριστής εκεί): φτάνει με το «storage» → listen. */
  const cbs = new Set();
  const tellMine = (p, d) => cbs.forEach((cb) => cb(p, d));
  const remote = me && {
    async put(path, d) {
      const c = col(path), v = d === undefined ? null : d;
      if (P.serverOnly(path)) throw new Error('Τα νούμερα από το orders τα γράφει μόνο η ενημέρωση από την εταιρεία.');
      if (P.lockPerm(path)) throw new Error('Στοιχεία και υπόλοιπα πελατών αλλάζουν μόνο από τα «Στοιχεία πελατών».');
      if (c === 'seminars') { semPut(me.id, idOf(path), v); return; }
      if (c === 'treq') {
        const sh = shared(), prev = treqAll()[idOf(path)] || null, ok = treqOk(prev, v, me.id);
        if (ok !== true) throw new Error(ok);
        sh[path] = v; ls.set(NS + ':shared', sh); audit({ kind: 'treq', ref: idOf(path), op: prev ? 'edit' : 'new', before: prev, after: v }); return;
      }
      const wp = P.writePerm(path); if (wp && lv(me.id, wp) < 1) throw new Error(NOPE);
      const before = docNow(me.id, path); if (same(before, v)) return;
      const o = ls.get(NS + ':' + me.id) || {}; o[path] = v; ls.set(NS + ':' + me.id, o);
      audit({ kind: 'doc', uid: me.id, path, op: v === null ? 'del' : before === null ? 'new' : 'edit', before }, v);
    },
    now: (p) => { const d = seedFor(me.id)[p]; return d === undefined ? null : d; },
    far: () => null,   // εδώ είναι όλα ήδη στη μνήμη (js/adapter.js, watch)
    listen(cb) {
      cbs.add(cb);
      window.addEventListener('storage', (e) => {
        if (e.key === NS + ':' + me.id) {   /* διόρθωση, κατάθεση ή αναίρεση από άλλη καρτέλα: τα έγγραφά μου που άλλαξαν */
          const was = JSON.parse(e.oldValue || '{}') || {};
          Object.entries(JSON.parse(e.newValue || '{}') || {}).forEach(([p, d]) => { if (!same(was[p], d)) cb(p, d); });
          return;
        }
        if (e.key === NS + ':org') { const v = (s) => (JSON.parse(s || '{}') || {}).vat || null; if (!same(v(e.oldValue), v(e.newValue))) cb('vat/all', v(e.newValue)); return; }
        if (e.key !== NS + ':shared') return;
        const T = TECHS.has(me.role), cids = new Set();
        Object.entries(treqHot(me.id)).forEach(([p, r]) => { cb(p, r); if (r.cid) { cids.add(r.cid); if (T) cb('clients/' + r.cid, techClient(r.cid, r)); } });
        const prev = new Set(Object.keys(JSON.parse(e.oldValue || '{}') || {}).filter((p) => col(p) === 'seminars'));
        Object.entries(semAll()).forEach(([id, x]) => { prev.delete('seminars/' + id); cb('seminars/' + id, semView(me.id, x, semMine(me.id))); });
        prev.forEach((p) => cb(p, null));   /* σβησμένα */
      });
    },
  };
  /* ο adapter θα φορτώσει μόνο τα δεδομένα του συνδεδεμένου (χωρίς σύνδεση: τίποτα) */
  window.PL_LOCAL = me ? { key: NS + ':' + me.id, year: BASE.year, seed: seedFor(me.id), org, remote } : { key: NS + ':none', year: BASE.year, seed: {}, org };
})();
