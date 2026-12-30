/* «Νέος πελάτης» (30/12/2026): κομμωτήριο που δεν υπάρχει ακόμα στο orders → προσωρινός πελάτης (E.newProspect), μαζί με την πρώτη σημείωση αν γραφτεί.
   Ανοίγει από το «•••» στο Πελατολόγιο και στα «Εκτός προγράμματος» όπου δεν υπάρχει Claude· στο claude.ai το ίδιο γίνεται με την Υπαγόρευση.
   Ίδια φόρμα (εμφάνιση) με τη «Νέα εκκρεμότητα». params: { city } = η πόλη που προτείνεται. */
(function () {
  const PL = window.PL, u = PL.u, E = PL.plans, M = PL.model, S = PL.store, esc = u.esc;
  PL.register('newcust', {
    title: 'Νέος πελάτης',
    render(el, params) {
      ['clients', 'prospects', 'notes'].forEach((c) => S.use(c));
      const f = (id, l, a) => `<label for="${id}">${l}</label><input id="${id}" autocomplete="off" ${a || ''}>`;
      el.innerHTML = `<h2>Νέος πελάτης</h2><p class="mu">Κομμωτήριο που δεν υπάρχει ακόμα στο orders. Μπαίνει ως προσωρινός· όταν ανοιχτεί εκεί, τον ενώνεις από την καρτέλα του.</p><form id="ncf"><div class="shbox">` +
        f('ncn', 'Όνομα κομμωτηρίου ή ιδιοκτήτη') + f('ncc', 'Πόλη', `list="nccl" value="${esc(params.city || '')}"`) + f('nca', 'Διεύθυνση') + f('ncp', 'Τηλέφωνο', 'type="tel"') +
        `<label for="nct">Σημείωση (προαιρετικά)</label><textarea id="nct" rows="2" placeholder="π.χ. νέο σαλόνι, δουλεύει άλλη εταιρεία"></textarea></div><datalist id="nccl">${[...new Set(M.clients().map((c) => c.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'el')).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>` +
        '<p class="teact"><button type="submit" class="pri" id="ncs">Αποθήκευση</button><span id="nce" class="dn" aria-live="polite"></span></p></form>';
      const $ = (s) => el.querySelector(s), v = (s) => $(s).value.trim(), err = (t) => { $('#nce').textContent = t; };
      el.addEventListener('input', () => err(''));
      $('#ncf').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!v('#ncn')) { err('Γράψε όνομα.'); $('#ncn').focus(); return; }
        if (!v('#ncc')) { err('Γράψε πόλη.'); $('#ncc').focus(); return; }
        $('#ncs').disabled = true;
        try {
          const id = await PL.drafts.saving(el, E.newProspect({ name: v('#ncn'), city: E.canonCity(v('#ncc')), addr: v('#nca'), phone: v('#ncp'), note: v('#nct') }));
          PL.dlg.toast('Ο πελάτης μπήκε ως προσωρινός'); PL.nav.back(); PL.nav.push('client', { id });
        } catch (x) { err('Δεν αποθηκεύτηκε: ' + ((x && x.message) || x)); $('#ncs').disabled = false; }
      });
      setTimeout(() => $('#ncn').focus(), 60);
      return null;
    },
  });
})();
