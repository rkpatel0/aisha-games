/* ------------------------------------------------------------------
   Rainbow Ribbons 🎀 — the levels.

   Each pair is [colour, button, button]. A button written as a number
   sits ON the rim, that many degrees clockwise from the top (0 = top,
   90 = right, 180 = bottom, 270 = left). A button written as [x, y]
   sits inside the table (the table is 100 × 100, centre 50, 50).
   Rocks (drawn as balls of yarn) are [x, y, radius].
   Colours, in the order they join: pink, blue, green, yellow, purple,
   orange, red.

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
    // 26–31: six ribbons that wind further, and more yarn
    { pairs: [['pink', 305, 120], ['blue', 180, [27, 43]], ['green', 90, 40], ['yellow', [44, 52], 160], ['purple', 345, [70, 38]], ['orange', [29, 69], [75, 60]]] },
    { pairs: [['pink', 335, 310], ['blue', 100, [53, 73]], ['green', [44, 49], [33, 65]], ['yellow', 355, 20], ['purple', 150, 55], ['orange', 170, 275]], rocks: [[69, 39, 9]] },
    { pairs: [['pink', [57, 66], 280], ['blue', 240, [33, 51]], ['green', 125, 215], ['yellow', 0, [77, 50]], ['purple', 30, 75], ['orange', 310, 105]] },
    { pairs: [['pink', [64, 62], 185], ['blue', 290, 60], ['green', 225, 125], ['yellow', 355, 35], ['purple', 160, [35, 52]], ['orange', 245, 270]], rocks: [[45, 33, 6]] },
    { pairs: [['pink', 315, 0], ['blue', [43, 23], 275], ['green', [27, 66], [28, 34]], ['yellow', 80, 165], ['purple', 60, [59, 69]], ['orange', [76, 58], [45, 56]]] },
    { pairs: [['pink', 130, 95], ['blue', 275, 305], ['green', [30, 65], 180], ['yellow', 10, [70, 37]], ['purple', 45, 215], ['orange', 240, 325]], rocks: [[34, 41, 9], [59, 61, 6]] },
    // 32–40: seven ribbons — red joins in, and yarn comes back near the end
    { pairs: [['pink', 120, [40, 53]], ['blue', 195, 175], ['green', 25, 70], ['yellow', 215, [25, 64]], ['purple', 320, 270], ['orange', 340, 0], ['red', [53, 67], [30, 37]]] },
    { pairs: [['pink', 340, [63, 74]], ['blue', 75, [76, 57]], ['green', 210, [27, 57]], ['yellow', 275, [50, 21]], ['purple', 240, [45, 39]], ['orange', [73, 36], [42, 77]], ['red', 165, 125]] },
    { pairs: [['pink', 100, 135], ['blue', 345, 195], ['green', 220, [54, 45]], ['yellow', 50, 175], ['purple', 310, [37, 55]], ['orange', [39, 27], 260], ['red', [69, 32], [65, 67]]] },
    { pairs: [['pink', 145, [54, 23]], ['blue', 200, 170], ['green', 305, 20], ['yellow', 230, 280], ['purple', [70, 42], [53, 61]], ['orange', [75, 63], 40], ['red', 255, [24, 47]]] },
    { pairs: [['pink', 75, [64, 58]], ['blue', [65, 40], 145], ['green', [24, 47], 315], ['yellow', 260, 285], ['purple', 0, 230], ['orange', 205, 20], ['red', [45, 56], [47, 78]]] },
    { pairs: [['pink', [50, 61], [71, 49]], ['blue', 205, [26, 44]], ['green', [66, 72], [49, 37]], ['yellow', 315, [66, 28]], ['purple', 45, 10], ['orange', 100, 70], ['red', 155, 265]], rocks: [[30, 66, 6]] },
    { pairs: [['pink', 195, 270], ['blue', [72, 36], 295], ['green', [56, 64], [31, 42]], ['yellow', [78, 56], 140], ['purple', 165, [51, 31]], ['orange', 120, 65], ['red', 230, [30, 60]]] },
    { pairs: [['pink', 195, 235], ['blue', 135, 60], ['green', 0, 285], ['yellow', [39, 70], [53, 52]], ['purple', 85, [56, 27]], ['orange', 40, 20], ['red', [62, 74], [25, 58]]], rocks: [[74, 54, 6]] },
    { pairs: [['pink', 225, 350], ['blue', [39, 76], 140], ['green', [35, 57], 115], ['yellow', 55, [32, 37]], ['purple', 170, [66, 65]], ['orange', [78, 52], [55, 29]], ['red', 290, 255]] },
    // 41–50: seven ribbons where almost every one has to bend
    { pairs: [['pink', 340, [63, 74]], ['blue', 75, [76, 57]], ['green', 210, [27, 57]], ['yellow', 275, [50, 21]], ['purple', 240, [45, 39]], ['orange', [73, 36], [42, 77]], ['red', 165, 125]] },
    { pairs: [['pink', 65, [33, 36]], ['blue', [61, 62], [51, 40]], ['green', [24, 62], 215], ['yellow', 330, 295], ['purple', 105, 155], ['orange', [73, 37], 260], ['red', 20, 355]] },
    { pairs: [['pink', 145, [54, 23]], ['blue', 200, 170], ['green', 305, 20], ['yellow', 230, 280], ['purple', [70, 42], [53, 61]], ['orange', [75, 63], 40], ['red', 255, [24, 47]]] },
    { pairs: [['pink', 160, [38, 45]], ['blue', 350, 320], ['green', [64, 44], [32, 65]], ['yellow', 15, 180], ['purple', 130, 100], ['orange', 45, [62, 68]], ['red', 225, 285]] },
    { pairs: [['pink', 50, 100], ['blue', 330, 310], ['green', [40, 50], 290], ['yellow', [46, 75], 20], ['purple', 265, [43, 24]], ['orange', 245, [56, 39]], ['red', 125, 195]], rocks: [[66, 66, 6]] },
    { pairs: [['pink', 180, [64, 58]], ['blue', [54, 39], 245], ['green', 335, 355], ['yellow', [36, 73], 280], ['purple', [36, 29], [26, 48]], ['orange', 40, 145], ['red', 100, 80]] },
    { pairs: [['pink', 190, 215], ['blue', 90, [55, 70]], ['green', 110, [31, 66]], ['yellow', [57, 43], 350], ['purple', 290, 15], ['orange', [46, 28], [31, 44]], ['red', 240, 265]] },
    { pairs: [['pink', 95, 150], ['blue', [36, 56], 190], ['green', 0, [75, 43]], ['yellow', [51, 77], 295], ['purple', 255, [56, 53]], ['orange', [40, 38], 225], ['red', 65, 25]] },
    { pairs: [['pink', 75, 35], ['blue', 175, [44, 45]], ['green', [56, 23], [75, 54]], ['yellow', 270, [28, 68]], ['purple', [67, 72], [61, 40]], ['orange', 315, 335], ['red', 130, [24, 46]]] },
    { pairs: [['pink', 195, 270], ['blue', [72, 36], 295], ['green', [56, 64], [31, 42]], ['yellow', [78, 56], 140], ['purple', 165, [51, 31]], ['orange', 120, 65], ['red', 230, [30, 60]]] },
    // 51–60: the trickiest — long ways round, and yarn in the way
    { pairs: [['pink', 295, [38, 41]], ['blue', 200, 155], ['green', 120, [54, 58]], ['yellow', [32, 66], 100], ['purple', 320, 350], ['orange', 30, [57, 24]], ['red', 275, [67, 42]]] },
    { pairs: [['pink', [32, 28], 0], ['blue', [42, 71], [55, 29]], ['green', 80, 105], ['yellow', 125, 335], ['purple', 290, 265], ['orange', 155, [52, 49]], ['red', 175, 235]], rocks: [[74, 58, 7]] },
    { pairs: [['pink', 80, 110], ['blue', [50, 72], [27, 43]], ['green', [54, 42], [66, 61]], ['yellow', 245, 180], ['purple', [32, 72], 205], ['orange', 155, 305], ['red', [71, 30], 345]] },
    { pairs: [['pink', 225, 350], ['blue', [39, 76], 140], ['green', [35, 57], 115], ['yellow', 55, [32, 37]], ['purple', 170, [66, 65]], ['orange', [78, 52], [55, 29]], ['red', 290, 255]] },
    { pairs: [['pink', 50, 70], ['blue', 20, 160], ['green', [67, 62], [36, 70]], ['yellow', 245, [47, 50]], ['purple', 215, [22, 48]], ['orange', 340, [48, 23]], ['red', 120, 95]], rocks: [[70, 34, 7]] },
    { pairs: [['pink', [70, 41], 355], ['blue', 20, [51, 58]], ['green', 90, [69, 69]], ['yellow', [31, 70], 150], ['purple', 50, 300], ['orange', [26, 43], 180], ['red', [46, 39], 240]] },
    { pairs: [['pink', 175, 200], ['blue', 260, 115], ['green', 45, [34, 48]], ['yellow', [61, 30], [42, 27]], ['purple', 305, [43, 67]], ['orange', 70, [66, 55]], ['red', 20, 95]] },
    { pairs: [['pink', 315, [35, 27]], ['blue', 215, 190], ['green', 95, 250], ['yellow', 60, [45, 61]], ['purple', 30, [71, 56]], ['orange', 340, 285], ['red', 170, 145]], rocks: [[58, 30, 6]] },
    { pairs: [['pink', 290, [37, 68]], ['blue', 215, [62, 37]], ['green', 75, 50], ['yellow', 15, [37, 30]], ['purple', [69, 69], 355], ['orange', 265, [25, 48]], ['red', 170, 120]] },
    { pairs: [['pink', 310, 225], ['blue', [38, 25], 185], ['green', [59, 23], [65, 46]], ['yellow', 285, 245], ['purple', 160, [47, 53]], ['orange', [56, 71], 205], ['red', 75, 95]], rocks: [[26, 50, 6]] },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.RibbonLevels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
