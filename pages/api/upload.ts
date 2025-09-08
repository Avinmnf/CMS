import type { NextApiRequest, NextApiResponse } from 'next';
import nextConnect from 'next-connect';
import multer from 'multer';
import path from 'path';
import { minioClient } from '@/lib/minioclient';

// Multer memory storage
const upload = multer({ storage: multer.memoryStorage() });

// اضافه کردن تایپ فایل به req
interface NextApiRequestWithFile extends NextApiRequest {
  file: Express.Multer.File;
}

// nextConnect بدون جنریک — تایپ‌ها به صورت داخلی داده می‌شن
const apiRoute = nextConnect({
  onError(
    error: unknown,
    _req: NextApiRequest,
    res: NextApiResponse
  ) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    console.error('API Upload Error:', message);
    res.status(500).json({ error: message });
  },
  onNoMatch(req: NextApiRequest, res: NextApiResponse) {
    res.status(405).json({ error: `Method '${req.method}' Not Allowed` });
  },
});

apiRoute.use(upload.single('image'));

apiRoute.post(async (req: NextApiRequestWithFile, res: NextApiResponse) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const bucket = process.env.MINIO_BUCKET || 'uploads';
    const ext = path.extname(req.file.originalname) || '.jpg';
    const baseName = path.basename(req.file.originalname, ext).replace(/[^a-zA-Z0-9_\-]/g, '_');
    const uniqueName = `${baseName}-${Date.now()}${ext}`;
    const objectName = `${uniqueName}`;

    // آپلود به MinIO
    await minioClient.putObject(bucket, objectName, req.file.buffer, req.file.size);

    const cdnUrl = (process.env.NEXT_PUBLIC_CDN_URL || '').replace(/\/$/, '');
    const fileUrl = `${cdnUrl}/${bucket}/${objectName}`;

    res.status(200).json({ url: fileUrl, fileName: uniqueName });
  } catch (error) {
    console.error('Upload to CDN failed:', error);
    res.status(500).json({ error: 'File upload failed', detail: error });
  }
});

export const config = {
  api: {
    bodyParser: false,
  },
};

export default apiRoute;
