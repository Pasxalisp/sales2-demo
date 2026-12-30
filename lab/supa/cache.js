/* ΜΝΗΜΗ ΤΗΣ ΣΥΣΚΕΥΗΣ για το db.html (απόφαση Πασχάλη 18/11/2026: «ανοίγει με τη μνήμη της συσκευής και μετά,
   όταν συνδεθώ στο ίντερνετ, ενημερώνεται με τη βάση»). Απλή αποθήκη κλειδί → τιμή πάνω στο IndexedDB του browser
   (χωράει πολλά MB, όχι όπως το localStorage). Τι φυλάμε και πότε το αποφασίζει το lab/supa/session.js.
   Αν ο browser δεν δίνει IndexedDB (π.χ. ιδιωτική περιήγηση), όλα δουλεύουν κανονικά: απλώς δεν θυμάται τίποτα
   (get → null, all → {}, set/del/write/clear → τίποτα) και η εφαρμογή ανοίγει από τη βάση όπως πριν. */
window.PL_SUPA_STORE = (function () {
  const DB = 'sales2-db', STORE = 'kv';
  let opening = null;
  function open() {
    if (!opening) {
      opening = new Promise((res) => {
        try {
          const r = indexedDB.open(DB, 1);
          r.onupgradeneeded = () => r.result.createObjectStore(STORE);
          r.onsuccess = () => res(r.result);
          r.onerror = () => res(null);
          r.onblocked = () => res(null);
        } catch (e) { res(null); }
      });
    }
    return opening;
  }
  /* μία κίνηση στην αποθήκη (όλη ή τίποτα)· act(s) ζητά ό,τι θέλει και γυρνά πώς διαβάζεται η απάντηση στο τέλος. Οποιοδήποτε πρόβλημα → fallback
     (η μνήμη είναι βοήθεια, όχι απαραίτητη) */
  async function run(mode, act, fallback) {
    const db = await open(); if (!db) return fallback;
    return new Promise((res) => {
      try {
        const tx = db.transaction(STORE, mode), read = act(tx.objectStore(STORE));
        tx.oncomplete = () => res(read ? read() : true);
        tx.onerror = tx.onabort = () => res(fallback);
      } catch (e) { res(fallback); }
    });
  }
  /* πολλά μαζί: [[κλειδί, τιμή ή undefined = σβήσιμο]] */
  const write = (L) => run('readwrite', (s) => { L.forEach(([k, v]) => { if (v === undefined) s.delete(k); else s.put(v, k); }); }, false);
  return {
    get: (k) => run('readonly', (s) => { const r = s.get(k); return () => (r.result === undefined ? null : r.result); }, null),
    /* όσα κλειδιά αρχίζουν από start → { το υπόλοιπο του κλειδιού: τιμή } */
    all: (start) => run('readonly', (s) => { const R = IDBKeyRange.bound(start, start + '\uffff'), k = s.getAllKeys(R), v = s.getAll(R); return () => Object.fromEntries(k.result.map((x, i) => [String(x).slice(start.length), v.result[i]])); }, {}),
    write,
    set: (k, v) => write([[k, v]]),
    del: (k) => write([[k, undefined]]),
    /* σβήνει όσα κλειδιά αρχίζουν από start */
    clear: (start) => run('readwrite', (s) => { s.delete(IDBKeyRange.bound(start, start + '\uffff')); }, false),
    /* δίνει ο browser αποθήκη; (όχι σε ιδιωτική περιήγηση ή όταν τη σβήνει το σύστημα) */
    usable: () => open().then((db) => !!db),
  };
})();
