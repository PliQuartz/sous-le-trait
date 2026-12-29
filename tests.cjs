"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("./calcul.js");
const { example } = require("./exemples.js");
const F = require("./fiche.js");
const input = (a, b = "", total = "4", label = "") =>
  T.fromText({ a, b, label, total, title: "" });
const problem = (code, fn, row) => assert.throws(fn,
  e => e instanceof T.Problem && e.code === code && (row === undefined || row === e.row));

test("Le total ne distingue pas deux permutations qui changent chaque ligne", () => {
  const s = input("1\n3", "3\n1");
  const r = T.analyse(s);
  assert.equal(r.count, 2n);
  assert.equal(r.open, 2);
  assert.equal(r.suggested, 0);
  assert.deepEqual(T.witnesses(s, 1), [[100, 300], [300, 100]]);
  s.rows[0].read = "3";
  const next = T.analyse(s);
  assert.equal(next.count, 1n);
  assert.equal(next.marked, 1);
  assert.equal(next.rows[1].state, "forced");
  assert.equal(next.rows[1].value, 100);
  assert.deepEqual(T.witnesses(s, 1), [[300, 100]]);
  assert.equal(s.rows[0].a, "1");
});

test("Pas de ligne inventée ni de double compte des valeurs identiques", () => {
  const s = input("12\t17\n26\t21\n4\t9\n8\t8,00", "", "50");
  const r = T.analyse(s);
  assert.equal(r.count, 3n);
  assert.deepEqual(r.rows.map(row => row.counts), [[2n,1n],[1n,2n],[2n,1n],[3n]]);
  assert.equal(r.rows[3].state, "same");
  assert.deepEqual(T.witnesses(s, 3), T.witnesses(s, 0));
});

test("Écart impossible entre les bornes, en dessous et au-dessus", () => {
  const s = input("1\n3", "3\n1", "5");
  for (const [total, low, high] of [["5",400,600], ["0",null,200], ["7",600,null]]) {
    s.total = total;
    const r = T.analyse(s);
    assert.equal(r.count, 0n);
    assert.equal(r.below, low);
    assert.equal(r.above, high);
    assert.equal(r.suggested, -1);
    assert.equal(r.rows[0].state, "unknown");
    assert.deepEqual(T.witnesses(s, 0), []);
  }
});

test("Centièmes exacts, zéros et formats des deux copies conservés", () => {
  const s = input(" 0,1 \r\n0.20\r\n0\r\n","00.10\n0,2\n0.00","0,30");
  const r = T.analyse(s);
  assert.equal(r.count, 1n);
  assert.equal(r.different, 0);
  assert.equal(r.sumA, 30);
  assert.equal(r.scale, 2);
  assert.equal(T.decimal(r.sumA, r.scale, "en"), "0.30");
  assert.equal(T.decimal(1, 2, "fr"), "0,01");
  assert.deepEqual(T.load(T.dump(s)), s);
  assert.equal(s.rows[0].b, "00.10");
  const zero = T.analyse(input("0", "0", "0"));
  assert.equal(zero.count, 1n);
  assert.equal(zero.rows[0].value, 0);
});

test("Une case cochée respecte les caractères déjà notés, même pour zéro", () => {
  for (const group of [
    ["0", "0.00", "0,00", "000000,0"],
    ["18.6", "18,6", "18.60", "018,60"],
    ["999999.99", "999999,99"]
  ]) {
    for (const value of group) {
      assert.deepEqual(F.choice("", value), { chosen: false, reading: value });
      for (const read of group) {
        const doc = input(value, "3", value);
        doc.rows[0].read = read;
        const saved = T.dump(doc);
        const reopened = T.load(saved);
        const choice = F.choice(reopened.rows[0].read, value);
        assert.deepEqual(choice, { chosen: true, reading: read });
        reopened.rows[0].read = choice.reading;
        assert.equal(T.dump(reopened), saved);
        assert.equal(T.analyse(reopened).marked, 1);
      }
    }
  }
  assert.deepEqual(F.choice("0,00", "0.01"), { chosen: false, reading: "0.01" });
  assert.deepEqual(F.choice("1", "0"), { chosen: false, reading: "0" });
});

test("Pluie dans les deux langues, le second choix ne remplace pas février", () => {
  for (const lang of ["fr", "en"]) {
    const before = example("rain", lang).doc.rows[1];
    const translated = example("rain", lang === "fr" ? "en" : "fr").doc;
    const row = translated.rows[1];
    assert.notEqual(before.a, row.a);
    row.read = F.choice("", before.a).reading;
    const saved = T.dump(translated);
    row.read = F.choice(row.read, row.a).reading;
    assert.equal(T.dump(translated), saved);
    assert.equal(row.read, before.a);
    assert.equal(T.analyse(translated).marked, 1);
    assert.equal(F.choice(row.read, row.b).reading, row.b);
  }
});

test("Le fichier garde la relecture sans en désigner l’auteur", () => {
  const doc = T.load('["sous-le-trait/1","Lot transmis","3",[["Blanc","1","2","1"],["Vert","2","1",""]]]');
  const r = T.analyse(doc);
  assert.equal(r.marked, 1);
  assert.deepEqual(r.rows.map(row => row.state), ["read", "forced"]);
  for (const lang of ["fr", "en"]) {
    const words = F.words(lang), text = words.recorded(doc.rows[0].read);
    assert.ok(text.startsWith(lang === "fr" ? "Relecture enregistrée · 1." : "Recorded reading · 1."));
    assert.match(words.definitions.read, /qui a relu|who checked/);
    assert.ok(F.report(doc, lang).includes(lang === "fr"
      ? "Relu = une relecture est enregistrée. Le fichier ne dit pas qui a relu la ligne."
      : "Checked = a reading was recorded. The file does not say who checked the row."));
    assert.doesNotMatch([text, ...Object.values(words.definitions), F.report(doc, lang)].join("\n"),
      /\b(vous|vos|votre|you|your)\b/i);
  }
});

test("Pigments, le mauvais total change Lin sans créer de relecture", () => {
  const doc = input("Mauve\t17,20\t17,00\nOcre\t10,25\t10,35\nBleu\t19,99\t19,89\nLin\t5,10\t5,00\nGris\t2\t2,00", "", "54,34");
  doc.rows[1].read = "10,35";
  doc.rows[2].read = "19,89";
  for (const [total, lin] of [["54,34", "5,10"], ["54,24", "5,00"]]) {
    doc.total = total;
    const r = T.analyse(T.load(T.dump(doc)));
    assert.equal(r.count, 1n);
    assert.equal(r.marked, 2);
    assert.deepEqual(r.rows.map(row => row.state), ["forced", "read", "read", "forced", "same"]);
    assert.equal(F.column(doc, "fr"), "17,00\n10,35\n19,89\n" + lin + "\n2,00\n");
    assert.equal(F.column(doc, "en"), F.column(doc, "fr").replaceAll(",", "."));
    assert.ok(F.report(doc, "fr").includes("Déduit " + lin));
    assert.ok(F.report(doc, "en").includes("Inferred " + lin.replace(",", ".")));
  }
});

test("La troisième lecture prime même si elle rend la somme impossible", () => {
  const s = input("1\n2","1\n3");
  s.rows[0].read = "0";
  const r = T.analyse(s);
  assert.equal(r.count, 0n);
  assert.equal(r.marked, 1);
  assert.equal(r.rows[0].value, 0);
  assert.equal(r.rows[0].state, "read");
  assert.equal(T.load(T.dump(s)).rows[0].read, "0");
  s.rows[0].read = "";
  assert.equal(T.analyse(s).count, 1n);
});

for (const lang of ["fr","en"]) {
  test("Pluie · " + lang + " · B donne le total mais ne reproduit pas la feuille", () => {
    const { doc, original } = example("rain", lang);
    const r = T.analyse(doc);
    assert.deepEqual([r.count, r.sumA, r.sumB, r.target, r.suggested], [2n,49850,44850,44850,1]);
    assert.equal(r.rows[8].value, 3540);
    assert.equal(r.rows[8].state, "forced");
    assert.equal(r.rows[5].state, "open");
    assert.equal(T.witnesses(doc, 1).length, 2);
    doc.rows[1].read = original[1];
    const next = T.analyse(doc);
    assert.equal(next.count, 1n);
    assert.deepEqual(next.example, original.map(s => T.amount(s)));
    assert.equal(next.rows[5].state, "forced");
    assert.equal(next.rows[5].value, 4290);
  });
  test("Sachets · " + lang + " · accord faux puis relecture et ordre des priorités", () => {
    const { doc, original } = example("lots", lang);
    const r = T.analyse(doc);
    assert.deepEqual([r.count, r.below, r.above], [0n,56700,56900]);
    doc.rows[3].read = original[3];
    const next = T.analyse(doc);
    assert.equal(next.count, 4n);
    assert.equal(next.suggested, 14);
    assert.deepEqual(next.rows[14].counts, [2n,2n]);
    doc.rows[14].read = original[14];
    const third = T.analyse(doc);
    assert.equal(third.count, 2n);
    assert.equal(third.suggested, 5);
    doc.rows[5].read = original[5];
    const last = T.analyse(doc);
    assert.equal(last.count, 1n);
    assert.deepEqual(last.example, original.map(s => T.amount(s)));
    assert.deepEqual(T.load(T.dump(doc)), doc);
  });
}

test("Les libellés peuvent se répéter. L’ordre et les lectures seules identifient les lignes", () => {
  const a = input("Pin\t2\t1\r\nPin\t3\t2\r\n");
  const b = input("2\n3", "1\n2", "4", "Pin\nPin");
  assert.deepEqual(a, b);
  b.rows[0].read = "1";
  b.total = "3";
  assert.equal(T.sameRows(a, b), true);
  b.rows.reverse();
  assert.equal(T.sameRows(a, b), false);
});

test("Refus des lignes perdues et colonnes mêlées", () => {
  problem("size", () => input("", "1"));
  problem("pairs", () => input("1\n2", "2"));
  problem("columns", () => input("1\t2\n3"), 2);
  problem("columns", () => input("1\t2\t3\t4"));
  problem("mixed", () => input("1\t2", "3"));
  problem("mixed", () => input("1", "2\t3"));
  problem("empty", () => input("1\n\n2", "3\n4\n5"), 2);
  problem("empty", () => input("1\t\n2\t1"), 1);
  problem("tags", () => input("1\n2", "3\n4", "4", "x"));
  problem("labels", () => input("1\n2", "3\n4", "4", "x\n \n"), 2);
  problem("pairs", () => input("1\n\n", "1"));
  problem("control", () => input("1","1","1","x\u202ey"));
  problem("length", () => input("1","1","1","X".repeat(37)));
});

test("Aucun arrondi, séparateur de milliers ou conversion implicite", () => {
  for (const v of ["-1","+1","1e4","0x10","10.","1.234","1,000","1234567",".1",
                   "1 000","1\u00a0000","0,2.1","1;3","\r","NaN","x","1\n","1\u200e"]) {
    problem("number", () => T.amount(v));
  }
  problem("empty", () => T.amount(""));
  assert.equal(T.amount("999999.99"), 99999999);
  assert.equal(T.amount("99999999,99","total"), 9999999999);
  problem("number", () => T.amount("100000000","total"));
});

test("Le format de reprise exclut tout objet, champ supplémentaire et état calculé", () => {
  const doc = example("lots","fr").doc;
  const ok = T.dump(doc);
  for (const text of ["", "{}", "[[]]", ok + "x", ok.replace("/1", "/2"), ok.replace("[[", "[[false,"),
                      ok.replace('"14"', "14"), ok.replace('"14"', '{"v":"14","v":"15"}'),
                      '["sous-le-trait/1","","0",[["","0","0","",0]]]']) {
    problem("format", () => T.load(text));
  }
  problem("bytes", () => T.load("é".repeat(33000)));
  problem("number", () => T.load(ok.replace('"14"', '"12.345"')));
  problem("control", () => T.load(ok.replace("Lot A", "Lot\\nA")));
  problem("control", () => T.load(ok.replace("Lot A", "\\ud800")));
  assert.equal(T.dump(doc), ok);
});

test("L’exemple n'est joint qu'aux lectures qui lui correspondent", () => {
  const s = example("rain","en").doc;
  const text = T.dump(s);
  assert.equal(T.load(text).sheet, "rain-en");
  problem("fixture", () => T.load(text.replace("64.2","64.3")));
  problem("fixture", () => T.load(text.replace("rain-en","lots-fr")));
  problem("format", () => T.load(text.replace("rain-en","other")));
  problem("format", () => T.load(text.replace('"rain-en"', "null")));
  problem("length", () => input("1".repeat(12001), "1"));
});

test("Une seule colonne numérique, seulement après arbitrage", () => {
  const doc = input("Nord\t0,10\t0,20\nSud\t0.20\t0.10", "", "0,30");
  assert.throws(() => F.column(doc, "fr"), /ambiguous/);
  const first = F.report(doc,"fr");
  assert.match(first, /Nord +\| +A 0,10 +B 0,20/);
  assert.match(first, /À départager/);
  assert.match(first, /2 combinaisons/);
  doc.rows[0].read = "0.1";
  assert.equal(F.column(doc,"en"), "0.10\n0.20\n");
  assert.equal(F.column(doc,"fr"), "0,10\n0,20\n");
  const final = F.report(doc,"en");
  assert.match(final, /Checked 0\.1/);
  assert.match(final, /Inferred 0\.20/);
  assert.match(final, /A 0,10 +B 0,20/);
  doc.total = "25";
  assert.throws(() => F.column(doc,"fr"), /ambiguous/);
  assert.match(F.report(doc,"en"), /No exact match/);
});

test("Exemples du dossier et cas de transfert sur quatre longueurs", () => {
  const read = name => require("node:fs").readFileSync(require("node:path").join(__dirname,"exemples",name),"utf8");
  assert.deepEqual(T.load(read("rain.json")),example("rain","en").doc);
  const partial = T.load(read("sachets-lot-d.json"));
  assert.equal(T.analyse(partial).count,4n);
  assert.equal(partial.rows[3].read,"15");
  const doc = input(read("rubans.tsv"),"","17,75");
  const r = T.analyse(doc);
  assert.equal(r.count,2n);
  assert.equal(r.suggested,0);
  assert.equal(r.rows[3].value,200);
  doc.rows[0].read="7,05";
  assert.equal(F.column(doc,"fr"),"7,05\n3,45\n5,25\n2,00\n");
});

test("Les 100 relectures et le nombre exact de combinaisons restent distincts", () => {
  const repeated = v => Array(100).fill(v).join("\n");
  const doc = input(repeated("0"), repeated("1"), "50");
  const r = T.analyse(doc);
  assert.equal(r.count, 100891344545564193334812497256n);
  assert.equal(r.open, 100);
  assert.equal(r.suggested, 0);
  const big = input(repeated("999999,99"), repeated("999999,99"), "99999999");
  assert.equal(T.analyse(big).count, 1n);
  big.rows.forEach(r => { r.read = "1.1"; r.label = "例".repeat(36); });
  big.title = "測".repeat(72);
  assert.deepEqual(T.load(T.dump(big)), big);
  problem("size", () => input(repeated("0") + "\n0", "1"));
});

test("Une limite de calcul ne devient jamais zéro, et une relecture peut la lever", () => {
  const values = Array.from({ length: 17 }, (_,i) => String(2 ** i));
  const doc = input(values.join("\n"), values.map(()=>"0").join("\n"), "3");
  const r = T.analyse(doc);
  assert.equal(r.count, null);
  assert.equal(r.rows[0].counts, null);
  assert.equal(r.suggested, -1);
  assert.deepEqual(T.witnesses(doc, 0), []);
  doc.rows[0].read = "1";
  doc.rows[1].read = "2";
  assert.equal(T.analyse(doc).count, 1n);
});
