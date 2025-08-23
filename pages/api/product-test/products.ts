import type { NextApiRequest, NextApiResponse } from "next";
import {
  createDiscount,
  updateDiscount,
  deleteDiscount,
} from "./discountService";

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";
if (!GRAPHQL_URL) {
  throw new Error(
    "Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined"
  );
}

type DiscountInput = {
  id?: string;
  title?: string;
  percentage: number;
  startDate: string;
  endDate: string;
  active?: boolean;
};

type VariantInput = {
  id?: string;
  attributeValueIds: string[];
  price: number;
  stock: number;
  discounts?: DiscountInput[];
};

type ProductInput = {
  id?: string;
  title: string;
  slug?: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  status: "draft" | "published" | "scheduled";
  categoryId: string;
  variants: VariantInput[];
  initialStocks?: number[];
  content: string;
  imageUrl?: string;
  galleryUrls?: string[];
  discounts?: DiscountInput[];
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    switch (req.method) {
      case "GET":
        return await handleGetRequest(res);
      case "POST":
      case "PUT":
        return await handleCreateOrUpdateRequest(req, res);
      case "DELETE":
        return await handleDeleteRequest(req, res);
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("API Error:", msg);
    return res.status(500).json({ error: msg });
  }
}

async function handleGetRequest(res: NextApiResponse) {
  const query = `
    query {
      products {
        id
        title
        slug
        description
        seoTitle
        seoDescription
        status
        content
        imageUrl
        galleryUrls
        createdAt
        category { id title }
        discounts {
          id
          title
          percentage
          startDate
          endDate
          active
        }
        variants {
          id
          attributeValues {
            id value
            attribute { id name }
          }
          prices {
            amount priceType createdAt
          }
          stockTransactions {
            quantity date type
          }
          discounts {
            id
            title
            percentage
            startDate
            endDate
            active
          }
        }
      }
    }
  `;

  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });

  const json = await response.json();
  if (json.errors) {
    console.error("Error fetching products:", json.errors);
    return res.status(500).json({ error: json.errors[0].message });
  }

  // تبدیل داده‌ها برای جدول
  const products = (json.data?.products || []).map((product: any) => ({
    id: product.id,
    title: product.title,
    slug: product.slug,
    category: product.category?.title || "",
    status: product.status,
    createdAt: product.createdAt,
    imageUrl: product.imageUrl,
    variants: product.variants.map((v: any) => ({
      id: v.id,
      attributes: v.attributeValues.map((a: any) => a.value).join(", "),
      price:
        v.prices
          ?.filter((p: any) => p.priceType === "regular")
          .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt))[0]
          ?.amount || 0,
      stock: v.stockTransactions?.reduce(
        (sum: number, tx: any) => sum + tx.quantity,
        0
      ),
      discounts: v.discounts || [],
    })),
    discounts: product.discounts || [],
  }));

  return res.status(200).json({ products });
}


async function handleCreateOrUpdateRequest(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const method = req.method as "POST" | "PUT";
  const body: { data: ProductInput } = req.body;
  const data = body?.data;

  if (!data) {
    return res.status(400).json({ error: "Missing data in request body" });
  }

  const {
    id,
    title,
    slug,
    description = "",
    seoTitle = "",
    seoDescription = "",
    status,
    categoryId,
    variants,
    initialStocks = [],
    content,
    imageUrl,
    galleryUrls,
    discounts = [],
  } = data;

  if (!title || !Array.isArray(variants) || variants.length === 0) {
    return res
      .status(400)
      .json({ error: "Missing required fields or empty variants" });
  }

  try {
    // Handle product creation/update
    const productMutation = {
      query:
        method === "POST"
          ? `
        mutation CreateProduct($data: ProductCreateInput!) {
          createProduct(data: $data) { id title }
        }
      `
          : `
        mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
          updateProduct(where: { id: $id }, data: $data) { id title }
        }
      `,
      variables:
        method === "POST"
          ? {
              data: {
                title,
                slug: slug || generateSlug(title),
                description,
                seoTitle,
                seoDescription,
                status,
                ...(categoryId && {
                  category: { connect: { id: categoryId } },
                }),
                content,
                imageUrl,
                galleryUrls,
              },
            }
          : {
              id: id!,
              data: {
                title,
                slug: slug || generateSlug(title),
                description,
                seoTitle,
                seoDescription,
                status,
                ...(categoryId && {
                  category: { connect: { id: categoryId } },
                }),
                content,
                imageUrl,
                galleryUrls,
              },
            },
    };

    const productRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productMutation),
    });

    const productJson = await productRes.json();
    if (productJson.errors) {
      console.error("Error saving product:", productJson.errors);
      return res.status(400).json({ error: productJson.errors[0].message });
    }

    const productId =
      method === "POST" ? productJson.data.createProduct.id : id!;

    // Handle variants
    for (let i = 0; i < variants.length; i++) {
      const variant = variants[i];
      await handleVariant(
        method,
        productId,
        variant,
        initialStocks[i] ?? variant.stock ?? 0
      );
    }

    // Handle discounts (PUT only)
    if (method === "PUT") {
      await handleDiscounts(productId, variants, discounts);
    }

    return res.status(method === "POST" ? 201 : 200).json({
      success: true,
      message: `Product ${
        method === "POST" ? "created" : "updated"
      } successfully`,
      productId,
    });
  } catch (error) {
    console.error("Error in product operation:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: msg });
  }
}

async function handleVariant(
  method: "POST" | "PUT",
  productId: string,
  variant: VariantInput,
  stockQty: number
) {
  const shouldCreate = method === "POST" || !variant.id;
  const variantMutation = {
    query: shouldCreate
      ? `
      mutation CreateVariant($data: VariantCreateInput!) {
        createVariant(data: $data) { id }
      }
    `
      : `
      mutation UpdateVariant($id: ID!, $data: VariantUpdateInput!) {
        updateVariant(where: { id: $id }, data: $data) { id }
      }
    `,
    variables: shouldCreate
      ? {
          data: {
            product: { connect: { id: productId } },
            attributeValues: {
              connect: variant.attributeValueIds.map((id) => ({ id })),
            },
          },
        }
      : {
          id: variant.id!,
          data: {
            attributeValues: {
              set: variant.attributeValueIds.map((id) => ({ id })),
            },
          },
        },
  };

  const variantRes = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(variantMutation),
  });

  const variantJson = await variantRes.json();
  if (variantJson.errors) {
    console.error("Error handling variant:", variantJson.errors);
    throw new Error(variantJson.errors[0].message);
  }

  const variantId = shouldCreate
    ? variantJson.data.createVariant.id
    : variant.id!;

  // Handle price
  await createPrice(variantId, variant.price);

  // Handle stock if needed
  if (stockQty > 0) {
    await createStockTransaction(variantId, stockQty);
  }
}

async function createPrice(variantId: string, amount: number) {
  const priceMutation = {
    query: `
      mutation CreatePrice($data: PriceCreateInput!) {
        createPrice(data: $data) { id }
      }
    `,
    variables: {
      data: {
        variant: { connect: { id: variantId } },
        amount,
        currency: "IRR",
        priceType: "regular",
      },
    },
  };

  const priceRes = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(priceMutation),
  });

  const priceJson = await priceRes.json();
  if (priceJson.errors) {
    console.error("Error creating price:", priceJson.errors);
    throw new Error(priceJson.errors[0].message);
  }
}

async function createStockTransaction(variantId: string, quantity: number) {
  const stockMutation = {
    query: `
      mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
        createStockTransaction(data: $data) { id }
      }
    `,
    variables: {
      data: {
        variant: { connect: { id: variantId } },
        quantity,
        type: "adjustment",
      },
    },
  };

  const stockRes = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(stockMutation),
  });

  const stockJson = await stockRes.json();
  if (stockJson.errors) {
    console.error("Error creating stock transaction:", stockJson.errors);
    throw new Error(stockJson.errors[0].message);
  }
}

async function handleDiscounts(
  productId: string,
  variants: VariantInput[],
  productDiscounts: DiscountInput[] = []
) {
  try {
    // First, fetch existing discounts to determine which ones need to be updated or deleted
const existingDiscountsQuery = {
  query: `
query GetProductDiscounts($where: ProductWhereUniqueInput!, $variantWhere: VariantWhereInput) {
  product(where: $where) {
    discounts {
      id
    }
  }
  variants(where: $variantWhere) {
    id
    discounts {
      id
    }
  }
}

  `,
variables: {
  where: { id: productId },
  variantWhere: { product: { id: { equals: productId } } }
}};

    const existingRes = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(existingDiscountsQuery),
    });

    const existingJson = await existingRes.json();
    if (existingJson.errors) {
      console.error("Error fetching existing discounts:", existingJson.errors);
      throw new Error(existingJson.errors[0].message);
    }

    const existingProductDiscountIds =
      existingJson.data?.product?.discounts?.map((d: any) => d.id) || [];
    const existingVariantDiscountIds =
      existingJson.data?.variants?.flatMap(
        (v: any) => v.discounts?.map((d: any) => d.id) || []
      ) || [];

    const updatedDiscountIds: string[] = [];

    // Handle product-level discounts
    for (const discount of productDiscounts) {
      if (discount.id) {
        await updateDiscount(discount.id, discount);
        updatedDiscountIds.push(discount.id);
      } else {
        const newDiscount = await createDiscount(
          "product",
          productId,
          discount
        );
        updatedDiscountIds.push(newDiscount.id);
      }
    }

    // Handle variant-level discounts
    for (const variant of variants) {
      if (!variant.id || !variant.discounts?.length) 
        
        continue;

      for (const discount of variant.discounts) {
        if (discount.id) {
          await updateDiscount(discount.id, discount);
          updatedDiscountIds.push(discount.id);
        } else {
          const newDiscount = await createDiscount(
            "variant",
            variant.id,
            discount
          );
          updatedDiscountIds.push(newDiscount.id);
        }
      }
    }

    // Determine which discounts to delete (existing but not in updated list)
    const discountsToDelete = [
      ...existingProductDiscountIds.filter(
        (id: string) => !updatedDiscountIds.includes(id)
      ),
      ...existingVariantDiscountIds.filter(
        (id: string) => !updatedDiscountIds.includes(id)
      ),
    ];

    // Delete orphaned discounts
    for (const discountId of discountsToDelete) {
      await deleteDiscount(discountId);
    }
  } catch (error) {
    console.error("Error handling discounts:", error);
    throw error;
  }
}

async function handleDeleteRequest(req: NextApiRequest, res: NextApiResponse) {
  const productId = req.query.id;
  if (!productId || typeof productId !== "string") {
    return res.status(400).json({ error: "Missing or invalid product id" });
  }

  try {
    const deleteQuery = `
      mutation DeleteProduct($id: ID!) {
        deleteProduct(where: { id: $id }) { id }
      }
    `;

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: deleteQuery,
        variables: { id: productId },
      }),
    });

    const json = await response.json();
    if (json.errors) {
      console.error("Error deleting product:", json.errors);
      return res.status(500).json({ error: json.errors[0].message });
    }

    return res
      .status(200)
      .json({ success: true, message: `Product ${productId} deleted` });
  } catch (error) {
    console.error("Error in product deletion:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({ error: msg });
  }
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "");
}
