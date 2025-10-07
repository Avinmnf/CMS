import type { NextApiRequest, NextApiResponse } from "next";
import multer from "multer";
import path from "path";

// مسیر ذخیره داخل public/uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(process.cwd(), "public/"),
    filename: (_, file, cb) => {
      const originalName = file.originalname.replace(/\s+/g, "_");
      cb(null, `${originalName}`);
    },
  }),
});

// Middleware برای Next.js
const runMiddleware = (req: NextApiRequest, res: NextApiResponse, fn: Function) => {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) reject(result);
      else resolve(result);
    });
  });
};

export const config = {
  api: {
    bodyParser: false, // Multer خودش bodyParser رو هندل میکنه
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    await runMiddleware(req, res, upload.single("file"));

    // @ts-ignore
    const file = req.file;
    if (!file) return res.status(400).json({ message: "فایل ارسال نشد" });

    const url = `/${file.filename}`;
    return res.status(200).json({ url });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "خطای سرور", error });
  }
}
