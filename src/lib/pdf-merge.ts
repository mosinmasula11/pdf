import { PDFDocument } from "@cantoo/pdf-lib";

export interface MergeInput {
  name: string;
  bytes: ArrayBuffer | Uint8Array;
  password?: string;
}

export class PdfPasswordRequiredError extends Error {
  readonly fileIndex: number;
  readonly fileName: string;
  readonly incorrectPassword: boolean;

  constructor(fileIndex: number, fileName: string, incorrectPassword: boolean) {
    super(
      incorrectPassword
        ? `Incorrect password for "${fileName}". Please check the password and try again.`
        : `"${fileName}" is password-protected. Enter its password to merge it.`,
    );
    this.name = "PdfPasswordRequiredError";
    this.fileIndex = fileIndex;
    this.fileName = fileName;
    this.incorrectPassword = incorrectPassword;
  }
}

/**
 * Reorder an array by moving the item at `fromIndex` to `toIndex`.
 */
export function reorderList<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Load a PDF document, automatically unlocking owner-encrypted PDFs (empty user password)
 * and throwing `PdfPasswordRequiredError` when a user password is required or incorrect.
 */
async function loadPdfForMerge(
  bytes: ArrayBuffer | Uint8Array,
  fileIndex: number,
  fileName: string,
  password?: string,
): Promise<PDFDocument> {
  const trimmedPassword = password ?? "";
  if (trimmedPassword.length > 0) {
    try {
      return await PDFDocument.load(bytes, { password: trimmedPassword });
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (/password|encrypt/i.test(message)) {
        throw new PdfPasswordRequiredError(fileIndex, fileName, true);
      }
      throw err;
    }
  }

  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/encrypt/i.test(message)) {
      throw err;
    }
  }

  // Try empty user password first to decrypt owner-restricted / permissions-only PDFs cleanly.
  try {
    return await PDFDocument.load(bytes, { password: "" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (/password|encrypt/i.test(message)) {
      throw new PdfPasswordRequiredError(fileIndex, fileName, false);
    }
    // Fallback for malformed /Encrypt dictionaries without stream encryption.
    return await PDFDocument.load(bytes, { ignoreEncryption: true });
  }
}

/**
 * Merge multiple PDFs in the given order, decrypting encrypted inputs when possible.
 */
export async function mergePdfInputs(inputs: readonly MergeInput[]): Promise<Uint8Array> {
  const destPdf = await PDFDocument.create();

  for (let index = 0; index < inputs.length; index++) {
    const input = inputs[index];
    const srcPdf = await loadPdfForMerge(input.bytes, index, input.name, input.password);
    const copiedPages = await destPdf.copyPages(srcPdf, srcPdf.getPageIndices());
    copiedPages.forEach((page) => destPdf.addPage(page));
  }

  return destPdf.save();
}
