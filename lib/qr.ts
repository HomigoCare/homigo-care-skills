// Pure offline QR Code generator (ISO/IEC 18004, Byte mode, EC Level L, Versions 1-4).
// Generates real scannable QR matrices with zero external CDN or npm dependencies.

const VERSION_INFO: Record<
  number,
  { size: number; totalCodewords: number; dataCodewords: number; ecCodewords: number; align: number[] }
> = {
  1: { size: 21, totalCodewords: 26, dataCodewords: 19, ecCodewords: 7, align: [] },
  2: { size: 25, totalCodewords: 44, dataCodewords: 34, ecCodewords: 10, align: [6, 18] },
  3: { size: 29, totalCodewords: 70, dataCodewords: 55, ecCodewords: 15, align: [6, 22] },
  4: { size: 33, totalCodewords: 100, dataCodewords: 80, ecCodewords: 20, align: [6, 26] },
};

// GF(256) with primitive polynomial 0x11D
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Array(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let i = 0; i < ecLen; i += 1) {
      rem[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return rem;
}

function utf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const out: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return out;
}

function pickVersion(byteLen: number): number {
  for (let v = 1; v <= 4; v += 1) {
    const cap = VERSION_INFO[v].dataCodewords - 2; // 4-bit mode + 8-bit len + 4-bit term ~= 2 bytes
    if (byteLen <= cap) return v;
  }
  return 4;
}

function encodeDataCodewords(bytes: number[], dataCodewords: number): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };
  const maxBytes = dataCodewords - 2;
  const payload = bytes.slice(0, maxBytes);
  // Byte mode indicator 0100
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  // Terminator up to 4 bits
  const maxBits = dataCodewords * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (codewords.length < dataCodewords) {
    codewords.push(pads[p % 2]);
    p += 1;
  }
  return codewords;
}

function formatBits(maskId: number): number {
  // EC Level L = 01
  const data = (0b01 << 3) | maskId;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function makeMatrix(size: number): { grid: (boolean | null)[][]; reserved: boolean[][] } {
  return {
    grid: Array.from({ length: size }, () => Array<boolean | null>(size).fill(null)),
    reserved: Array.from({ length: size }, () => Array<boolean>(size).fill(false)),
  };
}

function setModule(
  grid: (boolean | null)[][],
  reserved: boolean[][],
  r: number,
  c: number,
  val: boolean,
  isReserved = true,
) {
  grid[r][c] = val;
  if (isReserved) reserved[r][c] = true;
}

function placeFinder(grid: (boolean | null)[][], reserved: boolean[][], r0: number, c0: number, size: number) {
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || c < 0 || r >= size || c >= size) continue;
      const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      setModule(grid, reserved, r, c, inOuter && (isBorder || isCenter));
    }
  }
}

function placeAlignment(grid: (boolean | null)[][], reserved: boolean[][], r0: number, c0: number) {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setModule(grid, reserved, r0 + dr, c0 + dc, dark);
    }
  }
}

function buildBaseMatrix(version: number): { grid: (boolean | null)[][]; reserved: boolean[][] } {
  const info = VERSION_INFO[version];
  const { size } = info;
  const { grid, reserved } = makeMatrix(size);

  placeFinder(grid, reserved, 0, 0, size);
  placeFinder(grid, reserved, 0, size - 7, size);
  placeFinder(grid, reserved, size - 7, 0, size);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setModule(grid, reserved, 6, i, i % 2 === 0);
    setModule(grid, reserved, i, 6, i % 2 === 0);
  }

  // Alignment pattern (Version 2-4 only have one bottom-right alignment center not overlapping finders)
  if (info.align.length === 2) {
    placeAlignment(grid, reserved, info.align[1], info.align[1]);
  }

  // Dark module
  setModule(grid, reserved, size - 8, 8, true);

  // Reserve format info slots
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 1 - i] = true;
    if (i < 7) reserved[size - 1 - i][8] = true;
  }

  return { grid, reserved };
}

function applyMask(base: boolean[][], reserved: boolean[][], maskId: number): boolean[][] {
  const size = base.length;
  const out = base.map((row) => row.slice());
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      let flip = false;
      if (maskId === 0) flip = (r + c) % 2 === 0;
      else if (maskId === 1) flip = r % 2 === 0;
      else if (maskId === 2) flip = c % 3 === 0;
      else if (maskId === 3) flip = (r + c) % 3 === 0;
      else if (maskId === 4) flip = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      else if (maskId === 5) flip = ((r * c) % 2) + ((r * c) % 3) === 0;
      else if (maskId === 6) flip = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      else flip = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      if (flip) out[r][c] = !out[r][c];
    }
  }
  return out;
}

function writeFormatInfo(matrix: boolean[][], maskId: number) {
  const size = matrix.length;
  const bits = formatBits(maskId);
  const bit = (idx: number) => ((bits >> idx) & 1) === 1;

  for (let i = 0; i <= 5; i += 1) matrix[8][i] = bit(14 - i);
  matrix[8][7] = bit(8);
  matrix[8][8] = bit(7);
  matrix[7][8] = bit(6);
  for (let i = 0; i <= 5; i += 1) matrix[5 - i][8] = bit(5 - i);

  for (let i = 0; i < 8; i += 1) matrix[8][size - 1 - i] = bit(i);
  for (let i = 0; i < 7; i += 1) matrix[size - 1 - i][8] = bit(14 - i);
}

function scorePenalty(m: boolean[][]): number {
  const size = m.length;
  let score = 0;
  // Adjacent runs in rows & cols
  for (let i = 0; i < size; i += 1) {
    let rRun = 1;
    let cRun = 1;
    for (let j = 1; j < size; j += 1) {
      if (m[i][j] === m[i][j - 1]) rRun += 1;
      else {
        if (rRun >= 5) score += rRun - 2;
        rRun = 1;
      }
      if (m[j][i] === m[j - 1][i]) cRun += 1;
      else {
        if (cRun >= 5) score += cRun - 2;
        cRun = 1;
      }
    }
    if (rRun >= 5) score += rRun - 2;
    if (cRun >= 5) score += cRun - 2;
  }
  // 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

export function generateQrMatrix(text: string): { version: number; size: number; modules: boolean[][] } {
  const bytes = utf8Bytes(text || 'HOMIGO');
  const version = pickVersion(bytes.length);
  const info = VERSION_INFO[version];
  const data = encodeDataCodewords(bytes, info.dataCodewords);
  const ec = rsComputeEc(data, info.ecCodewords);
  const stream = [...data, ...ec];

  const { grid, reserved } = buildBaseMatrix(version);
  const size = info.size;

  // Place data bits in zig-zag columns
  let bitIndex = 0;
  const totalBits = stream.length * 8;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < size; i += 1) {
      const r = upward ? size - 1 - i : i;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (reserved[r][c]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          const byte = stream[Math.floor(bitIndex / 8)];
          dark = ((byte >> (7 - (bitIndex % 8))) & 1) === 1;
          bitIndex += 1;
        }
        grid[r][c] = dark;
      }
    }
    upward = !upward;
  }

  const base = grid.map((row) => row.map((cell) => cell === true));
  let best = base;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = applyMask(base, reserved, mask);
    writeFormatInfo(candidate, mask);
    const pen = scorePenalty(candidate);
    if (pen < bestScore) {
      bestScore = pen;
      best = candidate;
    }
  }

  return { version, size, modules: best };
}

export function qrToSvgPath(modules: boolean[][], quiet = 2): { size: number; path: string } {
  const n = modules.length;
  const parts: string[] = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (modules[r][c]) {
        parts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }
  return { size: n + quiet * 2, path: parts.join('') };
}
