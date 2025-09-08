import type { NextApiRequest, NextApiResponse } from 'next';
import { minioClient } from '@/lib/minioclient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const BUCKET = process.env.MINIO_BUCKET || 'uploads';

  if (req.method === 'GET') {
    try {
      const selectedFolder = (req.query.folder as string) || '';
      const foldersSet = new Set<string>();
      const images: { url: string; fileName: string }[] = [];

      // لیست آبجکت‌ها از MinIO
      const stream = minioClient.listObjectsV2(BUCKET, '', true);

      for await (const obj of stream) {
        // obj.name مثال: "gallery/image.jpg"
        const parts = obj.name.split('/');
        if (parts.length > 1) {
          foldersSet.add(parts[0]); // اضافه کردن نام فولدر
        }
        // اگر فولدر انتخاب شده بود، فقط فایل‌های اون فولدر رو اضافه می‌کنیم
        if (selectedFolder && parts[0] === selectedFolder && obj.name.match(/\.(jpe?g|png|gif|webp)$/i)) {
          images.push({
            url: `${process.env.NEXT_PUBLIC_CDN_URL?.replace(/\/$/, '')}/${obj.name}`,
            fileName: parts.slice(1).join('/'),
          });
        }
      }

      const folders = Array.from(foldersSet);

      res.status(200).json({ folders, images });
    } catch (error) {
      console.error('MinIO gallery error:', error);
      res.status(500).json({ error: 'Failed to read folders or images from MinIO', detail: error });
    }
  }else if (req.method === 'POST') {
    const { folderName } = req.body;

    if (!folderName || folderName.trim() === '') {
      return res.status(400).json({ error: 'Folder name required' });
    }

    const bucket = process.env.MINIO_BUCKET || 'uploads';
    const folderKey = folderName.endsWith('/') ? folderName : folderName + '/';

    try {
      // ایجاد یک object خالی برای "فولدر"
      await minioClient.putObject(bucket, folderKey, '', 0);

      return res.status(201).json({ message: 'Folder created in object storage' });
    } catch (error) {
      console.error('Create folder error:', error);
      return res.status(500).json({ error: 'Failed to create folder in object storage', detail: error });
    }
  } 
  else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
