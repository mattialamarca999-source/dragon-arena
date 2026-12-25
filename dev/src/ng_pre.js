/* Dragon Arena: il minimo che serve al motore dei disegni di Dragon War (NG) per girare da solo. Luce di giorno fissa. */
const L = { p: 0, N: 0, S: 0, dark: 0, shadow: '#2a2140', amtC: .36, amtB: .55, rimTop: '#fff3c0', rimLava: '#ffb35a', fog: '#f4e2c4' };
let CHAR = true, MODE = 'normal', FLASH = 0, FLASHC = '255,255,255';
const NG_LIGHT = () => L, NG_MODE = () => MODE, NG_FLASH = () => `rgba(${FLASHC},${FLASH})`, NG_CHAR = () => CHAR, NG_FC = () => [FLASHC, FLASH];
let TOUCH_T = -1e9; function inputBusy() { return false; }
