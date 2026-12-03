import zlib from 'node:zlib';

export function decodePng(buf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }

  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!bpp || bitDepth !== 8) {
    throw new Error(`PNG não suportado: colorType=${colorType} bitDepth=${bitDepth}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const byte = raw[srcOff + x];
      const a = x >= bpp ? out[dstOff + x - bpp] : 0;
      const b = y > 0 ? out[dstOff - stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[dstOff - stride + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + a) & 255;
      else if (filter === 2) val = (byte + b) & 255;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        val = (byte + pr) & 255;
      }
      out[dstOff + x] = val;
    }
  }

  return { width, height, bpp, data: out };
}

// Compara dois PNGs permitindo tolerância de canal RGB e 1px de margem de anti-aliasing entre OS.
export function compararPng(bufBase, bufAtual, { channelTol = 20, maxHeightDiff = 0 } = {}) {
  const a = decodePng(bufBase);
  const b = decodePng(bufAtual);
  const heightDiff = Math.abs(a.height - b.height);

  if (a.width !== b.width || heightDiff > maxHeightDiff) {
    return {
      sizeMismatch: true,
      baseSize: `${a.width}x${a.height}`,
      atualSize: `${b.width}x${b.height}`,
      heightDiff,
      diffPct: 100,
    };
  }

  const w = a.width;
  const h = Math.min(a.height, b.height);
  let diffPixels = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ia = (y * w + x) * a.bpp;
      const ib = (y * w + x) * b.bpp;
      if (
        Math.abs(a.data[ia] - b.data[ib]) > channelTol ||
        Math.abs(a.data[ia + 1] - b.data[ib + 1]) > channelTol ||
        Math.abs(a.data[ia + 2] - b.data[ib + 2]) > channelTol
      ) {
        let matchedNeighbor = false;
        for (let dy = -1; dy <= 1 && !matchedNeighbor; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const nb = (ny * w + nx) * b.bpp;
            if (
              Math.abs(a.data[ia] - b.data[nb]) <= channelTol &&
              Math.abs(a.data[ia + 1] - b.data[nb + 1]) <= channelTol &&
              Math.abs(a.data[ia + 2] - b.data[nb + 2]) <= channelTol
            ) {
              matchedNeighbor = true;
              break;
            }
          }
        }
        if (!matchedNeighbor) diffPixels++;
      }
    }
  }

  const total = w * h;
  return {
    sizeMismatch: false,
    baseSize: `${a.width}x${a.height}`,
    atualSize: `${b.width}x${b.height}`,
    heightDiff,
    diffPixels,
    totalPixels: total,
    diffPct: Number(((diffPixels * 100) / total).toFixed(3)),
  };
}
