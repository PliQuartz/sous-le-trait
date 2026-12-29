"use strict";

/* Les chiffres du feuillet d'essai sont dessinés ici, sans police à installer. */
const Plume = (() => {
  const ink = {
    "0": "M12 3C6-1 0 12 2 20S11 27 14 15 14 0 9 4",
    "1": "M1 10C4 9 10 4 12 1L9 24M5 25L14 24",
    "2": "M1 8C6-2 16-1 14 8C13 13 3 20 1 24 5 22 10 26 16 23",
    "3": "M1 7C4 2 12-1 13 4 15 9 7 12 6 12 14 10 17 16 12 22 9 26 3 26 0 22",
    "4": "M12 1 0 17Q4 17 16 15M12 8 11 26",
    "5": "M15 2 4 3 2 13C8 8 16 11 13 19 10 25 5 27 0 22",
    "6": "M14 2C8 0 1 12 1 19 1 27 11 27 14 18 16 10 8 8 2 16",
    "7": "M0 6 1 2Q6 3 16 2L5 26M4 14 14 13",
    "8": "M7 12C0 7 5 1 10 1 17 1 14 9 8 12-2 17-1 25 6 25 13 25 17 18 7 12Z",
    "9": "M13 4C10-2 2 5 2 11 2 19 12 15 14 5M14 4Q12 20 4 26",
    ",": "M4 23Q5 26 1 30", ".": "M4 24 4.2 24"
  };
  function sample(value, i) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 108 39");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", value);
    let x = 106 - Array.from(value).reduce((n, d) => n + (/\d/.test(d) ? 21 : 10), 0);
    for (const [p, d] of Array.from(value).entries()) {
      const glyph = document.createElementNS(ns, "path");
      glyph.setAttribute("d", ink[d]);
      const rot = ((p + i * 2) % 3 - 1) * 3;
      glyph.setAttribute("transform", "translate(" + x + " " + (4 + (i+p)%3) +
        ") rotate(" + rot + " 8 13) skewX(-7)");
      glyph.setAttribute("stroke-width", String(1.7 + ((i+p)%4) / 10));
      svg.append(glyph);
      x += /\d/.test(d) ? 21 : 10;
    }
    return svg;
  }
  return { sample };
})();
