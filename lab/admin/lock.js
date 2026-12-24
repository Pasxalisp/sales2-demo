/* Κλείδωμα της Διαχείρισης (πρόταση Πασχάλη 30/11/2026). Μόνο στη σελίδα της Διαχείρισης (window.PL_ADMINAPP).
   - Ζητά τον κωδικό του συνδεδεμένου κάθε φορά που ανοίγει (νέα καρτέλα/άνοιγμα από το εικονίδιο) και όταν μείνει
     15 λεπτά χωρίς χρήση. Αμέσως μετά από είσοδο στην ίδια σελίδα δεν ξαναρωτά (lab/team/team.js γράφει το «ξεκλείδωτο»).
   - Δεν βγάζει τον χρήστη από την εφαρμογή (ίδιος λογαριασμός και στις δύο πόρτες): απλώς κρύβει τη Διαχείριση πίσω από
     το παράθυρο κωδικού. Ο έλεγχος του κωδικού γίνεται όπως στην είσοδο (PL.adapter.org.check· με βάση μετρά και τα λάθη).
   - «Πάντα συνδεδεμένος» (Πασχάλης 24/12): με τικ, στην είσοδο ή στο ξεκλείδωμα, δεν ξαναζητά κωδικό σε αυτή τη συσκευή (localStorage
     pl.admstay = ο χρήστης· άλλος χρήστης δεν το κληρονομεί). Σταματά με «Κλείδωμα» (και ξεκλείδωμα χωρίς τικ) ή με «Έξοδος».
   - «Κλείδωμα» από το μενού της Διαχείρισης: PL.adminLock.now().
   Εμφάνιση: lab/admin/admin.css (.admlock). */
(function () {
  const PL = window.PL, O = PL && PL.adapter && PL.adapter.org, me = O && O.me;
  if (!window.PL_ADMINAPP || !me || !O.check) return;
  const KEY = 'pl.admok', STAY = 'pl.admstay', IDLE = 15 * 60e3, esc = PL.u.esc;
  const ss = { get: () => { try { return +sessionStorage.getItem(KEY) || 0; } catch (e) { return 0; } },
    set: (v) => { try { if (v) sessionStorage.setItem(KEY, String(v)); else sessionStorage.removeItem(KEY); } catch (e) { /* ιδιωτική περιήγηση */ } } };
  const stay = () => { try { return localStorage.getItem(STAY) === me.id; } catch (e) { return false; } };
  const setStay = (on) => { try { if (on) localStorage.setItem(STAY, me.id); else localStorage.removeItem(STAY); } catch (e) { /* ιδιωτική περιήγηση */ } };
  let box = null;

  function lock() {
    if (box) return;
    const was = stay(); ss.set(0); setStay(false);   // όσο είναι κλειδωμένη, το άνοιγμα από την αρχή δεν την ξεκλειδώνει
    box = document.createElement('div'); box.className = 'admlock'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'admlkt');
    box.innerHTML = `<form class="admlkb" novalidate><div class="admlki" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>` +
      `<h2 id="admlkt">Διαχείριση</h2><p class="mu">${esc(me.name)} · γράψε τον κωδικό σου για να συνεχίσεις.</p>` +
      `<label class="admlkl">Κωδικός${PL.pwField('admlkp', 'current-password')}</label>` +
      `<label class="admlks"><input type="checkbox" id="admlks"${was ? ' checked' : ''}> Πάντα συνδεδεμένος</label>` +
      `<p class="admlkerr" id="admlkerr" aria-live="polite"></p><button class="pri admlkgo" type="submit">Ξεκλείδωμα</button>` +
      `<a class="admlkapp" href="${(PL.adminLink || {}).app || './'}">Άνοιγμα εφαρμογής</a></form>`;
    document.body.appendChild(box);
    const pw = box.querySelector('#admlkp'), err = box.querySelector('#admlkerr'), go = box.querySelector('.admlkgo');
    setTimeout(() => pw.focus(), 50);
    pw.addEventListener('input', () => { err.textContent = ''; });
    box.querySelector('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!pw.value) { err.textContent = 'Γράψε τον κωδικό σου.'; pw.focus(); return; }
      go.disabled = true; go.textContent = 'Έλεγχος…';
      let x = null; try { x = await O.check(me.email, pw.value); } catch (e) { x = { error: 'Δεν έγινε ο έλεγχος. Δοκίμασε ξανά.' }; }
      go.disabled = false; go.textContent = 'Ξεκλείδωμα';
      if (x && x.id === me.id) { setStay(box.querySelector('#admlks').checked); unlock(); return; }
      err.textContent = (x && x.error) || 'Λάθος κωδικός.'; pw.select();
    });
  }
  function unlock() { ss.set(Date.now()); if (box) { box.remove(); box = null; } }

  /* χρήση = άγγιγμα, πλήκτρο, κύλιση· ελέγχει κάθε 30″ αν πέρασαν 15′ χωρίς χρήση */
  let last = 0;
  const touch = () => { if (box) return; const n = Date.now(); if (n - last > 5000) { last = n; ss.set(n); } };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => window.addEventListener(t, touch, { passive: true, capture: true }));
  const idle = () => { if (stay()) return false; const t = ss.get(); return !t || Date.now() - t > IDLE; };
  PL.tick.add(() => { if (!box && idle()) lock(); }, 30);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !box && idle()) lock(); });
  PL.adminLock = { now: lock, unlock };
  if (idle()) lock(); else ss.set(Date.now());
})();
