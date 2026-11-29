/* Κοινά παράθυρα, ίδια με της παλιάς σελίδας: επιβεβαίωση (#cfm), επιλογή (#chm), κλήση (#callm), μήνυμα (#ntoast)
   και «Σχόλια» (#txm: αναδυόμενο με πεδίο κειμένου που ανοίγει αμέσως το πληκτρολόγιο, 29/11).
   Το HTML τους μπαίνει μία φορά στη σελίδα. */
(function () {
  const PL = window.PL, esc = PL.u.esc;
  const WRAP = 'display:none;position:fixed;inset:0;z-index:%Z;background:rgba(0,0,0,.45);align-items:center;justify-content:center;padding:20px';
  const BOX = 'background:var(--card);color:var(--tx);border-radius:14px;padding:16px;max-width:%Wpx;width:100%';
  const wrap = (id, z, w, inner) => `<div id="${id}" style="${WRAP.replace('%Z', z)}"><div style="${BOX.replace('%W', w)}">${inner}</div></div>`;
  const html =
    wrap('cfm', 50, 360, '<div id="cfmt" style="margin-bottom:14px;white-space:pre-line"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="cfmn">Άκυρο</button><button class="pri" id="cfmy" style="background:#d9382f;border-color:#d9382f">Ναι, διαγραφή</button></div>') +
    wrap('chm', 55, 380, '<div id="chmt" style="margin-bottom:14px;line-height:1.4"></div><div id="chmb" style="display:flex;flex-direction:column;gap:8px"></div>') +
    wrap('callm', 50, 360, '<div id="callt" style="margin-bottom:14px"></div><div id="calll"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button id="calln">Άκυρο</button><a class="btn" id="cally" href="#" target="_blank" rel="noopener" style="background:var(--ac);color:#fff;margin:0">📞 Κλήση</a></div>') +
    '<div id="txm" class="txm" role="dialog" aria-modal="true" aria-labelledby="txmt"><div class="txmb">' +
      '<div class="txmh"><div class="txmi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg></div>' +
      '<div class="txmw"><div id="txmt" class="txmt"></div><div id="txms" class="txms"></div></div>' +
      '<button id="txmx" class="txmx" type="button" aria-label="Κλείσιμο"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<textarea id="txma" class="txma" rows="5"></textarea><div id="txme" class="txme" aria-live="polite"></div>' +
      '<div class="txmf"><button id="txmn" type="button">Άκυρο</button><button class="pri" id="txmy" type="button">Αποθήκευση</button></div></div></div>' +
    '<div id="ntoast"></div>';
  const $ = (id) => document.getElementById(id);

  function mount() {
    const d = document.createElement('div'); d.innerHTML = html; while (d.firstChild) document.body.appendChild(d.firstChild);
    document.addEventListener('click', (ev) => {
      /* το άνοιγμα του #callm το κάνει το call.js (PL.call.open) */
      if (ev.target.id === 'calln' || ev.target.id === 'callm' || ev.target.id === 'cally' || ev.target.closest('.callo')) $('callm').style.display = 'none';
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  let tT = null;
  PL.dlg = {
    /* Ναι/Όχι. Επιστρέφει υπόσχεση true/false. */
    confirm(txt, yes, no) {
      return new Promise((res) => {
        const m = $('cfm'); $('cfmt').textContent = txt; $('cfmy').textContent = yes || 'Ναι, διαγραφή'; $('cfmn').textContent = no || 'Άκυρο'; m.style.display = 'flex';
        const done = (v) => { m.style.display = 'none'; $('cfmy').onclick = null; $('cfmn').onclick = null; res(v); };
        $('cfmy').onclick = () => done(true); $('cfmn').onclick = () => done(false);
      });
    },
    /* Σχόλια σε αναδυόμενο: { title, sub, ph, ok, skip, need }. Ανοίγει με το πληκτρολόγιο (καλείται μέσα στο πάτημα).
       Επιστρέφει το κείμενο, '' αν πάτησε skip (π.χ. «Χωρίς σχόλια»), ή null με Άκυρο / ✕ (πατήθηκε κατά λάθος). need = υποχρεωτικό. */
    text(o) {
      return new Promise((res) => {
        const m = $('txm'), a = $('txma'), e = $('txme');
        $('txmt').textContent = o.title || 'Σχόλια'; $('txms').textContent = o.sub || ''; $('txms').hidden = !o.sub;
        a.value = o.value || ''; a.placeholder = o.ph || ''; e.textContent = ''; $('txmy').textContent = o.ok || 'Αποθήκευση'; $('txmn').textContent = o.skip || 'Άκυρο';
        m.classList.remove('out'); m.style.display = 'flex'; a.focus(); requestAnimationFrame(() => m.classList.add('on'));
        const done = (v) => { m.classList.remove('on'); m.classList.add('out'); setTimeout(() => { if (!m.classList.contains('on')) m.style.display = 'none'; }, 180); a.blur(); $('txmy').onclick = null; $('txmn').onclick = null; $('txmx').onclick = null; a.oninput = null; res(v); };
        $('txmx').onclick = () => done(null);
        a.oninput = () => { e.textContent = ''; };
        $('txmy').onclick = () => { const v = a.value.trim(); if (o.need && !v) { e.textContent = o.need; a.focus(); return; } done(v); };
        $('txmn').onclick = () => done(o.skip ? '' : null);
      });
    },
    /* Επιλογή ανάμεσα σε κουμπιά. Επιστρέφει τον αριθμό της επιλογής. */
    choice(txt, opts) {
      return new Promise((res) => {
        const m = $('chm'); $('chmt').textContent = txt;
        $('chmb').innerHTML = opts.map((o, k) => `<button data-ch="${k}" class="${k === 0 ? 'pri' : ''}" style="padding:12px;text-align:left">${esc(o)}</button>`).join('');
        m.style.display = 'flex';
        $('chmb').onclick = (ev) => { const b = ev.target.closest('[data-ch]'); if (!b) return; m.style.display = 'none'; $('chmb').onclick = null; res(+b.dataset.ch); };
      });
    },
    /* act = { label, fn }: κουμπί μέσα στο μήνυμα (π.χ. «Αναίρεση» μετά από διαγραφή, js/trash.js)· τότε μένει 6″ αντί για 3,2″ */
    toast(msg, act) {
      const t = $('ntoast'); t.textContent = msg;
      if (act) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tact'; b.textContent = act.label;
        b.onclick = () => { clearTimeout(tT); t.style.display = 'none'; act.fn(); };
        t.append(' ', b);
      }
      t.style.display = 'block'; clearTimeout(tT); tT = setTimeout(() => { t.style.display = 'none'; }, act ? 6000 : 3200);
    },
    /* Εφέ «Ολοκληρώθηκε» (πράσινο τικ, 3″) όταν τελειώνει ένα πρόγραμμα. */
    celebrate(p, onClose) {
      PL.dlg.celebrated.add(p && p.id);
      const old = $('cel'); if (old) old.remove();
      const where = p && p.cities && p.cities.length ? PL.plans.planName(p) : '';
      const o = document.createElement('div'); o.id = 'cel'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Το πρόγραμμα ολοκληρώθηκε');
      o.innerHTML = '<div class="cb"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="cc" cx="50" cy="50" r="46"/><path class="ck" d="M29 51 L44 65 L72 36"/></svg><h3>Ολοκληρώθηκε</h3><p>το πρόγραμμα' + (where ? ' <b>' + esc(where) + '</b>' : '') + '</p></div>';
      let T = 0;
      const close = () => { clearTimeout(T); o.classList.remove('on'); setTimeout(() => { o.remove(); if (onClose) try { onClose(); } catch (e) { /* τίποτα */ } }, 260); };
      o.addEventListener('click', close); document.body.appendChild(o);
      requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('on'))); T = setTimeout(close, 3200);
    },
    celebrated: new Set(),
    open: () => ['cfm', 'chm', 'callm'].some((id) => { const m = $(id); return m && m.style.display === 'flex'; }),
  };
})();
