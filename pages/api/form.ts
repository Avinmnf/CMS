// pages/api/form.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const token = req.cookies['keystonejs-session'];


  try {
    // ==========================
    // GET → گرفتن لیست Form ها و آیتم‌ها
    // ==========================
    if (req.method === "GET") {
      const query = `
        query {
          forms(orderBy: { id: desc }) {
            id
            title
            items {
              id
              title
              label
              type
              content
              parent { id }
            }
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query }),
      });

      const result = await gqlRes.json();

      if (result.errors) {
        console.error("GraphQL errors:", result.errors);
        return res.status(500).json({ success: false, error: result.errors });
      }

      return res.status(200).json({ success: true, data: result.data.forms });
    }
    // ==========================
// DELETE → حذف FormItem
// ==========================
if (req.method === "DELETE") {
  const { itemId, formId } = req.query;

  // حذف آیتم
  if (itemId) {
    const mutation = `
      mutation DeleteFormItem($where: FormItemWhereUniqueInput!) {
        deleteFormItem(where: $where) { id }
      }
    `;
    const gqlRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `keystonejs-session=${token}`,
      },
      body: JSON.stringify({
        query: mutation,
        variables: { where: { id: itemId } },
      }),
    });
    const result = await gqlRes.json();
    if (result.errors) return res.status(500).json({ error: result.errors });
    return res.status(200).json({ success: true, deletedId: result.data.deleteFormItem.id });
  }

  // حذف کل فرم
  if (formId) {
    const mutation = `
      mutation DeleteForm($where: FormWhereUniqueInput!) {
        deleteForm(where: $where) { id }
      }
    `;
    const gqlRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `keystonejs-session=${token}`,
      },
      body: JSON.stringify({
        query: mutation,
        variables: { where: { id: formId } },
      }),
    });
    const result = await gqlRes.json();
    if (result.errors) return res.status(500).json({ error: result.errors });
    return res.status(200).json({ success: true, deletedId: result.data.deleteForm.id });
  }

  return res.status(400).json({ error: "شناسه آیتم یا فرم الزامی است" });
}


    // ==========================
    // POST → ساخت Form و ذخیره آیتم‌ها
    // ==========================
    if (req.method === "POST") {
      const { fields, title } = req.body;

      if (!fields || !Array.isArray(fields)) {
        return res.status(400).json({ error: "فیلدها معتبر نیستند" });
      }

      // 🔹 فیلتر آیتم‌های معتبر
      const validFields = fields.filter(
        (f: any) => f.label?.trim() || f.type === "textarea"
      );

      if (validFields.length === 0) {
        return res.status(400).json({ error: "هیچ آیتم معتبری وارد نشده است" });
      }

      // 👇 اول فرم رو بساز
      const createFormMutation = `
        mutation CreateForm($data: FormCreateInput!) {
          createForm(data: $data) {
            id
            title
          }
        }
      `;

      const formRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          query: createFormMutation,
          variables: { data: { title: title?.trim() || "فرم بدون عنوان" } },
        }),
      });

      const formResult = await formRes.json();
      if (formResult.errors) {
        return res.status(500).json({ error: formResult.errors });
      }

      const formId = formResult.data.createForm.id;

      // 👇 حالا آیتم‌های معتبر رو بساز
      const results = [];
      for (const f of validFields) {
        const dataInput: Record<string, any> = {
          form: { connect: { id: formId } },
          title: f.label?.trim() || f.content?.trim() || "بدون عنوان",
        };

        if (f.type === "textarea") {
          dataInput.type = "textarea";
          dataInput.content = f.content || "";
          dataInput.label = f.label?.trim() || f.content || "";
        } else {
          if (f.type && ["text", "number", "email"].includes(f.type)) {
            dataInput.type = f.type;
          }
          dataInput.label = f.label?.trim() || "";
        }

        if (f.parentId) {
          dataInput.parent = { connect: { id: f.parentId } };
        }

        const mutation = `
          mutation CreateFormItem($data: FormItemCreateInput!) {
            createFormItem(data: $data) {
              id
              title
              label
              type
              content
              form { id title }
              parent { id }
            }
          }
        `;

        const gqlRes = await fetch(GRAPHQL_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query: mutation, variables: { data: dataInput } }),
        });

        const result = await gqlRes.json();
        if (result.errors) {
          return res.status(500).json({ error: result.errors });
        }

        results.push(result.data.createFormItem);
      }

      return res.status(200).json({
        success: true,
        data: { formId, formTitle: formResult.data.createForm.title, items: results },
      });
    }
    // قبل از return 405
if (req.method === "PUT") {
  const { formId, title, itemId, label, content } = req.body;

  // ویرایش فرم
  if (formId && title !== undefined) {
    const mutation = `
      mutation UpdateForm($where: FormWhereUniqueInput!, $data: FormUpdateInput!) {
        updateForm(where: $where, data: $data) { id title }
      }
    `;
    const gqlRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ query: mutation, variables: { where: { id: formId }, data: { title } } }),
    });
    const result = await gqlRes.json();
    if (result.errors) return res.status(500).json({ success: false, error: result.errors });
    return res.status(200).json({ success: true, data: result.data.updateForm });
  }

  // ویرایش آیتم
  if (itemId && (label !== undefined || content !== undefined)) {
    const mutation = `
      mutation UpdateFormItem($where: FormItemWhereUniqueInput!, $data: FormItemUpdateInput!) {
        updateFormItem(where: $where, data: $data) { id title label content }
      }
    `;
    const dataInput: Record<string, any> = {};
    if (label !== undefined) dataInput.label = label;
    if (content !== undefined) dataInput.content = content;

    const gqlRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ query: mutation, variables: { where: { id: itemId }, data: dataInput } }),
    });
    const result = await gqlRes.json();
    if (result.errors) return res.status(500).json({ success: false, error: result.errors });
    return res.status(200).json({ success: true, data: result.data.updateFormItem });
  }

  return res.status(400).json({ error: "اطلاعات کافی برای ویرایش ارسال نشده است" });
}

// اینجا return 405
return res.status(405).json({ error: "Method not allowed" });


    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Server error", details: err });
  }
}
