/* «Στοιχεία περιοχής» ενός προγράμματος: τζίρος, Goldwell φέτος/πέρσι, κατηγορίες, πελάτες που ανεβαίνουν/πέφτουν, χρέη.
   E.area.stats(επιλογή) → αριθμοί (και για το Excel) · E.area.sum(επιλογή, κλειδί προγράμματος) → το κουτί της οθόνης.
   Επιλογή = πόλεις ή 'ΠΟΛΗ|ΠΕΡΙΟΧΗ' (E.selOf(πρόγραμμα)): μετράει μόνο τις περιοχές που διάλεξες.
   Στην αρχή της χρονιάς δείχνει την περσινή ολόκληρη, με το όνομά της (M.ref): «Στοιχεία περιοχής 2026».
   Θυμάται ποια κουτιά είναι ανοιχτά (localStorage, μόνο για ευκολία) και ποια πόλη διάλεξες σε πρόγραμμα με πολλές. */
(function () {
  const PL = window.PL, M = PL.model, S = PL.store, E = PL.plans, esc = PL.u.esc, money = PL.u.money;
  let open = new Set(); try { open = new Set(JSON.parse(localStorage.getItem('aopen') || '[]')); } catch (e) { /* τίποτα */ }
  const pick = {};
  const pctOf = (ly, ty) => (ly > 0 ? (ty - ly) / ly * 100 : null);
  const pctTxt = (x) => (x == null ? '' : `<span class="${x >= 0 ? 'up' : 'dn'}">${x >= 0 ? '▲ +' : '▼ −'}${Math.abs(x).toFixed(0)}%</span>`);

  function stats(cities) {
    const R = M.ref(), L = M.clients().filter((c) => E.inSel(new Set(cities), c) && !c.prospect); let tz = 0, ty = 0, ly = 0, lf = 0, nT = 0, nL = 0, up = 0, dn = 0, lost = 0, debt = 0, over = 0;
    L.forEach((c) => {
      const t = R.tz(c); tz += t; if (t > 0) nT++;
      const g = R.gold(c); if (g) { ly += g[0] || 0; ty += g[1] || 0; lf += g[2] || 0; if ((g[0] || 0) > 0) nL++; if ((g[0] || 0) > 0 && (g[1] || 0) <= 0) lost++; else if ((g[1] || 0) > (g[0] || 0)) up++; else if ((g[1] || 0) < (g[0] || 0)) dn++; }
      const b = S.get('balances', c.i); if (b) { debt += +b.amount || 0; over += +b.over || 0; }
    });
    return { w: R.w(), old: R !== M, n: L.length, tz, ty, ly, lf, nT, nL, up, dn, lost, debt, over, pct: pctOf(ly, ty) };
  }
  function cats(cities) {
    const R = M.ref(), w = R.w(), CAT = R.catAll(), T = {};
    M.clients().forEach((c) => {
      if (!E.inSel(new Set(cities), c)) return; const d = CAT[c.i]; if (!d) return;
      M.CATN.forEach((k) => { if (!Array.isArray(d[k])) return; const o = T[k] || (T[k] = [0, 0, 0, 0, 0]); o[0] += +d[k][0] || 0; o[1] += +d[k][1] || 0; o[2] += +d[k][2] || 0; if ((+d[k][0] || 0) > 0 && (+d[k][1] || 0) <= 0) o[3]++; if ((+d[k][1] || 0) > 0) o[4]++; });
    });
    const r = M.CATN.filter((k) => T[k] && (T[k][0] || T[k][1] || T[k][2])); if (!r.length) return '';
    return `<div style="margin-top:8px;font-weight:600">Ανά κατηγορία</div><div style="overflow-x:auto"><table class="ctab"><tr><th></th><th>${w.Was}${R === M ? ' ίδια περ.' : ''}</th><th>${w.Now}</th><th>%</th><th>Πελάτες</th></tr>${r.map((k) => { const [a, b, , l, n] = T[k]; return `<tr><td>${esc(M.CATL[k] || k)}</td><td>${money(a)}</td><td>${money(b)}</td><td>${pctTxt(pctOf(a, b))}</td><td>${n}${l ? ` <span class="dn">−${l}</span>` : ''}</td></tr>`; }).join('')}</table></div>`;
  }
  function body(cities) {
    const a = stats(cities), w = a.w;
    return `<div class="row"><span>Τζίρος περιοχής ${w.now}</span><b>${money(a.tz)}</b></div>
 <div class="row"><span>Goldwell ${w.now} / ${w.was}${a.old ? '' : ' ίδια περίοδο'}</span><b>${money(a.ty)} / ${money(a.ly)}</b></div>
 <div class="row"><span>Διαφορά</span><b>${pctTxt(a.pct)} <span class="${a.ty >= a.ly ? 'up' : 'dn'}">(${a.ty >= a.ly ? '+' : '−'}${money(Math.abs(a.ty - a.ly))})</span></b></div>
 ${a.old ? '' : `<div class="row"><span>Goldwell όλο το περσινό έτος</span><b>${money(a.lf)}</b>${a.lf > 0 ? ` <span class="mu">· έχεις πιάσει ${Math.round(a.ty / a.lf * 100)}%</span>` : ''}</div>`}
 <div class="row"><span>Πελάτες που αγόρασαν</span><b>${a.nT} ${w.now} · ${a.nL} ${w.was}</b></div>
 <div class="mu" style="margin-top:4px"><span class="up">▲ ${a.up} ${a.old ? 'ανέβηκαν' : 'ανεβαίνουν'}</span> · <span class="dn">▼ ${a.dn} ${a.old ? 'έπεσαν' : 'πέφτουν'}</span>${a.lost ? ` · <span class="dn">${a.lost} δεν αγόρασαν ${w.now}</span>` : ''}</div>
 ${cats(cities)}${a.debt >= 1 || a.over > 0 ? `<div class="row" style="margin-top:4px"><span>💶 Χρέη περιοχής</span><b>${money(a.debt)}${a.over > 0 ? ` · <span class="dn">υπέρβαση ${money(a.over)}</span>` : ''}</b></div>` : ''}`;
  }
  function box(cities, k, label) {
    const a = stats(cities), op = open.has(k);
    /* εμφάνιση 28/11/2026: πράσινο κουτί με εικονίδιο · ετικέτα | τζίρος · %· πάτημα → ανοίγει τα στοιχεία */
    return `<div class="arbx${op ? ' op' : ''}"><div class="arh" data-atog="${esc(k)}" role="button" aria-expanded="${op}"><span class="ari"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="13" width="4.5" height="8" rx="1.2"/><rect x="9.75" y="8" width="4.5" height="13" rx="1.2"/><rect x="16.5" y="3" width="4.5" height="18" rx="1.2"/></svg></span><span class="arl">${label}${a.old ? ' ' + a.w.Now : ''}</span><span class="ard"></span><b>${money(a.tz)}</b>${pctTxt(a.pct)}</div>${op ? `<div class="arb">${body(cities)}</div>` : ''}</div>`;
  }

  E.area = {
    stats,
    /* pk: κλειδί του προγράμματος (για την επιλεγμένη πόλη) */
    sum(keys, pk) {
      /* επιλογή = πόλεις ή 'ΠΟΛΗ|ΠΕΡΙΟΧΗ'· κουμπάκια μόνο όταν το πρόγραμμα έχει 2+ πόλεις (ένα ανά πόλη, με τις περιοχές της) */
      const key = keys.slice().sort().join('|'), cs = [...new Set(keys.map((k) => k.split('|')[0]))], of = (cy) => keys.filter((k) => k.split('|')[0] === cy);
      if (cs.length < 2) return box(keys, 'all:' + key, 'Στοιχεία περιοχής');
      const sel = pick[pk] && cs.includes(pick[pk]) ? pick[pk] : '';
      const chips = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0">${['', ...cs].map((c) => `<button class="chip${c === sel ? ' on' : ''}" data-apick="${esc(c)}" style="padding:6px 12px;border-radius:99px">${c ? esc(c) : 'Όλες οι περιοχές'}</button>`).join('')}</div>`;
      return chips + (sel ? box(of(sel), 'city:' + sel, 'Στοιχεία ' + esc(sel)) : box(keys, 'all:' + key, 'Στοιχεία όλων των περιοχών'));
    },
    /* πάτημα στο κουτί (data-atog) ή σε πόλη (data-apick) */
    toggle(k) { open.has(k) ? open.delete(k) : open.add(k); try { localStorage.setItem('aopen', JSON.stringify([...open])); } catch (e) { /* τίποτα */ } },
    pick(pk, city) { pick[pk] = city; },
  };
})();
