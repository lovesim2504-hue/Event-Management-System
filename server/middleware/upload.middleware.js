
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

// Cloudinary storage for event banners
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "eventhub/events",
    allowed_formats: ["png", "jpg", "jpeg", "webp"],
  },
});

// Multer configuration
const upload = multer({
  storage,

  // Maximum file size: 5MB
  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  // Allow only image files
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Only PNG, JPG, JPEG and WEBP event banner images are allowed."
        )
      );
    }
  },
});

export default upload;
