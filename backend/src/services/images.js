import sharp from "sharp";
import { v2 as cloud } from "cloudinary";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
export const uploads = path.resolve(process.env.UPLOAD_DIR || "uploads");
export function configureStorage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.CLOUDINARY_CLOUD_NAME
  ) {
    for (const key of [
      "CLOUDINARY_CLOUD_NAME",
      "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET",
    ])
      if (!process.env[key]) throw Error("Missing " + key);
    cloud.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }
}
export async function saveImage(buffer) {
  let bytes;
  try {
    const image = sharp(buffer, { limitInputPixels: 32000000 });
    if (!["jpeg", "png", "webp"].includes((await image.metadata()).format))
      throw Error();
    bytes = await image
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw Object.assign(
      Error("Choose a valid JPEG, PNG or WebP image under 32 megapixels."),
      { status: 422 },
    );
  }
  const id = randomUUID();
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    const result = await new Promise((resolve, reject) =>
      cloud.uploader
        .upload_stream({ public_id: (process.env.CLOUDINARY_MEDIA_FOLDER || "huddle") + "/" + id }, (error, value) =>
          error ? reject(error) : resolve(value),
        )
        .end(bytes),
    );
    return { imageUrl: result.secure_url, imagePublicId: result.public_id };
  }
  await mkdir(uploads, { recursive: true });
  await writeFile(path.join(uploads, id + ".webp"), bytes);
  return { imageUrl: "/uploads/" + id + ".webp", imagePublicId: id };
}
export function discardImage(image) {
  return process.env.CLOUDINARY_CLOUD_NAME
    ? cloud.uploader.destroy(image.imagePublicId)
    : unlink(path.join(uploads, image.imagePublicId + ".webp"));
}

