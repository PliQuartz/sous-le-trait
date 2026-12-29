"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const on = (id, fn) => { $(id).onclick = fn; };
  const text = (id, value) => { $(id).textContent = value; };
  const aria = (id, value) => { $(id).setAttribute("aria-label", value); };
  function node(tag, cls = "", value = "") {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== "") el.textContent = value;
    return el;
  }
  function button(label, action, cls = "btn") {
    const el = node("button", cls, label);
    el.type = "button";
    el.onclick = action;
    return el;
  }
  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS(svg.namespaceURI, "use");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "icon");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }
  function link(id, label, symbol) {
    $(id).replaceChildren(node("span", "", label), icon(symbol));
  }
  const translated = [...document.querySelectorAll("[data-en]")].map(el => [el, el.textContent]);
  const mobile = matchMedia("(max-width: 820px)");
  let lang = location.hash === "#en" ? "en" : "fr";
  let w, tr;
  let doc, result, sampleId, original, selected, baseline;
  let history = [];
  let mode, initialFields = "", extraInput = null;
  let fileBusy = false;
  const dec = n => Trait.decimal(n, result.scale, lang);
  const readName = i => w.at(i, doc.rows[i]);
  const number = i => String(i + 1).padStart(2, "0");
  const labelFor = i => doc.rows[i].label || w.row + " " + number(i);
  const lines = () => doc.rows.length;
  const fields = ["title", "total", "a", "b", "label"];
  function inputs() {
    return Object.fromEntries(fields.map(k => [k, $("input-" + k).value]));
  }
  function dirty() {
    return sampleId ? doc.rows.some(r => r.read !== "") : Trait.dump(doc) !== baseline;
  }
  function draft() {
    return $("editor").open && JSON.stringify(inputs()) !== initialFields;
  }
  function guard(e) {
    e.preventDefault();
    e.returnValue = true;
  }
  function protect() {
    window.removeEventListener("beforeunload", guard);
    if (dirty() || draft() || extraInput?.value) window.addEventListener("beforeunload", guard);
  }
  function layout() {
    const sheet = document.querySelector(".sheet"), head = document.querySelector(".sheet-head");
    const focus = document.activeElement;
    if (mobile.matches) {
      $("work").prepend(head, $("side"));
    } else {
      sheet.prepend(head);
      $("work").append($("side"));
    }
    if (focus !== document.body && document.activeElement !== focus) focus?.focus({preventScroll:true});
  }
  function locale() {
    w = Fiche.words(lang);
    tr = w.tr;
    document.documentElement.lang = lang;
    document.title = "Sous le trait · " + tr("Relire une colonne", "Check a column");
    for (const [el, fr] of translated) el.textContent = tr(fr, el.dataset.en);
    text("locale", tr("EN", "FR"));
    $("locale").lang = tr("en", "fr");
    aria("locale", tr("English", "Français"));
    aria("previous", tr("Ligne précédente", "Previous row"));
    aria("next", tr("Ligne suivante", "Next row"));
    for (const id of ["closeEdit", "closeBox"]) aria(id, tr("Fermer", "Close"));
    aria("undo", tr("Annuler la dernière relecture", "Undo last check"));
    $("undo").title = $("undo").getAttribute("aria-label");
  }
  function switchLanguage() {
    lang = lang === "en" ? "fr" : "en";
    locale();
    if (sampleId) {
      const fresh = Feuillets.example(sampleId, lang);
      fresh.doc.rows.forEach((r, i) => { r.read = doc.rows[i].read; });
      doc = fresh.doc;
      original = fresh.original;
    }
    // Pas de texte utilisateur dans l’adresse. Le fichier local peut interdire replaceState.
    try { window.history.replaceState(null, "", "#" + lang); } catch { /* la langue reste active */ }
    render();
    say();
  }
  function install(data, id, origin, keep = false) {
    const oldRow = selected, first = !doc;
    const before = baseline;
    const same = keep === "edit" && Trait.sameRows(doc, data);
    doc = data;
    sampleId = id;
    original = origin || (doc.sheet ? Feuillets.example(...doc.sheet.split("-")).original : null);
    baseline = keep === "new" ? "" : keep === "edit" ? before : Trait.dump(doc);
    history = same ? history : [];
    result = Trait.analyse(doc);
    selected = same ? oldRow : recommendation();
    render();
    if (!first) $("title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    say();
  }
  function example(id) {
    const sample = Feuillets.example(id, lang);
    install(sample.doc, id, sample.original);
  }
  function recommendation() {
    if (result.suggested !== -1) return result.suggested;
    const first = result.rows.findIndex(r => r.state === "forced" || r.state === "unknown");
    return first === -1 ? 0 : first;
  }

  function render() {
    result = Trait.analyse(doc);
    text("message", "");
    const rain = doc.sheet?.startsWith("rain");
    text("origin", original ? tr("Feuillet fictif", "Fictional sheet") +
      (rain ? " · mm" : "") : tr("Ma colonne", "My column"));
    text("title", doc.title || tr("Sans titre", "Untitled"));
    text("target", doc.total + (rain ? " mm" : ""));
    text("result", w.headline(result));
    $("result").classList.toggle("large", String(result.count).length > 10);
    const longest = Math.max(dec(result.sumA).length, dec(result.sumB).length,
      ...doc.rows.flatMap(r => [r.a.length, r.b.length, r.read.length]));
    $("ledger").classList.toggle("long", longest > 5);
    $("ledger").classList.toggle("medium", longest === 5);
    $("ledger").classList.toggle("named", !!doc.rows[0].label);
    text("explain", w.summary(result));
    $("summary").className = result.count === null || !result.count ? "conflict" :
      result.count === 1n ? "unique" : "";
    $("proof").hidden = !result.count;
    link("proof", result.count === 1n ? tr("Vérifier le calcul", "Check the sum") :
      tr("Comparer deux possibilités", "Compare two possibilities"), "go");
    const list = document.createDocumentFragment(), options = document.createDocumentFragment();
    doc.rows.forEach((row, i) => {
      const computed = result.rows[i];
      const line = node("tr", computed.state);
      const first = node("th");
      first.scope = "row";
      const pick = button(number(i), null, "row-button");
      pick.dataset.i = i;
      const label = node("td", "tag", row.label || "—");
      label.dir = "auto";
      const a = node("td", "digit", row.a), b = node("td", "digit", row.b);
      const status = node("td", "status");
      if (computed.state === "read" || computed.state === "forced") {
        const value = computed.state === "read" ? row.read : dec(computed.value);
        status.append(node("strong", "", value), " ");
      }
      status.append(node("span", "", w.state[computed.state]));
      const name = w.row + " " + readName(i) + ", A " + row.a + ", B " + row.b + ", " + status.textContent;
      pick.setAttribute("aria-label", name);
      first.append(pick);
      line.append(first, label, a, b, status);
      line.onclick = () => select(i, "table");
      pick.onkeydown = e => {
        const k = { ArrowDown: i+1, ArrowUp: i-1, Home: 0, End: lines()-1 }[e.key];
        if (typeof k === "number" && !e.altKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          select(Math.max(0, Math.min(lines()-1, k)), "arrows");
        }
      };
      list.append(line);
      options.append(new Option(readName(i), String(i)));
    });
    $("choose").replaceChildren(options);
    $("lines").replaceChildren(list);
    text("sumA", dec(result.sumA));
    text("sumB", dec(result.sumB));
    const n = result.different;
    text("difference", n + (n === 1 ? tr(" écart", " difference") : tr(" écarts", " differences")));
    text("progress", result.marked + " / " + lines() + tr(" lignes relues", " rows checked"));
    renderRow();
    protect();
  }

  function renderRow() {
    const i = selected, line = result.rows[i], raw = doc.rows[i];
    for (const btn of $("lines").querySelectorAll("button")) {
      const active = Number(btn.dataset.i) === i;
      btn.setAttribute("aria-pressed", String(active));
      btn.tabIndex = active ? 0 : -1;
      btn.closest("tr").classList.toggle("active", active);
    }
    $("choose").value = i;
    $("previous").setAttribute("aria-disabled", String(i === 0));
    $("next").setAttribute("aria-disabled", String(i === lines()-1));
    const priority = result.suggested === i;
    text("check", priority ? tr("À relire en priorité", "Check this row first") :
      tr("Relecture", "Check a row"));
    $("strip").replaceChildren();
    $("strip").hidden = !original;
    if (original) {
      const label = node("span", "", tr("Original fictif", "Sample original"));
      const sheet = node("div", "fragment");
      sheet.append(node("b", "", labelFor(i)), Plume.sample(original[i], i));
      $("strip").append(label, sheet);
    }
    let explanation;
    if (line.state === "read") {
      explanation = w.recorded(raw.read);
    } else if (line.state === "open") {
      const [x, y] = line.counts;
      explanation = x === 1n && y === 1n ?
        tr("Chaque lecture donne une combinaison différente. En vérifier une suffit pour les départager.",
           "Each reading gives a different combination. Checking this row will distinguish them.") :
        tr("Avec A, il reste ", "A leaves ") + w.combinations(x) +
        tr(". Avec B, il reste ", ". B leaves ") + w.combinations(y) + ".";
    } else if (line.state === "forced") {
      explanation = tr("Seul ", "Only ") + dec(line.value) +
        tr(" donne le total avec les choix restants. Ce chiffre reste à vérifier.", " fits the total with the remaining choices. It still needs checking.");
    } else if (line.state === "same") {
      explanation = tr("Les copies concordent. Si elles se trompent toutes les deux, indiquez une autre valeur.",
                       "The copies agree. If both are wrong, enter another value.");
    } else {
      explanation = tr("Les copies diffèrent. Relisez cette ligne ou vérifiez une ligne où elles concordent.",
                       "The copies differ. Check this row or one where the copies agree.");
    }
    text("context", explanation);
    const equal = Trait.amount(raw.a) === Trait.amount(raw.b);
    $("picks").replaceChildren();
    for (const key of equal ? ["a"] : ["a","b"]) {
      const value = raw[key];
      const { chosen, reading } = Fiche.choice(raw.read, value);
      const pick = button("", () => mark(reading), "pick");
      const letter = equal ? "A = B" : key.toUpperCase();
      pick.append(node("span", "", letter), node("b", "", value));
      pick.setAttribute("aria-label", tr("Je lis ", "I read ") + value + " · " + letter);
      pick.setAttribute("aria-pressed", String(chosen));
      pick.dataset.key = key;
      if (chosen) pick.append(icon("check"));
      $("picks").append(pick);
    }
    $("unmark").hidden = !raw.read;
    $("undo").hidden = !history.length;
    $("jump").hidden = lines() < 15 && !mobile.matches;
    const dest = destination();
    $("suggest").hidden = dest < 0;
    $("move").hidden = !history.length && dest < 0;
    if (dest >= 0) link("suggest", (dest === result.suggested ?
      tr("Priorité", "Check first") : tr("À vérifier", "Check next")) + " · " + number(dest), "go");
  }
  function destination() {
    if (result.suggested >= 0) return result.suggested === selected ? -1 : result.suggested;
    for (let j = 1; j < lines(); j++) {
      const i = (selected + j) % lines();
      if (result.rows[i].state === "forced") return i;
    }
    return -1;
  }
  function say(msg = "") {
    text("announce", [msg, w.headline(result), w.row + " " + readName(selected), $("context").textContent].filter(Boolean).join(". "));
  }
  function select(i, from) {
    if (!Number.isInteger(i) || i < 0 || i >= lines()) return;
    selected = i;
    renderRow();
    text("message", "");
    if (from === "arrows") {
      // Sur écran étroit, les chiffres peuvent être plus bas que le numéro.
      // Garder toute la ligne en vue dès que sa hauteur le permet.
      const active = $("lines").querySelector("button[aria-pressed=true]");
      const row = active.closest("tr");
      active.focus({preventScroll: true});
      const target = row.getBoundingClientRect().height <= document.documentElement.clientHeight ? row : active;
      target.scrollIntoView({block:"nearest", inline:"nearest"});
    } else if (from === "table" || from === "suggest") {
      $("choose").focus({preventScroll: true});
      if (mobile.matches) $("review").scrollIntoView({block:"start"});
      else $("review").scrollIntoView({block:"nearest"});
      $("choose").scrollIntoView({block:"nearest"});
    }
    if (from !== "arrows") say();
  }
  function mark(raw) {
    // Si le navigateur a restauré le menu seul, ne jamais reporter ce clic sur une autre ligne.
    if ($("choose").value !== String(selected)) {
      renderRow();
      text("message", tr("Ligne rétablie. Vérifiez son repère avant de noter la valeur.",
                         "Row restored. Check its label before recording the value."));
      $("choose").focus();
      return;
    }
    const row = doc.rows[selected];
    if (row.read === raw) return;
    history.push({ i: selected, read: row.read });
    row.read = raw;
    refresh(raw ? tr("Relecture notée", "Check recorded") : tr("Relecture retirée", "Check removed"));
  }
  function refresh(msg) {
    render();
    $("choose").focus({preventScroll: true});
    $("summary").scrollIntoView({block:"nearest"});
    // Le résumé et le sélecteur ne tiennent pas toujours ensemble à l’écran.
    $("choose").scrollIntoView({block:"nearest"});
    say(msg);
  }
  function undo() {
    const prev = history.pop();
    if (!prev) return;
    selected = prev.i;
    doc.rows[selected].read = prev.read;
    refresh(tr("Dernière relecture annulée", "Last check undone"));
  }

  // Boîte commune. Toutes les données libres passent par textContent ou value.
  function closeBox() {
    if ($("box").open) $("box").close();
    extraInput = null;
    protect();
  }
  function box(title, option = "") {
    text("boxTitle", title);
    $("box").className = option;
    $("body").replaceChildren();
    $("answers").replaceChildren();
    extraInput = null;
    if (!$("box").open) $("box").showModal();
    $("box").scrollTop = 0;
    $("boxTitle").focus({ preventScroll: true });
  }
  function note(value, style = "") { $("body").append(node("p", style, value)); }
  function action(label, fn = closeBox, cls = "btn") {
    $("answers").append(button(label, fn, cls));
  }
  const cancel = () => action(tr("Annuler", "Cancel"), closeBox, "btn quiet");
  const done = () => action(tr("Fermer", "Close"));
  function otherValue() {
    box(tr("Autre valeur", "Another value"));
    note(readName(selected) + " · A " + doc.rows[selected].a + " / B " + doc.rows[selected].b, "identity");
    note(tr("Notez le chiffre lu sur l’original. Il restera visible même si le total devient impossible.",
            "Record the number on the original. It will remain visible even if the total becomes impossible."));
    const label = node("label", "", tr("Valeur relue", "Reading"));
    const input = node("input"), error = node("p", "error");
    input.type = "text";
    input.inputMode = "decimal";
    input.id = "replacement";
    input.autocomplete = "off";
    input.spellcheck = false;
    error.id = "replacementError";
    error.setAttribute("role", "alert");
    input.setAttribute("aria-describedby", error.id);
    extraInput = input;
    singleNumber(input, error);
    input.oninput = () => {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
      protect();
    };
    label.append(input);
    $("body").append(label,error);
    const apply = () => {
      const value = input.value.replace(/^ +| +$/g, "");
      try { Trait.amount(value, "read", selected+1); } catch (e) {
        error.textContent = w.problem(e);
        input.setAttribute("aria-invalid","true");
        input.focus();
        return;
      }
      closeBox();
      mark(value);
    };
    input.onkeydown = e => { if (!e.isComposing && e.key === "Enter") { e.preventDefault(); apply(); } };
    cancel();
    action(tr("Noter la valeur", "Record value"), apply, "btn primary");
    input.focus();
  }
  function explainMarks() {
    box(tr("Lire les mentions", "Reading the marks"));
    for (const [key, desc] of Object.entries(w.definitions)) {
      const p = node("p");
      p.append(node("strong", key, w.state[key]), " · " + desc);
      $("body").append(p);
    }
    note(tr("Une combinaison est une colonne entière de nombres, un par ligne. Deux écritures du même nombre comptent une seule fois.",
            "A combination is a complete column of numbers, one per row. Different spellings of the same number count only once."), "hint");
    done();
  }
  function help() {
    box(tr("Relire une colonne", "Checking a column"));
    const steps = [
      [tr("Avant de comparer", "Before comparing"),
       tr("Prenez deux copies alignées, dans la même unité, et le total écrit séparément sur le registre. Un total calculé depuis l’une des copies ne fournit pas de contrôle indépendant.",
          "Take two aligned copies in the same units and the total written separately on the original. A total calculated from one copy gives no independent check.")],
      [tr("Commencer avec vos chiffres", "Use your own numbers"),
       tr("Ouvrez Nouvelle colonne. Collez A et B séparément ou un bloc de tableur dans A. Retirez le titre et les totaux du bloc. Vérifiez l’ordre des lignes. Les lignes vides sont refusées.",
          "Choose New column. Paste A and B separately or a spreadsheet block into A. Exclude headings and totals. Check the row order. Empty rows are rejected.")],
      [tr("Retourner à la feuille", "Go back to the original"),
       tr("Choisissez une ligne dans le tableau ou dans la liste. Les flèches haut et bas parcourent le tableau. Une case déjà cochée garde l’écriture de la relecture. Pour la changer ou saisir un autre nombre, utilisez Autre valeur. Retirer la relecture rouvre le choix.",
          "Pick a row in the table or the list. Up and down move through the table. Choosing a checked value again preserves the recorded digits and decimal separator. Use Another value to change either or enter a different number. Remove check restores both options.")],
      [tr("Pourquoi cette priorité ?", "Why this row?"),
       tr("Pour chaque ligne incertaine, on compte les colonnes qui restent avec A ou avec B. La priorité réduit au mieux le plus grand des deux groupes. Les ex æquo suivent l’ordre du registre. Ce calcul ne mesure pas la probabilité d’une erreur.",
          "For each uncertain row, we count the columns left with A or B. The suggested row minimises the larger group. Ties follow row order. Counts do not measure the probability of an error.")],
      [tr("Deux essais", "Two examples"),
       tr("Sur Pluie mensuelle, comparez février et juin. Dans Stock de sachets, inspectez le lot D même si les copies concordent. Dans ces deux exemples, le fragment manuscrit est un dessin fictif.",
          "In Monthly rainfall, compare February and June. In Seed packet count, inspect batch D even though the copies agree. Both handwritten fragments are fictional drawings.")],
      [tr("Garder la main", "Stay in control"),
       tr("Le calcul reste local, sans sauvegarde automatique. Enregistrer demande une copie JSON à rouvrir avec Ouvrir. Cette copie garde les relectures sans indiquer qui les a faites. La fiche texte décrit les hypothèses. Les fichiers contiennent les chiffres et repères en clair.",
          "The calculation runs locally. Nothing is saved automatically. Save a copy requests a JSON file for Open. It includes recorded readings without identifying who checked each row. The text sheet explains the assumptions. Files contain the numbers and labels in plain text.")],
      [tr("Limites", "Limits"),
       tr("100 lignes, 6 chiffres avant la virgule par valeur, 8 pour le total, 2 décimales au plus. Sans signe ni séparateur de milliers. Le calcul s’arrête si les sommes intermédiaires sont trop nombreuses. L’accord des chiffres ne prouve ni l’ordre ni la justesse du registre.",
          "100 rows, 6 digits before the decimal point per reading, 8 for the total, up to 2 decimal places. No sign or thousands separator. Too many intermediate sums stop the calculation. Matching numbers cannot prove correct order or accuracy.")]
    ];
    for (const [title, body] of steps) {
      $("body").append(node("h3", "", title));
      note(body);
    }
    action(tr("Lire les mentions", "Reading the marks"), explainMarks, "btn quiet");
    done();
  }
  function proof() {
    if (!result.count) return;
    const i = result.rows[selected].state === "open" ? selected : result.suggested;
    const examples = Trait.witnesses(doc, i);
    const two = examples.length === 2;
    box(two ? tr("Deux possibilités", "Two possibilities") : tr("Vérifier le calcul", "Check the sum"), "proof-box");
    if (two) {
      note(tr("Ces colonnes donnent le même total en changeant la lecture de la ligne ",
              "These columns reach the same total with different readings of row ") + readName(i) + ". " +
           (result.count > 2n ? tr("Deux exemples parmi ", "Two examples out of ") + w.count(result.count) + "." : ""));
    } else {
      note(tr("Seule cette série atteint le total avec les copies et les relectures enregistrées. Le total lui-même peut être faux.",
              "Only this series reaches the written total given the two copies and the recorded readings. The total itself could be wrong."));
    }
    const table = node("table", "evidence");
    table.setAttribute("role", "table");
    const head = table.createTHead().insertRow();
    head.append(node("th", "", w.row));
    for (const h of two ? [tr("Choix A", "Choice A"), tr("Choix B", "Choice B")] : [tr("Valeur", "Value")]) {
      head.append(node("th", "", h));
    }
    const body = table.createTBody();
    doc.rows.forEach((raw, n) => {
      const line = body.insertRow();
      line.append(node("th", "", readName(n)));
      if (two && examples[0][n] !== examples[1][n]) line.className = n === i ? "picked" : "related";
      for (const series of examples) line.append(node("td", "", dec(series[n])));
    });
    const foot = table.createTFoot().insertRow();
    foot.append(node("th", "", "Total"));
    for (const series of examples) foot.append(node("td", "", dec(series.reduce((x,y)=>x+y,0))));
    if (two) {
      // Sur un écran étroit, répéter le nom du choix près de chaque nombre.
      for (const row of [...body.rows, foot]) {
        for (const k of [1, 2]) row.cells[k].dataset.choice = head.cells[k].textContent;
      }
    }
    $("body").append(table);
    if (two) note(tr("A et B désignent ici le choix sur la ligne indiquée. Chacune des colonnes mélange librement les deux copies sur les autres lignes.",
                     "A and B refer to the indicated row only. Other rows can come from either copy."), "hint");
    done();
  }
  function files() {
    box(tr("Exporter le contrôle", "Export the check"));
    note(w.headline(result) + ". " + w.summary(result));
    const item = (title, desc, fn, disabled = false) => {
      const b = button("", fn, "file-item");
      b.append(node("strong", "", title), node("span", "", desc));
      b.disabled = disabled;
      $("body").append(b);
    };
    item(tr("Fiche de relecture · TXT", "Review sheet · TXT"),
         tr("Copies, relectures et conclusions pour chaque ligne. À lire en texte brut.",
            "Copies, checks and results for each row. Read as plain text."), () => download("report"));
    const one = result.count === 1n;
    item(tr("Colonne compatible · TXT", "Matching column · TXT"),
         one ? tr("Un nombre par ligne, sans repère, avec virgule décimale. Les valeurs déduites restent à contrôler.",
                  "One number per row, no labels, decimal point. Inferred values still need checking.") :
               tr("Disponible seulement lorsqu’une seule combinaison atteint le total.",
                  "Available only when exactly one combination matches."), () => download("column"), !one);
    note(tr("Pour reprendre avec les deux copies, utilisez Enregistrer. Les exports texte ne se rouvrent pas dans l’outil.",
            "Use Save a copy to resume with both readings. Text exports cannot be reopened in the tool."), "hint");
    done();
  }
  function download(kind, receipt = null) {
    const save = kind === "save";
    const data = save ? Trait.dump(doc) : kind === "report" ? Fiche.report(doc, lang) : Fiche.column(doc, lang);
    const content = new Blob([data], { type: save ? "application/json" : "text/plain;charset=utf-8" });
    const a = node("a");
    const stamp = new Date().toISOString().replace(/\D/g, "").slice(0,17);
    a.download = "sous-le-trait-" + kind + "-" + stamp + (save ? ".json" : ".txt");
    a.href = URL.createObjectURL(content);
    a.hidden = true;
    document.body.append(a);
    if ($("box").open && !receipt) closeBox();
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    const status = receipt || $("message");
    status.textContent = (save ? tr("Copie JSON demandée.", "JSON copy requested.") :
       tr("Export texte demandé.", "Text export requested.")) +
       tr(" Vérifiez le fichier dans vos téléchargements.", " Check your downloads for the file.");
    status.scrollIntoView({block:"nearest"});
  }

  function preview(data) {
    const block = node("div", "preview");
    const checked = data.rows.filter(r => r.read !== "").length;
    if (data.sheet) block.append(node("p", "", tr("Feuillet fictif", "Fictional sheet")));
    block.append(node("strong", "", data.title || tr("Sans titre", "Untitled")),
      node("p", "", tr("Total ", "Total ") + data.total + " · " + data.rows.length +
          tr(" ligne(s) · ", " row(s) · ") + checked + tr(" relue(s)", " checked")));
    const details = node("details");
    details.append(node("summary", "", tr("Vérifier le contenu", "Inspect contents")));
    for (const [i, row] of data.rows.entries()) {
      details.append(node("p", "", w.at(i, row) + " · A " + row.a + " / B " + row.b +
        (row.read ? " · " + w.state.read + " " + row.read : "")));
    }
    block.append(details);
    $("body").append(block);
  }
  function offerCurrent() {
    const area = node("div");
    area.id = "retain";
    const receipt = node("p");
    receipt.setAttribute("role","status");
    area.append(button(tr("Enregistrer la colonne actuelle", "Save the current column"),
      () => download("save", receipt), "link"), receipt);
    $("body").append(area);
  }
  function replaceWith(data, launch, always) {
    if (!always && !dirty()) return launch();
    box(tr("Remplacer la colonne ?", "Replace this column?"));
    note(tr("La colonne actuellement affichée sera remplacée. Gardez d’abord une copie si vous en avez besoin.",
            "The current column will be replaced. Save a copy first if you need it."));
    if (dirty()) offerCurrent();
    preview(data);
    cancel();
    action(tr("Remplacer", "Replace"), () => { closeBox(); launch(); }, "btn primary");
  }
  function samples() {
    box(tr("Deux registres fictifs", "Two fictional registers"));
    for (const [id, description] of [
      ["rain", tr("12 mois · Une copie atteint le total. Peut-on lui faire confiance ?",
                   "12 months · One copy matches the total. Can you trust it?")],
      ["lots", tr("18 lots · Les deux copies s’accordent sur un chiffre faux.",
                   "18 batches · Both copies agree on one wrong number.")]
    ]) {
      const sample = Feuillets.example(id, lang);
      const b = button("", () => {
        closeBox();
        replaceWith(sample.doc, () => example(id), false);
      }, "file-item");
      b.id = "sample-" + id;
      b.append(node("strong", "", sample.doc.title), node("span", "", description));
      $("body").append(b);
    }
    cancel();
  }
  async function openFile() {
    const file = $("file").files?.[0];
    $("file").value = "";
    if (!file || fileBusy) return;
    fileBusy = true;
    $("work").inert = true;
    document.querySelector("header").inert = true;
    let data;
    try {
      if (file.size > Trait.LIMITS.bytes) throw new Trait.Problem("bytes");
      const contents = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      data = Trait.load(contents);
    } catch (e) {
      box(tr("Copie refusée", "Cannot open this copy"));
      note(w.problem(e), "error");
      note(tr("La colonne en cours reste intacte. Utilisez Nouvelle colonne pour coller d’autres chiffres.",
              "Your current column is unchanged. Use New column to paste other values."));
      done();
    } finally {
      fileBusy = false;
      $("work").inert = false;
      document.querySelector("header").inert = false;
    }
    if (data) replaceWith(data, () => install(data, null, null), true);
  }

  // Un input sur une ligne pourrait transformer un collage « 1 puis 2 » en 12.
  function singleNumber(input, error) {
    for (const event of ["paste", "drop"]) {
      input.addEventListener(event, e => {
        const source = e.clipboardData || e.dataTransfer;
        const raw = source?.getData("text/plain") || "";
        if (/[\r\n\t]/.test(raw.replace(/(?:\r\n?|\n)$/, ""))) {
          e.preventDefault();
          error.textContent = tr(
            "Collage refusé. Ce champ attend un seul nombre. Sa valeur reste inchangée.",
            "Paste refused. This field expects a single number. Its value is unchanged.");
          error.scrollIntoView({block:"nearest"});
        }
      });
    }
  }
  function edit(which) {
    mode = which;
    const current = mode === "edit";
    text("editTitle", current ? tr("Modifier la colonne", "Edit column") : tr("Nouvelle colonne", "New column"));
    for (const key of fields) {
      const value = ["title","total"].includes(key) ? doc[key] :
        key === "label" && !doc.rows[0].label ? "" : doc.rows.map(r => r[key]).join("\n");
      $("input-" + key).value = current ? value : "";
    }
    initialFields = JSON.stringify(inputs());
    $("editor").showModal();
    $("editor").scrollTop = 0;
    updateEditor();
    $("input-total").focus({preventScroll:true});
  }
  function updateEditor() {
    const raw = inputs();
    for (const key of fields) {
      $("input-"+key).removeAttribute("aria-invalid");
      if ($("count-"+key)) text("count-"+key, raw[key].length > Trait.LIMITS.field ? "…" : String(Trait.lines(raw[key]).length));
    }
    text("editError", "");
    const block = raw.a.includes("\t") && !raw.b && !raw.label;
    $("columns").classList.toggle("block", block);
    $("bBox").hidden = $("labelBox").hidden = block;
    text("headA", block ? tr("Bloc du tableur", "Spreadsheet block") : tr("Copie A", "Copy A"));
    $("tabular").hidden = !block;
    if (block) {
      const width = raw.a.split("\n",1)[0].split("\t",4).length;
      text("recognized", width === 2 ? tr("Ordre attendu · A puis B", "Expected order · A then B") :
        width === 3 ? tr("Ordre attendu · Repère, A, B", "Expected order · Label, A, B") :
        tr("Vérifiez les tabulations du bloc.", "Check the tabs in the block."));
    }
    protect();
  }
  function splitBlock() {
    const raw = inputs();
    if (raw.b || raw.label || !raw.a.includes("\t")) return;
    try {
      const split = Trait.fromText({ ...raw, total: "0", title: "" });
      for (const field of ["a","b","label"]) {
        $("input-"+field).value = field === "label" && !split.rows[0].label ? "" :
          split.rows.map(r => r[field]).join("\n");
      }
      updateEditor();
      $("input-a").focus();
    } catch (e) { editProblem(e); }
  }
  function closeEditor() {
    $("editor").close();
    $("form").reset();
    initialFields = "";
    protect();
  }
  function cancelEditor() {
    if (!draft()) return closeEditor();
    box(tr("Abandonner cette saisie ?", "Discard these edits?"));
    note(tr("Les changements dans ce formulaire seront perdus. La colonne précédente restera ouverte.",
            "Unsaved changes in this form will be lost. The previous column will remain open."));
    action(tr("Continuer la saisie", "Keep editing"), closeBox, "btn quiet");
    action(tr("Abandonner", "Discard"), () => { closeBox(); closeEditor(); }, "btn danger");
  }
  function editProblem(e) {
    text("editError", w.problem(e));
    let key = e.field;
    if ($("bBox").hidden && ["b","label"].includes(key)) key = "a";
    const field = $("input-" + key);
    if (field) {
      field.setAttribute("aria-invalid","true");
      field.focus();
      if (e.row && field.tagName === "TEXTAREA") {
        const parts = field.value.split("\n");
        const start = parts.slice(0,e.row-1).reduce((n,s)=>n+s.length+1,0);
        field.setSelectionRange(start,start+(parts[e.row-1]?.length || 0));
        field.scrollTop = Math.max(0, (e.row-3)*parseFloat(getComputedStyle(field).lineHeight));
      }
    }
    $("editError").scrollIntoView({block:"nearest"});
  }
  function applyEdit(e) {
    e.preventDefault();
    let next;
    try { next = Trait.fromText(inputs()); } catch(error) { return editProblem(error); }
    const editMode = mode === "edit";
    const same = editMode && Trait.sameRows(doc, next);
    if (same) {
      next.rows.forEach((row,i) => { row.read = doc.rows[i].read; });
      if (next.title === doc.title && next.total === doc.total) return closeEditor();
    }
    const commit = () => {
      closeEditor();
      install(next, null, null, mode);
    };
    if (!editMode) return replaceWith(next, commit, false);
    if ((!same && (result.marked || history.length)) || original) {
      box(tr("Appliquer les changements ?", "Apply changes?"));
      if (!same && (result.marked || history.length)) {
        note(tr("Les lignes ont changé. Pour ne pas reporter une relecture au mauvais endroit, les relectures et leur historique seront retirés.",
                "Rows have changed. To avoid moving a check to the wrong place, checks and their history will be cleared."), "error");
      }
      if (original) note(tr("La colonne modifiée devient la vôtre. Le fragment fictif disparaîtra.",
                            "The edited column becomes your own. The sample fragment will disappear."));
      if (dirty()) offerCurrent();
      preview(next);
      cancel();
      action(tr("Appliquer", "Apply"), () => { closeBox(); commit(); }, "btn primary");
    } else commit();
  }

  function locate() {
    const active = $("lines").querySelector("button[aria-pressed=true]");
    active.focus({preventScroll:true});
    active.scrollIntoView({block:"center"});
  }
  on("jump", locate);
  on("quick", locate);
  on("new", () => edit("new"));
  on("edit", () => edit("edit"));
  on("cancelEdit", cancelEditor);
  on("closeEdit", cancelEditor);
  $("editor").oncancel = e => { e.preventDefault(); cancelEditor(); };
  singleNumber($("input-total"), $("editError"));
  on("split", splitBlock);
  $("form").oninput = updateEditor;
  $("form").onsubmit = applyEdit;
  on("closeBox", closeBox);
  $("box").oncancel = e => { e.preventDefault(); closeBox(); };
  on("locale", switchLanguage);
  on("samples", samples);
  on("open", () => $("file").click());
  $("file").onchange = openFile;
  on("proof", proof);
  on("meaning", explainMarks);
  on("help", help);
  on("previous", () => select(selected - 1, "previous"));
  on("next", () => select(selected + 1, "next"));
  $("choose").onchange = () => select(Number($("choose").value), "menu");
  // En tabulant, on peut sauter du mois à la réponse sans voir le
  // manuscrit. Garder le chiffre et la commande ensemble si possible.
  // Laisser au navigateur le clic et l’ouverture du sélecteur.
  document.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    requestAnimationFrame(() => {
      const current = document.activeElement;
      if (current !== $("choose") && current !== $("locale") && !current?.matches(".pick")) return;
      const height = document.documentElement.clientHeight;
      const rect = current.getBoundingClientRect();
      let top = rect.top - 7, bottom = rect.bottom + 7;
      const ink = current !== $("locale") && !$("strip").hidden && $("strip").querySelector("svg");
      if (ink) {
        const sample = ink.getBoundingClientRect();
        const first = Math.min(top, sample.top - 1);
        const last = Math.max(bottom, sample.bottom + 1);
        if (last - first <= height) {
          top = first;
          bottom = last;
        }
      }
      if (top < 0) window.scrollBy(0, top);
      else if (bottom > height) window.scrollBy(0, bottom - height);
    });
  });
  on("unmark", () => mark(""));
  on("other", otherValue);
  on("undo", undo);
  on("suggest", () => select(destination(), "suggest"));
  on("save", () => download("save"));
  on("export", files);
  function syncMenu() {
    // La restauration native de formulaire peut suivre pageshow ou popstate.
    const sync = () => { $("choose").value = String(selected); };
    sync();
    requestAnimationFrame(sync);
  }
  window.addEventListener("pageshow", syncMenu);
  window.addEventListener("popstate", syncMenu);
  mobile.addEventListener("change", () => {
    layout();
    $("jump").hidden = lines() < 15 && !mobile.matches;
  });
  layout();
  locale();
  example("rain");
})();
