/* «SERVER» του demo στη βάση Supabase (db.html· πρόβα μετακόμισης 15/11/2026). Παίρνει τη θέση του lab/team/session.js:
   ίδια «org» (χρήστες, ομάδες, ποιος βλέπει ποιον, χρήση) και ίδια μορφή δεδομένων για τον adapter, μόνο που
   - η είσοδος γίνεται με τον λογαριασμό του χρήστη στο Supabase (email + κωδικός),
   - τα δεδομένα έρχονται από τη βάση και κάθε αλλαγή γράφεται εκεί (PL_LOCAL.remote), με ζωντανή ενημέρωση από άλλη συσκευή,
   - η συσκευή κρατά αντίγραφο (lab/supa/cache.js, απόφαση 18/11/2026): ανοίγει αμέσως από αυτό, και χωρίς ίντερνετ, και μετά
     φέρνει από τη βάση μόνο ό,τι άλλαξε· οι αλλαγές χωρίς ίντερνετ φυλάγονται και στέλνονται μόλις έρθει σύνδεση,
   - το ποιος βλέπει τι το αποφασίζουν οι κανόνες της βάσης (RLS)· εδώ απλώς ζητάμε ό,τι μας δίνει.
   Πίνακες: profiles (χρήστες), teams, shared_docs (κοινά, μόνο ανάγνωση), docs (έγγραφα κάθε χρήστη· data null = σβησμένο), usage,
   role_perms (δικαιώματα ρόλων, 29/11), treqs και seminars (κοινά: αιτήματα τεχνικού, σεμινάρια), doc_history και audit (ιστορικό).
   Δικαιώματα (29/11): ίδιος πίνακας ρόλων με το demo (js/perms.js PL_PERMS)· τον εφαρμόζει η βάση, εδώ μόνο για το τι δείχνουμε.
   Κάθε εγγραφή σε έγγραφό μου γίνεται μόνο αν η βάση το έχει ακόμα όπως το ήξερα (updated_at)· αλλιώς ενώνονται οι δύο εκδοχές
   (lab/supa/merge.js) και δεν χάνεται τίποτα, με ή χωρίς ίντερνετ (30/12/2026).
   Όψεις (my_views): αιτήματα (treq/{id}), σεμινάρια με τις δηλώσεις που μου αναλογούν (seminars/{id}), οι πελάτες του τεχνικού από
   τα αιτήματά του (clients/{id}), οι σημειώσεις των τεχνικών για τους πελάτες του πωλητή (tnotes/{id}). Γράφονται μόνο με
   treq_put / seminar_put (ίδιοι κανόνες με τον «server» του demo).
   Η εφαρμογή ξεκινά όταν φορτώσουν τα δεδομένα (window.PL_BOOT, βλ. db.html): από τη συσκευή αμέσως, ή από τη βάση την πρώτη φορά.
   Λογαριασμοί (εργασίες του server, lab/supa/api.js): η είσοδος περνά από το login (κλείδωμα μετά από 5 λάθος κωδικούς),
   ο χρήστης βάζει δικό του κωδικό με το setPassword (me.mustChange = πρέπει να βάλει πριν δουλέψει) και ο διαχειριστής
   έχει τα org.accounts (κατάσταση, ξεκλείδωμα, προσωρινός κωδικός, νέος χρήστης). Κωδικούς δεν βλέπει κανείς. */
(function () {
  const CFG = window.PL_SUPA, P = window.PL_PERMS, J = window.PL.u.canon, merge3 = window.PL_MERGE.merge3; if (!CFG || !window.supabase || !P) return;
  const NS = 'sales2-db';
  const ls = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* τίποτα */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* τίποτα */ } },
  };
  /* Κλήσεις δικτύου: αν ο server δεν αρχίσει να απαντά σε 30″, σταματά (και ξαναδοκιμάζει ό,τι το ζήτησε). Στιγμιαίο πρόβλημα της υπηρεσίας
     εισόδου (5xx, πολλές κλήσεις) μετρά σαν «δεν υπάρχει σύνδεση»: αλλιώς η βιβλιοθήκη θα έσβηνε τη συνεδρία και ο χρήστης θα έβγαινε έξω. */
  const HOLD = /\/auth\/v1\/(token\?grant_type=refresh_token|user)/;
  async function net(url, opts) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000), out = opts && opts.signal;
    if (out) out.addEventListener('abort', () => ctl.abort());
    let r; try { r = await fetch(url, Object.assign({}, opts, { signal: ctl.signal })); } finally { clearTimeout(t); }
    if ((r.status >= 500 || r.status === 429) && HOLD.test(String(url && url.url || url))) throw new TypeError('Failed to fetch');
    return r;
  }
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: NS + ':auth' }, global: { fetch: net } });
  const api = window.PL_SUPA_API(sb);
  const PASSWORD_MIN = 8, MAX_FAILS = 5, ADMIN_LOCK_MIN = 15;   // ίδια με τον server (supabase/functions/_shared/util.ts)
  /* απαντήσεις του server → μήνυμα για τον χρήστη */
  const MSG = {
    net: 'Δεν συνδέθηκα με τον server. Έλεγξε το ίντερνετ και ξαναδοκίμασε.',
    invalid: 'Λάθος email ή κωδικός.',
    locked: 'Ο λογαριασμός κλειδώθηκε μετά από ' + MAX_FAILS + ' λάθος κωδικούς. Ζήτα από τον διαχειριστή να τον ξεκλειδώσει. (Ο λογαριασμός του διαχειριστή ξεκλειδώνει μόνος του σε ' + ADMIN_LOCK_MIN + ' λεπτά.)',
    inactive: 'Ο λογαριασμός είναι ανενεργός. Μίλα με τον διαχειριστή.',
    short: 'Ο κωδικός θέλει τουλάχιστον ' + PASSWORD_MIN + ' χαρακτήρες.',
    weak: 'Ο κωδικός είναι πολύ εύκολος. Διάλεξε άλλον.',
    auth: 'Η σύνδεση έληξε. Βγες και μπες ξανά.',
    later: 'Ζητήθηκαν πολλοί σύνδεσμοι. Δοκίμασε ξανά σε λίγα λεπτά.',
    busy: 'Μπαίνουν πολλοί μαζί αυτή τη στιγμή. Δοκίμασε ξανά σε ένα λεπτό.',
    link: 'Ο σύνδεσμος από το email έληξε ή χρησιμοποιήθηκε ήδη. Ζήτα νέο με «Ξέχασα τον κωδικό».',
    forbidden: 'Ο ρόλος σου δεν το επιτρέπει.',
    exists: 'Υπάρχει ήδη λογαριασμός με αυτό το email.',
    fields: 'Λείπει το όνομα, σωστό email ή ο ρόλος.',
    email: 'Το email δεν φαίνεται σωστό.',
    same: 'Αυτό είναι ήδη το email του.',
    nouser: 'Δεν βρέθηκε ο χρήστης.',
    server: 'Κάτι πήγε στραβά στον server. Ξαναδοκίμασε.',
  };
  const msg = (code) => MSG[code] || MSG.server;
  /* λάθος κωδικός: πόσες προσπάθειες μένουν (ο server μετρά ανά email, ίδιο μήνυμα για όλους) */
  const invalid = (left, t) => (t || MSG.invalid) + (left > 0 ? (left === 1 ? ' Μένει 1 προσπάθεια' : ' Μένουν ' + left + ' προσπάθειες') + ' πριν κλειδώσει ο λογαριασμός.' : '');
  const ROLES = Object.fromEntries(P.ROLES), TECHS = new Set(P.TECHS);
  /* έγγραφα που δεν είναι του χρήστη αλλά όψεις των κοινών (my_views): γράφονται με τη δική τους συνάρτηση */
  const RPC = { treq: 'treq_put', seminars: 'seminar_put' };
  const rpcOf = (path) => RPC[path.slice(0, path.indexOf('/'))] || null;
  const col = (p) => p.slice(0, p.lastIndexOf('/')), idOf = (p) => p.slice(p.lastIndexOf('/') + 1);
  /* γραμμή profiles → χρήστης της εφαρμογής (id = το id του demo, π.χ. u7· uuid = ο λογαριασμός στη βάση) */
  const toUser = (p) => ({ id: p.demo_id, uuid: p.id, name: p.name, email: p.email, role: p.role, team: p.team || '', code: p.code || '', admin: !!p.admin, active: p.active !== false});
  /* Όλες οι γραμμές ενός ερωτήματος. Η βάση δίνει έως 1000 τη φορά: η πρώτη σελίδα λέει και πόσες είναι συνολικά,
     οι υπόλοιπες ζητιούνται μαζί (όχι η μία μετά την άλλη). more(q) = φίλτρα και σειρά. */
  const PAGE = 1000;
  async function rows(table, cols, more) {
    const ask = (o) => more(sb.from(table).select(cols, o));
    const first = await ask({ count: 'exact' }).range(0, PAGE - 1);
    if (first.error) throw first.error;
    const n = first.count == null ? 0 : first.count, from = [];
    for (let f = PAGE; f < n && first.data.length === PAGE; f += PAGE) from.push(f);
    const rest = await Promise.all(from.map((f) => ask().range(f, f + PAGE - 1).then((r) => { if (r.error) throw r.error; return r.data; })));
    return first.data.concat(...rest);
  }
  /* πόσες γραμμές βλέπω σε έναν πίνακα (μόνο ο αριθμός)· more(q) = φίλτρα */
  async function countOf(table, more) {
    const { count, error } = await (more || ((q) => q))(sb.from(table).select('path', { count: 'exact', head: true }));
    if (error) throw error;
    return count || 0;
  }

  let PROFILES = [], TEAMS = [], USAGE = [], COUNTS = {};
  const STATUS = {};   // κατάσταση λογαριασμών (μόνο για τον διαχειριστή): demo id → { locked, fails, must_change, last }
  const usageListeners = new Set();
  /* γραμμή usage → { u: id του demo, d, p, a, last, away }· με το τωρινό PROFILES, ώστε να ισχύει και για νέους χρήστες */
  const toUse = (r) => { const p = PROFILES.find((z) => z.id === r.uid), x = r.data || {}; return { u: p ? p.demo_id : r.uid, d: r.d, p: x.p || {}, a: x.a || {}, last: x.last || '', away: x.away || '' }; };
  const SRC = {}, listeners = new Set();
  const cached = ls.get(NS + ':me'), me = cached && cached.active ? toUser(cached) : null;
  const users = () => PROFILES.map(toUser);
  /* ---- δικαιώματα: ο πίνακας ρόλων της βάσης (role_perms → {ρόλος: {δικαίωμα: θέση}}), ίδιος υπολογισμός με τη βάση ---- */
  let RM = {};
  const toMatrix = (L) => { const M = {}; (L || []).forEach((r) => { (M[r.role] = M[r.role] || {})[r.perm] = r.lvl; }); return M; };
  const lv = (k) => (me ? P.lvl(RM, me, k) : 0);
  /* ποιων χρηστών τα δεδομένα αφορά η έκταση ενός δικαιώματος (της ομάδας μου / όλων), όπως το private.see_ids της βάσης */
  const ids = (k) => { const s = me ? P.scope(RM, me, k) : 'none';
    return new Set(users().filter((x) => x.active && (s === 'all' || (s === 'team' && !!me.team && x.team === me.team))).map((x) => x.id)); };
  const useOk = () => lv('use') >= 1;
  /* ποιους πωλητές δείχνουμε (οθόνες ομάδας): όσων βλέπω τους πελάτες και εμένα (ίδιο με το demo· η βάση ούτως ή άλλως δεν δίνει δεδομένα άλλων) */
  const visible = () => { if (!me) return []; const S0 = ids('cl');
    return users().filter((x) => x.active && x.role !== 'director' && !TECHS.has(x.role) && x.code && (x.id === me.id || S0.has(x.id))); };

  /* ---------- Τα δεδομένα, όπως τα κρατά η μνήμη της συσκευής (lab/supa/cache.js) ----------
     S = { v, since, sinceShared, profiles, teams, rperms, shared: {path: έγγραφο}, docs: {uuid χρήστη: {path: έγγραφο | null}}, views, team }
     views = οι όψεις των κοινών για εμένα (my_views: αιτήματα, σεμινάρια, …)· rperms = οι γραμμές του πίνακα ρόλων.
     team = φορτώθηκαν και τα δεδομένα των πωλητών που βλέπω (υπεύθυνος, διευθυντής, διαχειριστής): έρχονται μετά το άνοιγμα, όχι πριν
     (απόφαση 18/11, Α4). Στη συσκευή κάθε πωλητής έχει δικό του κλειδί (mates/{uuid}), ώστε η εφαρμογή να ανοίγει με τα δικά μου και να γράφονται
     μόνο όσοι άλλαξαν (30/12/2026).
     docs = οι γραμμές της βάσης όπως είναι (null = σβησμένο, κρύβει το κοινό). at = {path: updated_at} των δικών μου εγγράφων: ποια
     εκδοχή της βάσης έχω. since = ως ποια ώρα της βάσης έχουμε δει αλλαγές: την επόμενη φορά ζητάμε μόνο ό,τι άλλαξε μετά. */
  const V = 2, STORE = window.PL_SUPA_STORE;
  const KEY = me ? { state: NS + ':' + me.uuid + ':state', mates: NS + ':' + me.uuid + ':mates/', out: NS + ':' + me.uuid + ':out/', far: NS + ':' + me.uuid + ':far/', old: NS + ':' + me.uuid + ':out' } : null;   // out/{path}: μία αλλαγή που περιμένει· old: πριν τις 30/12/2026 όλες μαζί
  const blank = () => ({ v: V, since: '', sinceShared: '', profiles: [], teams: [], rperms: [], shared: {}, docs: {}, at: {}, views: {}, team: false });
  let S = blank();
  const docsOf = (uuid) => S.docs[uuid] || (S.docs[uuid] = {});
  /* ποια από δύο ώρες της βάσης είναι παλιότερη (έχουν ως έξι δεκαδικά στο δευτερόλεπτο, περισσότερα από του browser) */
  const micros = (t) => Date.parse(t) * 1000 + +(((/\.(\d+)/.exec(t) || [])[1] || '').padEnd(6, '0').slice(3, 6));
  const older = (a, b) => !!a && !!b && micros(a) < micros(b);
  /* τα έγγραφα ενός χρήστη όπως τα βλέπει η εφαρμογή: τα κοινά, από πάνω τα δικά του· για εμένα και οι όψεις (my_views) */
  function merged(uuid) {
    const o = Object.assign({}, S.shared);
    Object.entries(S.docs[uuid] || {}).forEach(([p, d]) => { if (d === null) delete o[p]; else o[p] = d; });
    if (me && uuid === me.uuid) Object.assign(o, S.views);
    return o;
  }
  /* ένα έγγραφο του συνδεδεμένου όπως το βλέπει η εφαρμογή (null = δεν υπάρχει) */
  function eff(path) {
    const o = S.docs[me.uuid] || {};
    return path in S.views ? S.views[path] : path in o ? o[path] : path in S.shared ? S.shared[path] : null;
  }
  /* Τα δεδομένα ενός πωλητή για τον υπεύθυνο/διευθυντή (org.data): πάντα τα τωρινά — ξαναχτίζονται μόνο όταν άλλαξε κάτι
     (VER: μετρητής αλλαγών ανά χρήστη και για τα κοινά). */
  const VER = { shared: 0 }, dirty = new Set();   // dirty: πωλητές με αλλαγές που δεν έχουν φυλαχτεί ακόμα στη συσκευή
  const bump = (uuid) => { VER[uuid] = (VER[uuid] || 0) + 1; if (uuid !== me.uuid) dirty.add(uuid); };
  /* Τα είδη ανά πελάτη (items) ενός άλλου πωλητή είναι το 80% των στοιχείων του και τα δείχνει μόνο η σελίδα του: έρχονται από τη βάση όταν ανοίξει
     (use) και δεν φυλάγονται στη συσκευή. NO_ITEMS = ό,τι άλλο, για τα ερωτήματα των πωλητών.
     Τα είδη κάθε κλειστής χρονιάς (items/2026/cust/…, js/year.js) δεν έρχονται ποτέ στο άνοιγμα, ούτε τα δικά μου: NO_FAR, farOf.
     ITEMS: χρήστης → { συλλογή (items, items/2026/cust): { πελάτης: έγγραφο } } */
  const ITEMS = {}, NO_ITEMS = (q) => q.not('path', 'like', 'items/%'), NO_FAR = (q) => q.not('path', 'like', 'items/%/%'), isFar = (p) => /^items\/[^/]+\//.test(p);
  async function itemsOf(uuid, c) {
    let L; try { L = await rows('docs', 'path,data', (q) => { const a = q.eq('uid', uuid).like('path', c + '/%'); return (isFar(c + '/') ? a : NO_FAR(a)).order('path'); }); } catch (e) { throw why(e); }
    const o = {}; L.forEach((r) => { if (r.data) o[idOf(r.path)] = r.data; }); (ITEMS[uuid] = ITEMS[uuid] || {})[c] = o;
  }
  /* Είδη κλειστής χρονιάς: μία φορά σε κάθε άνοιγμα της εφαρμογής, μόλις τα ζητήσει σελίδα (remote.far)· χωρίς ίντερνετ από τη συσκευή, αλλιώς περιμένει
     σύνδεση. Αν γραφτούν όσο είναι ανοιχτή (μόλις έκλεισε η χρονιά), ξαναέρχονται: farSoon(γραμμή της βάσης). FARS: όσες έχουν ζητηθεί → { t: χρονόμετρο, at: ως ποια αλλαγή τους έχουμε δει } */
  const FARS = {};
  async function farOf(c, fresh) {
    for (;;) {
      try { const o = {}; (await rows('docs', 'path,data', (q) => q.eq('uid', me.uuid).like('path', c + '/%').order('path'))).forEach((r) => { if (r.data) o[idOf(r.path)] = r.data; }); STORE.set(KEY.far + c, o); return o; }
      catch (e) { const o = !fresh && await STORE.get(KEY.far + c); if (o) return o; await online(15000); }
    }
  }
  function farSoon(r) {
    const c = r.path.slice(0, r.path.lastIndexOf('/')), f = FARS[c]; if (!f || (f.at && !older(f.at, r.updated_at))) return;
    f.at = r.updated_at; clearTimeout(f.t); f.t = setTimeout(async () => { const o = await farOf(c, true); listeners.forEach((g) => g(Object.keys(o).map((id) => [c + '/' + id, o[id]]))); }, 500);
  }
  function sourceOf(uuid) {
    let at = '', m = {};
    const ver = () => (VER[uuid] || 0) + ':' + VER.shared, apart = (c) => isFar(c + '/') || (c === 'items' && uuid !== me.uuid), got = (c) => (ITEMS[uuid] || {})[c];
    const map = () => {
      if (ver() !== at) { at = ver(); m = {}; Object.entries(merged(uuid)).forEach(([p, d]) => { (m[col(p)] = m[col(p)] || {})[idOf(p)] = d; }); }
      return m;
    };
    const all = (c) => (apart(c) ? got(c) : map()[c]) || {};
    return { all, get: (c, id) => all(c)[id], loaded: (c) => !apart(c) || !!got(c), use: (c) => (apart(c) ? itemsOf(uuid, c) : Promise.resolve()), ver };
  }
  /* μετά από νέους χρήστες/ομάδες: ποιων τα δεδομένα δείχνουμε */
  function place() {
    const was = Object.assign({}, SRC); Object.keys(SRC).forEach((k) => delete SRC[k]);
    visible().concat(users().filter((x) => me && x.id === me.id)).forEach((x) => { SRC[x.id] = was[x.id] || sourceOf(x.uuid); });
  }

  /* Εργαλεία διαχειριστή για λογαριασμούς. Λάθος → Error με μήνυμα για τον χρήστη. */
  async function admin(action, extra) {
    let r; try { r = await api.admin(action, extra); } catch (e) { throw new Error(MSG.net); }
    if (r.error) throw new Error(r.error === 'badpass' ? invalid(r.left, 'Λάθος κωδικός.') : msg(r.error));
    return r;
  }
  const accounts = {
    max: MAX_FAILS,
    adminLockMin: ADMIN_LOCK_MIN,
    status: (id) => STATUS[id] || null,
    async refresh() { const r = await admin('status'); Object.keys(STATUS).forEach((k) => delete STATUS[k]); Object.assign(STATUS, r.status || {}); },
    async unlock(id) { await admin('unlock', { id }); await accounts.refresh().catch(() => {}); },
    /* έξοδος ενός χρήστη από όλες τις συσκευές του (π.χ. χάθηκε το κινητό)· επιστρέφει από πόσες βγήκε */
    async signout(id) { const r = await admin('signout', { id }); await accounts.refresh().catch(() => {}); return r.ended || 0; },
    /* νέος προσωρινός κωδικός (ξεκλειδώνει κιόλας)· τον βλέπει μόνο ο διαχειριστής, μία φορά, για να τον δώσει */
    async temp(id) { const r = await admin('temp', { id }); await accounts.refresh().catch(() => {}); return r.temp; },
    /* αλλαγή του email εισόδου· pass = ο κωδικός αυτού που την κάνει. Το email διαχειριστή μόνο ο ίδιος (το ελέγχει και ο server) */
    canMail: (x) => lv('usr') >= 1 && (!x.admin || x.id === me.id),
    async email(id, mail, pass) {
      const r = await admin('email', { id, email: mail, password: pass }), p = PROFILES.find((z) => z.demo_id === id);
      if (p) { p.email = r.email; saveSoon(); }
      if (me && me.id === id) { me.email = r.email; if (p) ls.set(NS + ':me', p); }
      return r.email;
    },
    /* νέος χρήστης: λογαριασμός + προφίλ στον server· επιστρέφει { id, temp } */
    async create(user) {
      const r = await admin('create', { user });
      const { data: p } = await sb.from('profiles').select('*').eq('demo_id', r.id).maybeSingle();
      if (p) PROFILES.push(p);
      await accounts.refresh().catch(() => {});
      return { id: r.id, temp: r.temp };
    },
  };

  /* λάθος από τη βάση → μήνυμα για τον χρήστη (οι κανόνες της βάσης δίνουν δικό τους ελληνικό μήνυμα) */
  const why = (error) => new Error(netError(error) ? MSG.net : /[α-ωΑ-Ω]/.test(String(error && error.message)) ? error.message : MSG.server);
  /* μία αλλαγή σε χρήστη: πρώτα εδώ, μετά στη βάση· αν δεν τη δεχτεί, γυρνά πίσω */
  async function updUser(p, v) {
    const was = Object.assign({}, p); Object.assign(p, v);
    let r; try { r = await sb.from('profiles').update(v).eq('id', p.id).select('id'); } catch (e) { r = { error: e }; }
    if (r.error || !(r.data || []).length) { Object.assign(p, was); throw r.error ? why(r.error) : new Error(MSG.forbidden); }
  }
  /* αλλαγή στον πίνακα ρόλων (μόνο διαχειριστής, set_role_perms) και μετά ο νέος πίνακας από τη βάση */
  async function rolePermsCall(args) {
    const { error } = await sb.rpc('set_role_perms', args); if (error) throw why(error);
    const L = await rows('role_perms', 'role,perm,lvl', (q) => q.order('role').order('perm'));
    S.rperms = L; RM = toMatrix(L); saveSoon();
  }

  const org = {
    ROLES,
    me,
    db: true,   // συνδεδεμένο με βάση (για την οθόνη εισόδου)
    /* τι ισχύει για τον συνδεδεμένο σε ένα δικαίωμα του πίνακα ρόλων (θέση επιλογής, 0 = Όχι) */
    /* στην εφαρμογή ΜΟΝΟ ο ρόλος· τα παραπάνω του διαχειριστή μόνο στη Διαχείριση (30/11)· η βάση κρατά τους δικούς της κανόνες */
    lvl: (k) => (me ? P.lvl(RM, window.PL_ADMINAPP ? me : Object.assign({}, me, { admin: false }), k) : 0),
    teams: () => TEAMS.slice(),
    team: (id) => TEAMS.find((t) => t.id === id) || null,
    sellers: (tid) => visible().filter((x) => !tid || x.team === tid)
      .sort((a, b) => (a.role === 'lead') !== (b.role === 'lead') ? (a.role === 'lead' ? -1 : 1) : a.name.localeCompare(b.name, 'el')),
    data: (uid) => (visible().some((x) => x.id === uid) ? SRC[uid] || null : null),
    usage: {
      record(delta) { if (me) sb.rpc('usage_add', { day: delta.d, delta }).then(() => {}, () => {}); },
      /* διαχειριστής: ειδοποίηση όταν αλλάζει η χρήση κάποιου (online, στατιστικά), ζωντανά από τη βάση */
      onChange(f) { usageListeners.add(f); return () => usageListeners.delete(f); },
      all: () => (useOk() ? USAGE.slice() : []),
    },
    users: () => (lv('usr') >= 1 || useOk() ? users() : []),
    canUsers: () => lv('usr') >= 1,
    clientCounts: () => Object.assign({}, COUNTS),
    /* αλλαγές σε υπάρχοντα χρήστη («Χρήστες»)· νέος χρήστης: accounts.create. Τον διαχειριστή μόνο ο διαχειριστής (το ελέγχει και η βάση). */
    async saveUser(x) {
      if (!me || lv('usr') < 1) throw new Error('Χρήστες αλλάζει όποιος έχει «Χρήστες».');
      const p = PROFILES.find((z) => z.demo_id === x.id);
      if (!p) throw new Error('Δεν βρέθηκε ο χρήστης.');
      if (!me.admin && (p.admin || !!x.admin !== !!p.admin)) throw new Error('Τον διαχειριστή και τη σημαία «διαχειριστής» τα αλλάζει μόνο ο διαχειριστής.');
      if (!(x.role in ROLES)) throw new Error('Άγνωστος ρόλος.');
      const v = { name: x.name, role: x.role, team: x.team || null, code: x.code || '', active: x.active !== false, admin: !!x.admin };
      if (['name', 'role', 'team', 'code', 'active', 'admin'].every((k) => (p[k] || null) === (v[k] || null))) return;
      await updUser(p, v);
    },
    /* τεχνικοί (για τον «συνεργαζόμενο τεχνικό» του πωλητή και το «Μοιράζει αιτήματα») */
    techs: () => users().filter((x) => x.active && x.role === 'tech').map((x) => ({ id: x.id, name: x.name })),
    /* ολοκληρωμένα και ακυρωμένα αιτήματα που βλέπω (κανόνας treqs_read), από–έως: [[id, αίτημα]]. Στο άνοιγμα έρχονται μόνο τα ανοιχτά
       και τα πρόσφατα (my_views)· τα παλιότερα μόνο όταν τα ζητήσει η σελίδα τους (28/12/2026) */
    treqDone: async (from, to) => (await rows('treqs', 'id,data', (q) => { q = q.in('data->>st', ['done', 'cancel']); if (from) q = q.gte('data->>upd', from); if (to) q = q.lt('data->>upd', to); return q.order('id'); })).map((x) => [x.id, x.data]),
    /* ένωση προσωρινού με κανονικό πελάτη (js/prospects.js): τα αιτήματά μου, και τα παλιά, μαζί με τις σημειώσεις των τεχνικών, περνούν στον κανονικό */
    async treqMove(from, to) { const { error } = await answer(sb.rpc('treq_move', { p_from: from, p_to: to })); if (error) throw why(error); viewsSoon(); },
    semOk: () => !!me && lv('semc') >= 1,   // φτιάχνει σεμινάρια: από τον ρόλο (ειδικά ανά χρήστη: καταργήθηκαν 1/12)
    /* ---- πίνακας ρόλων: ΜΟΝΟ ο διαχειριστής (το ελέγχει η βάση, set_role_perms) ---- */
    rolePerms: {
      matrix() { const out = {}; P.ROLES.concat([P.ADMIN]).forEach(([r]) => { out[r] = {}; P.ITEMS.forEach((x) => { out[r][x.k] = P.cell(RM, r, x.k); }); }); return out; },
      async save(changes) { await rolePermsCall({ changes: changes || {}, reset: false }); },
      async reset() { await rolePermsCall({ changes: {}, reset: true }); },
    },
    /* ---- στα έγγραφα του πωλητή: στοιχεία πελάτη (client_fix: η βάση ελέγχει δικαίωμα, ποιανού είναι ο πελάτης και ποια πεδία, και
       δίνει πίσω τον πελάτη με το «τελευταία αλλαγή») και υπόλοιπο («Διορθώνει υπόλοιπα»). Γράφει πρώτα η βάση, μετά η συσκευή. ---- */
    async fixClient(uid, cid, patch) {
      const x = users().find((z) => z.id === uid); if (!me || !x) throw new Error('Δεν βρέθηκε ο πωλητής.');
      const put = (p, d) => { if (!S.docs[x.uuid]) return; S.docs[x.uuid][p] = d; bump(x.uuid); saveSoon(); if (x.uuid === me.uuid) { delete S.at[p]; tell(p); } };
      if (patch.client) { const { data, error } = await sb.rpc('client_fix', { owner: x.uuid, cid, patch: patch.client }); if (error) throw why(error); put('clients/' + cid, data); }
      if (patch.balance) { const path = 'balances/' + cid;
        for (let i = 0; ; i++) {   // πάνω στην τωρινή εκδοχή της βάσης, όχι στο αντίγραφο της συσκευής
          const l = await look(path, x.uuid); if (l.error) throw why(l.error);
          const d = Object.assign({}, (l.row && l.row.data) || {}, patch.balance), w = await write(path, d, l.row ? l.row.updated_at : '', x.uuid);
          if (w.at) { put(path, d); break; }
          if (w.error || i > 1) throw w.error ? why(w.error) : new Error(MSG.forbidden);
        } }
    },
    /* ---- ποσοστά ΦΠΑ ανά περιοχή (js/vat.js), κοινό έγγραφο vat/all: μόνο ο διαχειριστής (το ελέγχει η βάση, set_vat) ---- */
    async saveVat(d) {
      const { error } = await sb.rpc('set_vat', { doc: d }); if (error) throw why(error);
      S.shared['vat/all'] = d; VER.shared++; saveSoon(); tell('vat/all');
    },
    /* ---- ιστορικό («Ιστορικό αλλαγών»): έγγραφα (doc_history) και κοινά (audit), με αναζήτηση στη βάση (history_list: δίνει έτοιμες τις γραμμές
       που περιγράφει το lab/history/history.js) και αναίρεση ---- */
    history: {
      people: () => (lv('his') >= 1 ? users().map((x) => ({ id: x.id, name: x.name })) : []),
      async list(o) {
        if (!me || lv('his') < 1) return [];
        const { data, error } = await answer(sb.rpc('history_list', { who: o.user, q: o.q, cols: o.cols, upto: o.upto || null, lim: o.lim })); if (error) throw why(error);
        return data || [];
      },
      async undo(id, force) {
        if (!me || lv('his') < 1) throw new Error('Αναίρεση κάνει όποιος έχει «Ιστορικό αλλαγών».');
        const m = /^([da])(\d+)$/.exec(String(id)); if (!m) throw new Error('Δεν βρέθηκε η αλλαγή.');
        const { error } = await sb.rpc('history_undo', { src: m[1] === 'd' ? 'doc' : 'audit', hid: +m[2], force: !!force });
        if (error) throw error.code === 'P0010' ? Object.assign(new Error(error.message), { later: true }) : why(error);
        sync(); viewsSoon();   // ό,τι γύρισε πίσω φτάνει και σε αυτή τη συσκευή
      },
    },
    resetUsers: () => location.reload(),
    quick: () => [],
    hint: 'Συνδεδεμένο με τη βάση (Supabase). Μπαίνεις με το email και τον κωδικό που σου έδωσαν.',
    /* είσοδος μέσω του server (μετρά τα λάθη)· επιστρέφει τον χρήστη ή { error: μήνυμα } */
    async check(email, pass) {
      let r; try { r = await api.login(String(email).trim(), String(pass)); } catch (e) { return { error: MSG.net }; }
      if (r.error === 'invalid' || (!r.error && !r.session)) return { error: invalid(r.left) };
      if (r.error) return { error: msg(r.error) };
      const { data, error } = await sb.auth.setSession(r.session);
      if (error || !data.user) return { error: MSG.server };
      const { data: p } = await sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
      if (!p || !p.active) { await sb.auth.signOut(); return { error: MSG.inactive }; }
      ls.set(NS + ':me', p);
      return toUser(p);
    },
    passwordMin: PASSWORD_MIN,
    /* ο συνδεδεμένος βάζει δικό του κωδικό· { ok } ή { error: μήνυμα } */
    async setPassword(pw) {
      let r; try { r = await api.setPassword(String(pw)); } catch (e) { return { error: MSG.net }; }
      if (r.error) return { error: msg(r.error) };
      /* ο νέος κωδικός κλείνει στη βάση ΟΛΕΣ τις συνεδρίες του χρήστη (και στις άλλες συσκευές, σωστά)· εδώ μόλις τον έγραψε,
         οπότε ξαναμπαίνει μόνος του με αυτόν (24/12: τον πέταγε στην οθόνη εισόδου) */
      try { const n = await api.login(me.email, String(pw)); if (n.session) await sb.auth.setSession(n.session); } catch (e) { /* χωρίς ίντερνετ: θα του ζητηθεί ο νέος κωδικός */ }
      if (me) { me.mustChange = false; me.mustReason = ''; }
      ls.del(RECOVER);
      return { ok: true };
    },
    /* «Ξέχασα τον κωδικό» (απόφαση 18/11): η βάση στέλνει στο email του χρήστη σύνδεσμο που ανοίγει αυτή τη σελίδα·
       εκεί ο χρήστης βάζει νέο κωδικό (me.mustReason = 'reset'). Ίδια απάντηση είτε υπάρχει το email είτε όχι.
       Θέλει αληθινά email και αποστολή email (SMTP) στη Supabase, και τη διεύθυνση της σελίδας στις επιτρεπτές της. */
    async resetPassword(email) {
      const to = location.href.split('#')[0].split('?')[0];
      let r; try { r = await sb.auth.resetPasswordForEmail(String(email).trim().toLowerCase(), { redirectTo: to }); } catch (e) { return { error: MSG.net }; }
      if (r && r.error) return { error: r.error.status === 429 ? MSG.later : netError(r.error) ? MSG.net : MSG.server };
      return { ok: true };
    },
    notice: '',   // μήνυμα για την οθόνη εισόδου (π.χ. σύνδεσμος που έληξε)
    /* εργαλεία λογαριασμών: κατάσταση με «Χρήστες» ή «Ξεκλειδώνει λογαριασμούς»· τα κουμπιά τα ελέγχει ο server (admin-users) */
    get accounts() { return lv('lck') >= 1 || lv('usr') >= 1 ? accounts : null; },
    /* «Εισαγωγή αντιγράφου ή ενημέρωσης» στον λογαριασμό ενός χρήστη (import_backup): μόνο ο διαχειριστής, όχι σε τεχνικό ή στον εαυτό του.
       run = false: μόνο μετράει { συλλογή: { new, same, diff } }, και closing: η χρονιά που κλείνει με αυτό το αρχείο (μόνο με overwrite).
       Λάθος → Error με μήνυμα, και δεν έχει γραφτεί τίποτα. */
    canImport: (x) => !!me && me.admin && !x.admin && x.active !== false && !TECHS.has(x.role),
    async importBackup(id, docs, run, overwrite) {
      let r; try { r = await sb.rpc('import_backup', { target: id, items: docs, run: !!run, overwrite: !!overwrite }); } catch (e) { r = { error: e }; }
      if (r.error) throw why(r.error);
      if (run) sync();
      return r.data || {};
    },
    login: () => location.reload(),
    /* Έξοδος. Κανονικά μόνο από αυτή τη συσκευή (οι άλλες μένουν συνδεδεμένες)· everywhere: από ΟΛΕΣ τις συσκευές
       (απόφαση 18/11, θέλει ίντερνετ — χωρίς αυτό επιστρέφει { error } και δεν βγαίνει από πουθενά).
       Σβήνει τα δεδομένα από τη μνήμη της συσκευής· μένουν μόνο όσες αλλαγές δεν πρόλαβαν να σταλούν (χωρίς ίντερνετ),
       για να σταλούν την επόμενη φορά που θα μπει ο ίδιος. */
    everywhere: true,
    unsent: () => Object.keys(OUT).length,   // πόσες αλλαγές μου δεν έχουν φτάσει ακόμα στη βάση
    async logout(everywhere) {
      leaving = true;
      if (everywhere) {
        /* πρώτα (ενώ η σύνδεση ισχύει) σβήνονται οι συσκευές ειδοποιήσεων ΟΛΩΝ των συσκευών μου — αλλιώς ένα χαμένο κινητό θα έπαιρνε
           ειδοποιήσεις ακόμα· ο κανόνας της βάσης αφήνει να σβήσουν μόνο δικές μου γραμμές (ποτέ endpoint κενό, άρα όλες) */
        let d; try { d = await sb.from('push_subs').delete().neq('endpoint', ''); } catch (e) { d = { error: e }; }
        if (d && d.error) { leaving = false; return { error: MSG.net }; }
        let r; try { r = await sb.auth.signOut({ scope: 'global' }); } catch (e) { r = { error: e }; }
        if (r && r.error) { leaving = false; return { error: MSG.net }; }
        await org.push.forget();   // η συνδρομή αυτής της συσκευής καταργείται και στον browser
      } else {
        await org.push.forget();   // πριν βγει: με τη σύνδεση σβήνει και τη γραμμή της συσκευής από τη βάση
        try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* τίποτα */ }
      }
      keeping = false; clearTimeout(saveT);
      ls.del(NS + ':me'); ls.del(RECOVER); if (KEY) await wipe(); location.reload();
    },
  };

  /* ---------- Φύλαξη στη συσκευή ---------- */
  let saveT = 0, keeping = true;   // keeping = false μετά την «Έξοδο»: τίποτα δεν ξαναγράφεται στη συσκευή
  /* μία κίνηση: τα δικά μου (και το since) μαζί με όσους πωλητές άλλαξαν και όσες αλλαγές μου τακτοποιήθηκαν, ώστε η συσκευή να μην έχει ποτέ το
     ένα χωρίς το άλλο */
  const saveNow = () => {
    clearTimeout(saveT); saveT = 0; if (!keeping) return Promise.resolve(false);
    S.profiles = PROFILES; S.teams = TEAMS;
    const L = [...dirty], P = [...settled]; dirty.clear(); settled.clear();
    return STORE.write([[KEY.state, Object.assign({}, S, { docs: { [me.uuid]: docsOf(me.uuid) } })]].concat(L.map((x) => [KEY.mates + x, S.docs[x]]), P.map((p) => [KEY.out + p, OUT[p]])))
      .then((ok) => { if (!ok) { L.forEach((x) => dirty.add(x)); P.forEach((p) => settled.add(p)); } return ok; });
  };
  const wipe = () => Promise.all([STORE.del(KEY.state), STORE.clear(KEY.mates), STORE.clear(KEY.far), STORE.write([...settled].map((p) => [KEY.out + p, OUT[p]]))]);
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 800); };
  addEventListener('pagehide', () => { if (saveT) saveNow(); });
  /* OUT: αλλαγές μου που δεν έχουν φτάσει ακόμα στη βάση. path → { data: η δική μου εκδοχή, base: η εκδοχή της βάσης πάνω στην οποία έγινε,
     rev: το updated_at της ('' = δεν υπήρχε, χωρίς τιμή = άγνωστο), sent: ξεκίνησε για τη βάση, tried: παλιότερες δικές μου εκδοχές που ξεκίνησαν και
     ίσως έφτασαν χωρίς να το μάθουμε, off: δεν έφυγε αμέσως, n: αύξων αριθμός της τελευταίας αλλαγής που περιέχει }. Κάθε μία φυλάγεται στη συσκευή με δικό της κλειδί, πριν από οτιδήποτε άλλο: αν κλείσει η εφαρμογή δεν χάνεται τίποτα,
     και δύο ανοιχτές καρτέλες του browser δεν σβήνουν η μία όσα περιμένουν στην άλλη. */
  let OUT = {}, puts = 0;
  const NO = {};   // path → { n, error }: ως ποια αλλαγή μου απέρριψε η βάση (όσες είχαν μπει στην ίδια αποστολή έχουν την ίδια τύχη)
  const saveOut = (path) => STORE.set(KEY.out + path, OUT[path]);
  /* Η αλλαγή έφτασε στη βάση (ή απορρίφθηκε): φεύγει από τη συσκευή μαζί με τη φύλαξη της νέας εικόνας (saveNow), όχι πριν. Αν η εφαρμογή κλείσει στο
     ενδιάμεσο, στο επόμενο άνοιγμα είναι ακόμα εκεί, και η βάση απαντά ότι την έχει. */
  const settled = new Set(), settle = (path) => { delete OUT[path]; settled.add(path); saveSoon(); };

  /* αλλαγή σε έγγραφό μου που ήρθε από τη βάση → η μνήμη της εφαρμογής (adapter) */
  const early = [];
  const tell = (...L) => { if (listeners.size) { const X = L.map((p) => [p, eff(p)]); listeners.forEach((f) => f(X)); } else early.push(...L); };
  /* τα νούμερα του orders έρχονται ζωντανά εκατοντάδες μαζί, και δεν τα γράφει ποτέ ο χρήστης: οι σελίδες τα μαθαίνουν όλα μαζί, λίγο μετά */
  const NUMS = /^(items|cats|brands|deals|flash|balances)\//, bulk = new Set(); let bulkT = 0;
  const tellSoon = (path) => { bulk.add(path); if (!bulkT) bulkT = setTimeout(() => { bulkT = 0; const L = [...bulk]; bulk.clear(); tell(...L); }, 400); };
  /* η εκδοχή ενός εγγράφου μου στη μνήμη· at: η ώρα της βάσης, αν είναι δική της εκδοχή. undefined = δεν υπάρχει γραμμή στη βάση */
  const setMine = (path, d, at) => {
    if (rpcOf(path)) { if (d === null || d === undefined) delete S.views[path]; else S.views[path] = d; }
    else { const D = docsOf(me.uuid); if (d === undefined) delete D[path]; else { if (!(path in D)) born++; D[path] = d; } if (at) S.at[path] = at; else if (at === '') delete S.at[path]; }
    if (touched) touched.add(path); bump(me.uuid);
  };
  /* όσο τρέχει ένας συγχρονισμός: ποια έγγραφά μου άλλαξαν στο μεταξύ (η απάντησή του γι' αυτά είναι παλιά) και πόσα καινούργια μπήκαν */
  let touched = null, born = 0;

  /* μήνυμα στον χρήστη (όταν η εφαρμογή έχει ξεκινήσει) */
  const say = (t) => { if (PL.dlg && PL.dlg.toast) PL.dlg.toast(t); };
  const plural = (n, one, many) => (n === 1 ? one : n + ' ' + many);
  /* λάθος δικτύου */
  const offline = (e) => !navigator.onLine || (!!e && !e.code && /fetch|network|load failed/i.test(String(e.message || '')));
  /* η βάση είπε «όχι» σε μια αλλαγή: κανόνας πρόσβασης, μη έγκυρη τιμή, δικό της μήνυμα (raise). Οτιδήποτε άλλο (γεμάτη ή αργή βάση, συντήρηση,
     κλειδί συνεδρίας που ανανεώνεται) είναι προσωρινό: η αλλαγή μένει στη συσκευή και ξαναδοκιμάζεται. */
  const refusal = (e) => /^(42501|22|23|44|P0)/.test(String((e && e.code) || ''));
  let toldOff = '';
  const offNotice = (ok) => {   // ok: η αλλαγή γράφτηκε πράγματι στη συσκευή
    const t = ok ? 'Χωρίς ίντερνετ: οι αλλαγές φυλάγονται στη συσκευή και στέλνονται μόλις έρθει σύνδεση.'
      : 'Χωρίς ίντερνετ και ο browser δεν επιτρέπει φύλαξη στη συσκευή (ιδιωτική περιήγηση;). Άφησε αυτή τη σελίδα ανοιχτή μέχρι να έρθει σύνδεση, αλλιώς οι αλλαγές χάνονται.';
    if (toldOff !== t) say(toldOff = t);
  };

  /* ---------- Οι αλλαγές μου προς τη βάση ---------- */
  const lane = {}, WAIT = 1200;   // WAIT: τόσο περιμένει μια αποθήκευση την απάντηση της βάσης, αφού έχει ήδη φυλαχτεί στη συσκευή
  const store = (path) => (rpcOf(path) ? S.views : docsOf(me.uuid));
  const answer = (q) => Promise.resolve(q).then((r) => r, (e) => ({ data: null, error: e || { message: 'fetch' } }));
  /* γράφει το έγγραφο μόνο αν στη βάση είναι ακόμα η εκδοχή rev ('' = δεν υπάρχει) → { at } · { clash } άλλαξε στο μεταξύ · { error } */
  async function write(path, data, rev, uid = me.uuid) {
    const r = await answer(rev ? sb.from('docs').update({ data }).eq('uid', uid).eq('path', path).eq('updated_at', rev).select('updated_at')
      : sb.from('docs').insert({ uid, path, data }).select('updated_at'));
    if (r.error) return r.error.code === '23505' ? { clash: true } : { error: r.error };
    return (r.data || []).length ? { at: r.data[0].updated_at } : { clash: true };
  }
  /* πώς είναι τώρα στη βάση → { row: { data, updated_at } ή null } · { error } */
  const look = (path, uid = me.uuid) => answer(sb.from('docs').select('data,updated_at').eq('uid', uid).eq('path', path).maybeSingle()).then((r) => (r.error ? { error: r.error } : { row: r.data }));
  /* Η αλλαγή μου δοκιμάστηκε και άλλη φορά χωρίς να μάθω απάντηση (έκλεισε η εφαρμογή, χάθηκε το σήμα), και τώρα η βάση έχει κάτι άλλο: μήπως είχε
     φτάσει, και μετά την άλλαξε άλλη συσκευή; → { was: η πιο πρόσφατη εκδοχή μου που είχε φτάσει ή null } (doc_was): από εκεί ξεκινά η ένωση, ώστε να
     μην ξαναγυρνά ό,τι έσβησε εκείνη · { error } δεν απάντησε. */
  async function landed(path, job) {
    const L = (job.tried || []).concat([job.data]).filter((x) => x !== null); if (!L.length || job.rev === undefined || !(job.off || (job.tried || []).length)) return { was: null };
    const { data, error } = await answer(sb.rpc('doc_was', { p: path, t: job.rev || '1970-01-01T00:00:00Z', v: L })); return error && error.code !== 'PGRST202' ? { error } : { was: L[data] || null };   // PGRST202: η βάση δεν έχει ακόμα τη συνάρτηση
  }
  /* η βάση δεν δέχτηκε την αλλαγή: ισχύει ό,τι έχει εκείνη */
  async function giveUp(path, job) {
    delete OUT[path];
    const l = rpcOf(path) ? { error: true } : await look(path);
    if (OUT[path]) return;   // στο μεταξύ έγινε νέα αλλαγή
    if (l.error) setMine(path, job.rev === '' ? undefined : job.base === undefined ? null : job.base, job.rev || ''); else setMine(path, l.row ? l.row.data : undefined, l.row ? l.row.updated_at : '');
    settle(path); tell(path);
  }
  /* Στέλνει ό,τι εκκρεμεί για ένα έγγραφο. Αν στο μεταξύ το άλλαξε άλλη συσκευή, ενώνει τις δύο εκδοχές και στέλνει την ένωση· ποιο είναι
     «πιο πρόσφατο» δεν κρίνεται με ρολόγια, αλλά από το αν η βάση άλλαξε από την εκδοχή που ήξερα. Αιτήματα και σεμινάρια τα κρίνει ο server
     (συνάρτηση, RPC). → { sent, joined, kept, off } και, αν δεν έφυγε, { error, refused ή later } */
  async function deliver(path) {
    const f = rpcOf(path), id = idOf(path), out = { sent: false, joined: false, kept: 0, off: false };
    const stop = async (error, job) => {
      if (!refusal(error)) { if (OUT[path]) OUT[path].off = true; return Object.assign(out, { error, later: true }); }
      if (OUT[path] === job) { NO[path] = { n: job.n, error }; await giveUp(path, job); }
      return Object.assign(out, { error, refused: true });
    };
    for (let i = 0; i < 9; i++) {
      const job = OUT[path]; if (!job) return out;
      if (job.off) out.off = true;
      if (!navigator.onLine) return stop({ message: 'fetch' }, job);
      if (f) {
        const { error } = await answer(sb.rpc(f, f === 'treq_put' ? { rid: id, doc: job.data } : { sem: id, doc: job.data }));
        if (error) return stop(error, job);
        out.sent = true; if (OUT[path] === job) { settle(path); return out; }
        continue;
      }
      job.sent = true; const w = job.rev === undefined ? { clash: true } : await write(path, job.data, job.rev);
      if (w.error) return stop(w.error, job);
      if (w.at) {
        S.at[path] = w.at; if (touched) touched.add(path); if (job.rev === '') born++; saveSoon(); out.sent = true;
        const now = OUT[path]; if (now === job) { settle(path); return out; }
        if (now) { now.base = copy(job.data); now.rev = w.at; now.tried = []; saveOut(path); }   // άλλαξε ξανά όσο ταξίδευε: η νεότερη πατά πάνω σε αυτήν
        continue;
      }
      const l = await look(path); if (l.error) return stop({ message: 'fetch' }, job);
      const there = l.row ? l.row.data : null, rev = l.row ? l.row.updated_at : '', z = J(there) === J(job.data) ? { was: null } : await landed(path, job); if (z.error) return stop({ message: 'fetch' }, job);
      const now = OUT[path]; if (!now) return out;
      if (rev && now.rev && rev === now.rev) return stop({ code: '42501', message: MSG.forbidden }, now);   // η ίδια εκδοχή είναι εκεί: ο κανόνας της βάσης δεν αφήνει την αλλαγή
      const base = z.was || (now.base === undefined ? null : now.base), own = (now.tried || []).some((x) => J(x) === J(there)), c = { kept: 0 };
      const data = own || J(there) === J(base) ? now.data : merge3(base, now.data, there, c);
      const mixed = J(data) !== J(now.data); if (mixed) out.joined = true; out.kept += c.kept;
      if (J(data) === J(there)) { settle(path); setMine(path, there, rev); if (mixed) tell(path); return out; }   // η βάση έχει ήδη αυτό
      OUT[path] = Object.assign({}, now, { data, base: there, rev, tried: [], sent: false }); const safe = saveOut(path);
      if (mixed) { setMine(path, data); saveSoon(); tell(path); }
      await safe;   // η ένωση φεύγει αφού φυλαχτεί: αν η εφαρμογή κλείσει τώρα, στο επόμενο άνοιγμα ξέρουμε τι ακριβώς είχαμε στείλει
    }
    return Object.assign(out, { error: { message: 'busy' }, later: true });
  }
  /* του ίδιου εγγράφου μία-μία, με τη σειρά */
  const push = (path) => (lane[path] = (lane[path] || Promise.resolve()).catch(() => {}).then(() => deliver(path)));
  const KEPT = 'Το ίδιο σημείο άλλαξε και από άλλη συσκευή: έμεινε η αλλαγή εκείνης.';
  /* για τον adapter. Κάθε αλλαγή φυλάγεται πρώτα στη συσκευή και φεύγει αμέσως για τη βάση. Αν η βάση απαντήσει γρήγορα, ο καλών μαθαίνει την
     απάντησή της (λάθος μόνο αν την απέρριψε)· αν αργεί (αδύναμο σήμα) ή δεν υπάρχει ίντερνετ, προχωρά: η αλλαγή στέλνεται μόνη της μόλις γίνει.
     Αιτήματα και σεμινάρια περιμένουν πάντα την απάντηση (ο server μπορεί να αρνηθεί ή να κρατήσει δήλωση άλλου) και μετά ξανάρχονται οι όψεις. */
  const remote = {
    put(path, data) {
      const v = data === undefined ? null : data, L = store(path), had = path in L, prev = OUT[path], tried = prev ? (prev.tried || []).concat(prev.sent || prev.off ? [prev.data] : []).slice(-8) : [];
      OUT[path] = { data: v, base: prev ? prev.base : had ? copy(L[path]) : null, rev: prev ? prev.rev : had ? S.at[path] : '', tried, off: !!prev && !!prev.off, n: ++puts };
      const safe = saveOut(path), n = puts; setMine(path, v); saveSoon();
      let gone = false;   // ο καλών προχώρησε χωρίς να περιμένει άλλο
      const sent = push(path).then((r) => {
        if (!r.refused && NO[path] && NO[path].n >= n) r = Object.assign(r, { refused: true, error: NO[path].error });
        if (r.kept) say(KEPT);
        if (r.refused) { const e = why(r.error); if (gone) say('Μια αλλαγή σου δεν έγινε δεκτή από τη βάση. ' + (e.message === MSG.server ? '' : e.message)); throw e; }
        if (r.later) { retry(); return safe.then((ok) => { if (offline(r.error)) offNotice(ok); }); }
        if (rpcOf(path)) viewsSoon();
        if (Object.keys(OUT).some((p) => OUT[p].off)) sync();   // υπάρχει σύνδεση: φεύγουν και όσα είχαν μείνει
      });
      if (rpcOf(path)) return sent;
      const enough = safe.then((ok) => (ok ? new Promise((res) => setTimeout(res, WAIT)) : sent)).then(() => { gone = true; });   // χωρίς φύλαξη στη συσκευή (ιδιωτική περιήγηση) περιμένει τη βάση
      sent.catch(() => {}); enough.catch(() => {});
      return Promise.race([sent, enough]);
    },
    now: eff,
    far: (c) => { if (!isFar(c + '/')) return null; if (!FARS[c]) FARS[c] = { t: 0, at: '' }; return farOf(c); },
    listen: (cb) => { listeners.add(cb); cb(early.splice(0).map((p) => [p, eff(p)])); return () => listeners.delete(cb); },
  };
  window.PL_LOCAL = { key: NS + ':' + (me ? me.id : 'none'), seed: {}, org, remote: me ? remote : null };
  const RECOVER = NS + ':recover';   // ήρθε από σύνδεσμο «Ξέχασα τον κωδικό»: πρώτα νέος κωδικός
  if (me) me.mustChange = false;

  /* Λάθος δικτύου ή στιγμιαίο πρόβλημα του server (όχι «η συνεδρία δεν ισχύει»): π.χ. το κινητό μόλις ξύπνησε και δεν έχει ακόμη ίντερνετ. */
  const netError = (e) => !!e && ((window.supabase.isAuthRetryableFetchError && window.supabase.isAuthRetryableFetchError(e)) || e.name === 'AuthRetryableFetchError' || e.status === 0 || +e.status >= 500 || +e.status === 429 || !navigator.onLine);
  const online = (ms) => new Promise((res) => { const done = () => { clearTimeout(t); removeEventListener('online', done); res(); }; const t = setTimeout(done, ms); addEventListener('online', done); });
  /* Η συνεδρία μου. Μένεις συνδεδεμένος μέχρι να πατήσεις «Έξοδος» (απόφαση Πασχάλη 15/11): χωρίς ίντερνετ ΔΕΝ σε βγάζει έξω,
     περιμένει τη σύνδεση και ξαναδοκιμάζει (wait: τι δείχνει στο μεταξύ). Έξω μόνο αν η βάση πει ότι η συνεδρία δεν ισχύει. */
  async function mySession(wait) {
    for (let i = 1; ; i++) {
      const { data, error } = await sb.auth.getSession();
      if (!(data && data.session) && !netError(error)) return null;
      if (data && data.session) {
        /* η βάση επιβεβαιώνει ότι η συνεδρία ισχύει ακόμα (π.χ. «Έξοδος από όλες τις συσκευές» από αλλού) */
        const u = await sb.auth.getUser();
        if (!u.error) return data.session;
        if (!netError(u.error)) return null;
      }
      if (wait) wait();
      await online(Math.min(15000, 2000 * i));
    }
  }
  /* η βάση είπε ότι δεν είσαι πια μέσα (συνεδρία που έληξε/σβήστηκε, ανενεργός): έξοδος */
  let leaving = false;
  const out = async () => { if (!leaving) await org.logout(); return new Promise(() => {}); };
  /* όσο δουλεύει η εφαρμογή: αν η βάση δεν δεχτεί πια τη συνεδρία (σβήστηκε από αλλού), έξοδος */
  sb.auth.onAuthStateChange((ev, s) => {
    if (ev === 'SIGNED_OUT' && me && live && !leaving) out();
    if (ev === 'PASSWORD_RECOVERY' && s && s.user) recovered(s.user);
  });

  /* ---------- Σύνδεσμος «Ξέχασα τον κωδικό» από το email ----------
     Η σελίδα ανοίγει με #…type=recovery: η βάση δίνει συνεδρία για αυτόν τον χρήστη (PASSWORD_RECOVERY). Γίνεται ο
     συνδεδεμένος της συσκευής και η εφαρμογή ξανανοίγει ζητώντας νέο κωδικό πριν από οτιδήποτε άλλο.
     Σύνδεσμος που έληξε (#error=…): μήνυμα στην οθόνη εισόδου. */
  const HASH = new URLSearchParams(location.hash.slice(1));
  const RECOVERING = HASH.get('type') === 'recovery' && !!HASH.get('access_token');
  org.busy = RECOVERING;   // η οθόνη εισόδου δεν χρειάζεται: η σελίδα ξανανοίγει με τον χρήστη του συνδέσμου
  if (HASH.get('error_code') || HASH.get('error')) { org.notice = MSG.link; history.replaceState(null, '', location.href.split('#')[0]); }
  async function recovered(u) {
    const { data: p } = await sb.from('profiles').select('*').eq('id', u.id).maybeSingle();
    if (!p || !p.active) { await sb.auth.signOut({ scope: 'local' }); org.notice = MSG.inactive; location.replace(location.href.split('#')[0]); return; }
    if (me && me.uuid !== p.id && KEY) await wipe();   // ήταν άλλος συνδεδεμένος σε αυτή τη συσκευή
    ls.set(NS + ':me', p); ls.set(RECOVER, 1);
    location.replace(location.href.split('#')[0]);   // χωρίς το κλειδί στη διεύθυνση
  }

  /* ---------- Συγχρονισμός με τη βάση ---------- */
  const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  /* Στέλνει ό,τι έχει μείνει στη συσκευή (έως 4 έγγραφα μαζί) και το λέει στον χρήστη. false = δεν έφυγαν όλα· ξαναδοκιμάζονται. */
  async function flush() {
    const paths = Object.keys(OUT); if (!paths.length) return true;
    const n = { sent: 0, joined: 0, kept: 0, refused: 0, left: 0 }, L = paths.slice(); let views = false;
    await Promise.all([0, 1, 2, 3].map(async () => {
      while (L.length) { const p = L.shift(), r = await push(p);
        if (r.refused) n.refused++; else if (r.later) n.left++; else if (r.off) { n.sent += r.sent ? 1 : 0; n.joined += r.joined ? 1 : 0; }
        n.kept += r.kept; if (r.sent && rpcOf(p)) views = true; }
    }));
    if (views) viewsSoon();
    if (!n.left) toldOff = '';
    if (n.sent) say(n.sent === 1 ? 'Στάλθηκε η αλλαγή που έκανες χωρίς ίντερνετ.' : 'Στάλθηκαν ' + n.sent + ' αλλαγές που έκανες χωρίς ίντερνετ.');
    if (n.joined) say((n.joined === 1 ? 'Μία αλλαγή σου χωρίς ίντερνετ ενώθηκε' : n.joined + ' αλλαγές σου χωρίς ίντερνετ ενώθηκαν') + ' με όσα έγραψε στο μεταξύ άλλη συσκευή (κρατήθηκαν και τα δύο).'
      + (n.kept ? ' ' + (n.kept === 1 ? 'Σε ένα σημείο' : 'Σε ' + n.kept + ' σημεία') + ' που άλλαξε και στις δύο, έμεινε η αλλαγή της άλλης συσκευής.' : ''));
    else if (n.kept) say(KEPT);
    if (n.refused) say('Η βάση δεν δέχτηκε ' + plural(n.refused, 'μία αλλαγή', 'αλλαγές') + ' που έκανες χωρίς ίντερνετ.');
    return !n.left;
  }

  /* Φέρνει από τη βάση ό,τι άλλαξε μετά το since (όλα, την πρώτη φορά) και το περνά στη μνήμη.
     Έλεγχος: αν ο αριθμός των εγγράφων δεν συμφωνεί με τη βάση (κάτι σβήστηκε εντελώς, νέος πωλητής στην ομάδα…),
     ξαναφέρνει όλα όσα αφορά. Οι αλλαγές στα δικά μου έγγραφα φτάνουν στην εφαρμογή (tell). */
  const OVERLAP = 120e3;   // ξαναρωτάμε και τα 2 τελευταία λεπτά: αλλαγή που γράφτηκε τη στιγμή του προηγούμενου ερωτήματος δεν χάνεται
  const after = (t) => (t ? new Date(Date.parse(t) - OVERLAP).toISOString() : '');
  /* τι ώρα έχει τώρα η βάση: ως εκεί έχουμε δει αλλαγές, κι ας μην άλλαξε τίποτα. Χωρίς αυτό, μετά από μια μαζική ενημέρωση ξανακατέβαιναν όλα
     σε κάθε συγχρονισμό, μέχρι την επόμενη αλλαγή (30/12/2026). */
  const clock = () => answer(sb.rpc('server_now')).then((r) => (typeof r.data === 'string' ? r.data : ''));
  const newest = (a, b) => (!a || older(a, b) ? b : a);
  const since = (q, t) => (t ? q.gt('updated_at', after(t)) : q);
  /* τι ισχύει για μένα σε όλα τα δικαιώματα (για να καταλάβουμε ότι άλλαξε ο πίνακας ρόλων για τον ρόλο μου)· '' πριν φορτωθεί */
  const mySig = () => (S.rperms && S.rperms.length ? P.ITEMS.map((x) => lv(x.k)).join('') : '');
  /* οι όψεις των κοινών για μένα (αιτήματα, σεμινάρια, …), από τη βάση */
  const myViews = async () => { const { data, error } = await sb.rpc('my_views'); if (error) throw error; return data || {}; };
  /* νέες όψεις → η μνήμη· επιστρέφει όσα έγγραφα άλλαξαν. Όσα περιμένουν να σταλούν (OUT) μένουν όπως τα έχω. */
  function setViews(v) {
    const was = S.views || {}, now = {}, ch = [];
    Object.entries(v || {}).forEach(([p, d]) => { now[p] = d; });
    Object.keys(OUT).forEach((p) => { if (rpcOf(p)) { if (OUT[p].data === null) delete now[p]; else now[p] = OUT[p].data; } });
    new Set(Object.keys(was).concat(Object.keys(now))).forEach((p) => { if (JSON.stringify(was[p]) !== JSON.stringify(now[p])) ch.push(p); });
    S.views = now; if (ch.length) bump(me.uuid);
    return ch;
  }
  /* αίτημα ή σεμινάριο άλλαξε (από εμένα ή ζωντανά από άλλον): ξαναφέρνουμε τις όψεις, μία φορά για πολλές αλλαγές μαζί */
  let viewsT = 0;
  function viewsSoon() {
    clearTimeout(viewsT);
    viewsT = setTimeout(() => { myViews().then((v) => { const ch = setViews(v); if (ch.length) { saveSoon(); tell(...ch); } }, () => {}); }, 400);
  }
  /* οι άλλοι πωλητές που βλέπω (αν δεν υπάρχουν, δεν φορτώνει τίποτα μετά) */
  const mates = () => visible().filter((x) => x.id !== me.id).map((x) => x.uuid), others = () => mates().length > 0;
  const teamHere = () => !others() || (S.team && mates().every((x) => !!S.docs[x]));
  let teamDone; const teamReady = new Promise((res) => { teamDone = res; });
  const latest = (list, t) => list.reduce((m, r) => newest(m, r.updated_at || m), t || '');
  /* withTeam: να φορτωθούν και οι πωλητές, αν δεν έχουν φορτωθεί (όχι στο πρώτο άνοιγμα, που περιμένει ο χρήστης) */
  async function pull(withTeam) {
    await kept;
    const first = !S.since && !Object.keys(docsOf(me.uuid)).length, T = S.team ? mates().filter((x) => S.docs[x]) : [];
    const mineQ = (q) => NO_FAR(q.eq('uid', me.uuid)), teamQ = (q) => NO_ITEMS(q.in('uid', T)), news = (f) => rows('docs', 'uid,path,data,updated_at', (q) => since(f(q), S.since).order('updated_at').order('uid').order('path'));
    touched = new Set(); born = 0;
    const [prof, teams, rperms, views, shared, nShared, docs, nDocs, now, docsT, nTeam, docsF] = await Promise.all([
      rows('profiles', '*', (q) => q.order('demo_id')),
      rows('teams', 'id,name', (q) => q.order('id')),
      rows('role_perms', 'role,perm,lvl', (q) => q.order('role').order('perm')),
      myViews(),
      rows('shared_docs', 'path,data,updated_at', (q) => since(q, S.sinceShared).order('path')),
      countOf('shared_docs'),
      news(mineQ),
      countOf('docs', mineQ),
      clock(),
      T.length ? news(teamQ) : [],
      T.length ? countOf('docs', teamQ) : 0,
      Object.keys(FARS).length ? news((q) => q.eq('uid', me.uuid).like('path', 'items/%/%')) : [],
    ]);
    docsF.forEach(farSoon);
    /* εγώ: ανενεργός → έξω· άλλαξε ο ρόλος ή η ομάδα μου → ξανανοίγει η εφαρμογή με τα νέα (άλλες οθόνες, άλλοι πωλητές) */
    const mine = prof.find((p) => p.id === me.uuid);
    if (!mine || !mine.active) return out();
    const was = PROFILES.find((p) => p.id === me.uuid), wasLv = mySig();
    PROFILES = prof; TEAMS = teams; S.rperms = rperms; RM = toMatrix(rperms);
    Object.assign(me, toUser(mine)); ls.set(NS + ':me', mine);
    /* άλλαξε ο ρόλος, η ομάδα ή τα δικαιώματα του ρόλου μου → ξανανοίγει η εφαρμογή με τα νέα (άλλες οθόνες, άλλοι πωλητές) */
    if ((was && ['role', 'team', 'admin'].some((k) => (was[k] || null) !== (mine[k] || null))) || (wasLv && wasLv !== mySig())) { await saveNow(); location.reload(); return new Promise(() => {}); }
    place();
    const mineChanged = new Set();
    setViews(views).forEach((p) => mineChanged.add(p));
    /* κοινά */
    const was0 = S.shared, whole = S.sinceShared && Object.keys(was0).length + shared.filter((r) => !(r.path in was0)).length !== nShared;   // κάτι σβήστηκε: ξαναέρχονται όλα
    const L0 = whole ? await rows('shared_docs', 'path,data,updated_at', (q) => q.order('path')) : shared;
    S.shared = whole ? {} : Object.assign({}, was0); L0.forEach((r) => { S.shared[r.path] = r.data; }); S.sinceShared = newest(latest(L0, S.sinceShared), now);
    L0.map((r) => r.path).concat(Object.keys(was0).filter((p) => !(p in S.shared))).forEach((p) => { if (J(was0[p]) !== J(S.shared[p])) { VER.shared++; mineChanged.add(p); } });
    /* τα δικά μου έγγραφα: όχι όσα περιμένουν να σταλούν, ούτε εκδοχή παλιότερη από αυτήν που έχω ήδη */
    const D = docsOf(me.uuid), take = (r) => {
      if (OUT[r.path] || older(r.updated_at, S.at[r.path])) return;
      const same = r.path in D && J(D[r.path]) === J(r.data);
      S.at[r.path] = r.updated_at; if (same) return;
      D[r.path] = r.data; bump(me.uuid); mineChanged.add(r.path);
    };
    docs.forEach(take); docsT.forEach((r) => { S.docs[r.uid][r.path] = r.data; bump(r.uid); });
    S.since = newest(latest(docsT, latest(docs, S.since)), now);
    /* Ο αριθμός συμφωνεί με τη βάση; (όσα δικά μου δεν έχουν σταλεί ή μπήκαν όσο ρωτούσαμε μπορεί να μην τα μέτρησε ακόμα). Αν όχι, ίσως κάποιος έγραψε
       ανάμεσα στις δύο ερωτήσεις: ξαναρωτάμε σε λίγο. Ίδια διαφορά και τη δεύτερη φορά: κάτι σβήστηκε εντελώς ή άλλαξε τι βλέπω, και ξαναέρχονται όλα. */
    const have = Object.keys(D).length, open = born + Object.keys(OUT).filter((p) => OUT[p].rev === '' && p in D).length;
    const gap = [first || (nDocs >= have - open && nDocs <= have) ? 0 : nDocs - have, nTeam - T.reduce((n, x) => n + Object.keys(S.docs[x]).length, 0)], twice = gap.map((n, i) => !!n && n === lastGap[i]);
    if (twice[0]) {
      const all = await rows('docs', 'path,data,updated_at', (q) => mineQ(q).order('path')), there = new Set(all.map((r) => r.path));
      Object.keys(D).forEach((p) => { if (!there.has(p) && !OUT[p] && !touched.has(p)) { delete D[p]; delete S.at[p]; bump(me.uuid); mineChanged.add(p); } });
      all.forEach(take);
    }
    lastGap = gap.map((n, i) => (twice[i] ? 0 : n)); if (lastGap[0] || lastGap[1]) setTimeout(sync, 3000);
    touched = null;
    if (!first) tell(...mineChanged);
    /* πωλητής που δεν βλέπω πια: φεύγει και από τη συσκευή */
    const M = new Set(mates()); Object.keys(S.docs).forEach((x) => { if (x !== me.uuid && !M.has(x)) { delete S.docs[x]; delete ITEMS[x]; bump(x); } });
    if (!others()) S.team = true; else if (withTeam) await loadMates(twice[1] || !S.team);
    await saveNow();
    if (teamHere()) teamDone();
  }
  /* Τα έγγραφα των πωλητών που βλέπω, πωλητή-πωλητή, πέντε μαζί: όσοι λείπουν (ή όλοι)· μετά έρχονται μόνο οι αλλαγές με το pull. Ο καθένας
     φυλάγεται στη συσκευή μόλις φτάσει. Το since δεν προχωρά εδώ: το επόμενο pull ζητά από την ίδια ώρα για όλους, ώστε να μη χαθεί καμία αλλαγή. */
  async function loadMates(all) {
    const L = mates().filter((x) => all || !S.docs[x]);
    await Promise.all([0, 1, 2, 3, 4].map(async () => {
      while (L.length) {
        const x = L.shift(), o = {}; (await rows('docs', 'path,data', (q) => NO_ITEMS(q.eq('uid', x)).order('path'))).forEach((r) => { o[r.path] = r.data; });
        S.docs[x] = o; bump(x); dirty.delete(x); STORE.set(KEY.mates + x, o);
      }
    }));
    S.team = true;
  }
  /* …και από τη συσκευή, έναν-έναν, μετά το άνοιγμα της εφαρμογής */
  let kept = Promise.resolve();
  async function readMates() {
    for (const x of S.team ? mates() : []) { const o = await STORE.get(KEY.mates + x); if (o) { S.docs[x] = o; VER[x] = (VER[x] || 0) + 1; } }
    if (teamHere()) teamDone();
  }

  /* ένας συγχρονισμός τη φορά· όποιος ζητηθεί στο μεταξύ γίνεται αμέσως μετά. live: μόνο αφού η βάση επιβεβαιώσει τη συνεδρία.
     Αν δεν έφυγαν όλες οι αλλαγές μου, ό,τι άλλαξε αλλού έρχεται ούτως ή άλλως, και ξαναδοκιμάζουν μόνες τους. */
  let live = false, syncing = null, again = false, lastSync = 0, retryT = 0, fails = 0, lastGap = [0, 0];   // lastGap: πόσα έγγραφα διέφεραν από τη βάση στον προηγούμενο συγχρονισμό (δικά μου, πωλητών)
  const STUCK = 'Ο server δεν απαντά κανονικά. Οι αλλαγές σου είναι φυλαγμένες στη συσκευή και στέλνονται μόνες τους μόλις γίνει.';
  function sync() {
    if (!live) return Promise.resolve();
    if (syncing) { again = true; return syncing; }
    syncing = (async () => {
      try { const all = await flush(); if (!navigator.onLine) { retry(); return; } await pull(true); lastSync = Date.now(); if (all) fails = 0; else { fails++; if (fails === 3) say(STUCK); retry(); } }
      catch (e) { touched = null; fails++; if (!netError(e) && !offline(e)) console.error(e); retry(); }
      finally { syncing = null; if (again) { again = false; sync(); } }
    })();
    return syncing;
  }
  /* ξαναδοκιμάζει μόλις έρθει σύνδεση, ή μόνο του σε 30″· αν η βάση συνεχίζει να έχει πρόβλημα, πιο αραιά (έως 5′), για να μη τη φορτώνουμε */
  function retry() { if (retryT) return; retryT = setTimeout(() => { retryT = 0; sync(); }, Math.min(300, 30 * 2 ** Math.max(0, fails - 1)) * 1000); }
  addEventListener('online', () => { clearTimeout(retryT); retryT = 0; fails = 0; sync(); });
  /* η εφαρμογή ξαναφαίνεται (π.χ. ξεκλείδωσε το κινητό): ό,τι άλλαξε στο μεταξύ, αν πέρασε μισό λεπτό */
  /* Μ5 (μπαταρία): τα ζωντανά κανάλια μένουν ανοιχτά μόνο όσο η εφαρμογή φαίνεται. Αν κρυφτεί πάνω από HIDE_MS, κλείνουν· όταν ξαναφανεί
     ανοίγουν και ό,τι άλλαξε στο μεταξύ έρχεται με έναν συγχρονισμό. */
  const HIDE_MS = 60000; let hideT = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (saveT) saveNow(); clearTimeout(hideT); hideT = setTimeout(closeChannels, HIDE_MS); return; }
    clearTimeout(hideT);
    if (live && !CH.length) { openChannels(); sync(); viewsSoon(); }
    else if (Date.now() - lastSync > 30000) sync();
  });

  /* ---------- Ζωντανά, όσο είναι ανοιχτή ---------- */
  const CH = []; let manage = false;
  function openChannels() {
    if (CH.length) return;
    /* οι δικές μου αλλαγές από άλλη συσκευή (π.χ. το τάμπλετ), αμέσως */
    CH.push(sb.channel('docs-' + me.uuid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'uid=eq.' + me.uuid }, (ev) => {
        const r = ev.eventType === 'DELETE' ? ev.old : ev.new; if (!r || !r.path || (r.uid && r.uid !== me.uuid) || OUT[r.path]) return;   // σβήσιμο γραμμής άλλου χρήστη φτάνει σε όλους· όσα περιμένουν να σταλούν τα ενώνει το deliver
        if (isFar(r.path)) { farSoon(r); return; }
        if (ev.eventType === 'DELETE') setMine(r.path, undefined, ''); else if (r.data === undefined) { sync(); return; } else if (older(r.updated_at, S.at[r.path])) return; else setMine(r.path, r.data, r.updated_at || '');   // πολύ μεγάλο έγγραφο έρχεται χωρίς περιεχόμενο
        saveSoon(); (NUMS.test(r.path) ? tellSoon : tell)(r.path);
      })
      .subscribe());
    /* αιτήματα (όσα βλέπω, με τον κανόνα της βάσης) και σεμινάρια (κάθε δήλωση αλλάζει το σεμινάριο): ξαναφέρνουμε τις όψεις */
    CH.push(sb.channel('shared-' + me.uuid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'treqs' }, viewsSoon)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seminars' }, viewsSoon)
      .subscribe());
    if (manage) CH.push(usageChannel());
  }
  function closeChannels() { CH.splice(0).forEach((c) => { try { sb.removeChannel(c); } catch (e) { /* τίποτα */ } }); }
  function startLive() {
    live = true;
    openChannels();
    if (useOk() || lv('usr') >= 1 || lv('lck') >= 1) manageData();
  }
  /* Διαχείριση: χρήση («Βλέπει χρήση»), πελάτες ανά πωλητή και κατάσταση λογαριασμών («Χρήστες», «Ξεκλειδώνει») — μετά το άνοιγμα,
     όχι πριν. Οι οθόνες τους ενημερώνονται μόλις φτάσουν (usage.onChange). */
  const changed = (x) => usageListeners.forEach((f) => { try { f(x || null); } catch (e) { console.error(e); } });
  function manageData() {
    if (lv('usr') >= 1 || useOk()) sb.rpc('client_counts').then(({ data }) => { (data || []).forEach((r) => { COUNTS[r.owner] = +r.n; }); changed(); }, () => {});
    if (org.accounts) accounts.refresh().then(() => changed(), () => {});   // χωρίς κατάσταση λογαριασμών η εφαρμογή δουλεύει κανονικά
    if (!useOk()) return;
    rows('usage', 'uid,d,data', (q) => q.order('d').order('uid')).then((L) => { USAGE = L.map(toUse); changed(); }, () => {});
    manage = true; CH.push(usageChannel());
  }
  /* ζωντανά: κάθε αλλαγή στη χρήση ενός χρήστη (κάθε λεπτό όσο έχει την εφαρμογή ανοιχτή) */
  function usageChannel() {
    return sb.channel('usage-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'usage' }, (ev) => {
        const r = ev.new; if (!r || !r.uid) return;
        const x = toUse(r), i = USAGE.findIndex((z) => z.u === x.u && z.d === x.d);
        if (i >= 0) USAGE[i] = x; else USAGE.push(x);
        changed(x);
      })
      .subscribe();
  }

  /* ---------- Σφάλματα (απόφαση 18/11, Β11) ----------
     Ό,τι «σκάσει» στη συσκευή γράφεται στη βάση (πίνακας app_errors), για να το δει ο διαχειριστής χωρίς να περιμένει να του
     το πει ο πωλητής. Μόνο τι και πού: μήνυμα, αρχείο/γραμμή, σελίδα, έκδοση, συσκευή — όχι στοιχεία πελατών. Έως 10 ανά
     άνοιγμα, το ίδιο μία φορά· τα λάθη δικτύου (χωρίς ίντερνετ) δεν μετράνε. Η βάση δέχεται έως 30 την ώρα ανά χρήστη. */
  const ERR = { seen: new Set(), max: 10, ver: '' };
  const NET = /Failed to fetch|NetworkError|Load failed|network connection/i;
  if (window.caches) caches.keys().then((k) => { const v = k.find((x) => x.startsWith('sales2-app-')); ERR.ver = v ? v.slice(11) : ''; }, () => {});
  function report(msg, src, line) {
    const m = String(msg || '').trim().replace(/^Uncaught (\w*Error: )?/, '').slice(0, 300);   // ίδιο κείμενο από όποιον browser
    if (!me || !m || NET.test(m) || !navigator.onLine || ERR.seen.size >= ERR.max) return;
    const where = String(src || '').replace(location.origin, '').split('?')[0].slice(0, 200), key = m + '|' + where + '|' + (line || '');
    if (ERR.seen.has(key)) return; ERR.seen.add(key);
    const cur = PL.nav && PL.nav.current ? PL.nav.current() : null;
    sb.from('app_errors').insert({ page: String((cur && cur.id) || '').slice(0, 60), msg: m, src: where, line: +line || null, ver: ERR.ver, ua: navigator.userAgent.slice(0, 160) }).then(() => {}, () => {});
  }
  addEventListener('error', (e) => { if (e.message) report(e.message, e.filename, e.lineno); });
  addEventListener('unhandledrejection', (e) => { const r = e.reason;
    const at = r && r.stack ? (String(r.stack).split('\n').find((l) => /https?:\/\//.test(l)) || '') : '', m = at.match(/(https?:\/\/[^\s)]+?):(\d+):\d+/);
    report(r && (r.message || String(r)), m ? m[1] : '', m ? m[2] : null); });
  /* «Ιστορικό αλλαγών»: τα πιο πρόσφατα (έως 500), με το όνομα του χρήστη */
  org.errors = {
    async list() {
      if (!me || lv('his') < 1) return [];
      const { data, error } = await sb.from('app_errors').select('id,at,uid,page,msg,src,line,ver,ua').order('at', { ascending: false }).limit(500);
      if (error) throw new Error(netError(error) ? MSG.net : MSG.server);
      return (data || []).map((r) => { const p = PROFILES.find((z) => z.id === r.uid); return Object.assign({}, r, { who: p ? p.name : '—', user: p ? p.demo_id : '' }); });
    },
  };

  /* Ειδοποιήσεις με κλειστή εφαρμογή (απόφαση 19/11, Β5). Η συσκευή γράφεται στο push_subs· η εφαρμογή στέλνει στη βάση τις
     επόμενες υπενθυμίσεις του χρήστη (set_reminders) και τις στέλνει η ίδια η βάση την ώρα τους (εργασία push-send, κάθε λεπτό).
     Η οθόνη και ο συγχρονισμός είναι στο lab/push/push.js· εδώ μόνο η μεταφορά. */
  const fail = (error) => new Error(netError(error) ? MSG.net : MSG.server);
  org.push = {
    /* το δημόσιο κλειδί του server (null αν δεν έχει φτιαχτεί ακόμη: φτιάχνεται μόνο του μέσα σε ένα λεπτό) */
    async publicKey() { const { data, error } = await sb.rpc('push_public_key'); if (error) throw fail(error); return data || null; },
    /* η συσκευή (PushSubscription) στον χρήστη μου· false αν ανήκει ήδη σε άλλον χρήστη (τότε η σελίδα φτιάχνει νέα) */
    async save(sub) {
      const j = sub.toJSON(), row = { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent.slice(0, 160) };
      const { error } = await sb.from('push_subs').upsert(row, { onConflict: 'endpoint' });
      if (!error) return true;
      if (netError(error)) throw fail(error);
      return false;
    },
    async remove(endpoint) { const { error } = await sb.from('push_subs').delete().eq('endpoint', endpoint); if (error) throw fail(error); },
    /* όλες οι επόμενες υπενθυμίσεις μου [{key, at (ISO), title, body, url}]· όσες λείπουν σβήνονται */
    async setReminders(items) { const { error } = await sb.rpc('set_reminders', { items }); if (error) throw fail(error); },
    /* δοκιμαστική ειδοποίηση τώρα· { sent } ή { error: μήνυμα } */
    async test() {
      let r; try { r = await api.pushTest(); } catch (e) { return { error: MSG.net }; }
      if (r.error === 'nosub') return { error: 'Αυτή η συσκευή δεν έχει γραφτεί ακόμη για ειδοποιήσεις.' };
      if (r.error) return { error: msg(r.error) };
      return { sent: r.sent, failed: r.failed };
    },
    /* στην «Έξοδο»: η συσκευή παύει να δέχεται τις ειδοποιήσεις αυτού του χρήστη (ακόμη και χωρίς ίντερνετ: η διεύθυνσή της
       καταργείται και η βάση τη σβήνει μόνη της στην επόμενη αποστολή) */
    async forget() {
      const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration().catch(() => null) : null;
      const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
      if (!sub) return;
      await sb.from('push_subs').delete().eq('endpoint', sub.endpoint).then(() => {}, () => {});
      await sub.unsubscribe().catch(() => {});
    },
  };

  /* ---------- Άνοιγμα ---------- */
  /* Με μνήμη στη συσκευή: η εφαρμογή ανοίγει αμέσως από αυτήν (και χωρίς ίντερνετ)· μετά, στο παρασκήνιο, ελέγχει τη συνεδρία,
     στέλνει ό,τι έμεινε και φέρνει μόνο τις αλλαγές. Πρώτη φορά σε αυτή τη συσκευή: φέρνει όλα όσα αφορούν τον χρήστη από τη βάση.
     Η εφαρμογή ξεκινά όταν τελειώσει το PL_BOOT (db.html)· το org.ready όταν η βάση επιβεβαιώσει τη συνεδρία (π.χ. me.mustChange). */
  let confirmed; const ready = new Promise((res) => { confirmed = res; });
  async function check(wait) {
    const session = await mySession(wait);
    if (!session || session.user.id !== me.uuid) return out();
    me.mustReason = ls.get(RECOVER) ? 'reset' : session.user.app_metadata && session.user.app_metadata.must_change ? 'temp' : '';
    me.mustChange = !!me.mustReason;
    return session;
  }
  function use(st) {
    S = st; PROFILES = S.profiles; TEAMS = S.teams; RM = toMatrix(S.rperms); S.views = S.views || {}; S.at = S.at || {};   // at: από 30/12/2026
    if (Object.keys(S.docs).length > 1) { S.docs = { [me.uuid]: docsOf(me.uuid) }; S.team = false; }   // πριν τις 30/12/2026 οι πωλητές ήταν στο ίδιο κλειδί: ξαναφορτώνουν, ο καθένας στο δικό του
    Object.entries(OUT).forEach(([p, j]) => { j.off = true; setMine(p, j.data); });   // όσα δεν είχαν σταλεί
    const mine = PROFILES.find((p) => p.id === me.uuid); if (mine) Object.assign(me, toUser(mine));
    place();
    window.PL_LOCAL.seed = merged(me.uuid);
  }
  window.PL_BOOT = (async () => {
    if (RECOVERING) { const app = document.getElementById('app'); if (app) app.textContent = 'Ανοίγω τον σύνδεσμο…'; return new Promise(() => {}); }   // ξανανοίγει μόνη της (recovered)
    if (!me) return;
    const [st, old, wait] = await Promise.all([STORE.get(KEY.state), STORE.get(KEY.old), STORE.all(KEY.out)]);
    OUT = Object.assign({}, old || {}, wait); if (old) STORE.write([[KEY.old, undefined]].concat(Object.keys(OUT).map((p) => [KEY.out + p, OUT[p]])));
    if (st && st.v === V && st.profiles && st.profiles.some((p) => p.id === me.uuid)) {
      use(st); kept = readMates();
      check().then(() => { confirmed(); startLive(); sync(); });
      return;
    }
    await check(() => { const app = document.getElementById('app'); if (app) app.textContent = 'Δεν υπάρχει ίντερνετ. Μόλις έρθει σύνδεση, η εφαρμογή ανοίγει μόνη της…'; });
    for (let i = 1; ; i++) {   // πρώτη φορά: χωρίς τα δεδομένα δεν ανοίγει, οπότε περιμένει το ίντερνετ
      try { S = blank(); await pull(); break; } catch (e) { if (!offline(e)) throw e; await online(Math.min(15000, 2000 * i)); }
    }
    use(S); confirmed(); startLive();
    if (Object.keys(OUT).length || !S.team) sync();   // οι πωλητές (αν βλέπω) έρχονται τώρα, με την εφαρμογή ανοιχτή
  })();
  org.ready = ready;
  /* τα δεδομένα των πωλητών (οθόνες ομάδας, Διαχείριση): teamLoaded() τώρα, teamReady όταν φτάσουν */
  org.teamLoaded = () => !me || teamHere();
  org.teamReady = teamReady;   // για όσα θέλουν τα στοιχεία από τη βάση (π.χ. me.mustChange)
})();
