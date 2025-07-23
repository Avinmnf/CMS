import { NextApiRequest, NextApiResponse } from "next";
import crypto from "crypto";

// شبیه‌سازی دیتابیس کاربر
const users = [
  { id: 1, name: "علی", email: "ali@example.com", password: "hashedPassword" },
];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "روش مجاز نیست" });
  }

  const { email } = req.body;

  if (!email || typeof email !== "string") {
    return res.status(400).json({ message: "ایمیل نامعتبر است" });
  }

  const user = users.find((u) => u.email === email);

  if (!user) {
    // برای امنیت، می‌توانیم همچنان پیام موفقیت بدهیم
    return res.status(200).json({
      message: "اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی ارسال خواهد شد.",
    });
  }

  // تولید توکن
  const token = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + 1000 * 60 * 15; // ۱۵ دقیقه اعتبار

  // ذخیره توکن در دیتابیس
  console.log(
    `✅ توکن بازیابی برای ${email}: ${token} (اعتبار تا: ${new Date(
      expires
    ).toISOString()})`
  );

  // ارسال ایمیل (فرضی)
  console.log(
    `📧 لینک بازیابی: https://your-app.com/reset-password?token=${token}&email=${encodeURIComponent(
      email
    )}`
  );

  return res.status(200).json({
    message: "اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی ارسال خواهد شد.",
  });
}
