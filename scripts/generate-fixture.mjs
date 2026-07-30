/**
 * Generates a ~6000×6000 PNG suitable for stress-testing crop/export.
 * Output size is typically ~3.5–5MB depending on PNG compression of the pattern.
 *
 * Usage: node scripts/generate-fixture.mjs
 */
import { deflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const WIDTH = 6000
const HEIGHT = 6000
const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'public', 'fixtures', 'stress-6000.png')

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1
    }
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  const crc = crc32(Buffer.concat([typeBuf, data]))
  crcBuf.writeUInt32BE(crc, 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function buildRawScanlines() {
  // RGB rows with a noisy grid so PNG does not compress to a tiny file.
  const rowBytes = 1 + WIDTH * 3
  const raw = Buffer.alloc(HEIGHT * rowBytes)
  for (let y = 0; y < HEIGHT; y++) {
    const rowStart = y * rowBytes
    raw[rowStart] = 0 // filter: None
    for (let x = 0; x < WIDTH; x++) {
      const i = rowStart + 1 + x * 3
      const n = (x * 73 + y * 97) & 0xff
      const band = Math.floor(x / 750) % 3
      raw[i] = band === 0 ? 40 + (n % 80) : 20 + (n % 40)
      raw[i + 1] = band === 1 ? 40 + ((n * 3) % 80) : 30 + ((n * 5) % 40)
      raw[i + 2] = band === 2 ? 40 + ((n * 7) % 80) : 50 + ((n * 11) % 40)
      if (x % 200 === 0 || y % 200 === 0) {
        raw[i] = 220
        raw[i + 1] = 220
        raw[i + 2] = 200
      }
    }
  }
  return raw
}

console.log(`Building ${WIDTH}×${HEIGHT} PNG…`)
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(WIDTH, 0)
ihdr.writeUInt32BE(HEIGHT, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 2 // RGB
ihdr[10] = 0
ihdr[11] = 0
ihdr[12] = 0

const compressed = deflateSync(buildRawScanlines(), { level: 3 })
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const png = Buffer.concat([
  signature,
  chunk('IHDR', ihdr),
  chunk('IDAT', compressed),
  chunk('IEND', Buffer.alloc(0)),
])

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, png)

const mb = (png.length / (1024 * 1024)).toFixed(2)
const sha = createHash('sha256').update(png).digest('hex').slice(0, 12)
console.log(`Wrote ${outPath}`)
console.log(`Size: ${mb} MB · sha256:${sha}…`)
if (png.length < 3.5 * 1024 * 1024) {
  console.warn('Warning: file is under ~3.5MB; still large-pixel stress, but not 4MB-class.')
}
