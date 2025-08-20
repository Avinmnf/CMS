import type { NextApiRequest, NextApiResponse } from "next";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "فقط متد POST مجاز است" });
  }

  try {
    const { messages, type } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages معتبر نیست" });
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });

    let fullResponse = "";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: `شما یک دستیار متخصص در زمینه ${type} هستید.` },
        ...messages,
      ],
      stream: true,
    });

    for await (const part of completion) {
      const content = part.choices[0].delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${content}\n\n`); // 👈 اینجا داده‌ها رو به فرانت‌اند می‌فرستیم
      }
    }

    res.write("event: done\ndata: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("OpenAI API error:", error);
    res.status(500).json({ error: error.message || "خطا در تماس با OpenAI" });
  }
}
