/* ΕΝΩΣΗ ΔΥΟ ΕΚΔΟΧΩΝ ΕΝΟΣ ΕΓΓΡΑΦΟΥ (Σ1, έλεγχος 04/12/2026· λίστες 30/12/2026). Καθαρές συναρτήσεις, χωρίς βάση και οθόνη.
   merge3(base, mine, there, c): base = όπως ήταν στη βάση όταν το άλλαξα, mine = η δική μου εκδοχή, there = όπως είναι τώρα στη βάση
   (το άλλαξε στο μεταξύ άλλη συσκευή). Κρατά τις αλλαγές ΚΑΙ των δύο:
   - πεδίο που άλλαξε μόνο ο ένας → η αλλαγή του· αντικείμενα → πεδίο προς πεδίο·
   - λίστες: ό,τι έσβησε, άλλαξε ή πρόσθεσε ο καθένας, στη θέση του. Στοιχεία με δικό τους κλειδί (στάσεις προγράμματος: id, είδη
     παραγγελίας: c) ταιριάζουν με αυτό· καταγραφές με τη μέρα και το κείμενό τους, τα υπόλοιπα με το περιεχόμενό τους. Τίποτα δεν διπλασιάζεται·
   - το ίδιο πεδίο και στους δύο, ή σβήσιμο από τον ένα και αλλαγή από τον άλλο → μένει της άλλης συσκευής (ήδη στη βάση, την έχουν δει
     όλοι), εκτός αν εκείνη το έσβησε και εγώ το άλλαξα (τότε μένει το δικό μου: τίποτα δεν χάνεται). c.kept = πόσες φορές έμεινε της άλλης.
   Ίσα = ίδιο περιεχόμενο, σε όποια σειρά κι αν είναι τα πεδία (PL.u.canon): η βάση τα γυρνά σε δική της σειρά. */
window.PL_MERGE = (function () {
  const J = window.PL.u.canon;
  const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const KEYS = ['id', 'c'];
  /* το κλειδί των στοιχείων, αν όλα έχουν το ίδιο πεδίο και είναι μοναδικό σε κάθε λίστα */
  const keyOf = (lists) => KEYS.find((k) => lists.every((L) => L.every((x) => plain(x) && x[k]) && new Set(L.map((x) => x[k])).size === L.length));

  function merge3(base, mine, there, c) {
    const b = J(base), m = J(mine), t = J(there);
    if (m === b || m === t) return there;
    if (t === b) return mine;
    if (Array.isArray(mine) && Array.isArray(there)) {
      const L = Array.isArray(base) ? base : [], k = keyOf([L, mine, there]);
      return k ? keyed(k, L, mine, there, c) : plainList(L, mine, there, c);
    }
    if (plain(mine) && plain(there)) {
      const o = plain(base) ? base : {}, out = {};
      new Set(Object.keys(there).concat(Object.keys(mine))).forEach((k) => { const v = merge3(o[k], mine[k], there[k], c); if (v !== undefined) out[k] = v; });
      return out;
    }
    if (there === null || there === undefined) return mine;   // η άλλη συσκευή το έσβησε, εγώ το άλλαξα: δεν χάνεται η δική μου αλλαγή
    c.kept++; return there;
  }

  /* λίστα με κλειδί: κάθε στοιχείο χωριστά. Σειρά: του άλλου, εκτός αν τη σειρά την άλλαξα μόνο εγώ. */
  function keyed(k, base, mine, there, c) {
    const map = (L) => new Map(L.map((x) => [x[k], x])), B = map(base), M = map(mine), T = map(there);
    const common = (L) => L.map((x) => x[k]).filter((i) => B.has(i) && M.has(i) && T.has(i)).join('|');
    const moved = common(mine) !== common(base) && common(there) === common(base), first = moved ? mine : there, other = moved ? there : mine;
    const order = first.map((x) => x[k]);
    /* όσα έχει μόνο η άλλη πλευρά μπαίνουν μετά από τον προηγούμενό τους εκεί */
    other.forEach((x, i) => { if (order.includes(x[k])) return; let at = -1; for (let j = i - 1; j >= 0 && at < 0; j--) at = order.indexOf(other[j][k]); order.splice(at + 1, 0, x[k]); });
    const out = [];
    order.forEach((i) => {
      const b = B.get(i), m = M.get(i), t = T.get(i);
      if (m && t) out.push(merge3(b, m, t, c));
      else if (!b) out.push(m || t);                          // νέο, από τον έναν
      else if (J(m || t) !== J(b)) { out.push(m || t); if (t) c.kept++; }   // ο ένας το έσβησε, ο άλλος το άλλαξε: μένει
    });
    return out;
  }

  /* λίστα χωρίς κλειδί: τι έγινε σε κάθε παλιό στοιχείο (μένει, άλλαξε, σβήστηκε) και τι μπήκε πριν από αυτό */
  function plainList(base, mine, there, c) {
    const M = steps(base, mine), T = steps(base, there), out = [];
    /* κανένα στοιχείο περισσότερες φορές απ' όσες το είχε ο ένας από τους δύο (π.χ. η σημείωσή μου είχε φτάσει ήδη)· ημερομηνίες, κατηγορίες: μία φορά */
    const count = (L) => { const n = new Map(); L.forEach((x) => { const s = J(x); n.set(s, (n.get(s) || 0) + 1); }); return n; }, nm = count(mine), nt = count(there), used = new Map();
    const put = (x) => { const s = J(x), n = used.get(s) || 0; if (n >= (plain(x) ? Math.max(nm.get(s) || 0, nt.get(s) || 0) : 0) && n) return; used.set(s, n + 1); out.push(x); };
    for (let i = 0; i <= base.length; i++) {
      /* καινούργια και από τους δύο: πρώτα τα δικά μου· το ίδιο ακριβώς και από τους δύο μπαίνει μία φορά, και τα γύρω του με τη σειρά τους */
      const mi = M.ins[i], w = steps(mi, T.ins[i], true);
      const same = w.now.some((x) => x !== undefined);
      mi.forEach((x, z) => { if (same) w.ins[z].forEach(put); put(x); });
      (same ? w.ins[mi.length] : T.ins[i]).forEach(put);
      if (i === base.length) break;
      const m = M.now[i], t = T.now[i];   // undefined = σβήστηκε
      if (m === undefined && t === undefined) continue;
      if (m === undefined) { if (J(t) !== J(base[i])) { put(t); c.kept++; } }
      else if (t === undefined) { if (J(m) !== J(base[i])) put(m); }
      else put(merge3(base[i], m, t, c));
    }
    return out;
  }
  /* από τη λίστα base στη λίστα L: now[i] = πώς είναι τώρα το στοιχείο i, ins[i] = όσα μπήκαν πριν από αυτό (ins[n] = στο τέλος).
     exact: μόνο ίδια στοιχεία, χωρίς «άλλαξε» */
  function steps(base, L, exact) {
    const n = base.length, m = L.length, A = base.map(J), B = L.map(J), now = new Array(n), ins = Array.from({ length: n + 1 }, () => []);
    /* όσα έμειναν ίδια, στη σειρά (η μακρύτερη κοινή υπακολουθία) */
    const W = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) W[i][j] = A[i] === B[j] ? W[i + 1][j + 1] + 1 : Math.max(W[i + 1][j], W[i][j + 1]);
    const gap = (i0, i1, j0, j1) => {   // ανάμεσα σε δύο ίδια: ποια παλιά άλλαξαν και ποια είναι καινούργια
      let j = j0;
      for (let i = i0; i < i1; i++) {
        let best = -1, s = 0.39; for (let z = j; z < j1 && !exact; z++) { const q = like(base[i], L[z]); if (q > s) { s = q; best = z; } }
        if (best < 0) continue;
        for (; j < best; j++) ins[i].push(L[j]);
        now[i] = L[best]; j = best + 1;
      }
      for (; j < j1; j++) ins[i0].push(L[j]);
    };
    let i = 0, j = 0, i0 = 0, j0 = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { gap(i0, i, j0, j); now[i] = L[j]; i0 = ++i; j0 = ++j; }
      else if (W[i + 1][j] >= W[i][j + 1]) i++; else j++;
    }
    gap(i0, n, j0, m);
    return { now, ins };
  }
  /* πόσο μοιάζουν δύο στοιχεία (0…1): ίδια συμπληρωμένα πεδία. Μια καταγραφή που έγινε «✓ Έγινε» ή μετατέθηκε είναι η ίδια· η μέρα και το κείμενό της
     δεν αλλάζουν ποτέ, οπότε δύο σημειώσεις της ίδιας μέρας με άλλο κείμενο είναι δύο, όσο κι αν μοιάζουν τα υπόλοιπα. */
  function like(a, b) {
    if (!plain(a) || !plain(b)) return 0;
    const note = 'text' in a && 'text' in b; if (note && ((a.d || '') !== (b.d || '') || (a.text || '') !== (b.text || ''))) return 0;
    if (note && a.text) return 1;
    const K = [...new Set(Object.keys(a).concat(Object.keys(b)))].filter((k) => !(note && k === 'd') && (J(a[k]) !== J(b[k]) || (a[k] !== '' && a[k] !== null && a[k] !== undefined && a[k] !== false)));
    return K.length ? K.filter((k) => J(a[k]) === J(b[k])).length / K.length : 0;
  }
  return { merge3 };
})();
