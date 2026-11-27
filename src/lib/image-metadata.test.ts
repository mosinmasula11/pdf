import { beforeAll, expect, it } from "vitest";
import sharp from "sharp";
import { deflateSync } from "node:zlib";
import { EMPTY_IMAGE_METADATA, imageMetadataXmp, inspectImageMetadata, parseMetadataImage, rewriteImageMetadata } from "./image-metadata";

const samples: Record<string, Uint8Array> = {};
const fields = { ...EMPTY_IMAGE_METADATA, title: "A <quiet> & bright day", author: "Maya Rao", description: "A garden in the morning.", copyright: "© 2026 Maya Rao", keywords: "garden, flowers, morning" };
beforeAll(async () => {
  const pixels = Buffer.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 255, 255, 0, 255, 255, 0, 255, 128, 0, 255, 255, 255]);
  for (const format of ["jpeg", "png", "webp"] as const) samples[format] = await sharp(pixels, { raw: { width: 3, height: 2, channels: 4 } }).toFormat(format).toBuffer();
  samples.progressive = await sharp(samples.jpeg).jpeg({ progressive: true }).withMetadata({ orientation: 6 }).withExifMerge({ IFD0: { Artist: "Private camera owner", ImageDescription: "Sensitive photo", Copyright: "Private copyright" } }).toBuffer();
});

it.each(["jpeg", "png", "webp"])("adds, reads, and removes metadata in %s without recompressing pixels", async format => {
  const source = samples[format], originalBytes = Array.from(source), added = rewriteImageMetadata(source, fields);
  expect(Array.from(source)).toEqual(originalBytes);
  const report = await inspectImageMetadata(added);
  expect(report.fields.title).toBe(fields.title);
  expect(report.fields.author).toBe(fields.author);
  expect(report.fields.description).toBe(fields.description);
  expect(report.fields.copyright).toBe(fields.copyright);
  expect(report.fields.keywords).toContain("garden");
  expect(report.warning).toBe("");
  const removed = rewriteImageMetadata(added, EMPTY_IMAGE_METADATA, false);
  const clean = await inspectImageMetadata(removed);
  expect(clean.fields).toEqual(EMPTY_IMAGE_METADATA);
  expect(clean.groups).not.toContain("XMP");
  const before = await sharp(source).ensureAlpha().raw().toBuffer();
  expect(await sharp(added).ensureAlpha().raw().toBuffer()).toEqual(before);
  expect(await sharp(removed).ensureAlpha().raw().toBuffer()).toEqual(before);
  const pixelKinds = format === "jpeg" ? ["SCAN", "JPEG"] : format === "png" ? ["IDAT", "PLTE", "tRNS"] : ["VP8 ", "VP8L", "ALPH", "ANIM", "ANMF"];
  expect(parseMetadataImage(added).parts.filter(part => pixelKinds.includes(part.kind)).map(part => Array.from(part.raw))).toEqual(parseMetadataImage(source).parts.filter(part => pixelKinds.includes(part.kind)).map(part => Array.from(part.raw)));
});
it("strips progressive JPEG EXIF while retaining only requested orientation and color", async () => {
  const original = await inspectImageMetadata(samples.progressive);
  expect(original.fields.author).toBe("Private camera owner");
  expect(original.image.orientation).toBe(6);
  const kept = rewriteImageMetadata(samples.progressive);
  const report = await inspectImageMetadata(kept);
  expect(report.fields.author).toBe("");
  expect(report.fields.description).toBe("");
  expect(report.image.orientation).toBe(6);
  expect(await sharp(kept).rotate().raw().toBuffer()).toEqual(await sharp(samples.progressive).rotate().raw().toBuffer());
  const stripped = await inspectImageMetadata(rewriteImageMetadata(samples.progressive, EMPTY_IMAGE_METADATA, false));
  expect(stripped.image.orientation).toBeUndefined();
  expect(stripped.groups).not.toContain("EXIF");
  expect(stripped.groups).not.toContain("Color profile");
});
it("supports lossless WebP alpha and updates its extended-container flags", async () => {
  const source = await sharp(samples.png).webp({ lossless: true }).toBuffer();
  const output = rewriteImageMetadata(source, fields);
  const image = parseMetadataImage(output);
  expect(image.parts[0].kind).toBe("VP8X");
  expect(image.parts[0].data[0] & 0x04).toBe(0x04);
  expect(await sharp(output).ensureAlpha().raw().toBuffer()).toEqual(await sharp(source).ensureAlpha().raw().toBuffer());
  const clean = parseMetadataImage(rewriteImageMetadata(output));
  expect(clean.parts[0].data[0] & 0x0c).toBe(0);
});
it("rejects corrupt, truncated, oversized, and unsupported images", () => {
  expect(() => parseMetadataImage(new Uint8Array([1, 2, 3]))).toThrow("supports JPEG");
  for (const format of ["jpeg", "png", "webp"]) expect(() => parseMetadataImage(samples[format].subarray(0, -8))).toThrow();
  const damaged = Uint8Array.from(samples.png); damaged[20] ^= 1;
  expect(() => parseMetadataImage(damaged)).toThrow("invalid");
  expect(() => parseMetadataImage(new Uint8Array(30 * 1024 * 1024 + 1))).toThrow("30 MB");
});
it("escapes XML safely and refuses excessive metadata or control characters", () => {
  const xmp = imageMetadataXmp(fields);
  expect(xmp).toContain("A &lt;quiet&gt; &amp; bright day");
  expect(() => imageMetadataXmp({ ...fields, title: "x".repeat(1001) })).toThrow();
  expect(() => imageMetadataXmp({ ...fields, author: "name\0secret" })).toThrow();
});
it("detects and removes real EXIF GPS coordinates", async () => {
  const tiff = new Uint8Array(128), data = new DataView(tiff.buffer);
  tiff.set([73, 73, 42, 0, 8, 0, 0, 0]);
  data.setUint16(8, 1, true); data.setUint16(10, 0x8825, true); data.setUint16(12, 4, true); data.setUint32(14, 1, true); data.setUint32(18, 26, true);
  data.setUint16(26, 4, true);
  for (let i = 0; i < 4; i++) {
    const at = 28 + i * 12; data.setUint16(at, i + 1, true); data.setUint16(at + 2, i % 2 ? 5 : 2, true); data.setUint32(at + 4, i % 2 ? 3 : 2, true);
    if (i % 2) data.setUint32(at + 8, i === 1 ? 80 : 104, true); else tiff[at + 8] = i === 0 ? 78 : 69;
  }
  for (const [start, degrees] of [[80, 12], [104, 77]]) for (let i = 0; i < 3; i++) { data.setUint32(start + i * 8, i === 0 ? degrees : i === 1 ? 30 : 0, true); data.setUint32(start + i * 8 + 4, 1, true); }
  const payload = new Uint8Array(6 + tiff.length); payload.set(new TextEncoder().encode("Exif\0\0")); payload.set(tiff, 6);
  const source = new Uint8Array(samples.jpeg.length + payload.length + 4); source.set([255, 216, 255, 225]); new DataView(source.buffer).setUint16(4, payload.length + 2); source.set(payload, 6); source.set(samples.jpeg.subarray(2), payload.length + 6);
  const report = await inspectImageMetadata(source);
  expect(report.hasGps).toBe(true);
  expect(report.entries).toContainEqual({ name: "latitude", value: "12.5" });
  const clean = await inspectImageMetadata(rewriteImageMetadata(source));
  expect(clean.hasGps).toBe(false);
  expect(clean.groups).not.toContain("EXIF");
});
it("reads and removes compressed PNG text", async () => {
  const payload = Buffer.concat([Buffer.from("Title\0\0", "ascii"), deflateSync(Buffer.from("Compressed title", "latin1"))]);
  const chunk = Buffer.alloc(payload.length + 12); chunk.writeUInt32BE(payload.length); chunk.write("zTXt", 4, "ascii"); payload.copy(chunk, 8);
  let crc = 0xffffffff; for (const byte of chunk.subarray(4, -4)) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ crc >>> 1 : crc >>> 1; } chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, chunk.length - 4);
  const source = Buffer.concat([samples.png.subarray(0, -12), chunk, samples.png.subarray(-12)]);
  expect((await inspectImageMetadata(source)).fields.title).toBe("Compressed title");
  expect((await inspectImageMetadata(rewriteImageMetadata(source))).fields.title).toBe("");
});
it.each(["png", "webp"] as const)("removes embedded EXIF GPS from %s", async format => {
  const source = await sharp(samples.png).withExif({ IFD0: { Artist: "Private owner" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "0/1 30/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "1/1 30/1 0/1" } }).toFormat(format).toBuffer();
  const original = await inspectImageMetadata(source);
  expect(original.fields.author).toBe("Private owner");
  expect(original.hasGps).toBe(true);
  const report = await inspectImageMetadata(rewriteImageMetadata(source));
  expect(report.fields.author).toBe("");
  expect(report.hasGps).toBe(false);
});
it("retains WebP animation frames and timing", async () => {
  const frame = await sharp(samples.png).ensureAlpha().raw().toBuffer();
  const next = Buffer.from(frame.map((value, index) => index % 4 === 3 ? value : 255 - value));
  const source = await sharp(Buffer.concat([frame, next]), { raw: { width: 3, height: 4, channels: 4, pageHeight: 2 } }).webp({ loop: 0, delay: [100, 200] }).toBuffer();
  const output = rewriteImageMetadata(source, fields);
  const original = await sharp(source, { animated: true }).metadata();
  const metadata = await sharp(output, { animated: true }).metadata();
  expect(original.pages).toBe(2);
  expect(metadata.pages).toBe(original.pages);
  expect(metadata.delay).toEqual(original.delay);
  expect(await sharp(output, { animated: true }).raw().toBuffer()).toEqual(await sharp(source, { animated: true }).raw().toBuffer());
});
