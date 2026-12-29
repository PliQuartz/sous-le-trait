# How the check works

[French](#calcul-et-essais) · [User guide](README.md)

Consider copies A = (1, 3) and B = (3, 1). Both add up to 4. Taking one number from each row gives two ways to reach 4 and none to reach 5. Choosing the two numbers from the first row would also give 4 but would leave out the second row.

Each row contributes one number. A recorded reading overrides both alternatives, even when it disagrees with both. Equal numeric values count once. For instance, 0.10 and 0,1 denote the same quantity. The calculation uses integer hundredths and exact integer counts.

The program starts at the bottom of the page. For every possible sum of the remaining rows, it records how many columns produce it. It then moves forward from the written total. For each choice it counts the compatible prefixes and suffixes. When both choices occur, the suggested row minimises the larger of the two counts. Ties go to the first row. This is a one-step rule. It makes no assumption about which copy is more reliable and does not promise the fewest checks over the whole session.

If no column reaches the total, the nearest available sums are shown on either side when available. At more than 40,000 distinct sums at one step or 150,000 across all steps, the calculation stops with an unknown result. Check more rows or use a shorter section with its own written subtotal. Breaking up a page without such subtotals changes the question.

## Working on this folder

Open the HTML file directly. To run the tests from the extracted folder with Node.js 24, use the following command.

```sh
node --test tests.cjs
```

No packages are needed. Keep the example files next to the code. To check the interface, use the two examples in the [guide](README.md), then save and reopen a project in a fresh tab. Try reopening a text report. It should be rejected without changing the current project.

To check undo, start **Monthly rainfall** in English, choose **A 18.6**, switch to French and choose the checked **A 18,6**. The recorded reading still says `18.6`. Press **Annuler** once. No checked rows should remain. Repeat, save before undoing and open that JSON in a fresh tab. Choosing the checked value again should leave Undo hidden. Use **Another value** to enter `18.60`, then undo to recover `18.6`.

- [calcul.js](calcul.js) reads and validates data, counts choices and produces full examples.
- [fiche.js](fiche.js) contains messages and plain-text exports. [carnet.js](carnet.js) handles the controls, language and files.
- [exemples.js](exemples.js) contains the fictional readings. [plume.js](plume.js) draws their handwritten fragments.
- [index.html](index.html), [papier.css](papier.css) and [marque.svg](marque.svg) form the interface.

For a reproducible bug report, use invented numbers, the written total, the steps, the result expected and the result seen. Keep private registers off public issue trackers.

## Calcul et essais

Les copies A = (1, 3) et B = (3, 1) donnent toutes deux 4. En prenant un nombre par ligne, deux colonnes donnent 4 et aucune ne donne 5. Prendre les deux chiffres de la première ligne donnerait également 4 en oubliant la seconde.

Une relecture notée prime sur les deux possibilités, même si elle les contredit. Deux écritures du même nombre ne comptent qu’une fois. Ainsi 0,10 et 0.1 décrivent la même quantité. Le calcul emploie des centièmes entiers et des décomptes entiers exacts.

Le programme part du bas de la page. Pour chaque somme distincte des lignes restantes, il compte les façons de l’obtenir. Il repart ensuite du total écrit et dénombre les débuts et fins de colonne compatibles avec chaque choix. Pour départager les lectures, il privilégie la ligne qui minimise le plus grand des deux groupes restants. À égalité, la première ligne est retenue. Cette règle porte sur le prochain geste. Elle ne mesure ni la fiabilité d’un lecteur ni le nombre minimal de vérifications pour toute la séance.

Si le total est impossible, le programme montre les sommes voisines accessibles, de chaque côté quand elles existent. Au-delà de 40 000 sommes distinctes à une étape ou de 150 000 cumulées sur les étapes, le résultat reste inconnu. Relisez quelques lignes ou utilisez une section plus courte avec son propre sous-total. Découper la feuille sans sous-totaux changerait le problème.

Pour reprendre le code, ouvrez le dossier extrait, conservez les exemples à leur place et lancez `node --test tests.cjs` avec Node.js 24. Aucun paquet à installer. Rejouez ensuite les deux parcours de la [notice](README.md#guide-en-français) et rouvrez une copie dans un autre onglet. L’ouverture d’une fiche texte doit être refusée en laissant la colonne intacte. Pour signaler un défaut, fournissez des données fictives, le total, les gestes et l’écart constaté. Gardez les vrais registres privés.

Pour vérifier l’annulation, ouvrez **Pluie mensuelle** en français. Choisissez **A 18,6**, passez en anglais et activez **A 18.6** déjà coché. La relecture indique toujours `18,6`. Un seul appui sur **Undo** doit ramener le nombre de relectures à zéro. Recommencez, enregistrez avant l’annulation et rouvrez ce JSON dans un nouvel onglet. Réactiver la valeur cochée ne doit pas faire apparaître Annuler. Utilisez **Autre valeur** pour saisir `18,60`, puis annulez pour retrouver `18,6`.

## JSON · sous-le-trait/1

```json
["sous-le-trait/1","Test","4",[["I","1","3",""],["II","3","1",""]]]
```

The UTF-8 file contains a single array with the format identifier, title, written total and rows. Each row consists of a label, A, B and the recorded reading, all strings. An empty fourth string means unchecked. A fifth top-level element is reserved for an exact built-in sample. It is rejected if its title, total, labels or copies differ from that sample. Computed results are never imported.

Le fichier UTF-8 contient un tableau avec l’identifiant du format, le titre, le total écrit et les lignes. Chaque ligne contient quatre chaînes, repère, A, B puis relecture. Une relecture vide indique une ligne non contrôlée. Le cinquième élément éventuel du tableau principal désigne un exemple intégré et exige une correspondance exacte de son titre, total, repères et copies. Aucun résultat calculé n’est importé.

| Field / Champ | Limit / Limite |
| --- | --- |
| JSON | 64 KiB / 64 Kio |
| Title / Titre | 72 UTF-16 units / unités UTF-16 |
| Label / Repère | 36 UTF-16 units / unités UTF-16 |
| Rows / Lignes | 1–100 |
| Reading / Lecture | 0–999999.99 |
| Total | 0–99999999.99 |

Give all rows a label or leave all labels empty. Labels need not be unique. Leading zeroes count towards the digit limits. The editor trims ordinary spaces at the edge of a field and accepts a final line break. A pasted field is limited to 12,000 UTF-16 units.

Donnez un repère à chaque ligne ou laissez-les tous vides. Un repère peut se répéter. Les zéros initiaux comptent dans la longueur. L’éditeur retire les espaces ordinaires en bord de champ et admet un retour final. Chaque zone collée est limitée à 12 000 unités UTF-16.
