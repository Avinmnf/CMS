import type { NextApiRequest, NextApiResponse } from "next";
import { minioClient } from "@/lib/minioclient";

const BUCKET = process.env.MINIO_BUCKET || "uploads";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { file, folder } = req.query;

  try {
    // Build the object name in MinIO
    let objectName = "";
    if (folder && typeof folder === "string") {
      if (!file || typeof file !== "string") {
        return res.status(400).json({ error: "File query parameter is required" });
      }
      objectName = `${folder}/${file}`;
    } else {
      if (!file || typeof file !== "string") {
        return res.status(400).json({ error: "File query parameter is required" });
      }
      objectName = file; // file at the root
    }

    // Check if object exists
    const exists = await minioClient.statObject(BUCKET, objectName).catch(() => null);
    if (!exists) {
      return res.status(404).json({ error: "File not found" });
    }

    // Delete the object
    await minioClient.removeObject(BUCKET, objectName);

    return res.status(200).json({ message: "File deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ error: "Failed to delete file", detail: error });
  }
}
