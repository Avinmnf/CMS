// pages/api/product-test/categories/[id].ts
import type { NextApiRequest, NextApiResponse } from "next";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "Invalid category id" });
  }

  if (req.method === "GET") {
    // ----- گرفتن یک دسته -----
    const query = `
      query ($id: ID!) {
        productCategory(where: { id: $id }) {
          id
          title
          slug
          description
          seoTitle
          seoDescription
          imageUrl
          galleryUrls
          attributes
          content
        }
      }
    `;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { id } }),
      });

      const json = await response.json();

      if (json.errors) {
        console.error("GraphQL Error:", json.errors);
        return res.status(400).json({ errors: json.errors });
      }

      if (!json.data?.productCategory) {
        return res.status(404).json({ message: "Category not found." });
      }

      return res.status(200).json({ category: json.data.productCategory });
    } catch (err) {
      console.error("Fetch failed:", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  if (req.method === "PUT") {
    // ----- ویرایش دسته -----
    const {
      title,
      slug,
      description,
      seoTitle,
      seoDescription,
      imageUrl,
      galleryUrls,
      attributes,
      content,
    } = req.body;

    const mutation = `
      mutation (
        $id: ID!
        $title: String
        $slug: String
        $description: String
        $seoTitle: String
        $seoDescription: String
        $imageUrl: String
        $galleryUrls: Json
        $attributes: Json
        $content: String
      ) {
        updateProductCategory(
          where: { id: $id }
          data: {
            title: $title
            slug: $slug
            description: $description
            seoTitle: $seoTitle
            seoDescription: $seoDescription
            imageUrl: $imageUrl
            galleryUrls: $galleryUrls
            attributes: $attributes
            content: $content
          }
        ) {
          id
          title
          slug
          description
          seoTitle
          seoDescription
          imageUrl
          galleryUrls
          attributes
          content
        }
      }
    `;

    try {
      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: mutation,
          variables: {
            id,
            title,
            slug,
            description,
            seoTitle,
            seoDescription,
            imageUrl,
            galleryUrls,
            attributes,
            content,
          },
        }),
      });

      const json = await response.json();

      if (json.errors) {
        console.error("GraphQL Error:", json.errors);
        return res.status(400).json({ errors: json.errors });
      }

      return res.status(200).json({ category: json.data.updateProductCategory });
    } catch (err) {
      console.error("Fetch failed:", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}
