import type { NextApiRequest, NextApiResponse } from "next";
import multer from "multer";
import { minioClient } from "@/lib/minioclient";
import path from "path";
const BUCKET = process.env.MINIO_BUCKET || "uploads";

// Middleware helper
function runMiddleware(
  req: NextApiRequest,
  res: NextApiResponse,
  fn: Function
) {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) return reject(result);
      resolve(result);
    });
  });
}

// Utility to sanitize file names
function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9_\-\.]/g, "_");
}

// Multer storage in memory
const storage = multer.memoryStorage();
const upload = multer({ storage });

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  console.log("--- upload-gallery called ---");
  console.log("Method:", req.method);

  if (req.method !== "POST") {
    console.log("Invalid method");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    await runMiddleware(req, res, upload.single("file"));
    console.log("Middleware done");

    const file = (req as any).file;
    console.log("File object:", file);

    if (!file) {
      console.log("No file uploaded");
      return res.status(400).json({ error: "No file uploaded" });
    }

    const originalExt = path.extname(file.originalname) || ".jpg";
    const baseName = path.basename(file.originalname, originalExt);
    const sanitizedBase = sanitizeFileName(baseName);
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const finalFileName = `${sanitizedBase}-${uniqueSuffix}${originalExt}`;

    const folder = (req as any).body.folder;
    const objectName = folder ? `${folder}/${finalFileName}` : finalFileName;

    console.log("Uploading to MinIO:", objectName);

    await minioClient.putObject("uploads", objectName, file.buffer, file.size);
    console.log("Upload done");

    const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL || "";
    const fileUrl = `${cdnUrl.replace(/\/$/, "")}/${BUCKET}/${objectName}`;

    console.log("File URL:", fileUrl);
    return res.status(200).json({ url: fileUrl, fileName: finalFileName });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({ error: "File upload failed", detail: error });
  }
}
