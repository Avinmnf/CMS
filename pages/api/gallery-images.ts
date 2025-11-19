import type { NextApiRequest, NextApiResponse } from "next";
import { minioClient } from "@/lib/minioclient";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const BUCKET = process.env.MINIO_BUCKET || "uploads";
  const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL?.replace(/\/$/, "") || "";

  try {
    const folderQuery = req.query.folder as string | undefined;
    const images: { id: string; url: string; createdAt: string }[] = [];

    // List objects from MinIO
    const stream = minioClient.listObjectsV2(BUCKET, "", true);

    for await (const obj of stream) {
      const parts = obj.name.split("/");
      let folder = parts.length > 1 ? parts[0] : "";
      let fileName = parts.length > 1 ? parts.slice(1).join("/") : parts[0];

      if (!folderQuery || folderQuery === folder) {
        if (
          fileName.match(
            /\.(jpe?g|png|gif|webp|avif|bmp|svg|mp4|gif|mov|avi)$/i
          )
        ) {
          images.push({
            id: fileName,
            url: `${cdnUrl}/${BUCKET}/${obj.name}`,
            createdAt: obj.lastModified.toISOString(),
          });
        }
      }
    }

    images.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return res.status(200).json({ images });
  } catch (error) {
    console.error("Gallery API error:", error);
    return res
      .status(500)
      .json({ error: "Failed to read gallery from MinIO", detail: error });
  }
}
