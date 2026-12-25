/* SECTOR ZERO — world layouts (3 maps), terrain chunk renderer, lazy damage baking, cover & collision helpers */
window.FL = window.FL || {};
(function () {
  const U = FL.U, G = FL.Gfx, M = FL.Models;
  const W = FL.World = {};
  const TILT = FL.TILT = 0.62, ZS = FL.ZS = 0.74;
  const S = W.S = 2, CH = W.CH = 512;
  W.MW = 2400; W.MH = 2000;
  W.RIVER_HW = 30;
  W.currentMap = 'crossroads';

  const PAL = M.PAL;

  const BLD_HP = {
    tent: 110, watch: 140, fueltank: 165, house: 215, watertower: 230,
    silo: 255, barn: 315, warehouse: 390, factory: 430, hall: 490, bunker: 820,
  };

  /* ---------------- 3 tactical maps ---------------- */
  W.MAPS = {
    crossroads: {
      id: 'crossroads',
      roads: [
        { main: true, w: 25, pts: [[470, 1740], [515, 1610], [555, 1480], [590, 1345], [620, 1200], [770, 1140], [940, 1075], [1090, 1030], [1235, 1015]] },
        { main: true, w: 23, pts: [[1235, 1015], [1420, 1040], [1570, 1090], [1720, 1175], [1860, 1220]] },
        { main: false, w: 19, pts: [[1235, 1015], [1265, 1210], [1260, 1440], [1120, 1600], [860, 1700], [620, 1735], [470, 1740]] },
        { main: true, w: 21, pts: [[1235, 1015], [1195, 880], [1163, 740], [1163, 672], [1160, 560], [1250, 470], [1470, 395], [1700, 330], [1930, 275]] },
        { main: false, w: 19, pts: [[1860, 1220], [2000, 1180], [2100, 1040], [2145, 850], [2152, 700], [2152, 597], [2150, 480], [2070, 370], [1930, 275]] },
      ],
      river: [[-60, 935], [220, 885], [430, 815], [640, 748], [860, 772], [1040, 752], [1163, 672], [1330, 690], [1520, 700], [1700, 642], [1880, 612], [2060, 622], [2152, 597], [2300, 548], [2470, 560]],
      bridges: [
        { id: 'br1', x: 1163, y: 672, ang: -Math.PI / 2 },
        { id: 'br2', x: 2152, y: 597, ang: -Math.PI / 2 },
      ],
      rail: [[-40, 1520], [420, 1515], [820, 1465], [1180, 1400], [1500, 1345], [1700, 1325], [1880, 1310], [2100, 1280], [2440, 1190]],
      fields: [
        { tone: '#e1e9f1', pts: [[770, 1600], [1150, 1650], [1100, 1900], [740, 1860]] },
        { tone: '#f2f6fa', pts: [[1340, 1580], [1780, 1640], [1820, 1900], [1380, 1870]] },
        { tone: '#e2eaf1', pts: [[80, 1080], [380, 1050], [420, 1370], [110, 1430]] },
        { tone: '#f3f7fa', pts: [[800, 1150], [1050, 1180], [1030, 1330], [790, 1300]] },
        { tone: '#e3ebf2', pts: [[1440, 790], [1700, 760], [1730, 960], [1470, 985]] },
        { tone: '#f0f5f9', pts: [[250, 380], [620, 430], [660, 700], [290, 660]] },
        { tone: '#e2eaf1', pts: [[1310, 190], [1650, 230], [1610, 480], [1340, 430]] },
        { tone: '#e4ecf3', pts: [[1960, 1380], [2310, 1340], [2360, 1720], [1990, 1770]] },
        { tone: '#eff4f8', pts: [[1960, 760], [2320, 740], [2350, 1080], [1980, 1100]] },
      ],
      towns: [
        { id: 'A', x: 620, y: 1200, r: 140, nameKey: 'townA' },
        { id: 'B', x: 1235, y: 1015, r: 152, nameKey: 'townB' },
        { id: 'C', x: 1860, y: 1220, r: 140, nameKey: 'townC' },
      ],
      hq: {
        p: { x: 470, y: 1740, flag: { x: 455, y: 1732 }, spawn: { x: 552, y: 1650, ang: -1.25 }, name: 'ALPHA' },
        e: { x: 1930, y: 280, flag: { x: 1948, y: 292 }, spawn: { x: 1900, y: 352, ang: -1.5 }, name: 'BRAVO' },
      },
      supplySpots: [[760, 1420], [960, 1240], [980, 1500], [1090, 880], [1530, 840], [1540, 1240], [1670, 1035], [1900, 1470], [650, 1020], [2080, 1310], [1310, 800], [840, 560], [1300, 440], [360, 1480], [1500, 1700], [800, 1780]],
      buildings: [
        { t: 'bunker', x: 535, y: 1795, w: 74, d: 44, h: 15, ang: 0.1, team: 'p' },
        { t: 'tent', x: 385, y: 1755, w: 52, d: 32, ang: 0.2, team: 'p' },
        { t: 'tent', x: 398, y: 1848, w: 50, d: 30, ang: -0.2, team: 'p' },
        { t: 'tent', x: 330, y: 1672, w: 46, d: 30, ang: 0.5, team: 'p' },
        { t: 'watch', x: 618, y: 1766, w: 16, d: 16, h: 25, ang: 0, team: 'p' },
        { t: 'bunker', x: 1872, y: 228, w: 74, d: 44, h: 15, ang: -0.1, team: 'e' },
        { t: 'tent', x: 2012, y: 258, w: 52, d: 32, ang: 0.25, team: 'e' },
        { t: 'tent', x: 2022, y: 392, w: 50, d: 30, ang: -0.3, team: 'e' },
        { t: 'tent', x: 2070, y: 205, w: 46, d: 30, ang: 0.4, team: 'e' },
        { t: 'watch', x: 1788, y: 380, w: 16, d: 16, h: 25, ang: 0, team: 'e' },
        { t: 'house', x: 520, y: 1115, w: 48, d: 34, h: 13, ang: 0.25, col: PAL.wood },
        { t: 'house', x: 735, y: 1090, w: 50, d: 34, h: 12, ang: -0.15, col: '#75563e' },
        { t: 'house', x: 780, y: 1245, w: 48, d: 34, h: 13, ang: -0.15, col: PAL.wood, lit: true },
        { t: 'house', x: 508, y: 1295, w: 46, d: 32, h: 12, ang: -0.3, col: '#82634a' },
        { t: 'barn', x: 675, y: 1348, w: 82, d: 46, h: 17, ang: 0.12, col: '#7d4a3c' },
        { t: 'silo', x: 727, y: 1305, w: 26, d: 26, h: 34, ang: 0, r: 13, round: 13 },
        { t: 'hall', x: 1105, y: 930, w: 104, d: 58, h: 19, ang: -0.08, col: PAL.brick },
        { t: 'house', x: 1282, y: 902, w: 48, d: 34, h: 13, ang: 0.15, col: '#7a5a42' },
        { t: 'warehouse', x: 1388, y: 925, w: 108, d: 56, h: 17, ang: 0.12, col: PAL.steel },
        { t: 'factory', x: 1360, y: 1098, w: 94, d: 52, h: 18, ang: 0.05, col: '#8a5a4a' },
        { t: 'house', x: 1120, y: 1082, w: 52, d: 36, h: 14, ang: 0.1, col: '#7c5c45', lit: true },
        { t: 'house', x: 1160, y: 1288, w: 48, d: 34, h: 13, ang: 0.25, col: '#74553f' },
        { t: 'house', x: 1415, y: 1218, w: 50, d: 34, h: 13, ang: 0.3, col: '#7f5f47' },
        { t: 'watertower', x: 1478, y: 1132, w: 26, d: 26, h: 30, ang: 0, round: 11 },
        { t: 'warehouse', x: 1734, y: 1113, w: 108, d: 56, h: 17, ang: 0.3, col: PAL.steel },
        { t: 'warehouse', x: 1655, y: 1230, w: 92, d: 48, h: 15, ang: 0.12, col: '#7c6753' },
        { t: 'fueltank', x: 1960, y: 1135, w: 40, d: 40, r: 20, h: 26, ang: 0, round: 20, col: '#a9b3b8', band: '#9c6b58' },
        { t: 'fueltank', x: 1950, y: 1090, w: 30, d: 30, r: 15, h: 22, ang: 0, round: 15, col: '#b1babf', band: '#7b8d97' },
        { t: 'fueltank', x: 1912, y: 1148, w: 24, d: 24, r: 12, h: 18, ang: 0, round: 12, col: '#a2adb3', band: '#a06b52' },
        { t: 'fueltank', x: 1888, y: 1100, w: 22, d: 22, r: 11, h: 17, ang: 0, round: 11, col: '#adb6ba', band: '#7b8d97' },
        { t: 'house', x: 1828, y: 1128, w: 44, d: 30, h: 12, ang: 0.28, col: PAL.brick, lit: true },
        { t: 'watch', x: 2045, y: 1205, w: 16, d: 16, h: 25, ang: 0, team: null },
      ],
      props: [
        { t: 'crates', x: 592, y: 1708, ang: 0.2 }, { t: 'barrels', x: 575, y: 1782, ang: 0 }, { t: 'crates', x: 480, y: 1815, ang: -0.3 },
        { t: 'radio', x: 566, y: 1818, ang: 0.1 }, { t: 'sandbag', x: 600, y: 1672, ang: 0.5 }, { t: 'sandbag', x: 622, y: 1648, ang: 0.9 },
        { t: 'fence', x: 350, y: 1800, ang: 1.1, len: 40 },
        { t: 'crates', x: 1846, y: 300, ang: 0.1 }, { t: 'barrels', x: 1972, y: 330, ang: 0 }, { t: 'radio', x: 1905, y: 220, ang: -0.2 },
        { t: 'sandbag', x: 1856, y: 345, ang: -0.4 }, { t: 'fence', x: 2100, y: 300, ang: 1.3, len: 40 }, { t: 'crates', x: 1988, y: 300, ang: 0.5 },
        { t: 'hay', x: 612, y: 1318, ang: 0.1 }, { t: 'hay', x: 668, y: 1405, ang: -0.2 }, { t: 'hay', x: 548, y: 1398, ang: 0.4 },
        { t: 'fence', x: 770, y: 1322, ang: 0.1, len: 46 }, { t: 'fence', x: 548, y: 1168, ang: 1.2, len: 40 },
        { t: 'sandbag', x: 600, y: 1222, ang: 0.2 }, { t: 'sandbag', x: 662, y: 1186, ang: -0.3 }, { t: 'crates', x: 566, y: 1236, ang: 0.4 },
        { t: 'sandbag', x: 1182, y: 975, ang: 0.5 }, { t: 'sandbag', x: 1292, y: 972, ang: -0.5 }, { t: 'sandbag', x: 1176, y: 1058, ang: -0.4 }, { t: 'sandbag', x: 1298, y: 1072, ang: 0.4 },
        { t: 'crates', x: 1216, y: 940, ang: 0.1 }, { t: 'barrels', x: 1432, y: 992, ang: 0 }, { t: 'hay', x: 1468, y: 1186, ang: 0.5 },
        { t: 'fence', x: 1060, y: 1005, ang: 0.05, len: 36 }, { t: 'fence', x: 1310, y: 1160, ang: 1.2, len: 34 },
        { t: 'container', x: 1885, y: 1258, ang: 0.1, col: '#8a5b4c' }, { t: 'container', x: 1928, y: 1250, ang: -0.2, col: '#4e6b73' },
        { t: 'sandbag', x: 1832, y: 1246, ang: 0.3 }, { t: 'sandbag', x: 1890, y: 1196, ang: -0.3 }, { t: 'crates', x: 1870, y: 1175, ang: 0.2 },
        { t: 'barrels', x: 1842, y: 1148, ang: 0 }, { t: 'traincar', x: 1560, y: 1339, ang: -0.1, col: '#7a5b48' },
        { t: 'traincar', x: 1790, y: 1317, ang: -0.083, col: '#6d5a4d' }, { t: 'traincar', x: 2040, y: 1285, ang: -0.135, col: '#5d6b5c' },
      ],
      forests: [
        [180, 1250, 190, 13], [230, 650, 190, 11], [170, 1560, 140, 7],
        [960, 1480, 150, 8], [1090, 1750, 170, 10],
        [1720, 1640, 190, 11], [2180, 1480, 160, 10], [2240, 1020, 150, 8],
        [830, 920, 130, 7], [1600, 900, 150, 9],
        [700, 520, 170, 10], [1060, 470, 150, 8], [1700, 520, 150, 8],
        [560, 270, 180, 11], [1160, 220, 150, 8], [2260, 320, 130, 8],
        [380, 1000, 110, 5], [1900, 780, 100, 5],
      ],
      seed: 20261221,
    },

    bridges: {
      id: 'bridges',
      roads: [
        { main: true, w: 24, pts: [[440, 1740], [520, 1530], [580, 1340], [600, 1190], [585, 1060], [585, 985], [595, 830], [720, 640], [950, 560], [1220, 580]] },
        { main: true, w: 24, pts: [[1220, 580], [1220, 795], [1220, 915], [1220, 985], [1215, 1150], [1160, 1380], [940, 1570], [660, 1680], [440, 1740]] },
        { main: true, w: 22, pts: [[1220, 795], [1480, 770], [1700, 710], [1865, 845], [1865, 945], [1860, 1155]] },
        { main: true, w: 22, pts: [[1220, 580], [1500, 480], [1760, 365], [1960, 275]] },
        { main: false, w: 19, pts: [[1860, 1155], [1600, 1290], [1340, 1340], [1160, 1380]] },
      ],
      river: [[-60, 1055], [240, 1045], [460, 1030], [585, 1015], [840, 1035], [1040, 1010], [1220, 975], [1450, 985], [1670, 965], [1865, 935], [2100, 910], [2470, 885]],
      bridges: [
        { id: 'br1', x: 585, y: 1015, ang: -Math.PI / 2 },
        { id: 'br2', x: 1220, y: 975, ang: -Math.PI / 2 },
        { id: 'br3', x: 1865, y: 935, ang: -Math.PI / 2 },
      ],
      rail: [[-40, 1490], [540, 1470], [1100, 1450], [1620, 1435], [2150, 1410], [2450, 1390]],
      fields: [
        { tone: '#e1e9f1', pts: [[140, 1160], [420, 1180], [400, 1420], [120, 1400]] },
        { tone: '#f2f6fa', pts: [[760, 1150], [1020, 1170], [1010, 1380], [750, 1360]] },
        { tone: '#e3ebf2', pts: [[1420, 1080], [1700, 1090], [1690, 1260], [1400, 1250]] },
        { tone: '#f0f5f9', pts: [[750, 690], [1010, 710], [990, 910], [730, 890]] },
        { tone: '#e2eaf1', pts: [[1420, 260], [1720, 270], [1700, 440], [1410, 420]] },
        { tone: '#eff4f8', pts: [[1990, 1060], [2290, 1050], [2310, 1330], [2010, 1340]] },
      ],
      towns: [
        { id: 'A', x: 600, y: 1190, r: 138, nameKey: 'townA_bridges' },
        { id: 'B', x: 1220, y: 795, r: 148, nameKey: 'townB_bridges' },
        { id: 'C', x: 1860, y: 1155, r: 138, nameKey: 'townC_bridges' },
      ],
      hq: {
        p: { x: 440, y: 1740, flag: { x: 425, y: 1732 }, spawn: { x: 525, y: 1650, ang: -1.25 }, name: 'ALPHA' },
        e: { x: 1960, y: 275, flag: { x: 1978, y: 288 }, spawn: { x: 1905, y: 348, ang: -1.5 }, name: 'BRAVO' },
      },
      supplySpots: [[900, 1250], [900, 820], [1540, 860], [1540, 1180], [380, 900], [2060, 810], [750, 1520], [1660, 1540], [1220, 490], [980, 510], [1480, 590], [420, 1290]],
      buildings: [
        { t: 'bunker', x: 505, y: 1792, w: 74, d: 44, h: 15, ang: 0.1, team: 'p' },
        { t: 'tent', x: 355, y: 1752, w: 52, d: 32, ang: 0.2, team: 'p' },
        { t: 'tent', x: 368, y: 1842, w: 50, d: 30, ang: -0.2, team: 'p' },
        { t: 'watch', x: 586, y: 1762, w: 16, d: 16, h: 25, ang: 0, team: 'p' },
        { t: 'bunker', x: 1900, y: 222, w: 74, d: 44, h: 15, ang: -0.1, team: 'e' },
        { t: 'tent', x: 2042, y: 256, w: 52, d: 32, ang: 0.25, team: 'e' },
        { t: 'tent', x: 2048, y: 382, w: 50, d: 30, ang: -0.3, team: 'e' },
        { t: 'watch', x: 1814, y: 372, w: 16, d: 16, h: 25, ang: 0, team: 'e' },
        // Town A
        { t: 'house', x: 495, y: 1125, w: 48, d: 34, h: 13, ang: 0.2, col: PAL.wood, lit: true },
        { t: 'house', x: 695, y: 1135, w: 50, d: 34, h: 13, ang: -0.18, col: '#785942' },
        { t: 'barn', x: 495, y: 1265, w: 80, d: 44, h: 16, ang: 0.1, col: '#7d4a3c' },
        { t: 'watch', x: 672, y: 1085, w: 16, d: 16, h: 25, ang: 0 },
        // Town B (north bridgehead)
        { t: 'hall', x: 1105, y: 740, w: 96, d: 54, h: 18, ang: -0.05, col: PAL.brick },
        { t: 'warehouse', x: 1340, y: 845, w: 96, d: 50, h: 16, ang: 0.14, col: PAL.steel },
        { t: 'house', x: 1320, y: 710, w: 48, d: 34, h: 13, ang: 0.2, col: '#7c5c45', lit: true },
        { t: 'house', x: 1110, y: 870, w: 48, d: 34, h: 13, ang: 0.12, col: '#74553f' },
        { t: 'bunker', x: 1140, y: 925, w: 60, d: 36, h: 14, ang: 0 },
        // Town C
        { t: 'warehouse', x: 1750, y: 1100, w: 94, d: 48, h: 16, ang: 0.2, col: PAL.steel },
        { t: 'fueltank', x: 1965, y: 1110, w: 36, d: 36, r: 18, h: 24, ang: 0, round: 18, col: '#a9b3b8', band: '#9c6b58' },
        { t: 'fueltank', x: 1955, y: 1165, w: 28, d: 28, r: 14, h: 20, ang: 0, round: 14, col: '#b1babf', band: '#7b8d97' },
        { t: 'house', x: 1930, y: 1245, w: 48, d: 34, h: 13, ang: -0.2, col: PAL.brick, lit: true },
        { t: 'watch', x: 1945, y: 1030, w: 16, d: 16, h: 25, ang: 0 },
      ],
      props: [
        { t: 'sandbag', x: 545, y: 1085, ang: 0.1 }, { t: 'sandbag', x: 635, y: 1085, ang: -0.1 },
        { t: 'sandbag', x: 1175, y: 895, ang: 0.15 }, { t: 'sandbag', x: 1268, y: 895, ang: -0.15 },
        { t: 'sandbag', x: 1820, y: 1060, ang: 0.2 }, { t: 'sandbag', x: 1910, y: 1055, ang: -0.2 },
        { t: 'crates', x: 558, y: 1702, ang: 0.2 }, { t: 'barrels', x: 545, y: 1775, ang: 0 },
        { t: 'crates', x: 1872, y: 296, ang: 0.1 }, { t: 'barrels', x: 1995, y: 325, ang: 0 },
        { t: 'traincar', x: 900, y: 1456, ang: -0.04, col: '#7a5b48' },
        { t: 'traincar', x: 1420, y: 1441, ang: -0.03, col: '#5d6b5c' },
        { t: 'container', x: 1805, y: 1185, ang: 0.15, col: '#8a5b4c' },
      ],
      forests: [
        [210, 1250, 175, 11], [230, 760, 180, 11], [200, 1590, 150, 8],
        [890, 1280, 150, 8], [1540, 1280, 150, 8], [2180, 1220, 160, 9],
        [890, 780, 150, 9], [1560, 760, 150, 9], [2200, 680, 160, 9],
        [640, 420, 170, 10], [1180, 320, 160, 9], [2250, 330, 140, 8],
        [1050, 1740, 170, 10], [1680, 1720, 180, 10],
      ],
      seed: 20261222,
    },

    railyard: {
      id: 'railyard',
      roads: [
        { main: true, w: 25, pts: [[450, 1750], [520, 1570], [580, 1380], [640, 1220], [880, 1140], [1190, 1060]] },
        { main: true, w: 24, pts: [[1190, 1060], [1480, 1020], [1780, 960], [1930, 780], [1940, 540], [1940, 280]] },
        { main: true, w: 22, pts: [[640, 1220], [650, 980], [660, 760], [690, 635], [710, 490], [980, 380], [1295, 420], [1560, 320], [1940, 280]] },
        { main: false, w: 20, pts: [[1190, 1060], [1310, 1320], [1220, 1560], [860, 1710], [450, 1750]] },
        { main: false, w: 20, pts: [[1780, 960], [1760, 1320], [1500, 1480], [1310, 1320]] },
      ],
      river: [[-60, 730], [260, 680], [520, 645], [690, 635], [900, 595], [1140, 520], [1295, 420], [1390, 210], [1440, -60]],
      bridges: [
        { id: 'br1', x: 690, y: 635, ang: -Math.PI / 2 },
        { id: 'br2', x: 1295, y: 420, ang: -0.75 },
      ],
      rail: [[-40, 1360], [480, 1330], [960, 1280], [1420, 1220], [1880, 1140], [2440, 1040]],
      fields: [
        { tone: '#e1e9f1', pts: [[160, 1460], [440, 1450], [460, 1640], [180, 1660]] },
        { tone: '#f2f6fa', pts: [[1480, 1560], [1920, 1540], [1940, 1820], [1500, 1840]] },
        { tone: '#e3ebf2', pts: [[1540, 520], [1810, 510], [1820, 740], [1550, 750]] },
        { tone: '#f0f5f9', pts: [[150, 240], [520, 250], [530, 510], [160, 490]] },
      ],
      towns: [
        { id: 'A', x: 640, y: 1220, r: 140, nameKey: 'townA_railyard' },
        { id: 'B', x: 1190, y: 1060, r: 154, nameKey: 'townB_railyard' },
        { id: 'C', x: 1780, y: 960, r: 140, nameKey: 'townC_railyard' },
      ],
      hq: {
        p: { x: 450, y: 1750, flag: { x: 435, y: 1742 }, spawn: { x: 525, y: 1662, ang: -1.25 }, name: 'ALPHA' },
        e: { x: 1940, y: 280, flag: { x: 1958, y: 292 }, spawn: { x: 1898, y: 356, ang: -1.5 }, name: 'BRAVO' },
      },
      supplySpots: [[920, 1370], [1000, 920], [1480, 860], [1520, 1350], [420, 1080], [2060, 1180], [1080, 700], [1680, 620], [740, 1540], [1400, 1620]],
      buildings: [
        { t: 'bunker', x: 525, y: 1805, w: 74, d: 44, h: 15, ang: 0.1, team: 'p' },
        { t: 'tent', x: 370, y: 1765, w: 52, d: 32, ang: 0.2, team: 'p' },
        { t: 'tent', x: 382, y: 1852, w: 50, d: 30, ang: -0.2, team: 'p' },
        { t: 'watch', x: 605, y: 1775, w: 16, d: 16, h: 25, ang: 0, team: 'p' },
        { t: 'bunker', x: 1882, y: 226, w: 74, d: 44, h: 15, ang: -0.1, team: 'e' },
        { t: 'tent', x: 2022, y: 262, w: 52, d: 32, ang: 0.25, team: 'e' },
        { t: 'tent', x: 2028, y: 388, w: 50, d: 30, ang: -0.3, team: 'e' },
        { t: 'watch', x: 1798, y: 376, w: 16, d: 16, h: 25, ang: 0, team: 'e' },
        // Town A switchyard
        { t: 'warehouse', x: 520, y: 1135, w: 102, d: 52, h: 17, ang: 0.1, col: PAL.steel },
        { t: 'factory', x: 750, y: 1100, w: 88, d: 48, h: 17, ang: -0.12, col: '#8a5a4a' },
        { t: 'house', x: 525, y: 1255, w: 48, d: 34, h: 13, ang: 0.15, col: PAL.brick, lit: true },
        { t: 'silo', x: 755, y: 1235, w: 26, d: 26, h: 32, ang: 0, r: 13, round: 13 },
        // Town B central rail station
        { t: 'hall', x: 1060, y: 970, w: 108, d: 58, h: 19, ang: -0.08, col: PAL.brick },
        { t: 'warehouse', x: 1335, y: 960, w: 108, d: 54, h: 17, ang: 0.08, col: PAL.steel },
        { t: 'warehouse', x: 1105, y: 1165, w: 96, d: 50, h: 16, ang: 0.12, col: '#7c6753' },
        { t: 'watertower', x: 1345, y: 1135, w: 26, d: 26, h: 32, ang: 0, round: 12 },
        { t: 'house', x: 1235, y: 925, w: 48, d: 34, h: 13, ang: 0.18, col: '#7c5c45', lit: true },
        // Town C refinery
        { t: 'factory', x: 1675, y: 885, w: 96, d: 52, h: 18, ang: 0.1, col: '#8a5a4a' },
        { t: 'fueltank', x: 1890, y: 920, w: 42, d: 42, r: 21, h: 28, ang: 0, round: 21, col: '#a9b3b8', band: '#9c6b58' },
        { t: 'fueltank', x: 1885, y: 980, w: 32, d: 32, r: 16, h: 22, ang: 0, round: 16, col: '#b1babf', band: '#7b8d97' },
        { t: 'fueltank', x: 1830, y: 1035, w: 26, d: 26, r: 13, h: 19, ang: 0, round: 13, col: '#a2adb3', band: '#a06b52' },
        { t: 'warehouse', x: 1655, y: 1065, w: 96, d: 48, h: 16, ang: 0.15, col: PAL.steel },
        { t: 'watch', x: 1965, y: 940, w: 16, d: 16, h: 25, ang: 0 },
      ],
      props: [
        { t: 'traincar', x: 320, y: 1340, ang: -0.06, col: '#7a5b48' },
        { t: 'traincar', x: 640, y: 1315, ang: -0.1, col: '#5d6b5c' },
        { t: 'traincar', x: 980, y: 1278, ang: -0.11, col: '#6d5a4d' },
        { t: 'traincar', x: 1420, y: 1220, ang: -0.14, col: '#7a5b48' },
        { t: 'traincar', x: 1740, y: 1165, ang: -0.17, col: '#5d6b5c' },
        { t: 'traincar', x: 2050, y: 1108, ang: -0.18, col: '#6d5a4d' },
        { t: 'container', x: 1040, y: 1055, ang: 0.1, col: '#8a5b4c' },
        { t: 'container', x: 1085, y: 1048, ang: -0.15, col: '#4e6b73' },
        { t: 'container', x: 1715, y: 985, ang: 0.1, col: '#8a5b4c' },
        { t: 'sandbag', x: 585, y: 1190, ang: 0.3 }, { t: 'sandbag', x: 695, y: 1175, ang: -0.3 },
        { t: 'sandbag', x: 1145, y: 1020, ang: 0.4 }, { t: 'sandbag', x: 1245, y: 1015, ang: -0.4 },
        { t: 'sandbag', x: 1730, y: 935, ang: 0.3 }, { t: 'sandbag', x: 1830, y: 915, ang: -0.3 },
        { t: 'crates', x: 565, y: 1715, ang: 0.2 }, { t: 'barrels', x: 552, y: 1790, ang: 0 },
        { t: 'crates', x: 1850, y: 300, ang: 0.1 }, { t: 'barrels', x: 1978, y: 332, ang: 0 },
      ],
      forests: [
        [200, 960, 175, 11], [230, 420, 180, 10], [180, 1600, 150, 8],
        [980, 1680, 175, 10], [1660, 1680, 185, 11], [2180, 1480, 160, 9],
        [2220, 940, 150, 9], [2200, 560, 150, 8], [1000, 740, 145, 8],
        [1520, 620, 140, 8], [860, 260, 165, 10],
      ],
      seed: 20261223,
    },
  };

  function cloneArr(arr) { return arr.map(x => Object.assign({}, x)); }

  function applyMapData(mapId) {
    const def = W.MAPS[mapId] || W.MAPS.crossroads;
    W.currentMap = def.id;
    W.ROADS = def.roads.map(r => ({ main: r.main, w: r.w, pts: r.pts.map(p => p.slice()) }));
    W.RIVER = def.river.map(p => p.slice());
    W.BRIDGES = def.bridges.map((b, i) => ({ id: b.id || ('br' + (i + 1)), x: b.x, y: b.y, ang: b.ang, hp: 420, maxHp: 420, destroyed: false, repairProg: 0 }));
    W.RAIL = def.rail.map(p => p.slice());
    W.FIELDS = def.fields.map(f => ({ tone: f.tone, pts: f.pts.map(p => p.slice()) }));
    W.TOWNS = def.towns.map(t => Object.assign({}, t));
    W.HQ = {
      p: { x: def.hq.p.x, y: def.hq.p.y, flag: { ...def.hq.p.flag }, spawn: { ...def.hq.p.spawn }, name: def.hq.p.name },
      e: { x: def.hq.e.x, y: def.hq.e.y, flag: { ...def.hq.e.flag }, spawn: { ...def.hq.e.spawn }, name: def.hq.e.name },
    };
    W.SUPPLY_SPOTS = def.supplySpots.map(p => p.slice());
    W.BUILDINGS = def.buildings.map((raw, idx) => {
      const b = Object.assign({}, raw);
      b.id = 'b' + idx;
      if (b.round) b.r = b.round;
      b.ang = b.ang || 0;
      b.solid = b.solid !== false;
      b.bsR = (b.round ? b.round : Math.hypot(b.w || 20, b.d || 20) / 2) + 42;
      b.maxHp = BLD_HP[b.t] || 240;
      b.hp = b.maxHp;
      b.dmgState = 0;
      b.destroyed = false;
      b.hqSafe = (b.t === 'bunker' && !!b.team);
      b.explosive = b.t === 'fueltank';
      b.hitT = 0;
      b.burnT = 0;
      return b;
    });
    W.PROPS = cloneArr(def.props);
    W._forests = def.forests;
    W._seed = def.seed || 20261221;
  }

  W.TREES = [];
  W.ROCKS = [];
  W.treeGrid = new Map();
  W.TREE_CELL = 100;

  function treeClear(x, y, minGap) {
    if (x < 44 || y < 44 || x > W.MW - 44 || y > W.MH - 44) return false;
    for (const rd of W.ROADS) if (U.distToPolyline(x, y, rd.sm) < rd.w / 2 + 15) return false;
    if (U.distToPolyline(x, y, W.RAIL_SM) < 18) return false;
    if (U.distToPolyline(x, y, W.RIVER_SM) < W.RIVER_HW + 10) return false;
    for (const b of W.BRIDGES) if (Math.hypot(x - b.x, y - b.y) < 62) return false;
    for (const t of W.TOWNS) if (Math.hypot(x - t.x, y - t.y) < t.r + 14) return false;
    for (const k in W.HQ) { const h = W.HQ[k]; if (Math.hypot(x - h.x, y - h.y) < 150) return false; }
    for (const b of W.BUILDINGS) {
      const rr = (b.bsR || 40) + 10;
      if (U.dist2(x, y, b.x, b.y) < rr * rr) return false;
    }
    for (const sp of W.SUPPLY_SPOTS) if (Math.hypot(x - sp[0], y - sp[1]) < 42) return false;
    const gap2 = minGap * minGap;
    for (const t of W.TREES) if (U.dist2(x, y, t.x, t.y) < gap2) return false;
    return true;
  }

  /* ---------------- geometry helpers ---------------- */
  function smoothPts(pts, step) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const steps = Math.max(2, Math.ceil(segLen / step));
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        out.push([x, y]);
      }
    }
    out.push(pts[n - 1].slice());
    return out;
  }
  function offsetPts(pts, d) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
      out.push([pts[i][0] - ty * d, pts[i][1] + tx * d]);
    }
    return out;
  }
  W.offsetPts = offsetPts;
  W.smoothPts = smoothPts;

  W.loadMap = function (mapId) {
    applyMapData(mapId || W.currentMap || 'crossroads');
    W.RIVER_SM = smoothPts(W.RIVER, 22);
    W.RAIL_SM = smoothPts(W.RAIL, 16);
    for (const rd of W.ROADS) {
      rd.sm = smoothPts(rd.pts, 20);
      rd.trA = offsetPts(rd.sm, -(rd.w * 0.22));
      rd.trB = offsetPts(rd.sm, (rd.w * 0.22));
    }

    W.TREES = [];
    W.ROCKS = [];
    W.treeGrid = new Map();
    const rnd = U.rng(W._seed);
    let seed = 100;
    for (const f of W._forests) {
      let placed = 0, tries = 0;
      while (placed < f[3] && tries < f[3] * 14) {
        tries++;
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * f[2];
        const x = f[0] + Math.cos(a) * rr, y = f[1] + Math.sin(a) * rr;
        if (!treeClear(x, y, 19)) continue;
        const pine = rnd() < 0.52;
        W.TREES.push({ x, y, kind: pine ? 'pine' : 'fluff', v: 1 + Math.floor(rnd() * 6), s: 0.82 + rnd() * 0.34, seed: seed++, burnt: false });
        placed++;
      }
    }
    let singles = 0, tries = 0;
    while (singles < 42 && tries < 1400) {
      tries++;
      const x = 70 + rnd() * (W.MW - 140), y = 70 + rnd() * (W.MH - 140);
      if (!treeClear(x, y, 26)) continue;
      W.TREES.push({ x, y, kind: rnd() < 0.5 ? 'pine' : 'fluff', v: 1 + Math.floor(rnd() * 6), s: 0.8 + rnd() * 0.3, seed: seed++, burnt: false });
      singles++;
    }
    for (const t of W.TREES) {
      const cx = Math.floor(t.x / W.TREE_CELL), cy = Math.floor(t.y / W.TREE_CELL);
      const k = cx + ',' + cy;
      let arr = W.treeGrid.get(k);
      if (!arr) { arr = []; W.treeGrid.set(k, arr); }
      arr.push(t);
    }
    let rk = 0; tries = 0;
    while (rk < 44 && tries < 600) {
      tries++;
      const x = 60 + rnd() * (W.MW - 120), y = 60 + rnd() * (W.MH - 120);
      if (!treeClear(x, y, 22)) continue;
      const nearTree = W.TREES.some(t => U.dist2(x, y, t.x, t.y) < 30 * 30);
      if (!nearTree && rnd() > 0.18) continue;
      W.ROCKS.push({ x, y, v: 1 + Math.floor(rnd() * 4), s: 0.7 + rnd() * 0.6, bush: rnd() < 0.42 });
      rk++;
    }

    W.chunkCache = new Map();
    W.sprites = { trees: {}, rocks: {}, buildings: [], props: [] };
    if (typeof document !== 'undefined') {
      W.bakeAll();
      W.buildMiniBase();
    }
  };

  W.init = function (mapId) { W.loadMap(mapId || 'crossroads'); };

  W.resetDestructibles = function () {
    for (const b of W.BUILDINGS) {
      b.hp = b.maxHp;
      b.dmgState = 0;
      b.destroyed = false;
      b.solid = true;
      b.hitT = 0;
      b.burnT = 0;
    }
    for (const br of W.BRIDGES) {
      br.hp = br.maxHp;
      br.destroyed = false;
      br.repairProg = 0;
    }
    for (const t of W.TREES) t.burnt = false;
  };

  /* ============================== SPRITE BAKING ============================== */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h));
    return c;
  }
  function bake(drawFn, halfW, up, down) {
    const pad = 4;
    const Wc = (halfW + pad) * 2 * S, Hc = (up + down + pad) * S;
    const cv = makeCanvas(Wc, Hc);
    const ctx = cv.getContext('2d');
    const ax = (halfW + pad) * S, ay = (up + pad) * S;
    const proj = (x, y, z) => [ax + x * S, ay + (y * TILT - z * ZS) * S];
    drawFn(ctx, proj);
    return { cv, ax, ay, w: cv.width, h: cv.height, halfW: halfW + pad, up: up + pad, down: down + pad };
  }
  W.bake = bake;

  W.getBuildingSprite = function (b) {
    const st = b.destroyed ? 2 : (b.hp < b.maxHp * 0.65 ? 1 : 0);
    if (st === 0) return b.spr;
    if (st === 1) {
      if (!b.sprDmg && b._bakeSpec) {
        const sp = b._bakeSpec;
        const lb = Object.assign({}, b, { x: 0, y: 0, dmgState: 1 });
        b.sprDmg = bake((ctx, proj) => M.drawBuilding(ctx, proj, lb, S), sp.halfW, sp.up, sp.down);
      }
      return b.sprDmg || b.spr;
    }
    if (!b.sprRuin && b._bakeSpec) {
      const sp = b._bakeSpec;
      const lb = Object.assign({}, b, { x: 0, y: 0, dmgState: 2 });
      b.sprRuin = bake((ctx, proj) => M.drawBuilding(ctx, proj, lb, S), sp.halfW, sp.up, sp.down);
    }
    return b.sprRuin || b.spr;
  };

  W.bakeAll = function () {
    for (const b of W.BUILDINGS) {
      const ext = b.round ? b.r + 14 : Math.hypot(b.w, b.d) / 2 + 12;
      let topExtra = 10;
      if (b.t === 'bunker') topExtra = 48;
      else if (b.t === 'factory') topExtra = 68;
      else if (b.t === 'hall') topExtra = 52;
      else if (b.t === 'watch') topExtra = 36;
      else if (b.t === 'watertower') topExtra = 48;
      else if (b.t === 'silo' || b.t === 'fueltank') topExtra = 13;
      else if (b.t === 'tent') topExtra = 14;
      else topExtra = b.d * 0.62 + 12;
      const up = ((b.h || 12) + topExtra) * ZS + 8;
      const down = ext * TILT + 10;
      const halfW = ext + 8;
      b._bakeSpec = { halfW, up, down };
      b.sprDmg = null;
      b.sprRuin = null;
      const lb = Object.assign({}, b, { x: 0, y: 0, dmgState: 0 });
      b.spr = bake((ctx, proj) => M.drawBuilding(ctx, proj, lb, S), halfW, up, down);
    }
    for (const p of W.PROPS) {
      let halfW = 28, up = 26, down = 16;
      if (p.t === 'traincar') { halfW = 42; up = 24; down = 20; }
      else if (p.t === 'pole') { halfW = 16; up = 28; down = 8; }
      else if (p.t === 'fence') { halfW = (p.len || 34) / 2 + 8; up = 13; down = 9; }
      else if (p.t === 'container') { halfW = 28; up = 20; down = 15; }
      else if (p.t === 'radio') { halfW = 14; up = 30; down = 9; }
      else if (p.t === 'sandbag') { halfW = 20; up = 14; down = 10; }
      else if (p.t === 'hay') { halfW = 26; up = 16; down = 13; }
      else if (p.t === 'crates' || p.t === 'barrels') { halfW = 20; up = 16; down = 11; }
      const lp = Object.assign({}, p, { x: 0, y: 0 });
      p.spr = bake((ctx, proj) => M.drawProp(ctx, proj, lp, S), halfW, up, down);
    }
    for (const kind of ['pine', 'fluff']) {
      for (let v = 1; v <= 6; v++) {
        W.sprites.trees[kind + v] = bake((ctx, proj) => M.drawTree(ctx, proj, kind, v, S), 36, 46, 14);
      }
    }
    for (let v = 1; v <= 4; v++) {
      W.sprites.rocks['r' + v] = bake((ctx, proj) => {
        const c = '#8a949c', top = '#eef3f6';
        G.prism(ctx, proj, 0, 0, 9, 0, 7 + v, 6, c, { rTop: 3.5, ang0: v * 0.7, top, lw: 1.6, stroke: 'rgba(40,52,62,0.35)' });
        G.prism(ctx, proj, 7, 3, 5, 0, 4 + v * 0.5, 5, '#7c868e', { rTop: 2, ang0: v, top, lw: 1.4, stroke: 'rgba(40,52,62,0.3)' });
        G.fillPoly(ctx, [proj(-14, 4, 0), proj(14, 4, 0), proj(14, 8, 0), proj(-14, 8, 0)], 'rgba(30,46,64,0.16)', null, 0);
      }, 18, 13, 12);
      W.sprites.rocks['b' + v] = bake((ctx, proj) => {
        G.circle3(ctx, proj, 1, 2, 3, 8, '#a9bccd', null, 0);
        G.circle3(ctx, proj, -2, 0, 6, 8, '#e8eff5', null, 0);
        G.circle3(ctx, proj, 5, 1, 5, 6, '#dbe6ef', null, 0);
        G.circle3(ctx, proj, -5, -1, 8, 5, '#f8fbfd', null, 0);
        G.line3(ctx, proj, 4, 3, 0, 8, 4, 8, '#6b5847', 1.6);
        G.line3(ctx, proj, -6, 2, 0, -10, 1, 7, '#6b5847', 1.6);
      }, 20, 17, 10);
    }
  };

  /* ============================== TERRAIN CHUNKS ============================== */
  function polyAll(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] * TILT);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] * TILT);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function strokeWorld(ctx, pts, color, width, alpha) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] * TILT);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] * TILT);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function groundEllipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y * TILT, rx, ry * TILT, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  }

  W.getChunk = function (cx, cy) {
    const key = W.currentMap + ':' + cx + ':' + cy;
    let c = W.chunkCache.get(key);
    if (c) {
      W.chunkCache.delete(key); W.chunkCache.set(key, c);
      return c;
    }
    c = renderChunk(cx, cy);
    W.chunkCache.set(key, c);
    const lim = (FL.Game && FL.Game.q) ? FL.Game.q().chunks : 18;
    if (W.chunkCache.size > lim) {
      const first = W.chunkCache.keys().next().value;
      W.chunkCache.delete(first);
    }
    return c;
  };

  function renderChunk(cx, cy) {
    const cv = makeCanvas(CH * S, Math.ceil(CH * TILT * S) + 1);
    const ctx = cv.getContext('2d');
    ctx.setTransform(S, 0, 0, S, -cx * CH * S, -cy * CH * TILT * S);
    const ox = cx * CH, oy = cy * CH;
    ctx.fillStyle = '#e9eff6';
    ctx.fillRect(ox - 2, oy * TILT - 2, CH + 4, CH * TILT + 4);
    const rnd = U.rng((cx + 7) * 9173 + (cy + 3) * 3001 + 11);

    for (const f of W.FIELDS) {
      const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      if (maxX < ox - 20 || minX > ox + CH + 20 || maxY < oy - 20 || minY > oy + CH + 20) continue;
      polyAll(ctx, f.pts, f.tone, 'rgba(120,146,172,0.28)', 1.4);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(f.pts[0][0], f.pts[0][1] * TILT);
      for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1] * TILT);
      ctx.closePath(); ctx.clip();
      const cxm = (minX + maxX) / 2, cym = (minY + maxY) / 2;
      let dx = f.pts[1][0] - f.pts[0][0], dy = f.pts[1][1] - f.pts[0][1];
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const nx = -dy, ny = dx;
      const span = Math.hypot(maxX - minX, maxY - minY);
      ctx.strokeStyle = 'rgba(126,150,176,0.13)'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let d = -span; d <= span; d += 24) {
        const px = cxm + nx * d, py = cym + ny * d;
        ctx.moveTo(px - dx * span, (py - dy * span) * TILT);
        ctx.lineTo(px + dx * span, (py + dy * span) * TILT);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (let k = 0; k < 20; k++) {
      const rx = 22 + rnd() * 56, ry = 16 + rnd() * 38;
      const x = ox + 12 + rx + rnd() * (CH - 24 - rx * 2), y = oy + 12 + ry + rnd() * (CH - 24 - ry * 2);
      const light = rnd() < 0.62;
      groundEllipse(ctx, x, y, rx, ry, light ? 'rgba(252,253,255,' + (0.22 + rnd() * 0.22) + ')' : 'rgba(160,184,208,' + (0.08 + rnd() * 0.08) + ')');
    }

    // river (bridges are drawn dynamically on top in render.js so they can collapse & be repaired)
    strokeWorld(ctx, W.RIVER_SM, '#f6f9fc', 84, 0.75);
    strokeWorld(ctx, W.RIVER_SM, '#a7bccd', 68, 1);
    strokeWorld(ctx, W.RIVER_SM, '#c7d8e6', 60, 1);
    strokeWorld(ctx, W.RIVER_SM, '#d5e3ee', 38, 1);
    strokeWorld(ctx, W.RIVER_SM, 'rgba(238,246,251,0.55)', 12, 1);
    const rr = U.rng(cx * 31 + cy * 77 + 5);
    for (let i = 2; i < W.RIVER_SM.length - 2; i += 2) {
      const p = W.RIVER_SM[i], q = W.RIVER_SM[i + 2];
      if (p[0] < ox - 80 || p[0] > ox + CH + 80 || p[1] < oy - 80 || p[1] > oy + CH + 80) continue;
      let tx = q[0] - p[0], ty = q[1] - p[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
      for (let k = 0; k < 2; k++) {
        const off = (rr() - 0.5) * 44, len = 8 + rr() * 22;
        const sx = p[0] - ty * off + (rr() - 0.5) * 8, sy = p[1] + tx * off + (rr() - 0.5) * 8;
        ctx.beginPath(); ctx.moveTo(sx, sy * TILT); ctx.lineTo(sx + tx * len, (sy + ty * len) * TILT);
        ctx.strokeStyle = rr() < 0.6 ? 'rgba(246,250,253,0.6)' : 'rgba(140,166,190,0.55)';
        ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    for (let i = 0; i < W.RIVER_SM.length; i += 3) {
      const p = W.RIVER_SM[i];
      if (p[0] < ox - 60 || p[0] > ox + CH + 60 || p[1] < oy - 60 || p[1] > oy + CH + 60) continue;
      const side = rnd() < 0.5 ? -1 : 1, d = 36 + rnd() * 6;
      groundEllipse(ctx, p[0] - (rnd() - 0.5) * 20, p[1] + side * d, 16 + rnd() * 10, 9, 'rgba(252,253,255,0.6)');
    }

    for (const rd of W.ROADS) {
      strokeWorld(ctx, rd.sm, 'rgba(248,251,253,0.92)', rd.w + 11, 1);
      strokeWorld(ctx, rd.sm, '#98a3ad', rd.w + 1.8, 1);
      strokeWorld(ctx, rd.sm, rd.main ? '#c3ccd5' : '#cdd5dd', rd.w, 1);
      strokeWorld(ctx, rd.sm, '#d7dde4', rd.w - 8, 1);
      strokeWorld(ctx, rd.trA, 'rgba(124,136,148,0.82)', rd.main ? 2.6 : 2.1, 1);
      strokeWorld(ctx, rd.trB, 'rgba(124,136,148,0.82)', rd.main ? 2.6 : 2.1, 1);
      if (rd.main) strokeWorld(ctx, rd.sm, 'rgba(128,140,152,0.35)', 1.6, 1);
      const pr = U.rng(Math.floor(rd.pts[0][0] * 13 + rd.w * 7));
      for (let i = 3; i < rd.sm.length - 2; i += 4) {
        const p = rd.sm[i];
        if (p[0] < ox - 40 || p[0] > ox + CH + 40 || p[1] < oy - 40 || p[1] > oy + CH + 40) continue;
        const off = (pr() - 0.5) * rd.w * 0.62;
        groundEllipse(ctx, p[0] + off * 0.6, p[1] + (pr() - 0.5) * 6, 5 + pr() * 7, 3 + pr() * 3, 'rgba(244,248,252,0.55)');
      }
    }

    strokeWorld(ctx, W.RAIL_SM, '#858b91', 16, 1);
    strokeWorld(ctx, W.RAIL_SM, 'rgba(222,230,237,0.5)', 9, 1);
    ctx.strokeStyle = '#585d62'; ctx.lineWidth = 2.6; ctx.lineCap = 'butt';
    let acc = 0;
    for (let i = 1; i < W.RAIL_SM.length; i++) {
      const a = W.RAIL_SM[i - 1], b = W.RAIL_SM[i];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      let t = 12 - acc;
      while (t < L) {
        const px = a[0] + dx * t / L, py = a[1] + dy * t / L;
        if (px > ox - 20 && px < ox + CH + 20 && py > oy - 20 && py < oy + CH + 20) {
          const nx = -dy / L, ny = dx / L;
          ctx.beginPath(); ctx.moveTo(px + nx * 7, (py + ny * 7) * TILT); ctx.lineTo(px - nx * 7, (py - ny * 7) * TILT); ctx.stroke();
        }
        t += 14;
      }
      acc = (acc + L) % 14;
    }
    for (const off of [-4.8, 4.8]) strokeWorld(ctx, offsetPts(W.RAIL_SM, off), '#3d4247', 2.0, 1);
    for (const off of [-5.4, 5.4]) strokeWorld(ctx, offsetPts(W.RAIL_SM, off), 'rgba(196,205,212,0.75)', 0.8, 1);

    for (let k = 0; k < 54; k++) {
      const x = ox + rnd() * CH, y = oy + rnd() * CH;
      ctx.fillStyle = rnd() < 0.55 ? 'rgba(255,255,255,0.6)' : 'rgba(150,172,196,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y * TILT, 0.8 + rnd() * 1.8, 0.5 + rnd() * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 1.1;
    for (let k = 0; k < 14; k++) {
      const x = ox + 10 + rnd() * (CH - 20), y = oy + 10 + rnd() * (CH - 20);
      const a = rnd() * Math.PI, len = 4 + rnd() * 7;
      ctx.strokeStyle = 'rgba(96,108,112,' + (0.16 + rnd() * 0.14) + ')';
      ctx.beginPath(); ctx.moveTo(x, y * TILT); ctx.lineTo(x + Math.cos(a) * len, (y + Math.sin(a) * len) * TILT); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y * TILT); ctx.lineTo(x + Math.cos(a + 0.9) * len * 0.6, (y + Math.sin(a + 0.9) * len * 0.6) * TILT); ctx.stroke();
    }
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    for (let k = 0; k < 6; k++) {
      const x = ox + 30 + rnd() * (CH - 120), y = oy + 20 + rnd() * (CH - 60);
      if (rnd() < 0.5) continue;
      ctx.beginPath(); ctx.moveTo(x, y * TILT);
      ctx.quadraticCurveTo(x + 28, (y - 4) * TILT, x + 56 + rnd() * 20, (y + 2) * TILT);
      ctx.stroke();
    }
    return cv;
  }

  /* ============================== MINIMAP BASE ============================== */
  W.buildMiniBase = function () {
    const w = 240, h = 200, k = w / W.MW;
    const cv = makeCanvas(w, h);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#e3ebf2'; ctx.fillRect(0, 0, w, h);
    for (const f of W.FIELDS) {
      ctx.beginPath(); f.pts.forEach((p, i) => i ? ctx.lineTo(p[0] * k, p[1] * k) : ctx.moveTo(p[0] * k, p[1] * k)); ctx.closePath();
      ctx.fillStyle = 'rgba(190,206,222,0.35)'; ctx.fill();
    }
    const line = (pts, col, lw) => {
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0] * k, p[1] * k) : ctx.moveTo(p[0] * k, p[1] * k));
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    };
    line(W.RIVER_SM, '#8fb0c8', 3.6);
    line(W.RIVER_SM, '#c5d9e8', 2.2);
    for (const rd of W.ROADS) line(rd.sm, '#8e9aa6', rd.main ? 1.6 : 1.1);
    line(W.RAIL_SM, '#6b7077', 1);
    for (const t of W.TREES) { ctx.fillStyle = 'rgba(70,96,86,0.55)'; ctx.fillRect(t.x * k - 0.7, t.y * k - 0.7, 1.5, 1.5); }
    for (const b of W.BUILDINGS) { ctx.fillStyle = b.team === 'p' ? '#5c6d40' : b.team === 'e' ? '#5c6068' : '#766a60'; ctx.fillRect(b.x * k - 1.8, b.y * k - 1.5, 3.6, 3); }
    for (const key of ['p', 'e']) {
      const hq = W.HQ[key];
      ctx.fillStyle = key === 'p' ? '#7fa043' : '#c9523f';
      ctx.fillRect(hq.x * k - 2.5, hq.y * k - 2.5, 5, 5);
    }
    W.miniBase = cv;
    W.MINI_K = k;
  };

  /* ============================== COLLISION & COVER ============================== */
  W.pointInBuilding = function (b, x, y, pad) {
    const dx = x - b.x, dy = y - b.y;
    pad = pad || 0;
    if (dx * dx + dy * dy > (b.bsR + pad) * (b.bsR + pad)) return false;
    if (b.round) return dx * dx + dy * dy < (b.round + pad) * (b.round + pad);
    const c = Math.cos(b.ang), s = Math.sin(b.ang);
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    return Math.abs(lx) < b.w / 2 + pad && Math.abs(ly) < b.d / 2 + pad;
  };

  W.inRiver = function (x, y) {
    if (U.distToPolyline(x, y, W.RIVER_SM) > W.RIVER_HW) return false;
    for (const b of W.BRIDGES) if (!b.destroyed && Math.hypot(x - b.x, y - b.y) < 54) return false;
    return true;
  };
  W.isBlocked = function (x, y, r) {
    if (x < 36 || y < 36 || x > W.MW - 36 || y > W.MH - 36) return true;
    if (W.inRiver(x, y)) return true;
    for (const b of W.BUILDINGS) {
      if (!b.solid || b.destroyed) continue;
      if (W.pointInBuilding(b, x, y, r * 0.8)) return true;
    }
    const gx = Math.floor(x / W.TREE_CELL), gy = Math.floor(y / W.TREE_CELL);
    const rr = 6 + r * 0.5, rr2 = rr * rr;
    for (let ix = gx - 1; ix <= gx + 1; ix++) for (let iy = gy - 1; iy <= gy + 1; iy++) {
      const arr = W.treeGrid.get(ix + ',' + iy);
      if (!arr) continue;
      for (const t of arr) if (!t.burnt && U.dist2(x, y, t.x, t.y) < rr2) return true;
    }
    return false;
  };
  W.pathBridge = function (x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    if (L < 30) return null;
    const steps = Math.max(2, Math.ceil(L / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps, px = x0 + dx * t, py = y0 + dy * t;
      if (U.distToPolyline(px, py, W.RIVER_SM) < W.RIVER_HW + 13) {
        let onBridge = false;
        for (const b of W.BRIDGES) if (!b.destroyed && Math.hypot(px - b.x, py - b.y) < 56) { onBridge = true; break; }
        if (!onBridge) {
          let best = null, bd = 1e9;
          for (const b of W.BRIDGES) {
            if (b.destroyed) continue;
            const d0 = Math.hypot(x0 - b.x, y0 - b.y), d1 = Math.hypot(x1 - b.x, y1 - b.y);
            if (d0 + d1 < bd) { bd = d0 + d1; best = b; }
          }
          return best;
        }
      }
    }
    return null;
  };
  W.onRoad = function (x, y) {
    for (const rd of W.ROADS) if (U.distToPolyline(x, y, rd.pts) < rd.w * 0.55) return true;
    return false;
  };

  /* Cover lookup: sandbags, buildings/ruins, forests, rocks, traincars */
  W.getCover = function (x, y, type) {
    const isFoot = type === 'infantry' || type === 'sniper' || type === 'atgm';
    if (isFoot) {
      let best = null;
      const pick = (mult, kind) => { if (!best || mult < best.mult) best = { mult, kind }; };
      for (const p of W.PROPS) {
        if (p.t === 'sandbag' && U.dist2(x, y, p.x, p.y) < 38 * 38) pick(0.56, 'sandbag');
        else if ((p.t === 'container' || p.t === 'traincar' || p.t === 'crates') && U.dist2(x, y, p.x, p.y) < 42 * 42) pick(0.64, 'prop');
      }
      for (const b of W.BUILDINGS) {
        if (W.pointInBuilding(b, x, y, 22)) pick(b.destroyed ? 0.66 : 0.60, b.destroyed ? 'ruin' : 'building');
      }
      const gx = Math.floor(x / W.TREE_CELL), gy = Math.floor(y / W.TREE_CELL);
      for (let ix = gx - 1; ix <= gx + 1; ix++) for (let iy = gy - 1; iy <= gy + 1; iy++) {
        const arr = W.treeGrid.get(ix + ',' + iy);
        if (!arr) continue;
        for (const t of arr) if (!t.burnt && U.dist2(x, y, t.x, t.y) < 32 * 32) pick(0.65, 'forest');
      }
      for (const r of W.ROCKS) if (U.dist2(x, y, r.x, r.y) < 28 * 28) pick(0.68, 'rock');
      return best;
    }
    for (const b of W.BUILDINGS) {
      if (W.pointInBuilding(b, x, y, 26)) return { mult: 0.84, kind: b.destroyed ? 'ruin' : 'building' };
    }
    return null;
  };
})();
