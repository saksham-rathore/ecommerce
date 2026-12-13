import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

// WOFF 1 is a table-by-table zlib wrapper around an OpenType font.
const [source, destination] = process.argv.slice(2);
if (!source || !destination) throw new Error('Usage: node scripts/woff-to-sfnt.mjs input.woff output.otf');
const woff = readFileSync(source);
if (woff.toString('ascii', 0, 4) !== 'wOFF') throw new Error('Expected a WOFF 1 file.');
const flavor = woff.toString('ascii', 4, 8);
const count = woff.readUInt16BE(12);
const totalSize = woff.readUInt32BE(16);
const sfnt = Buffer.alloc(totalSize);
woff.copy(sfnt, 0, 4, 8);
sfnt.writeUInt16BE(count, 4);
const power = 2 ** Math.floor(Math.log2(count));
sfnt.writeUInt16BE(power * 16, 6);
sfnt.writeUInt16BE(Math.log2(power), 8);
sfnt.writeUInt16BE(count * 16 - power * 16, 10);

let outputOffset = 12 + count * 16;
let headOffset = -1;
for (let index = 0; index < count; index++) {
  const inputOffset = 44 + index * 20;
  const tag = woff.toString('ascii', inputOffset, inputOffset + 4);
  const compressedAt = woff.readUInt32BE(inputOffset + 4);
  const compressedLength = woff.readUInt32BE(inputOffset + 8);
  const originalLength = woff.readUInt32BE(inputOffset + 12);
  const checksum = woff.readUInt32BE(inputOffset + 16);
  const data = woff.subarray(compressedAt, compressedAt + compressedLength);
  const table = compressedLength < originalLength ? inflateSync(data) : data;
  if (table.length !== originalLength) throw new Error(`Invalid ${tag} table length.`);
  const directoryAt = 12 + index * 16;
  sfnt.write(tag, directoryAt, 4, 'ascii');
  sfnt.writeUInt32BE(checksum, directoryAt + 4);
  sfnt.writeUInt32BE(outputOffset, directoryAt + 8);
  sfnt.writeUInt32BE(originalLength, directoryAt + 12);
  table.copy(sfnt, outputOffset);
  if (tag === 'head') headOffset = outputOffset;
  outputOffset += (originalLength + 3) & ~3;
}
if (outputOffset !== totalSize || headOffset < 0) throw new Error('Invalid WOFF font size or missing head table.');
const sumWords = (data) => {
  let sum = 0;
  for (let at = 0; at < data.length; at += 4) sum = (sum + data.readUInt32BE(at)) >>> 0;
  return sum;
};
sfnt.writeUInt32BE(0, headOffset + 8);
sfnt.writeUInt32BE((0xB1B0AFBA - sumWords(sfnt)) >>> 0, headOffset + 8);
if (sumWords(sfnt) !== 0xB1B0AFBA) throw new Error('OpenType checksum validation failed.');
writeFileSync(destination, sfnt);
console.log(`Converted ${flavor} WOFF to ${destination} (${sfnt.length} bytes).`);
