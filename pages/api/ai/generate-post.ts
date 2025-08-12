import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "فقط متد POST مجاز است" });
  }

  try {
    const { messages, temperature } = req.body;

    if (
      !messages ||
      !Array.isArray(messages) ||
      messages.some(
        (m: any) =>
          typeof m.role !== "string" || typeof m.content !== "string"
      )
    ) {
      return res.status(400).json({
        error:
          "فیلد messages باید آرایه‌ای از اشیاء با ساختار { role: string, content: string } باشد",
      });
    }

    // تنظیم هدرها برای استریم کردن پاسخ
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });

    let fullResponse = "";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      temperature: typeof temperature === "number" ? temperature : 0.3,
      stream: true,
    });

    // خواندن داده‌ها به صورت استریم
    for await (const part of completion) {
      const content = part.choices[0].delta?.content;
      if (content) {
        fullResponse += content;
        // ارسال هر بخش به کلاینت
        res.write(content);
      }
    }

    res.end();
  } catch (error: any) {
    console.error("OpenAI API error:", error);
    res.status(500).json({
      error: error.message || "خطا در تماس با OpenAI",
    });
  }
}
