import { Router } from "express";
import { getPhoto, getPhotos } from "../controllers/momController.js";

const router = Router();

router.get("/photos", getPhotos);
router.get("/photos/:id", getPhoto);

export default router;
