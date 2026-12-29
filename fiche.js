"use strict";

const Fiche = ((T) => {
  // Une case cochée confirme la quantité sans réécrire la relecture.
  // La saisie explicite d’une autre écriture reste indépendante de ce choix.
  function choice(read, value) {
    const chosen = read !== "" && T.amount(read) === T.amount(value);
    return { chosen, reading: chosen ? read : value };
  }

  function words(lang) {
    const fr = lang === "fr";
    const tr = (f, e) => fr ? f : e;
    const row = tr("Ligne", "Row"), mark = tr("Relu", "Checked");
    const at = (i, r) => String(i + 1).padStart(2, "0") + (r.label ? " · " + r.label : "");
    const count = n => n.toLocaleString(fr ? "fr-FR" : "en-GB");
    const combinations = n => n === 1n ? tr("1 combinaison", "1 combination") :
      count(n) + tr(" combinaisons", " combinations");
    const state = {
      same: tr("Accord", "Match"), open: tr("À départager", "Both fit"),
      read: mark, forced: tr("Déduit", "Inferred"), unknown: tr("Écart", "Differ")
    };
    const definitions = {
      same: tr("A et B désignent le même nombre. Une erreur commune reste possible.", "A and B represent the same number. Both could be wrong."),
      open: tr("Les deux valeurs donnent le total avec des choix différents sur les autres lignes.", "Either value can reach the total with different choices on other rows."),
      forced: tr("Une seule des deux valeurs convient si le total et les relectures sont justes.", "Only one value fits if the total and the recorded readings are correct."),
      read: tr("Une relecture est enregistrée pour cette ligne. Elle prime sur les deux copies. Le fichier ne dit pas qui a relu la ligne.",
               "A recorded reading takes precedence over both copies. The file does not say who checked the row."),
      unknown: tr("Les nombres diffèrent. Le calcul ne permet pas de les départager.", "The numbers differ. The calculation cannot settle this row.")
    };
    function recorded(value) {
      return tr("Relecture enregistrée · ", "Recorded reading · ") + value +
        tr(". Le calcul utilise cette valeur à la place des deux copies.", ". The calculation uses this value in place of both copies.");
    }
    function headline(r) {
      if (r.count === null) return tr("Calcul interrompu", "Calculation stopped");
      if (r.count === 0n) return tr("Total impossible avec ces lectures", "No exact match with these readings");
      if (r.count === 1n) return tr("Une seule combinaison", "One combination");
      return combinations(r.count);
    }
    function summary(r) {
      const fmt = cents => T.decimal(cents, r.scale, lang);
      if (r.count === null) return tr(
        "Trop de sommes à examiner. Le résultat reste inconnu. Relisez quelques lignes sur l’original pour réduire les choix.",
        "Too many sums to check. The result is unknown. Check a few rows against the original to reduce the choices.");
      if (r.count === 0n) {
        const near = [r.below, r.above].filter(n => n !== null).map(fmt);
        const range = near.length === 2 ?
          tr("Sommes voisines", "Nearest sums") + " · " + near.join(tr(" et ", " and ")) :
          tr("Somme la plus proche", "Nearest sum") + " · " + near[0];
        return range + tr(". Vérifiez le total et les lignes, même celles qui concordent.",
                          ". Check the total and the rows, even where both copies agree.");
      }
      if (r.count === 1n) {
        if (r.forced) return tr(
          "Les valeurs déduites supposent le total exact. Vérifiez-les sur l’original.",
          "Inferred values assume the total is right. Check them against the original.");
        return tr(
          "La somme correspond. Une même erreur dans les deux copies peut passer inaperçue.",
          "The sum matches. The same error in both copies can go unnoticed.");
      }
      return tr(
        "Le total laisse " + r.open + " lignes à départager. Une relecture peut en éclaircir plusieurs.",
        "The total leaves " + r.open + " rows undecided. Checking one may resolve several.");
    }
    function problem(e) {
      if (!(e instanceof T.Problem)) return tr("Lecture impossible. Vérifiez le contenu.", "Cannot read this input. Check the contents.");
      const field = { a: tr("Copie A", "Copy A"), b: tr("Copie B", "Copy B"),
        label: tr("Repères", "Labels"), total: tr("Total", "Total"), title: tr("Titre", "Title"),
        read: tr("Relecture", "Check") };
      const prefix = [e.field && field[e.field], e.row && row + " " + e.row].filter(Boolean);
      const digits = e.field === "total" ? 8 : 6;
      const [a,b] = e.more;
      const reason = {
        format: tr("Choisissez une copie JSON de Sous le trait. Sa structure ou sa version ne convient pas.",
                   "Choose a Sous le trait JSON copy. This structure or version is not supported."),
        bytes: tr("Ce fichier dépasse 64 Kio.", "This file exceeds 64 KiB."),
        fixture: tr("Les chiffres ou les repères ne correspondent plus à l’exemple indiqué.",
                    "Numbers or labels no longer match the specified example."),
        empty: tr("Valeur vide. Notez 0 uniquement si la feuille indique zéro.",
                  "Empty value. Enter 0 only if the original shows zero."),
        number: tr("Entrez de 1 à " + digits + " chiffres, puis au besoin une virgule ou un point et 1 ou 2 décimales. Exemple 12,50.",
                   "Use 1 to " + digits + " digits, optionally followed by a point or comma and 1 or 2 decimal places. Example 12.50."),
        control: tr("Retirez les espaces extérieurs et les caractères de contrôle.", "Remove outer spaces and control characters."),
        length: tr("Raccourcissez ce texte à " + a + " caractères maximum.", "Shorten this text to at most " + a + " characters."),
        labels: tr("Donnez un repère à chaque ligne ou laissez toute la colonne vide.",
                   "Give every row a label or leave all labels empty."),
        size: tr("Saisissez de 1 à 100 lignes.", "Enter 1 to 100 rows."),
        mixed: tr("Pour coller un tableau dans A, laissez B et les repères vides. Sinon, collez une seule colonne par zone.",
                  "To paste a table into A, leave B and labels empty. Otherwise paste one column per field."),
        columns: tr("Attendu sur chaque ligne, A et B séparés par une tabulation, avec éventuellement un repère avant A.",
                    "Each row needs A and B separated by a tab, with an optional label before A."),
        pairs: tr("A contient " + a + " ligne(s), B en contient " + b + ". Vérifiez les oublis et l’ordre. Aucune ligne n’est décalée automatiquement.",
                  "A has " + a + " row(s) and B has " + b + ". Check for missing rows and the order. No rows are shifted automatically."),
        tags: tr("Il faut " + a + " repère(s) ou aucun. Vous en avez " + b + ".", "Expected " + a + " labels or none. Found " + b + ".")
      };
      return (prefix.length ? prefix.join(" · ") + " — " : "") + (reason[e.code] || reason.format);
    }
    return { tr, at, row, count, state, definitions, recorded, headline, summary, problem, combinations };
  }

  function report(doc, lang) {
    const r = T.analyse(doc);
    const { tr, at, state, headline, summary, count } = words(lang);
    const dec = n => T.decimal(n, r.scale, lang);
    const lines = [
      "Sous le trait · " + tr("Fiche de relecture", "Review sheet"),
      ...doc.title ? [tr("Titre", "Title") + " · " + doc.title] : [],
      tr("Total du registre", "Written total") + " · " + doc.total,
      tr("Sommes des copies", "Copy sums") + " · A " + dec(r.sumA) + " / B " + dec(r.sumB),
      headline(r) + ". " + summary(r),
      tr("Lignes relues", "Checked rows") + " · " + r.marked + " / " + r.rows.length
    ];
    if (r.suggested >= 0) lines.push(tr("À relire d’abord", "Check first") + " · " +
      at(r.suggested, doc.rows[r.suggested]));
    lines.push("", tr("Détail par ligne", "Row details"));
    doc.rows.forEach((raw, i) => {
      const line = r.rows[i];
      let info = state[line.state];
      if (line.state === "read") info += " " + raw.read;
      if (line.state === "forced") info += " " + dec(line.value);
      if (line.counts?.length === 2) {
        info += " · " + tr("Combinaisons avec A / B", "Combinations with A / B") + "  " +
          count(line.counts[0]) + " / " + count(line.counts[1]);
      }
      lines.push(at(i, raw) + "   |   A " + raw.a + "   B " + raw.b + "   |   " + info);
    });
    lines.push("",
      tr("Accord = même nombre dans les deux copies. Relu = une relecture est enregistrée. Le fichier ne dit pas qui a relu la ligne.",
         "Match = same number in both copies. Checked = a reading was recorded. The file does not say who checked the row."),
      tr("Déduit = seul choix compatible avec le total et les relectures. À départager = les deux restent possibles.",
         "Inferred = only choice consistent with the total and checks. Both fit = either value remains possible."),
      tr("Écart = deux lectures différentes, sans conclusion. Un total exact ne prouve pas une lecture.",
         "Differ = two readings, no conclusion. An exact total cannot verify a reading."),
      tr("Un nombre par ligne. Le calcul suppose les lignes alignées et le total juste.",
         "One number per row. The calculation assumes aligned rows and a correct total."));
    return lines.join("\n") + "\n";
  }
  function column(doc, lang) {
    const r = T.analyse(doc);
    if (r.count !== 1n) throw new Error("ambiguous");
    return r.rows.map(line => T.decimal(line.value, r.scale, lang)).join("\n") + "\n";
  }
  return { choice, words, report, column };
})(typeof module !== "undefined" ? require("./calcul.js") : Trait);
if (typeof module !== "undefined") module.exports = Fiche;
