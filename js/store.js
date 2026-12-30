/* ΚΟΙΝΑ ΔΕΔΟΜΕΝΑ: μία συνδρομή ανά συλλογή, φορτώνεται μόνο όταν χρειαστεί (lazy).
   PL.store.use('notes') → υπόσχεση που ολοκληρώνεται όταν φορτώσει (βλ. loaded).
   PL.store.all('notes') → {id: έγγραφο}.   PL.store.on('notes', fn) → συνάρτηση διακοπής.
   PL.store.loaded('notes') → true αφού ήρθε ολόκληρη η συλλογή (ή απέτυχε η σύνδεση, ή πέρασαν 8″ με μερική εικόνα): οι σελίδες δείχνουν ό,τι υπάρχει.
   PL.store.whole('notes') → true μόνο αφού ήρθε ολόκληρη: «δεν υπάρχει» σημαίνει ότι πράγματι δεν υπάρχει. Το ρωτά όποιος θα έγραφε από πάνω·
   PL.store.sure('notes') → υπόσχεση ότι είναι ολόκληρη (αλλιώς λάθος).
   Μόνο διάβασμα: κάθε εγγραφή (PL.adapter.db.set / remove) φαίνεται εδώ αμέσως, πριν απαντήσει η βάση. */
(function () {
  const PL = window.PL;
  const data = {}, started = {}, ready = {}, full = {}, cbs = {};
  const emit = (col) => (cbs[col] || []).slice().forEach((f) => { try { f(data[col] || {}); } catch (e) { console.error(e); } });
  PL.store = {
    use(col) {
      if (started[col]) return started[col];
      data[col] = data[col] || {};
      started[col] = (async () => {
        await PL.adapter.ready;
        return new Promise((resolve) => {
          let wait = 0; const go = () => { clearTimeout(wait); ready[col] = true; emit(col); resolve(data[col]); };
          PL.adapter.db.watch(col, (docs, all) => {
            const m = {}; docs.forEach((d) => { const x = Object.assign({}, d); delete x.id; m[d.id] = x; });
            data[col] = m; if (all !== false) full[col] = true;
            if (full[col] || ready[col]) go(); else { emit(col); wait = wait || setTimeout(go, 8000); }
          }, go);
        });
      })();
      return started[col];
    },
    all: (col) => data[col] || {},
    get: (col, id) => (data[col] || {})[id],
    on(col, f) { (cbs[col] = cbs[col] || []).push(f); return () => { cbs[col] = (cbs[col] || []).filter((x) => x !== f); }; },
    loaded: (col) => !!ready[col],
    whole: (col) => !!full[col],
    async sure(col) { await PL.store.use(col); if (!full[col]) await PL.adapter.db.complete(col); },
  };
})();
