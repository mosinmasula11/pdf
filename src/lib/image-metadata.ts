export type MetadataImageFormat = "jpeg" | "png" | "webp";
export interface ImageMetadataFields { title: string; author: string; description: string; copyright: string; keywords: string; created: string; software: string }
export const EMPTY_IMAGE_METADATA: ImageMetadataFields = { title: "", author: "", description: "", copyright: "", keywords: "", created: "", software: "" };
export const IMAGE_METADATA_LIMIT = 30 * 1024 * 1024;
interface Part { kind: string; data: Uint8Array; raw: Uint8Array }
export interface MetadataImage { format: MetadataImageFormat; mime: string; width: number; height: number; parts: Part[]; orientation?: number }
export interface ImageMetadataReport { image: MetadataImage; entries: { name: string; value: string }[]; fields: ImageMetadataFields; groups: string[]; hasGps: boolean; warning: string }
const encoder = new TextEncoder();
const ascii = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);
const utf8 = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
function join(...arrays: Uint8Array[]) { const result = new Uint8Array(arrays.reduce((size, bytes) => size + bytes.length, 0)); let offset = 0; for (const bytes of arrays) { result.set(bytes, offset); offset += bytes.length; } return result; }
function view(bytes: Uint8Array) { return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); }
const u24 = (bytes: Uint8Array, start: number) => bytes[start] | bytes[start + 1] << 8 | bytes[start + 2] << 16;
const invalid = () => new Error("This image is incomplete or has an invalid file structure. Choose another JPEG, PNG, or WebP.");
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => { let crc = value; for (let i = 0; i < 8; i++) crc = crc & 1 ? 0xedb88320 ^ crc >>> 1 : crc >>> 1; return crc >>> 0; });
function crc32(bytes: Uint8Array) { let crc = 0xffffffff; for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8; return (crc ^ 0xffffffff) >>> 0; }
function exifOrientation(tiff: Uint8Array): number | undefined {
  try {
    const data = view(tiff), little = ascii(tiff.subarray(0, 2)) === "II";
    if ((!little && ascii(tiff.subarray(0, 2)) !== "MM") || data.getUint16(2, little) !== 42) return;
    const start = data.getUint32(4, little), count = data.getUint16(start, little);
    for (let i = 0; i < Math.min(count, 4096); i++) {
      const at = start + 2 + i * 12;
      if (data.getUint16(at, little) === 0x112 && data.getUint16(at + 2, little) === 3 && data.getUint32(at + 4, little) === 1) {
        const value = data.getUint16(at + 8, little); return value >= 1 && value <= 8 ? value : undefined;
      }
    }
  } catch { /* Malformed EXIF can still be removed without interpreting it. */ }
}
function orientationTiff(orientation: number) {
  const bytes = new Uint8Array(26), data = view(bytes);
  bytes.set([73, 73, 42, 0, 8, 0, 0, 0]); data.setUint16(8, 1, true); data.setUint16(10, 0x112, true); data.setUint16(12, 3, true); data.setUint32(14, 1, true); data.setUint16(18, orientation, true);
  return bytes;
}
function tiffPayload(part: Part, format: MetadataImageFormat) {
  const bytes = part.data;
  if (format === "jpeg" && part.kind === "APP1" && ascii(bytes.subarray(0, 6)) === "Exif\0\0") return bytes.subarray(6);
  if (part.kind === "eXIf" || part.kind === "EXIF") return ascii(bytes.subarray(0, 6)) === "Exif\0\0" ? bytes.subarray(6) : bytes;
}

export function parseMetadataImage(bytes: Uint8Array): MetadataImage {
  if (bytes.length > IMAGE_METADATA_LIMIT) throw new Error("Choose an image smaller than 30 MB.");
  const parts: Part[] = []; let width = 0, height = 0;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2, ended = false;
    while (offset < bytes.length) {
      const start = offset;
      if (bytes[offset++] !== 255) throw invalid();
      while (bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (marker === 0xd9) { parts.push({ kind: "EOI", data: new Uint8Array(), raw: bytes.subarray(start, offset) }); ended = true; break; }
      if (marker === 0 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) throw invalid();
      if (marker === 1) { parts.push({ kind: "TEM", data: new Uint8Array(), raw: bytes.subarray(start, offset) }); continue; }
      if (offset + 2 > bytes.length) throw invalid();
      const length = view(bytes).getUint16(offset), end = offset + length;
      if (length < 2 || end > bytes.length) throw invalid();
      const data = bytes.subarray(offset + 2, end);
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        if (data.length < 5) throw invalid(); height = view(data).getUint16(1); width = view(data).getUint16(3);
      }
      offset = end;
      if (marker === 0xda) {
        while (offset < bytes.length) {
          if (bytes[offset] !== 255) { offset++; continue; }
          let next = offset + 1; while (bytes[next] === 255) next++;
          if (bytes[next] === 0 || (bytes[next] >= 0xd0 && bytes[next] <= 0xd7)) { offset = next + 1; continue; }
          break;
        }
      }
      const kind = marker === 0xda ? "SCAN" : marker === 0xfe ? "COM" : marker >= 0xe0 && marker <= 0xef ? "APP" + (marker - 0xe0) : "JPEG";
      parts.push({ kind, data, raw: bytes.subarray(start, offset) });
    }
    if (!ended || !width || !height || !parts.some(part => part.kind === "SCAN")) throw invalid();
    const image: MetadataImage = { format: "jpeg", mime: "image/jpeg", parts, width, height };
    image.orientation = parts.map(part => tiffPayload(part, image.format)).filter(Boolean).map(data => exifOrientation(data!)).find(Boolean); return image;
  }
  if (bytes.length >= 8 && ascii(bytes.subarray(0, 8)) === "‰PNG\r\n\u001a\n") {
    let offset = 8, ended = false;
    while (offset + 12 <= bytes.length) {
      const length = view(bytes).getUint32(offset), end = offset + 12 + length;
      if (end > bytes.length) throw invalid();
      const kind = ascii(bytes.subarray(offset + 4, offset + 8)), data = bytes.subarray(offset + 8, end - 4);
      if (!/^[A-Za-z]{4}$/.test(kind) || crc32(bytes.subarray(offset + 4, end - 4)) !== view(bytes).getUint32(end - 4)) throw invalid();
      if (!parts.length && kind !== "IHDR") throw invalid();
      if (kind === "IHDR") { if (data.length !== 13 || parts.length) throw invalid(); width = view(data).getUint32(0); height = view(data).getUint32(4); }
      parts.push({ kind, data, raw: bytes.subarray(offset, end) }); offset = end;
      if (kind === "IEND") { if (length) throw invalid(); ended = true; break; }
    }
    if (!ended || !width || !height || !parts.some(part => part.kind === "IDAT")) throw invalid();
    return { format: "png", mime: "image/png", parts, width, height, orientation: parts.filter(part => part.kind === "eXIf").map(part => exifOrientation(part.data)).find(Boolean) };
  }
  if (bytes.length >= 12 && ascii(bytes.subarray(0, 4)) === "RIFF" && ascii(bytes.subarray(8, 12)) === "WEBP") {
    const end = view(bytes).getUint32(4, true) + 8; if (end > bytes.length || end < 20) throw invalid();
    let offset = 12;
    while (offset + 8 <= end) {
      const kind = ascii(bytes.subarray(offset, offset + 4)), length = view(bytes).getUint32(offset + 4, true), next = offset + 8 + length + (length & 1);
      if (next > end) throw invalid();
      const data = bytes.subarray(offset + 8, offset + 8 + length); parts.push({ kind, data, raw: bytes.subarray(offset, next) }); offset = next;
      if (kind === "VP8X" && data.length === 10) { width = u24(data, 4) + 1; height = u24(data, 7) + 1; }
      else if (!width && kind === "VP8 " && data.length >= 10 && data[3] === 0x9d && data[4] === 1 && data[5] === 0x2a) { width = view(data).getUint16(6, true) & 0x3fff; height = view(data).getUint16(8, true) & 0x3fff; }
      else if (!width && kind === "VP8L" && data.length >= 5 && data[0] === 0x2f) { const bits = view(data).getUint32(1, true); width = (bits & 0x3fff) + 1; height = (bits >>> 14 & 0x3fff) + 1; }
    }
    if (offset !== end || !width || !height || !parts.some(part => ["VP8 ", "VP8L", "ANMF"].includes(part.kind))) throw invalid();
    return { format: "webp", mime: "image/webp", parts, width, height, orientation: parts.filter(part => part.kind === "EXIF").map(part => exifOrientation(tiffPayload(part, "webp")!)).find(Boolean) };
  }
  throw new Error("This tool supports JPEG, PNG, and WebP images. The file contents must match one of those formats.");
}

function xml(value: string) { return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!); }
export function imageMetadataXmp(fields: ImageMetadataFields) {
  for (const [key, value] of Object.entries(fields)) if (typeof value !== "string" || value.length > (key === "description" ? 4000 : 1000) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new Error("Metadata fields are too long or contain unsupported control characters.");
  const text = (name: string, value: string) => value.trim() ? `<${name}>${xml(value.trim())}</${name}>` : "";
  const alt = (name: string, value: string) => value.trim() ? `<${name}><rdf:Alt><rdf:li xml:lang="x-default">${xml(value.trim())}</rdf:li></rdf:Alt></${name}>` : "";
  const body = alt("dc:title", fields.title) + alt("dc:description", fields.description) + alt("dc:rights", fields.copyright)
    + (fields.author.trim() ? `<dc:creator><rdf:Seq><rdf:li>${xml(fields.author.trim())}</rdf:li></rdf:Seq></dc:creator>` : "")
    + (fields.keywords.trim() ? `<dc:subject><rdf:Bag>${fields.keywords.split(",").map(value => value.trim()).filter(Boolean).map(value => `<rdf:li>${xml(value)}</rdf:li>`).join("")}</rdf:Bag></dc:subject>` : "")
    + text("xmp:CreateDate", fields.created) + text("xmp:CreatorTool", fields.software);
  return body ? `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">${body}</rdf:Description></rdf:RDF></x:xmpmeta>` : "";
}
function jpegSegment(marker: number, data: Uint8Array) { if (data.length > 65533) throw new Error("Metadata is too large for this JPEG."); const header = new Uint8Array([255, marker, 0, 0]); view(header).setUint16(2, data.length + 2); return join(header, data); }
function pngChunk(kind: string, data: Uint8Array) { const bytes = new Uint8Array(data.length + 12); view(bytes).setUint32(0, data.length); bytes.set(encoder.encode(kind), 4); bytes.set(data, 8); view(bytes).setUint32(bytes.length - 4, crc32(bytes.subarray(4, -4))); return bytes; }
function webpChunk(kind: string, data: Uint8Array) { const bytes = new Uint8Array(8 + data.length + (data.length & 1)); bytes.set(encoder.encode(kind)); view(bytes).setUint32(4, data.length, true); bytes.set(data, 8); return bytes; }

/** Rewrites containers only. Encoded pixels, alpha, and animation frames stay intact. */
export function rewriteImageMetadata(bytes: Uint8Array, fields: ImageMetadataFields = EMPTY_IMAGE_METADATA, keepDisplay = true): Uint8Array {
  const image = parseMetadataImage(bytes), xmp = imageMetadataXmp(fields), tiff = keepDisplay && image.orientation && image.orientation !== 1 ? orientationTiff(image.orientation) : null;
  if (image.format === "jpeg") {
    const extra: Uint8Array[] = [];
    if (tiff) extra.push(jpegSegment(0xe1, join(encoder.encode("Exif\0\0"), tiff)));
    if (xmp) extra.push(jpegSegment(0xe1, join(encoder.encode("http://ns.adobe.com/xap/1.0/\0"), encoder.encode(xmp))));
    const retained = image.parts.flatMap(part => {
      if (!part.kind.startsWith("APP") && part.kind !== "COM") return [part.raw];
      if (keepDisplay && part.kind === "APP2" && ascii(part.data.subarray(0, 12)) === "ICC_PROFILE\0") return [part.raw];
      if (part.kind === "APP14" && ascii(part.data.subarray(0, 5)) === "Adobe") return [jpegSegment(0xee, part.data.subarray(0, 12))];
      if (part.kind === "APP0" && ascii(part.data.subarray(0, 5)) === "JFIF\0" && part.data.length >= 14) { const data = Uint8Array.from(part.data.subarray(0, 14)); data[12] = 0; data[13] = 0; return [jpegSegment(0xe0, data)]; }
      return [];
    });
    return join(new Uint8Array([255, 216]), ...extra, ...retained);
  }
  if (image.format === "png") {
    const color = new Set(["iCCP", "sRGB", "gAMA", "cHRM", "cICP", "mDCV", "cLLI", "pHYs", "sBIT"]);
    const essential = new Set(["tRNS", "acTL", "fcTL", "fdAT"]);
    const extra: Uint8Array[] = [];
    if (tiff) extra.push(pngChunk("eXIf", tiff));
    if (xmp) extra.push(pngChunk("iTXt", join(encoder.encode("XML:com.adobe.xmp"), new Uint8Array(5), encoder.encode(xmp))));
    const names: Record<keyof ImageMetadataFields, string> = { title: "Title", author: "Author", description: "Description", copyright: "Copyright", keywords: "Keywords", created: "Creation Time", software: "Software" };
    for (const key of Object.keys(names) as (keyof ImageMetadataFields)[]) if (fields[key].trim()) extra.push(pngChunk("iTXt", join(encoder.encode(names[key]), new Uint8Array(5), encoder.encode(fields[key].trim()))));
    return join(bytes.subarray(0, 8), ...image.parts.flatMap(part => part.kind === "IEND" ? [...extra, part.raw] : (part.kind[0] === part.kind[0].toUpperCase() || essential.has(part.kind) || (keepDisplay && color.has(part.kind))) ? [part.raw] : []));
  }
  const content = image.parts.filter(part => ["VP8 ", "VP8L", "ALPH", "ANIM", "ANMF"].includes(part.kind) || (keepDisplay && part.kind === "ICCP")).map(part => part.raw);
  if (tiff) content.push(webpChunk("EXIF", tiff));
  if (xmp) content.push(webpChunk("XMP ", encoder.encode(xmp)));
  const originalExtended = image.parts.find(part => part.kind === "VP8X");
  let extended = originalExtended ? Uint8Array.from(originalExtended.data) : undefined;
  if (extended || tiff || xmp || content.some(part => ascii(part.subarray(0, 4)) === "ICCP")) {
    if (!extended) { extended = new Uint8Array(10); const width = image.width - 1, height = image.height - 1; for (let i = 0; i < 3; i++) { extended[4 + i] = width >>> (i * 8) & 255; extended[7 + i] = height >>> (i * 8) & 255; } const lossless = image.parts.find(part => part.kind === "VP8L"); if (lossless && (lossless.data[4] & 16)) extended[0] |= 16; }
    extended[0] &= ~(0x20 | 0x08 | 0x04);
    if (keepDisplay && image.parts.some(part => part.kind === "ICCP")) extended[0] |= 0x20;
    if (tiff) extended[0] |= 0x08; if (xmp) extended[0] |= 0x04;
    content.unshift(webpChunk("VP8X", extended));
  }
  const output = join(encoder.encode("RIFF"), new Uint8Array(4), encoder.encode("WEBP"), ...content); view(output).setUint32(4, output.length - 8, true); return output;
}

async function inflateMetadata(bytes: Uint8Array) {
  const reader = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  const chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) { const chunk = await reader.read(); if (chunk.done) break; length += chunk.value.length; if (length > 256 * 1024) throw new Error("Compressed metadata is too large to inspect."); chunks.push(chunk.value); }
  } finally { await reader.cancel().catch(() => {}); }
  return join(...chunks);
}
async function pngText(part: Part): Promise<[string, string] | null> {
  const end = part.data.indexOf(0); if (end < 1 || end > 79) return null;
  const key = ascii(part.data.subarray(0, end));
  if (part.kind === "tEXt") return [key, ascii(part.data.subarray(end + 1))];
  if (part.kind === "zTXt" && part.data[end + 1] === 0) return [key, ascii(await inflateMetadata(part.data.subarray(end + 2)))];
  if (part.kind !== "iTXt" || part.data[end + 1] > 1 || part.data[end + 2] !== 0) return null;
  let at = end + 3; for (let i = 0; i < 2; i++) { const next = part.data.indexOf(0, at); if (next < 0) return null; at = next + 1; }
  return [key, utf8(part.data[end + 1] ? await inflateMetadata(part.data.subarray(at)) : part.data.subarray(at))];
}
function normalizeXmp(value: unknown): unknown {
  if (typeof value === "string") return value.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (match, name: string) => {
    const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
    if (named[name]) return named[name];
    const number = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : match;
  });
  if (Array.isArray(value)) return value.map(normalizeXmp);
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    if ("value" in item) return normalizeXmp(item.value);
    return Object.fromEntries(Object.entries(item).map(([name, field]) => [name, normalizeXmp(field)]));
  }
  return value;
}
export async function inspectImageMetadata(bytes: Uint8Array): Promise<ImageMetadataReport> {
  const image = parseMetadataImage(bytes), tags: Record<string, unknown> = {}, groups = new Set<string>(); let warning = "";
  const exifr = await import("exifr");
  const parseOptions = { xmp: true, iptc: true, icc: false, reviveValues: false, translateValues: true, userComment: true };
  try {
    const data = image.format === "webp" ? image.parts.filter(part => part.kind === "EXIF").map(part => tiffPayload(part, "webp"))[0] : bytes;
    if (data) Object.assign(tags, await exifr.parse(data, parseOptions) || {});
  } catch { warning = "Some embedded metadata could not be read. It can still be removed."; }
  for (const part of image.parts) {
    const exif = tiffPayload(part, image.format); if (exif) groups.add("EXIF");
    if ((part.kind === "APP2" && ascii(part.data.subarray(0, 12)) === "ICC_PROFILE\0") || part.kind === "iCCP" || part.kind === "ICCP") groups.add("Color profile");
    if (part.kind === "APP13") groups.add("IPTC / Photoshop");
    if (part.kind === "COM") { groups.add("Comments"); tags.Comment = utf8(part.data); }
    if (["tEXt", "zTXt", "iTXt"].includes(part.kind)) groups.add("PNG text");
    let xmp = part.kind === "XMP " ? utf8(part.data) : part.kind === "APP1" && ascii(part.data.subarray(0, 29)) === "http://ns.adobe.com/xap/1.0/\0" ? utf8(part.data.subarray(29)) : "";
    if (["tEXt", "zTXt", "iTXt"].includes(part.kind)) try {
      const text = await pngText(part); if (text) { if (text[0] === "XML:com.adobe.xmp") xmp = text[1]; else tags[text[0]] = text[1]; }
    } catch { warning = "Some compressed metadata could not be read. It can still be removed."; }
    if (xmp) { groups.add("XMP"); try {
      const parsed = normalizeXmp(await exifr.sidecar(encoder.encode(xmp), { reviveValues: false }, "xmp") || {}) as Record<string, unknown>;
      for (const [name, value] of Object.entries(parsed)) {
        if (name === "xmlns") continue;
        if (value && typeof value === "object" && !Array.isArray(value) && ["dc", "xmp", "photoshop", "exif", "tiff"].includes(name)) Object.assign(tags, value);
        else tags[name] = value;
      }
    } catch { warning = "Some XMP metadata could not be read. It can still be removed."; } }
  }
  const readable = (value: unknown): string => Array.isArray(value) ? value.map(readable).join(", ") : value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
  const first = (...keys: string[]) => { for (const key of keys) { const value = tags[key]; if (value !== undefined) { if (value && typeof value === "object" && !Array.isArray(value)) return readable((value as Record<string, unknown>)["x-default"] || Object.values(value)[0]); return readable(value); } } return ""; };
  const fields: ImageMetadataFields = { title: first("title", "Title", "XPTitle", "ObjectName"), author: first("creator", "Author", "Artist", "Byline"), description: first("description", "Description", "ImageDescription", "Caption"), copyright: first("rights", "Copyright"), keywords: first("subject", "Keywords", "XPKeywords"), created: first("CreateDate", "DateTimeOriginal", "Creation Time"), software: first("CreatorTool", "Software") };
  const entries = Object.entries(tags).filter(([, value]) => value !== undefined && !(value instanceof Uint8Array)).map(([name, value]) => ({ name, value: readable(value).slice(0, 4000) }));
  return { image, fields, entries, groups: [...groups], hasGps: entries.some(entry => /GPS|latitude|longitude/i.test(entry.name)), warning };
}
