import type { NextApiRequest, NextApiResponse } from 'next';

const API_KEY = process.env.PAGESPEED_API_KEY;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { url, strategy = 'mobile' } = req.query;

  // اعتبارسنجی پارامتر url
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'آدرس نامعتبر است.' });
  }

  // اعتبارسنجی strategy
  if (strategy !== 'mobile' && strategy !== 'desktop') {
    return res.status(400).json({ error: 'استراتژی نامعتبر است. باید mobile یا desktop باشد.' });
  }

  // بررسی کلید API
  if (!API_KEY) {
    return res.status(500).json({ error: 'کلید API تعریف نشده است.' });
  }

  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
      url,
    )}&strategy=${strategy}&key=${API_KEY}`;

    const response = await fetch(apiUrl);

    const responseText = await response.text();

    if (!response.ok) {
      let errorMsg = `خطای API گوگل: ${response.status} ${response.statusText}`;
      try {
        const errJson = JSON.parse(responseText);
        errorMsg = errJson.error?.message || errorMsg;
      } catch {
        errorMsg = responseText || errorMsg;
      }
      return res.status(response.status).json({ error: errorMsg });
    }

    const data = JSON.parse(responseText);

    return res.status(200).json(data);
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'خطای غیرمنتظره سمت سرور.' });
  }
}
