// /pages/api/sliders.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error("Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { method, body } = req;

    if (!["GET", "POST", "PUT", "DELETE"].includes(method!)) {
      return res.status(405).json({ message: "Method Not Allowed" });
    }

    let query = "";
    let variables: any = {};

    const runGraphQL = async (query: string, variables: any = {}) => {
      const response = await fetch(GRAPHQL_URL as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors.map((e: any) => e.message).join(", "));
      return data.data;
    };

    switch (method) {
      case "GET":
        query = `
          query {
            sliders(orderBy: { priority: asc }) {
              id
              title
              imageUrl
              link
              priority
            }
          }
        `;
        variables = {};
        break;

      case "POST": {
        const { title, link, imageUrl, priority } = body;
        if (!title || !imageUrl) {
          return res.status(400).json({ message: "عنوان و تصویر الزامی است" });
        }

        // --- جابجایی اولویت‌ها ---
        if (priority) {
          const existingSlides = await runGraphQL(`
            query {
              sliders(orderBy: { priority: asc }) {
                id
                priority
              }
            }
          `);

          for (const slide of existingSlides.sliders) {
            if (slide.priority >= priority) {
              await runGraphQL(`
                mutation UpdateSliderPriority($id: ID!, $data: SliderUpdateInput!) {
                  updateSlider(where: { id: $id }, data: $data) {
                    id
                    priority
                  }
                }
              `, { id: slide.id, data: { priority: slide.priority + 1 } });
            }
          }
        }

        query = `
          mutation AddSlider($data: SliderCreateInput!) {
            createSlider(data: $data) {
              id
              title
              imageUrl
              link
              priority
            }
          }
        `;
        variables = { data: { title, link, imageUrl, priority } };
        break;
      }

      case "PUT": {
        const { id, data, updatePriorities } = body;
        if (!id && !updatePriorities) {
          return res.status(400).json({ message: "ID یا اطلاعات اولویت‌ها مشخص نشده" });
        }

        if (updatePriorities && Array.isArray(updatePriorities)) {
          // بروزرسانی چند اولویت
          for (const slide of updatePriorities) {
            await runGraphQL(`
              mutation UpdateSliderPriority($id: ID!, $data: SliderUpdateInput!) {
                updateSlider(where: { id: $id }, data: $data) {
                  id
                  priority
                }
              }
            `, { id: slide.id, data: { priority: slide.priority } });
          }
          return res.status(200).json({ message: "اولویت‌ها با موفقیت بروزرسانی شدند" });
        }

        // اگر priority تغییر کرده، بقیه اسلایدها را جابجا کن
        if (data.priority) {
          const existingSlides = await runGraphQL(`
            query {
              sliders(orderBy: { priority: asc }) {
                id
                priority
              }
            }
          `);

          for (const slide of existingSlides.sliders) {
            if (slide.id !== id && slide.priority >= data.priority) {
              await runGraphQL(`
                mutation UpdateSliderPriority($id: ID!, $data: SliderUpdateInput!) {
                  updateSlider(where: { id: $id }, data: $data) {
                    id
                    priority
                  }
                }
              `, { id: slide.id, data: { priority: slide.priority + 1 } });
            }
          }
        }

        query = `
          mutation UpdateSlider($id: ID!, $data: SliderUpdateInput!) {
            updateSlider(where: { id: $id }, data: $data) {
              id
              title
              imageUrl
              link
              priority
            }
          }
        `;
        variables = { id, data };
        break;
      }

      case "DELETE": {
        const { deleteId } = body;
        if (!deleteId) {
          return res.status(400).json({ message: "ID اسلاید برای حذف مشخص نشده" });
        }
        query = `
          mutation DeleteSlider($id: ID!) {
            deleteSlider(where: { id: $id }) {
              id
            }
          }
        `;
        variables = { id: deleteId };
        break;
      }
    }

    const result = await runGraphQL(query, variables);
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Server error:", error);
    return res.status(500).json({ message: "Server Error", error: error.message || error });
  }
}
