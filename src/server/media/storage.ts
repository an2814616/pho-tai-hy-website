import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/** Thư mục lưu ảnh: MEDIA_STORAGE_DIR (nếu đặt) hoặc ./storage/media. Phải được sao lưu ở G5. */
export function mediaRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.MEDIA_STORAGE_DIR || "storage/media");
}

export const STORAGE_KEY_PATTERN = /^[a-f0-9]{32}$/;
export const VARIANT_FILE_PATTERN = /^(\d{3,4})\.webp$/;

export function newStorageKey(): string {
  return randomBytes(16).toString("hex");
}

function variantPath(storageKey: string, width: number): string {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) throw new Error("Invalid storage key");
  return path.join(/*turbopackIgnore: true*/ mediaRoot(), storageKey, `${width}.webp`);
}

export async function writeVariants(
  storageKey: string,
  variants: { width: number; data: Buffer }[],
): Promise<void> {
  await mkdir(path.join(/*turbopackIgnore: true*/ mediaRoot(), storageKey), { recursive: true });
  await Promise.all(variants.map((v) => writeFile(variantPath(storageKey, v.width), v.data)));
}

export async function readVariant(storageKey: string, width: number): Promise<Buffer | null> {
  try {
    return await readFile(variantPath(storageKey, width));
  } catch {
    return null;
  }
}

export async function removeAsset(storageKey: string): Promise<void> {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) return;
  await rm(path.join(/*turbopackIgnore: true*/ mediaRoot(), storageKey), { recursive: true, force: true });
}
