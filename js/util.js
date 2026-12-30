/* Μικρά κοινά εργαλεία: κείμενο, χρήματα, ημερομηνίες, πλήθη. Το ΕΝΑ σημείο: οι σελίδες δεν ξαναγράφουν δικά τους. */
(function () {
  const PL = (window.PL = window.PL || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const money = (n) => (n == null ? '' : Number(n).toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
  const eur = (n) => Math.round(+n || 0).toLocaleString('el-GR') + ' €';
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return iso(x); };   // 'ΕΕΕΕ-ΜΜ-ΗΗ' + n μέρες
  const fd = (d) => (d ? String(d).split('-').reverse().join('/') : '');
  const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
  const MONTHS_OF = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];   // «ο στόχος Δεκεμβρίου»
  /* πλήθος με το σωστό όνομα: «1 πελάτης», «3 πελάτες» */
  const many = (n, one, more) => n + ' ' + (+n === 1 ? one : more);
  const custs = (n) => many(n, 'πελάτης', 'πελάτες');
  /* Αναζήτηση: χωρίς τόνους, πεζά, ς=σ. */
  const nn = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ς/g, 'σ').trim();
  /* Έγγραφο ως κείμενο με τα πεδία σε σταθερή σειρά (η βάση τα γυρνά σε άλλη σειρά από εκείνη που γράφτηκαν)· ίσα = ίδιο περιεχόμενο. */
  const canon = (x) => JSON.stringify(x === undefined ? null : x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, z) => { o[z] = v[z]; return o; }, {}) : v));
  /* Λέξη που δεν χωράει στο κουμπί της: μικραίνει ως το 75%· αν ούτε έτσι χωρέσει, την κόβει το css με «…». */
  const fit = (el) => { const st = el.style; st.cssText = 'width:max-content;max-width:none'; const t = el.getBoundingClientRect().width; st.cssText = ''; const w = el.getBoundingClientRect().width; if (w && t > w) st.fontSize = Math.max(75, Math.floor(100 * w / t)) + '%'; };
  /* βαριά αναζήτηση όσο γράφεις: τρέχει μία φορά, μόλις σταματήσεις για λίγο (ms) */
  const calm = (f, ms) => { let t = 0; return () => { clearTimeout(t); t = setTimeout(f, ms || 160); }; };
  PL.u = { esc, money, eur, iso, today, addDays, fd, MONTHS, MONTHS_OF, many, custs, canon, nn, pad, fit, calm };
})();
