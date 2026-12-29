"use strict";

/* Deux feuillets inventés pour pouvoir contrôler les chiffres sans autre document. */
const Feuillets = (() => {
  const rain = [
    ["64.2", "64.2", "64.2"], ["18.6", "18.8", "18.6"], ["24.1", "24.1", "24.1"],
    ["36.0", "36.0", "36.0"], ["0.0", "0.0", "0.0"], ["42.9", "42.7", "42.9"],
    ["11.7", "11.7", "11.7"], ["27.4", "27.4", "27.4"], ["85.4", "35.4", "35.4"],
    ["76.0", "76.0", "76.0"], ["68.5", "68.5", "68.5"], ["43.7", "43.7", "43.7"]
  ];
  const lots = [
    [14,14,14], [38,38,38], [16,18,18], [12,12,15], [45,45,45], [41,47,41],
    [18,18,18], [20,22,22], [46,46,46], [50,56,56], [21,21,21], [17,17,17],
    [36,36,36], [68,68,68], [88,80,80], [9,9,9], [16,16,16], [8,8,8]
  ];
  const months = {
    fr: "Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre".split(" "),
    en: "January February March April May June July August September October November December".split(" ")
  };
  function example(id, lang) {
    const fr = lang === "fr";
    const number = value => fr ? String(value).replace(".", ",") : String(value);
    const wet = id === "rain", data = wet ? rain : lots;
    const title = wet ? (fr ? "Pluie mensuelle" : "Monthly rainfall")
                      : (fr ? "Stock de sachets" : "Seed packet count");
    const doc = {
      title, total: wet ? number("448.5") : "568", sheet: id + "-" + lang,
      rows: data.map(([a,b], i) => ({
        label: wet ? months[lang][i] : (fr ? "Lot " : "Batch ") + String.fromCharCode(65 + i),
        a: number(a), b: number(b), read: ""
      }))
    };
    return { doc, original: data.map(r => number(r[2])) };
  }
  return { example };
})();
if (typeof module !== "undefined") module.exports = Feuillets;
