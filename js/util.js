/* Μικρά κοινά εργαλεία: κείμενο, χρήματα, ημερομηνίες. */
(function () {
  const PL = (window.PL = window.PL || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const money = (n) => (n == null ? '' : Number(n).toLocaleString('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
  const eur = (n) => Math.round(n).toLocaleString('el-GR') + ' €';
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return iso(x); };   // 'ΕΕΕΕ-ΜΜ-ΗΗ' + n μέρες
  const fd = (d) => (d ? String(d).split('-').reverse().join('/') : '');
  /* Αναζήτηση: χωρίς τόνους, πεζά, ς=σ. */
  const nn = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ς/g, 'σ').trim();
  /* Λέξη που δεν χωράει στο κουμπί της: μικραίνει ως το 75%· αν ούτε έτσι χωρέσει, την κόβει το css με «…». */
  const fit = (el) => { const st = el.style; st.cssText = 'width:max-content;max-width:none'; const t = el.getBoundingClientRect().width; st.cssText = ''; const w = el.getBoundingClientRect().width; if (w && t > w) st.fontSize = Math.max(75, Math.floor(100 * w / t)) + '%'; };
  PL.u = { esc, money, eur, today, addDays, fd, nn, pad, fit };
})();
