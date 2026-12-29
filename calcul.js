"use strict";

/* Une ligne représente une seule quantité. Tous les montants restent en centièmes. */
const Trait = ((sheets) => {
  const LIMITS = Object.freeze({
    rows: 100, title: 72, label: 36, bytes: 65536, field: 12000,
    step: 40000, states: 150000
  });
  const FORMAT = "sous-le-trait/1";
  class Problem extends Error {
    constructor(code, field = "", row = 0, more = []) {
      super(code);
      Object.assign(this, { code, field, row, more });
    }
  }
  function need(ok, ...args) {
    if (!ok) throw new Problem(...args);
  }
  function amount(text, field = "read", row = 0) {
    need(typeof text === "string", "format");
    const syntax = field === "total" ? /^\d{1,8}([.,]\d{1,2})?$/ : /^\d{1,6}([.,]\d{1,2})?$/;
    need(text !== "", "empty", field, row);
    need(syntax.test(text), "number", field, row);
    const [whole, fraction = ""] = text.split(/[.,]/);
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }
  function label(text, field, row = 0) {
    need(typeof text === "string", "format");
    // Ni changement de ligne, ni contrôle de direction invisible dans un relevé.
    need(text === text.trim() &&
      !/[\p{Cc}\p{Cs}\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/u.test(text),
      "control", field, row);
    need(text.length <= LIMITS[field], "length", field, row, [LIMITS[field]]);
  }
  function validate(doc) {
    need(doc && typeof doc === "object" && Array.isArray(doc.rows), "format");
    label(doc.title, "title");
    amount(doc.total, "total");
    need(doc.rows.length > 0 && doc.rows.length <= LIMITS.rows, "size", "a");
    const named = doc.rows.some(r => !!r?.label);
    for (let i = 0; i < doc.rows.length; i++) {
      const r = doc.rows[i];
      need(r && typeof r === "object", "format");
      const n = i + 1;
      label(r.label, "label", n);
      need(!!r.label === named, "labels", "label", n);
      amount(r.a, "a", n);
      amount(r.b, "b", n);
      if (r.read !== "") amount(r.read, "read", n);
    }
    // Ne jamais associer le dessin d'une autre feuille à des données modifiées.
    if ("sheet" in doc) {
      need(typeof doc.sheet === "string" && /^(rain|lots)-(fr|en)$/.test(doc.sheet), "format");
      const fixture = sheets.example(...doc.sheet.split("-")).doc;
      need(doc.title === fixture.title && doc.total === fixture.total && sameRows(doc, fixture), "fixture");
    }
    return doc;
  }
  function lines(text) {
    if (text === "") return [];
    return text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  }
  function block(text) {
    const rows = lines(text).map(line => line.split("\t"));
    const width = rows[0]?.length;
    need(width === 2 || width === 3, "columns", "a", 1);
    const a = [], b = [], label = [];
    rows.forEach((r, i) => {
      need(r.length === width, "columns", "a", i + 1);
      if (width === 3) label.push(r[0]);
      a.push(r[width - 2]);
      b.push(r[width - 1]);
    });
    return { a, b, label };
  }
  function fromText({ title, total, a, b, label }) {
    for (const [key, value] of Object.entries({title, total, a, b, label})) {
      need(value.length <= LIMITS.field, "length", key, 0, [LIMITS.field]);
    }
    let data;
    if (a.includes("\t")) {
      need(!b && !label, "mixed", "a");
      data = block(a);
    } else {
      need(!b.includes("\t") && !label.includes("\t"), "mixed", b.includes("\t") ? "b" : "label");
      data = { a: lines(a), b: lines(b), label: lines(label) };
    }
    const n = data.a.length;
    need(n > 0 && n <= LIMITS.rows, "size", "a");
    need(data.b.length === n, "pairs", "b", 0, [n, data.b.length]);
    need(!data.label.length || data.label.length === n, "tags", "label", 0, [n, data.label.length]);
    // Seuls les espaces ordinaires extérieurs des champs collés sont retirés.
    const trim = s => s.replace(/^ +| +$/g, "");
    return validate({
      title: trim(title), total: trim(total),
      rows: data.a.map((x, i) => ({
        a: trim(x), b: trim(data.b[i]), label: trim(data.label[i] || ""), read: ""
      }))
    });
  }
  function sameRows(a, b) {
    return a.rows.length === b.rows.length && a.rows.every((r, i) =>
      ["label", "a", "b"].every(k => r[k] === b.rows[i][k]));
  }

  // Schéma positionnel fermé. Aucun objet fourni par le fichier n'est accepté.
  function dump(doc) {
    validate(doc);
    const fields = [FORMAT, doc.title, doc.total, doc.rows.map(r => [r.label, r.a, r.b, r.read])];
    if (doc.sheet) fields.push(doc.sheet);
    return JSON.stringify(fields) + "\n";
  }
  function load(text) {
    need(typeof text === "string" && new TextEncoder().encode(text).length <= LIMITS.bytes, "bytes");
    let d;
    try { d = JSON.parse(text); } catch { throw new Problem("format"); }
    need(Array.isArray(d) && (d.length === 4 || d.length === 5) &&
      d[0] === FORMAT && Array.isArray(d[3]), "format");
    const rows = d[3].map(r => {
      need(Array.isArray(r) && r.length === 4 && r.every(s => typeof s === "string"), "format");
      return { label: r[0], a: r[1], b: r[2], read: r[3] };
    });
    const doc = { title: d[1], total: d[2], rows };
    if (d.length === 5) doc.sheet = d[4];
    return validate(doc);
  }

  function analyse(doc) {
    validate(doc);
    let scale = 0;
    const units = s => {
      scale = Math.max(scale, s.split(/[.,]/)[1]?.length || 0);
      return amount(s, "total");
    };
    const target = units(doc.total);
    let sumA = 0, sumB = 0, marked = 0, different = 0;
    const rows = doc.rows.map(r => {
      const a = units(r.a), b = units(r.b);
      sumA += a;
      sumB += b;
      if (r.read) marked++;
      if (a !== b) different++;
      const choices = r.read ? [units(r.read)] : a === b ? [a] : [a, b];
      return {
        choices, counts: null,
        state: r.read ? "read" : a === b ? "same" : "unknown",
        value: choices.length === 1 ? choices[0] : null
      };
    });
    const result = {
      target, sumA, sumB, scale, different, marked, rows,
      count: null, below: null, above: null, suggested: -1,
      forced: 0, open: 0, example: null
    };
    // Le tableau i décrit toutes les sommes des lignes i à la dernière.
    // Si l'une des deux bornes est franchie, on ne donne aucun décompte partiel.
    const tails = new Array(rows.length + 1);
    tails[rows.length] = new Map([[0, 1n]]);
    let size = 1;
    for (let i = rows.length - 1; i >= 0; i--) {
      const here = new Map();
      for (const v of rows[i].choices) {
        for (const [s, ways] of tails[i + 1]) {
          const next = s + v;
          here.set(next, (here.get(next) || 0n) + ways);
          if (here.size > LIMITS.step || size + here.size > LIMITS.states) return result;
        }
      }
      tails[i] = here;
      size += here.size;
    }

    result.count = tails[0].get(target) || 0n;
    if (!result.count) {
      for (const s of tails[0].keys()) {
        if (s < target && (result.below === null || s > result.below)) result.below = s;
        if (s > target && (result.above === null || s < result.above)) result.above = s;
      }
      return result;
    }

    // Parcourir seulement les préfixes qui peuvent encore atteindre le total.
    let prefixes = new Map([[target, 1n]]);
    let remaining = target, best = 0n;
    result.example = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], suffix = tails[i + 1];
      const next = new Map();
      row.counts = row.choices.map(v => {
        let ways = 0n;
        for (const [left, before] of prefixes) {
          const rem = left - v, after = suffix.get(rem);
          if (after) {
            ways += before * after;
            next.set(rem, (next.get(rem) || 0n) + before);
          }
        }
        return ways;
      });
      prefixes = next;
      const chosen = row.choices.find(v => suffix.has(remaining - v));
      result.example.push(chosen);
      remaining -= chosen;
      if (row.choices.length === 1) continue;
      const [x, y] = row.counts;
      if (x && y) {
        result.open++;
        row.state = "open";
        // Préférer la ligne dont la lecture laisserait le moins de possibilités au pire.
        const small = x < y ? x : y;
        if (small > best) {
          best = small;
          result.suggested = i;
        }
      } else {
        result.forced++;
        row.state = "forced";
        row.value = row.choices[x ? 0 : 1];
      }
    }
    return result;
  }

  // Expliquer un désaccord par deux colonnes entières qui reproduisent le total.
  function witnesses(doc, i) {
    const result = analyse(doc);
    if (!result.example) return [];
    if (result.count === 1n) return [result.example];
    if (result.rows[i]?.state !== "open") i = result.suggested;
    return ["a", "b"].map(k => {
      const rows = doc.rows.slice();
      rows[i] = { ...rows[i], read: rows[i][k] };
      return analyse({ ...doc, rows }).example;
    });
  }
  function decimal(cents, scale, lang) {
    const left = String(Math.floor(cents / 100));
    if (!scale) return left;
    return left + (lang === "fr" ? "," : ".") + String(cents % 100).padStart(2, "0").slice(0, scale);
  }
  return Object.freeze({
    LIMITS, Problem, amount, validate, lines, block, fromText, sameRows, dump, load,
    analyse, witnesses, decimal
  });
})(typeof module !== "undefined" ? require("./exemples.js") : Feuillets);
if (typeof module !== "undefined") module.exports = Trait;
