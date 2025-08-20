import { NextResponse } from "next/server";

const endpoint =
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:3000/api/graphql";

// کمکی برای فراخوانی GraphQL
async function fetchGraphQL(query: string, variables: any = {}) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

// ✅ GET: دریافت دسته‌بندی با id
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
    const data = await fetchGraphQL(
      `
      query GetCategory($id: ID!) {
        productCategory(where: { id: $id }) {
          id
          title
          slug
          seoTitle
          seoDescription
          description
          content
          imageUrl
          galleryUrls
          attributes
        }
      }
      `,
      { id }
    );

    return NextResponse.json({ category: data.productCategory });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

// ✅ PUT: ویرایش دسته‌بندی
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
    const body = await req.json();
    const data = await fetchGraphQL(
      `
      mutation UpdateCategory($id: ID!, $data: ProductCategoryUpdateInput!) {
        updateProductCategory(where: { id: $id }, data: $data) {
          id
          title
          slug
          seoTitle
          seoDescription
          description
          content
          imageUrl
          galleryUrls
          attributes
        }
      }
      `,
      { id, data: body }
    );

    return NextResponse.json({ category: data.updateProductCategory });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

// ✅ DELETE: حذف دسته‌بندی
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  try {
    const data = await fetchGraphQL(
      `
      mutation DeleteCategory($id: ID!) {
        deleteProductCategory(where: { id: $id }) {
          id
        }
      }
      `,
      { id }
    );

    return NextResponse.json({
      message: "Category deleted",
      id: data.deleteProductCategory.id,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
