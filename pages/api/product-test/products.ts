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

// ================== Types ==================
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
export type ProductInputField = {
  id: string; // always exists when fetched
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};

export type ProductInputFieldInput = {
  id?: string; // optional when creating
  label: string;
  placeholder?: string;
  fieldType: "text" | "textarea" | "number" | "url" | "select";
  required: "required" | "optional";
};
type FaqInput = { question: string; answer: string };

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
  videoUrl?: string;
  galleryUrls?: string[];
  discounts?: DiscountInput[];
  inputFields?: ProductInputFieldInput[];
  faqs?: FaqInput[];
};

// ================== API Handler ==================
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

// ================== GET ==================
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
      videoUrl
      galleryUrls
      createdAt
      category { id title }
      discounts { id title percentage startDate endDate active }
      variants {
        id
        attributeValues { id value attribute { id name } }
        prices { amount priceType createdAt }
        stockTransactions { quantity date type }
        discounts { id title percentage startDate endDate active }
      }
                    faqs { id question answer }

      inputFields {
        id
        label
        placeholder
        fieldType
        required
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

  const products = (json.data?.products || []).map((product: any) => ({
    ...product,
    variants: (product.variants || []).map((variant: any) => {
      const stock = (variant.stockTransactions || []).reduce(
        (sum: number, tx: any) => sum + tx.quantity,
        0
      );
      const price =
        (variant.prices || [])
          .filter((p: any) => p.priceType === "regular")
          .sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt))[0]
          ?.amount || 0;
      return {
        ...variant,
        stock,
        price,
        discounts: variant.discounts || [],
      };
    }),
    discounts: product.discounts || [],
  }));

  return res.status(200).json({ products });
}

// ================== CREATE / UPDATE ==================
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
    videoUrl,
    discounts = [],
    inputFields = [],
  } = data;

  if (!title || !Array.isArray(variants) || variants.length === 0) {
    return res
      .status(400)
      .json({ error: "Missing required fields or empty variants" });
  }

  try {
    // 1) Product Mutation
    const productMutation = {
      query:
        method === "POST"
          ? `mutation CreateProduct($data: ProductCreateInput!) {
               createProduct(data: $data) { id title }
             }`
          : `mutation UpdateProduct($id: ID!, $data: ProductUpdateInput!) {
               updateProduct(where: { id: $id }, data: $data) { id title }
             }`,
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
                videoUrl,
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
                videoUrl,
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
    await handleProductInputFields(method, productId, inputFields);

    // 2) Variants
    for (let i = 0; i < variants.length; i++) {
      await handleVariant(
        method,
        productId,
        variants[i],
        initialStocks[i] ?? variants[i].stock ?? 0
      );
    }

    // 3) Discounts
    if (method === "PUT") {
      await handleDiscounts(productId, variants, discounts);
    }
    // ---------------- Handle FAQs ----------------
    await handleFaqs(productId, data.faqs || []);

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
// ================== FAQs ==================
type FaqInputWithId = FaqInput & { id?: string };

async function handleFaqs(productId: string, faqs: FaqInputWithId[] = []) {
  // 1) Fetch existing FAQs
  const query = {
    query: `
      query GetProductFaqs($id: ID!) {
        product(where: { id: $id }) {
          faqs {
            id
            question
            answer
          }
        }
      }
    `,
    variables: { id: productId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });

  const json = await res.json();
  const existingFaqs: { id: string; question: string; answer: string }[] =
    json.data?.product?.faqs || [];

  const existingById = new Map(existingFaqs.map((f) => [f.id, f]));
  const incomingIds = new Set<string>();

  // 2) Update existing or create new
  for (const faq of faqs) {
    if (faq.id && existingById.has(faq.id)) {
      // Update existing
      incomingIds.add(faq.id);
      await updateFaq(faq.id, faq);
    } else {
      // Create new
      await createFaq(productId, faq);
    }
  }

  // 3) Delete removed FAQs
  for (const existing of existingFaqs) {
    if (!incomingIds.has(existing.id)) {
      await deleteFaq(existing.id);
    }
  }
}

// -------------------- Helpers --------------------
async function createFaq(productId: string, faq: FaqInput) {
  const mutation = {
    query: `
      mutation CreateFAQ($data: FAQCreateInput!) {
        createFAQ(data: $data) { id }
      }
    `,
    variables: {
      data: {
        product: { connect: { id: productId } },
        question: faq.question,
        answer: faq.answer,
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

async function updateFaq(id: string, faq: FaqInput) {
  const mutation = {
    query: `
      mutation UpdateFAQ($id: ID!, $data: FAQUpdateInput!) {
        updateFAQ(where: { id: $id }, data: $data) { id }
      }
    `,
    variables: { id, data: { question: faq.question, answer: faq.answer } },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

async function deleteFaq(id: string) {
  const mutation = {
    query: `
      mutation DeleteFAQ($id: ID!) {
        deleteFAQ(where: { id: $id }) { id }
      }
    `,
    variables: { id },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

// ================== VARIANTS ==================
async function handleVariant(
  method: "POST" | "PUT",
  productId: string,
  variant: VariantInput,
  stockQty: number
) {
  const shouldCreate = method === "POST" || !variant.id;
  const variantMutation = {
    query: shouldCreate
      ? `mutation CreateVariant($data: VariantCreateInput!) {
           createVariant(data: $data) { id }
         }`
      : `mutation UpdateVariant($id: ID!, $data: VariantUpdateInput!) {
           updateVariant(where: { id: $id }, data: $data) { id }
         }`,
    variables: shouldCreate
      ? {
          data: {
            product: { connect: { id: productId } },
            attributeValues: {
              connect: (variant.attributeValueIds || []).map((id) => ({ id })),
            },
          },
        }
      : {
          id: variant.id!,
          data: {
            attributeValues: {
              set: (variant.attributeValueIds || []).map((id) => ({ id })),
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

  // ---------------- Price ----------------
  if (variant.price !== undefined) {
    await upsertPrice(variantId, variant.price);
  }

  // ---------------- Stock ----------------
  if (stockQty !== undefined) {
    await upsertStock(variantId, stockQty);
  }
}

async function upsertPrice(variantId: string, amount: number) {
  // آخرین قیمت رو میگیریم
  const query = {
    query: `
      query GetLastPrice($id: ID!) {
        variant(where: { id: $id }) {
          prices(orderBy: { createdAt: desc }, take: 1) {
            id
            amount
          }
        }
      }
    `,
    variables: { id: variantId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  const json = await res.json();
  const lastPrice = json.data?.variant?.prices?.[0];

  // فقط اگه قیمت تغییر کرده باشه، جدید ثبت کن
  if (!lastPrice || lastPrice.amount !== amount) {
    await createPrice(variantId, amount);
  }
}

async function upsertStock(variantId: string, newQty: number) {
  // موجودی فعلی رو حساب کن
  const query = {
    query: `
      query GetStock($id: ID!) {
        variant(where: { id: $id }) {
          stockTransactions {
            quantity
          }
        }
      }
    `,
    variables: { id: variantId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  const json = await res.json();
  const transactions = json.data?.variant?.stockTransactions || [];
  const currentStock = transactions.reduce(
    (sum: number, tx: any) => sum + tx.quantity,
    0
  );

  // فقط اگه تفاوت وجود داشته باشه، ثبت کن
  const diff = newQty - currentStock;
  if (diff !== 0) {
    await createStockTransaction(variantId, diff);
  }
}
export async function handleProductInputFields(
  method: "POST" | "PUT",
  productId: string,
  fields: ProductInputFieldInput[]
) {
  const existing: ProductInputField[] =
    method === "PUT" ? await getExistingProductFields(productId) : [];

  const existingById = new Map(existing.map((f) => [f.id, f]));
  const toUpdateIds = new Set<string>();
  const createQueue: ProductInputFieldInput[] = [];

  for (const f of fields) {
    if (f.id && existingById.has(f.id)) {
      // Update existing
      toUpdateIds.add(f.id);
      await updateProductInputField(f.id, f);
    } else {
      // New field
      createQueue.push(f);
    }
  }

  // Create new fields
  for (const f of createQueue) {
    await createProductInputField(productId, f);
  }

  // Delete removed fields
  const removed = existing.filter((f) => !toUpdateIds.has(f.id));
  for (const r of removed) {
    await deleteProductInputField(r.id);
  }
}

// --------------------- GET EXISTING FIELDS ---------------------
export async function getExistingProductFields(
  productId: string
): Promise<ProductInputField[]> {
  const query = {
    query: `
      query GetProductFields($id: ID!) {
        product(where: { id: $id }) {
          id
          inputFields {
            id
            label
            placeholder
            fieldType
            required
          }
        }
      }
    `,
    variables: { id: productId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  const json = await res.json();
  return (json.data?.product?.inputFields ?? []) as ProductInputField[];
}

// --------------------- CREATE FIELD ---------------------
export async function createProductInputField(
  productId: string,
  f: ProductInputFieldInput
) {
  const mutation = {
    query: `
      mutation CreatePIF($data: ProductInputFieldCreateInput!) {
        createProductInputField(data: $data) { id }
      }
    `,
    variables: {
      data: {
        product: { connect: { id: productId } },
        label: f.label ?? "",
        placeholder: f.placeholder ?? "",
        fieldType: f.fieldType,
        required: f.required,
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

// --------------------- UPDATE FIELD ---------------------
export async function updateProductInputField(
  id: string,
  f: ProductInputFieldInput
) {
  const mutation = {
    query: `
      mutation UpdatePIF($id: ID!, $data: ProductInputFieldUpdateInput!) {
        updateProductInputField(where: { id: $id }, data: $data) { 
        id
        label
        }
      }
    `,
    variables: {
      id,
      data: {
        label: f.label,
        placeholder: f.placeholder ?? "",
        fieldType: f.fieldType,
        required: f.required,
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}

// --------------------- DELETE FIELD ---------------------
export async function deleteProductInputField(id: string) {
  const mutation = {
    query: `
      mutation DeletePIF($id: ID!) {
        deleteProductInputField(where: { id: $id }) { id }
      }
    `,
    variables: { id },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
}
async function createPrice(variantId: string, amount: number) {
  const mutation = {
    query: `mutation CreatePrice($data: PriceCreateInput!) {
              createPrice(data: $data) { id }
            }`,
    variables: {
      data: {
        variant: { connect: { id: variantId } },
        amount,
        currency: "IRR",
        priceType: "regular",
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) {
    console.error("Error creating price:", json.errors);
    throw new Error(json.errors[0].message);
  }
}

async function createStockTransaction(variantId: string, quantity: number) {
  const mutation = {
    query: `mutation CreateStockTransaction($data: StockTransactionCreateInput!) {
              createStockTransaction(data: $data) { id }
            }`,
    variables: {
      data: {
        variant: { connect: { id: variantId } },
        quantity,
        type: "adjustment",
      },
    },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) {
    console.error("Error creating stock transaction:", json.errors);
    throw new Error(json.errors[0].message);
  }
}

// ================== DISCOUNTS ==================
async function handleDiscounts(
  productId: string,
  variants: VariantInput[],
  productDiscounts: DiscountInput[] = []
) {
  try {
    const query = {
      query: `
        query GetProductDiscounts($where: ProductWhereUniqueInput!, $variantWhere: VariantWhereInput) {
          product(where: $where) { discounts { id } }
          variants(where: $variantWhere) { id discounts { id } }
        }
      `,
      variables: {
        where: { id: productId },
        variantWhere: { product: { id: { equals: productId } } },
      },
    };

    const res = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
    });

    const json = await res.json();
    if (json.errors) {
      console.error("Error fetching existing discounts:", json.errors);
      throw new Error(json.errors[0].message);
    }

    const existingProductDiscountIds =
      json.data?.product?.discounts?.map((d: any) => d.id) || [];
    const existingVariantDiscountIds =
      json.data?.variants?.flatMap(
        (v: any) => v.discounts?.map((d: any) => d.id) || []
      ) || [];

    const updatedDiscountIds: string[] = [];

    // Product-level discounts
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

    // Variant-level discounts
    for (const variant of variants) {
      if (!variant.id || !variant.discounts?.length) continue;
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

    // Delete old discounts
    const discountsToDelete = [
      ...existingProductDiscountIds.filter(
        (id: string) => !updatedDiscountIds.includes(id)
      ),
      ...existingVariantDiscountIds.filter(
        (id: string) => !updatedDiscountIds.includes(id)
      ),
    ];

    for (const discountId of discountsToDelete) {
      await deleteDiscount(discountId);
    }
  } catch (error) {
    console.error("Error handling discounts:", error);
    throw error;
  }
}

// ================== DELETE ==================
async function handleDeleteRequest(req: NextApiRequest, res: NextApiResponse) {
  const productId = req.query.id;
  if (!productId || typeof productId !== "string") {
    return res.status(400).json({ error: "Missing or invalid product id" });
  }

  try {
    const mutation = {
      query: `mutation DeleteProduct($id: ID!) {
                deleteProduct(where: { id: $id }) { id }
              }`,
      variables: { id: productId },
    };

    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mutation),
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

// ================== Utils ==================
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "");
}
