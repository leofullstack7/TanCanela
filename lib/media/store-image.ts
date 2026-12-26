import { prisma } from "@/lib/prisma";

const MAX_BYTES = 2_500_000;

function parseDataUrl(dataUrl: string): { contentType: string; bytes: Buffer } {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error("Imagen no válida");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error("La imagen es demasiado grande");
  return { contentType: match[1], bytes };
}

async function uploadBunny(bytes: Buffer, contentType: string, filename: string): Promise<string | null> {
  const zone = process.env.BUNNY_STORAGE_ZONE;
  const key = process.env.BUNNY_STORAGE_API_KEY;
  const cdn = process.env.NEXT_PUBLIC_BUNNY_CDN_BASE_URL || process.env.BUNNY_CDN_BASE_URL;
  if (!zone || !key || !cdn) return null;

  const host = process.env.BUNNY_STORAGE_HOST || "storage.bunnycdn.com";
  const path = `tancanela/${filename}`;
  const res = await fetch(`https://${host}/${zone}/${path}`, {
    method: "PUT",
    headers: {
      AccessKey: key,
      "Content-Type": contentType,
    },
    body: new Uint8Array(bytes),
  });
  if (!res.ok) {
    console.error("[bunny] upload failed", res.status, await res.text());
    return null;
  }
  return `${cdn.replace(/\/$/, "")}/${path}`;
}

export async function storeImageFromDataUrl(dataUrl: string): Promise<string> {
  const { contentType, bytes } = parseDataUrl(dataUrl);
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const filename = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const bunnyUrl = await uploadBunny(bytes, contentType, filename);
  if (bunnyUrl) return bunnyUrl;

  const stored = await prisma.storedImage.create({
    data: { contentType, bytes: Uint8Array.from(bytes) },
  });
  return `/api/media/${stored.id}`;
}
