import type { NextApiRequest, NextApiResponse } from 'next';
import nextConnect from 'next-connect';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// مسیر ذخیره‌سازی
const uploadDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// پیکربندی multer
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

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

apiRoute.post((req: NextApiRequestWithFile, res: NextApiResponse) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const imageUrl = `/uploads/${req.file.filename}`;
  res.status(200).json({ url: imageUrl });
});

export const config = {
  api: {
    bodyParser: false,
  },
};

export default apiRoute;