import type { NextApiRequest, NextApiResponse } from "next";
import {
  createDiscount,
  updateDiscount,
  deleteDiscount,
} from "./discountService";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// ===== Types =====
type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

type DiscountInput = {
  id?: string;
  title?: string;
  percentage: number;
  startDate: string;
  endDate: string;
  active?: boolean;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // ===== GET: لیست محصولات با تخفیف =====
  if (req.method === "GET") {
    try {
      const query = `
        query GetProducts {
          products {
            id
            title
            slug
            imageUrl
            videoUrl
            galleryUrls
            createdAt
            status
            category { id title }
            discounts { id title percentage startDate endDate active }
            variants {
              id
              attributeValues { id value attribute { id name } }
              prices { id amount priceType currency createdAt }
              stockTransactions { quantity type date  user {
          id
          name
          email
        }}
              discounts { id title percentage startDate endDate active }
            }
          }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const result: GraphQLResponse<{ products: any[] }> =
        await response.json();
      if (result.errors)
        return res
          .status(500)
          .json({ error: "GraphQL error", details: result.errors });

      return res.status(200).json({ products: result.data?.products || [] });
    } catch (error) {
      return res.status(500).json({ error: "خطا در گرفتن محصولات" });
    }
  }

  // ===== DELETE: حذف محصول =====
  if (req.method === "DELETE") {
    try {
      const { id } = req.query;
      if (!id) return res.status(400).json({ error: "شناسه محصول الزامی است" });

      const mutation = `
        mutation DeleteProduct($id: ID!) {
          deleteProduct(where: { id: $id }) { id }
        }
      `;

      const response = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: mutation, variables: { id } }),
      });

      const result: GraphQLResponse<{ deleteProduct: { id: string } }> =
        await response.json();
      if (result.errors)
        return res
          .status(500)
          .json({ error: "GraphQL error", details: result.errors });

      return res
        .status(200)
        .json({ success: true, deletedId: result.data?.deleteProduct?.id });
    } catch (error) {
      return res.status(500).json({ error: "خطا در حذف محصول" });
    }
  }

  // ===== PUT: ویرایش محصول و مدیریت تخفیف‌ها =====
  if (req.method === "PUT") {
    try {
      const {
        id,
        title,
        slug,
        imageUrl,
        status,
        discounts = [],
        variants = [],
      } = req.body;
      if (!id) return res.status(400).json({ error: "شناسه محصول الزامی است" });

      // 1) ویرایش اطلاعات پایه محصول
      const data: any = {};
      if (title) data.title = title;
      if (slug) data.slug = slug;
      if (imageUrl) data.imageUrl = imageUrl;
      if (status) data.status = status;

      const productMutation = `
        mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
          updateProduct(where: { id: $id }, data: $data) {
            id title slug imageUrl status
          }
        }
      `;
      await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: productMutation,
          variables: { id, data },
        }),
      });

      // 2) مدیریت تخفیف‌ها (محصول و واریانت‌ها)
      const existingRes = await fetch(GRAPHQL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query GetProductAndVariantDiscounts($productId: ID!) {
              product(where: { id: $productId }) { discounts { id } }
              variants(where: { product: { id: { equals: $productId } } }) {
                id discounts { id }
              }
            }
          `,
          variables: { productId: id },
        }),
      });

      const existingJson = await existingRes.json();
      const existingProductIds =
        existingJson.data?.product?.discounts?.map((d: any) => d.id) || [];
      const existingVariantIds =
        existingJson.data?.variants?.flatMap(
          (v: any) => v.discounts?.map((d: any) => d.id) || []
        ) || [];
      const updatedIds: string[] = [];

      // Product-level discounts
      for (const discount of discounts) {
        if (discount.id) {
          await updateDiscount(discount.id, discount);
          updatedIds.push(discount.id);
        } else {
          const newDiscount = await createDiscount("product", id, discount);
          updatedIds.push(newDiscount.id);
        }
      }

      // Variant-level discounts
      for (const variant of variants) {
        if (!variant.id || !Array.isArray(variant.discounts)) continue;
        for (const discount of variant.discounts) {
          if (discount.id) {
            await updateDiscount(discount.id, discount);
            updatedIds.push(discount.id);
          } else {
            const newDiscount = await createDiscount(
              "variant",
              variant.id,
              discount
            );
            updatedIds.push(newDiscount.id);
          }
        }
      }

      // حذف تخفیف‌های قدیمی
      const allExistingIds = [...existingProductIds, ...existingVariantIds];
      for (const oldId of allExistingIds.filter(
        (id: string) => !updatedIds.includes(id)
      )) {
        await deleteDiscount(oldId);
      }

      return res
        .status(200)
        .json({
          success: true,
          message: "Product and discounts updated successfully",
        });
    } catch (error) {
      console.error("Error updating product and discounts:", error);
      return res.status(500).json({ error: "خطا در ویرایش محصول یا تخفیف‌ها" });
    }
  }

  return res.status(405).json({ error: "متد پشتیبانی نمی‌ شود" });
}
