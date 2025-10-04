import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL;
if (!GRAPHQL_URL) throw new Error("NEXT_PUBLIC_GRAPHQL_URL environment variable is required!");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.cookies["keystonejs-session"];

  try {
    // ==========================
    // GET → دریافت فرم‌ها یا submissions
    // ==========================
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "no-store");
      const { submissions, formId } = req.query;

      if (submissions === "true") {
        if (!formId) return res.status(400).json({ success: false, error: "formId الزامی است" });

        const query = `
          query FormSubmissions($where: FormWhereUniqueInput!) {
            form(where: $where) {
              id
              title
              submissions {
                id
                data
                createdAt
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
        if (result.errors) return res.status(500).json({ success: false, error: result.errors });

        const submissionsData = result.data.form.submissions.map((s: any) => {
          let parsedFields: any[] = [];
          try {
            parsedFields = JSON.parse(s.data); // data باید آرایه از فیلدها باشد
          } catch {
            parsedFields = [{ label: "raw", content: s.data }];
          }
          return { _id: s.id, _createdAt: s.createdAt, fields: parsedFields };
        });

        return res.status(200).json({ success: true, form: { id: result.data.form.id, title: result.data.form.title }, submissions: submissionsData });
      }

      // دریافت فرم‌ها
      const queryForms = `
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
              children { id label type content }
            }
          }
        }
      `;

      const gqlResForms = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: queryForms }),
      });

      const resultForms = await gqlResForms.json();
      if (resultForms.errors) return res.status(500).json({ success: false, error: resultForms.errors });

      return res.status(200).json({ success: true, data: resultForms.data.forms });
    }

    // ==========================
    // POST → ذخیره مقادیر فرم (submissions)
    // ==========================
    if (req.method === "POST") {
      const { formId, fields } = req.body;

      if (!formId || !fields || !Array.isArray(fields)) {
        return res.status(400).json({ success: false, error: "اطلاعات فرم یا فیلدها معتبر نیستند" });
      }

      const submissionData = JSON.stringify(fields.map((f: any) => ({
        label: f.label || f.title || "بدون عنوان",
        content: f.value ?? f.content ?? ""
      })));

      const mutation = `
        mutation CreateFormSubmission($data: FormSubmissionCreateInput!) {
          createFormSubmission(data: $data) {
            id
          }
        }
      `;

      const gqlRes = await fetch(GRAPHQL_URL!, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: mutation, variables: { data: { form: { connect: { id: formId } }, data: submissionData } } }),
      });

      const result = await gqlRes.json();
      if (result.errors) return res.status(500).json({ success: false, error: result.errors });

      return res.status(200).json({ success: true, submissionId: result.data.createFormSubmission.id });
    }

    // ==========================
    // DELETE → حذف فرم یا آیتم
    // ==========================
    if (req.method === "DELETE") {
      const { formId, itemId } = req.query;

      if (!formId && !itemId) return res.status(400).json({ success: false, error: "formId یا itemId الزامی است" });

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
        if (result.errors) return res.status(500).json({ success: false, error: result.errors });
        return res.status(200).json({ success: true });
      }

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
        if (result.errors) return res.status(500).json({ success: false, error: result.errors });
        return res.status(200).json({ success: true });
      }
    }
    if (req.method === "PUT") {
  const { itemId, label, title } = req.body;
  if (!itemId) return res.status(400).json({ success: false, error: "itemId الزامی است" });

  const mutation = `
    mutation UpdateFormItem($id: ID!, $data: FormItemUpdateInput!) {
      updateFormItem(where: { id: $id }, data: $data) {
        id
        label
        title
      }
    }
  `;

  const gqlRes = await fetch(GRAPHQL_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: mutation, variables: { id: itemId, data: { label, title } } }),
  });

  const result = await gqlRes.json();
  if (result.errors) return res.status(500).json({ success: false, error: result.errors });
  return res.status(200).json({ success: true, item: result.data.updateFormItem });
}


    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "Server error", details: err?.message || err });
  }
}
