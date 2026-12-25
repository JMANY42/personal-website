import { getPhotoFile, listPhotos } from "../services/momService.js";

export async function getPhotos(req, res) {
  try {
    res.json(await listPhotos());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load photos" });
  }
}

export async function getPhoto(req, res) {
  try {
    const file = await getPhotoFile(req.params.id);

    if (!file) {
      return res.status(404).json({ error: "Photo not found" });
    }

    res.set("X-Robots-Tag", "noindex");
    res.sendFile(file, { maxAge: "1y", immutable: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load photo" });
  }
}
