// pages/api/form.ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) {
  throw new Error("NEXT_PUBLIC_GRAPHQL_URL environment variable is required!");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies['keystonejs-session'];

  try {
    // ==========================
    // GET → گرفتن فرم‌ها و مقادیر کاربران
    // ==========================
    if (req.method === "GET") {
      const { submissions, formId } = req.query;

      // اگر درخواست برای دریافت مقادیر کاربران است
      if (submissions === "true") {
        if (!formId) return res.status(400).json({ error: "formId الزامی است" });

        const query = `
          query FormSubmissions($where: FormWhereUniqueInput!) {
            form(where: $where) {
              id
              submissions {
                id
                data
              }
            }
          }
        `;

        const gqlRes = await fetch(GRAPHQL_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query, variables: { where: { id: formId } } }),
        });

        const result = await gqlRes.json();
        if (result.errors) {
          console.error("GraphQL GET submissions errors:", result.errors);
          return res.status(500).json({ success: false, error: result.errors });
        }

        const submissionsData = result.data.form.submissions.map((s: any) => {
          try {
            return JSON.parse(s.data);
          } catch {
            return s.data;
          }
        });

        return res.status(200).json({ success: true, submissions: submissionsData });
      }

      // دریافت لیست فرم‌ها و آیتم‌ها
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

      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query }),
      });

      const result = await gqlRes.json();
      if (result.errors) {
        console.error("GraphQL GET errors:", result.errors);
        return res.status(500).json({ success: false, error: result.errors });
      }

      return res.status(200).json({ success: true, data: result.data.forms });
    }

    // ==========================
    // DELETE → حذف FormItem یا کل فرم
    // ==========================
    if (req.method === "DELETE") {
      const { itemId, formId } = req.query;

      if (itemId) {
        const mutation = `
          mutation DeleteFormItem($where: FormItemWhereUniqueInput!) {
            deleteFormItem(where: $where) { id }
          }
        `;
        const gqlRes = await fetch(GRAPHQL_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query: mutation, variables: { where: { id: itemId } } }),
        });

        const result = await gqlRes.json();
        if (result.errors) {
          console.error("GraphQL DELETE item errors:", result.errors);
          return res.status(500).json({ error: result.errors });
        }
        return res.status(200).json({ success: true, deletedId: result.data.deleteFormItem.id });
      }

      if (formId) {
        const mutation = `
          mutation DeleteForm($where: FormWhereUniqueInput!) {
            deleteForm(where: $where) { id }
          }
        `;
        const gqlRes = await fetch(GRAPHQL_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query: mutation, variables: { where: { id: formId } } }),
        });

        const result = await gqlRes.json();
        if (result.errors) {
          console.error("GraphQL DELETE form errors:", result.errors);
          return res.status(500).json({ error: result.errors });
        }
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

      const validFields = fields.filter(
        (f: any) => f.label?.trim() || f.type === "textarea"
      );

      if (validFields.length === 0) {
        return res.status(400).json({ error: "هیچ آیتم معتبری وارد نشده است" });
      }

      const createFormMutation = `
        mutation CreateForm($data: FormCreateInput!) {
          createForm(data: $data) {
            id
            title
          }
        }
      `;

      const formRes = await fetch(GRAPHQL_URL!, {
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
        console.error("GraphQL CREATE form errors:", formResult.errors);
        return res.status(500).json({ error: formResult.errors });
      }

      const formId = formResult.data.createForm.id;

      const results = [];
      for (const f of validFields) {
        const dataInput: Record<string, any> = {
          form: { connect: { id: formId } },
          title: f.label?.trim() || f.content?.trim() || "بدون عنوان",
          type: f.type || "text",
          label: f.label?.trim() || "",
        };

        if (f.type === "textarea") dataInput.content = f.content || "";
        if (f.parentId) dataInput.parent = { connect: { id: f.parentId } };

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

        const gqlRes = await fetch(GRAPHQL_URL!, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ query: mutation, variables: { data: dataInput } }),
        });

        const result = await gqlRes.json();
        if (result.errors) {
          console.error("GraphQL CREATE item errors:", result.errors);
          return res.status(500).json({ error: result.errors });
        }

        results.push(result.data.createFormItem);
      }

      return res.status(200).json({
        success: true,
        data: { formId, formTitle: formResult.data.createForm.title, items: results },
      });
    }

    // ==========================
    // PUT → ویرایش Form یا FormItem
    // ==========================
    if (req.method === "PUT") {
      const { formId, title, itemId, label, content } = req.body;

      // ویرایش فرم
      if (formId && title !== undefined) {
        const mutation = `
          mutation UpdateForm($where: FormWhereUniqueInput!, $data: FormUpdateInput!) {
            updateForm(where: $where, data: $data) { id title }
          }
        `;
        const gqlRes = await fetch(GRAPHQL_URL!, {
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
  if (label !== undefined) dataInput.title = label; // <-- تغییر label به title
  if (content !== undefined) dataInput.content = content;

  console.log("Updating item:", { itemId, dataInput });
  const gqlRes = await fetch(GRAPHQL_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query: mutation, variables: { where: { id: itemId }, data: dataInput } }),
  });

  const result = await gqlRes.json();
  if (result.errors) {
    console.error("GraphQL UPDATE item errors:", result.errors);
    return res.status(500).json({ success: false, error: result.errors });
  }
  console.log("Item updated:", result.data.updateFormItem);
  return res.status(200).json({ success: true, data: result.data.updateFormItem });
}


      return res.status(400).json({ error: "اطلاعات کافی برای ویرایش ارسال نشده است" });
    }

    // Method not allowed
    return res.status(405).json({ error: "Method not allowed" });

  } catch (err: any) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Server error", details: err?.message || err });
  }
}
