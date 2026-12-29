# Sous le trait

**Two copies of a register disagree. Which row should you check first?** Paste the two readings and the total written on the original. See which choices still work, then record what you actually read.

[Try the rainfall example](https://pliquartz.github.io/sous-le-trait/#en) · [Essayer en français](https://pliquartz.github.io/sous-le-trait/) · [Download ZIP](https://github.com/PliQuartz/sous-le-trait/releases/download/v1.0.0/sous-le-trait-1.0.0.zip)

[Guide en français](#guide-en-français) · [Method and tests](CALCUL.md)

Extract the whole folder and open [index.html](index.html) in a modern browser. Choose **EN** for English. No setup, account or server required.

![Two different combinations reach 448.5 mm. The February handwriting reads 18.6.](apercu.png)

## Try both sheets

1. **Monthly rainfall.** Copy B adds up to 448.5 mm. Choose **Compare two possibilities** to see how February and June can compensate for each other. Close the comparison. Read the sample handwriting for February and choose **A 18.6**. Only one column remains. June is now inferred as 42.9. You have checked just one row.
2. **Examples → Seed packet count.** If prompted, replace the previous example. Neither copy nor any mix of them gives 568. The nearest sums are 567 and 569. Inspect row 04, batch D. Both copies say 12. The sample shows 15. Choose **Another value**, enter 15 and record it. Four combinations remain. Check batches O and F against their fragments. You should end with 18 values adding up to 568.

The examples and handwriting are fictional. On your own data, keep the original document at hand. A matching total can hide mistakes, and the written total itself can be wrong.

## Use your own column

- Choose **New column**. Enter the written total separately. Keep A and B in the same order and units. The tool pairs rows by position even when labels repeat.
- Type one value per line in each field. Or paste a spreadsheet block into A with B and labels empty. Use two tab-separated columns A and B, or three in the order label, A, B. Leave out the header and total row. Choose **Separate columns** to inspect the split, then **Compare**.
- Select any row. On the keyboard, use the up and down keys on a row number and Enter to move to the review controls. Mark a value only after consulting the original. **Remove check** restores both options. **Undo** reverses the latest check or removal.
- Try a separate case with the four lines of [rubans.tsv](exemples/rubans.tsv), total **17.75**. Two combinations fit. Check **Brume** as 7.05. The second row must then be 3.45 if the total is right. Remove one entry from B and compare again to test the refusal.

Use 1–100 rows, zero or positive values with up to 6 digits before the decimal point and up to 2 after it, and up to 8 digits before the point in the total. A decimal comma works too. No signs, thousands separators, blank rows, formulas or units. A calculation limit is reported separately from an impossible total.

## Keep or share a review

**Save a copy** requests a JSON download. Verify that the file is on your device. In a fresh tab use **Open**, inspect the contents and confirm. Both copies, the total, labels and recorded readings survive. The tool recalculates the result. Undo history, the active row and unfinished forms stay in the old tab. Editing the source rows or their labels requires clearing checks. Changing only the title or total keeps them.

**Checked** means a reading was recorded. The file does not say who checked the row. **Match** means both copies agree. **Inferred** depends on the written total and the recorded readings. If the total is wrong, the only possible column can still be wrong.

Choosing a checked value again leaves the original digits, decimal separator and undo history intact, even after switching languages. Use **Another value** to change how a number is written, for example from `0` to `0.00`.

**Export** gives a plain-text review sheet at any stage. With exactly one combination, you can also get a column of numbers for a spreadsheet. Check inferred readings before using them. Only the JSON file can be reopened as a project.

Use a local copy for private material. The app makes no network requests for your data, sets no cookies and does not save automatically. Downloads contain the entries in plain text. Browser warnings can be skipped, especially on mobile. Save before leaving. Reloading or going back can restart the rainfall example. Use **Open** with your saved file to resume. Close the tab and remove any copies you no longer need.

## Guide en français

[Essayer sur la pluie de février](https://pliquartz.github.io/sous-le-trait/) · [Télécharger le ZIP](https://github.com/PliQuartz/sous-le-trait/releases/download/v1.0.0/sous-le-trait-1.0.0.zip)

**Deux copies du même registre donnent des chiffres différents. Quelle ligne faut-il relire en premier ?** Extrayez tout le dossier et ouvrez [index.html](index.html). Le calcul fonctionne hors ligne, sans compte ni installation.

### Deux essais

1. **Pluie mensuelle.** La copie B donne bien 448,5 mm. Ouvrez **Comparer deux possibilités**. Les écarts de février et de juin peuvent se compenser. Fermez la comparaison, lisez le fragment fictif de février puis choisissez **A 18,6**. Une seule colonne reste possible. Juin vaut alors 42,9 si le total est juste. Une seule ligne porte la mention « Relu ».
2. **Exemples → Stock de sachets.** Remplacez l’exemple précédent si demandé. Les combinaisons passent de 567 à 569 sans atteindre 568. Ouvrez la ligne 04, lot D. Les deux copies indiquent 12. Le fragment porte 15. Utilisez **Autre valeur**, indiquez 15 et validez. Il reste quatre combinaisons. Relisez ensuite les lots O et F sur leurs fragments. Les 18 valeurs obtenues doivent donner 568.

Les registres et les dessins sont fictifs. Pour vos données, gardez l’original à portée de main. Un total exact peut masquer une erreur. Le total écrit peut lui-même être faux.

### Vos données

- Ouvrez **Nouvelle colonne**. Saisissez à part le total porté sur la feuille. Vérifiez l’ordre et les unités. Les lignes correspondent par position, même si un repère se répète.
- Tapez un nombre par ligne dans A puis dans B. Ou collez un bloc de tableur dans A, en laissant B et les repères vides. Utilisez deux colonnes séparées par des tabulations dans l’ordre A, B ou trois dans l’ordre repère, A, B. Retirez les en-têtes et le total. **Séparer les colonnes** permet de vérifier le découpage avant **Comparer**.
- Choisissez une ligne. Au clavier, sur un numéro de ligne, utilisez les flèches haut et bas puis Entrée pour rejoindre la relecture. Notez uniquement ce que vous retrouvez sur l’original. **Retirer la relecture** rétablit les deux choix. **Annuler** revient sur la dernière relecture ou son retrait.
- Pour changer de cas, collez les quatre lignes de [rubans.tsv](exemples/rubans.tsv), avec **17,75** comme total. Deux combinaisons conviennent. En retenant 7,05 pour Brume, on déduit 3,45 pour Sable. Supprimez ensuite une entrée dans B pour vérifier le refus.

De 1 à 100 lignes, valeurs positives ou nulles, jusqu’à 6 chiffres avant la virgule par valeur et 8 pour le total, au plus 2 décimales. Le point est également admis. Sans signe, séparateur de milliers, ligne vide, formule ni unité. Si le calcul s’interrompt, le nombre de combinaisons reste inconnu.

### Reprendre et transmettre

**Enregistrer** demande le téléchargement d’une copie JSON. Vérifiez la présence du fichier. Dans un nouvel onglet, utilisez **Ouvrir**, contrôlez le contenu et confirmez. Vous retrouvez A, B, les repères, le total et les relectures enregistrées. Le résultat est recalculé. Les formulaires inachevés, la ligne active et l’historique d’annulation restent dans l’ancien onglet. Modifier les lignes ou leurs repères nécessite de retirer les relectures. Changer seulement le titre ou le total les conserve.

**Relu** indique qu’une relecture a été notée. Le fichier ne dit pas qui a relu la ligne. **Accord** signifie que les deux copies concordent. **Déduit** indique que le total écrit et les relectures imposent cette valeur. Si le total est faux, la seule colonne possible peut aussi être fausse.

Choisir à nouveau une case cochée conserve les chiffres, le séparateur et l’historique d’annulation, même après un changement de langue. Utilisez **Autre valeur** pour changer l’écriture d’un nombre, par exemple de `0` à `0,00`.

**Exporter** donne une fiche en texte brut à toute étape. Avec une combinaison unique, vous pouvez également récupérer la colonne de nombres pour un tableur. Contrôlez les chiffres déduits avant utilisation. Seul le JSON permet la reprise.

Pour des données privées, utilisez le dossier local. Le programme ne transmet aucune saisie et ne dépose ni cookie ni sauvegarde automatique. Les fichiers téléchargés contiennent les données en clair. L’avertissement avant départ dépend du navigateur et peut manquer, surtout sur téléphone. Gardez une copie avant de partir. Recharger la page ou revenir en arrière peut relancer l’exemple de pluie. Utilisez **Ouvrir** avec votre fichier pour reprendre. Fermez l’onglet et supprimez les copies devenues inutiles.

[Calcul et essais](CALCUL.md) · [Pluie en anglais](exemples/rain.json) · [Sachets après relecture du lot D](exemples/sachets-lot-d.json)

## Retour d’expérience · Feedback

[Signaler un problème · Report a problem](https://github.com/PliQuartz/sous-le-trait/issues)

Indiquez le navigateur, les étapes et le résultat attendu avec de petits nombres fictifs. Gardez vos relevés et fichiers privés.

Please share the browser, steps and expected result with a small made-up example. Keep your records and exported files private.

PliQuartz · [MIT](LICENSE)
