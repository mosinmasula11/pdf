import { describe, expect, it } from "vitest";
import { PDFDocument } from "@cantoo/pdf-lib";
import { mergePdfInputs, PdfPasswordRequiredError, reorderList } from "./pdf-merge";

async function createSamplePdf(width: number, height: number, options?: { userPassword?: string; ownerPassword?: string }) {
  const doc = await PDFDocument.create();
  doc.addPage([width, height]);
  if (options?.ownerPassword) {
    doc.encrypt({
      userPassword: options.userPassword ?? "",
      ownerPassword: options.ownerPassword,
      permissions: { printing: "highResolution", copying: true },
    });
  }
  return doc.save();
}

describe("pdf-merge", () => {
  it("reorders items cleanly without mutating the original list", () => {
    const initial = ["Aug_2026.pdf", "Oct_2026.pdf", "Sep_2026.pdf"];
    const reordered = reorderList(initial, 2, 1);

    expect(reordered).toEqual(["Aug_2026.pdf", "Sep_2026.pdf", "Oct_2026.pdf"]);
    expect(initial).toEqual(["Aug_2026.pdf", "Oct_2026.pdf", "Sep_2026.pdf"]);
    expect(reorderList(initial, -1, 1)).toEqual(initial);
    expect(reorderList(initial, 1, 5)).toEqual(initial);
  });

  it("merges PDFs in the requested sequence", async () => {
    const aug = await createSamplePdf(200, 300);
    const sep = await createSamplePdf(300, 400);
    const oct = await createSamplePdf(400, 500);

    const mergedBytes = await mergePdfInputs([
      { name: "Aug_2026.pdf", bytes: aug },
      { name: "Sep_2026.pdf", bytes: sep },
      { name: "Oct_2026.pdf", bytes: oct },
    ]);

    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(3);
    expect(mergedDoc.getPage(0).getSize()).toEqual({ width: 200, height: 300 });
    expect(mergedDoc.getPage(1).getSize()).toEqual({ width: 300, height: 400 });
    expect(mergedDoc.getPage(2).getSize()).toEqual({ width: 400, height: 500 });
  });

  it("decrypts and merges owner-encrypted PDFs without a user password", async () => {
    const aug = await createSamplePdf(210, 310, { ownerPassword: "owner-only-lock" });
    const sep = await createSamplePdf(310, 410, { ownerPassword: "another-owner-lock" });

    const mergedBytes = await mergePdfInputs([
      { name: "Aug_2026.pdf", bytes: aug },
      { name: "Sep_2026.pdf", bytes: sep },
    ]);

    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(2);
    expect(mergedDoc.getPage(0).getSize()).toEqual({ width: 210, height: 310 });
    expect(mergedDoc.getPage(1).getSize()).toEqual({ width: 310, height: 410 });
  });

  it("throws PdfPasswordRequiredError for user-password-protected PDFs and merges once password is supplied", async () => {
    const openPdf = await createSamplePdf(220, 320);
    const lockedPdf = await createSamplePdf(330, 430, { userPassword: "secret", ownerPassword: "owner" });

    await expect(
      mergePdfInputs([
        { name: "Aug_2026.pdf", bytes: openPdf },
        { name: "Sep_2026.pdf", bytes: lockedPdf },
      ]),
    ).rejects.toMatchObject({
      name: "PdfPasswordRequiredError",
      fileIndex: 1,
      fileName: "Sep_2026.pdf",
      incorrectPassword: false,
    });

    await expect(
      mergePdfInputs([
        { name: "Aug_2026.pdf", bytes: openPdf },
        { name: "Sep_2026.pdf", bytes: lockedPdf, password: "wrong" },
      ]),
    ).rejects.toBeInstanceOf(PdfPasswordRequiredError);

    const mergedBytes = await mergePdfInputs([
      { name: "Aug_2026.pdf", bytes: openPdf },
      { name: "Sep_2026.pdf", bytes: lockedPdf, password: "secret" },
    ]);

    const mergedDoc = await PDFDocument.load(mergedBytes);
    expect(mergedDoc.getPageCount()).toBe(2);
    expect(mergedDoc.getPage(1).getSize()).toEqual({ width: 330, height: 430 });
  });
});
