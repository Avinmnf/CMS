import { minioClient } from '@/lib/minioclient'
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const folderName = req.query.folderName as string;
    if (!folderName) {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    const BUCKET = process.env.MINIO_BUCKET || 'uploads';

    // List all objects in the folder
    const objectsStream = minioClient.listObjectsV2(BUCKET, folderName + '/', true);
    const objectsToDelete: string[] = [];

    for await (const obj of objectsStream) {
      objectsToDelete.push(obj.name);
    }

    if (objectsToDelete.length === 0) {
      return res.status(404).json({ error: `Folder '${folderName}' does not exist or is empty` });
    }

    // Delete objects in batch
    await minioClient.removeObjects(BUCKET, objectsToDelete);

    return res.status(200).json({ message: `Folder '${folderName}' deleted successfully` });
  } catch (err) {
    console.error('Error deleting folder:', err);
    return res.status(500).json({ error: 'Failed to delete folder', details: err instanceof Error ? err.message : String(err) });
  }
}
