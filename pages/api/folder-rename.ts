// pages/api/folder-rename.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { minioClient } from "@/lib/minioclient";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { renameFrom, renameTo } = req.body;

    if (
      !renameFrom || typeof renameFrom !== "string" || renameFrom.trim() === "" ||
      !renameTo || typeof renameTo !== "string" || renameTo.trim() === ""
    ) {
      return res.status(400).json({ error: "renameFrom and renameTo are required and must be non-empty strings" });
    }

    const safeFrom = renameFrom.trim();
    const safeTo = renameTo.trim();

    const BUCKET = process.env.MINIO_BUCKET || "uploads";

    // 1. List all objects in the folder to rename
    const objectsStream = minioClient.listObjectsV2(BUCKET, safeFrom + "/", true);
    const objectsToRename: string[] = [];

    for await (const obj of objectsStream) {
      objectsToRename.push(obj.name);
    }

    if (objectsToRename.length === 0) {
      return res.status(404).json({ error: `Folder '${safeFrom}' does not exist or is empty` });
    }

    // 2. Copy each object to the new folder prefix
    for (const oldName of objectsToRename) {
      const newName = oldName.replace(`${safeFrom}/`, `${safeTo}/`);

      // Get the object stream
      const objectStream = await minioClient.getObject(BUCKET, oldName);

      // Upload to new path
      await minioClient.putObject(BUCKET, newName, objectStream);
    }

    // 3. Delete old objects
    await minioClient.removeObjects(BUCKET, objectsToRename);

    return res.status(200).json({
      message: `Folder '${safeFrom}' renamed successfully to '${safeTo}'`,
      from: safeFrom,
      to: safeTo,
    });

  } catch (error) {
    console.error("Folder rename error:", error);
    return res.status(500).json({
      error: "Failed to rename folder",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}
