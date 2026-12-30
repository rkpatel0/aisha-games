/* ------------------------------------------------------------------
   Rainbow Ribbons 🎀 — the levels.

   Each pair is [colour, button, button]. A button written as a number
   sits ON the rim, that many degrees clockwise from the top (0 = top,
   90 = right, 180 = bottom, 270 = left). A button written as [x, y]
   sits inside the table (the table is 100 × 100, centre 50, 50).
   Rocks (drawn as balls of yarn) are [x, y, radius].

   After changing anything here run  node tools/solve.js  — it proves
   every level can be finished and rewrites hints.js.
------------------------------------------------------------------ */
(function (root) {
  const LEVELS = [
    // 1–3: learn to drag, to bend, to go round
    { pairs: [['pink', [30, 36], [70, 36]], ['blue', [30, 64], [70, 64]]] },
    { pairs: [['pink', 0, 180], ['blue', 270, [64, 50]]] },
    { pairs: [['pink', [30, 32], [70, 68]], ['blue', [70, 32], [30, 68]]] },
    // 4–7: three ribbons
    { pairs: [['pink', 315, 45], ['blue', 0, [50, 48]], ['green', 225, 135]] },
    { pairs: [['pink', 270, 90], ['blue', 330, [40, 62]], ['green', 150, [60, 38]]] },
    { pairs: [['pink', [26, 50], [74, 50]], ['blue', [50, 26], [50, 74]]], rocks: [[50, 50, 9]] },
    { pairs: [['pink', 270, [62, 38]], ['blue', 90, [38, 62]], ['green', 0, 180]] },
    // 8–14: four ribbons
    { pairs: [['pink', 300, 240], ['blue', 60, 120], ['green', 0, [50, 66]], ['yellow', 180, [50, 34]]] },
    { pairs: [['pink', [37, 44], 95], ['blue', [35, 63], 135], ['green', 335, 35], ['yellow', 205, [73, 62]]] },
    { pairs: [['pink', 50, [32, 68]], ['blue', [74, 49], [27, 51]], ['green', 235, 260], ['yellow', [32, 34], 155]] },
    { pairs: [['pink', 165, 0], ['blue', [24, 42], [59, 41]], ['green', 260, 240], ['yellow', [54, 60], [40, 29]]] },
    { pairs: [['pink', [64, 27], 295], ['blue', [55, 64], 355], ['green', 40, 175], ['yellow', [29, 62], [43, 26]]] },
    { pairs: [['pink', 75, 15], ['blue', 55, [43, 27]], ['green', [60, 39], [57, 63]], ['yellow', 180, 120]] },
    { pairs: [['pink', 75, 40], ['blue', [70, 57], [34, 31]], ['green', [54, 42], 225], ['yellow', 270, 205]] },
    // 15–22: five ribbons, and sometimes a ball of yarn in the way
    { pairs: [['pink', [55, 65], 250], ['blue', 140, 120], ['green', 335, [34, 58]], ['yellow', 225, [63, 29]], ['purple', [41, 39], 315]] },
    { pairs: [['pink', 75, 235], ['blue', [51, 52], 20], ['green', [42, 36], [62, 38]], ['yellow', 50, [30, 68]], ['purple', 260, 350]] },
    { pairs: [['pink', 25, 260], ['blue', 80, [43, 72]], ['green', 125, [71, 59]], ['yellow', 345, [53, 26]], ['purple', 100, 180]], rocks: [[30, 50, 7]] },
    { pairs: [['pink', 195, 330], ['blue', [45, 72], [68, 33]], ['green', [58, 54], [45, 27]], ['yellow', 45, [28, 43]], ['purple', 75, [74, 63]]] },
    { pairs: [['pink', 230, 320], ['blue', [69, 55], [32, 41]], ['green', 60, 140], ['yellow', [50, 26], 175], ['purple', [34, 61], 260]] },
    { pairs: [['pink', [57, 69], 350], ['blue', 130, 10], ['green', [72, 58], [70, 38]], ['yellow', 230, [33, 62]], ['purple', 250, 195]], rocks: [[50, 48, 7]] },
    { pairs: [['pink', [31, 41], [61, 56]], ['blue', 310, 155], ['green', 110, 85], ['yellow', [25, 58], [50, 41]], ['purple', [52, 79], 20]] },
    { pairs: [['pink', 240, [37, 28]], ['blue', 130, 105], ['green', 0, [28, 58]], ['yellow', 295, [51, 64]], ['purple', 45, 65]] },
    // 23–25: six ribbons
    { pairs: [['pink', 295, 230], ['blue', [33, 41], [60, 26]], ['green', 250, 270], ['yellow', 180, [76, 50]], ['purple', 100, [43, 56]], ['orange', 50, 210]] },
    { pairs: [['pink', 270, [31, 59]], ['blue', [72, 66], 315], ['green', 210, [68, 39]], ['yellow', [50, 53], [48, 74]], ['purple', [51, 34], 175], ['orange', 0, 20]] },
    { pairs: [['pink', [50, 79], [75, 54]], ['blue', [29, 67], [51, 47]], ['green', 220, 200], ['yellow', [32, 32], 110], ['purple', 155, 285], ['orange', 310, 20]] },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.RibbonLevels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
