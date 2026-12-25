import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";

const PHOTO_DIR = path.resolve(process.env.MOM_PHOTOS_DIR || "src/files/mom");
// Outside the project so pm2's file watching doesn't restart on every resize
const CACHE_DIR = path.join(os.tmpdir(), "mom-photos-cache");
const SUPPORTED = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".tif", ".tiff"]);
const MAX_EDGE = 1400;

// Keep memory low: production restarts at 200MB
sharp.concurrency(1);
sharp.cache(false);

const known = new Map(); // id -> { id, width, height } or null if unreadable
const resizing = new Map(); // id -> in-progress resize
const warned = new Set(); // unsupported files already logged

async function scanFolder() {
  let names;
  try {
    names = await fs.readdir(PHOTO_DIR);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }

  const files = [];
  for (const name of names.sort()) {
    if (name.startsWith(".")) continue;
    if (!SUPPORTED.has(path.extname(name).toLowerCase())) {
      if (!warned.has(name)) {
        warned.add(name);
        console.warn(`Mom photos: skipping ${name} (unsupported format)`);
      }
      continue;
    }
    const file = path.join(PHOTO_DIR, name);
    const { size, mtimeMs } = await fs.stat(file);
    // Changes whenever the file does, so photos can be cached forever
    const id = crypto.createHash("sha256").update(`${name}:${size}:${mtimeMs}`).digest("hex").slice(0, 16);
    files.push({ id, file });
  }
  return files;
}

async function describe({ id, file }) {
  if (!known.has(id)) {
    try {
      const { autoOrient } = await sharp(file).metadata();
      known.set(id, { id, width: autoOrient.width, height: autoOrient.height });
    } catch (err) {
      console.warn(`Mom photos: skipping ${path.basename(file)} (${err.message})`);
      known.set(id, null);
    }
  }
  return known.get(id);
}

export async function listPhotos() {
  const photos = [];
  for (const entry of await scanFolder()) {
    const photo = await describe(entry);
    if (photo) photos.push(photo);
  }
  return photos;
}

async function resize(file, output) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const partial = `${output}.${process.pid}.tmp`;
  // Applies the camera's rotation, and drops metadata such as GPS location
  await sharp(file)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(partial);
  await fs.rename(partial, output);
}

// Returns the path of a phone-sized copy, or null if there is no such photo
export async function getPhotoFile(id) {
  const entry = (await scanFolder()).find((photo) => photo.id === id);
  if (!entry) return null;

  const output = path.join(CACHE_DIR, `${id}.webp`);
  try {
    await fs.access(output);
    return output;
  } catch {
    // Not resized yet
  }

  if (!resizing.has(id)) {
    resizing.set(id, resize(entry.file, output).finally(() => resizing.delete(id)));
  }
  await resizing.get(id);
  return output;
}
