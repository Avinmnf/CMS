const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
if (!GRAPHQL_URL) throw new Error('Environment variable NEXT_PUBLIC_GRAPHQL_URL is not defined');

export type DiscountInput = {
  id?: string;
  title?: string;
  percentage: number;
  startDate: string;
  endDate: string;
  active?: boolean;
};

export async function createDiscount(
  target: 'variant' | 'product' | 'category',
  targetId: string,
  discount: DiscountInput
) {
  const mutation = {
    query: `
      mutation CreateDiscount($data: DiscountCreateInput!) {
        createDiscount(data: $data) { 
          id 
          title 
          percentage
          startDate
          endDate
          active
        }
      }
    `,
    variables: {
      data: {
        title: discount.title || `Discount ${discount.percentage}%`,
        percentage: discount.percentage,
        startDate: discount.startDate,
        endDate: discount.endDate,
        active: discount.active ?? true,
        ...(target === 'variant' && { variant: { connect: { id: targetId } } }),
        ...(target === 'product' && { product: { connect: { id: targetId } } }),
        ...(target === 'category' && { category: { connect: { id: targetId } } }),
      },
    },
  };
  
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mutation),
  });
  
  const json = await res.json();
  if (json.errors) {
    console.error('Error creating discount:', json.errors);
    throw new Error(json.errors[0].message);
  }
  
  return json.data.createDiscount;
}

export async function updateDiscount(discountId: string, discount: DiscountInput) {
  const mutation = {
    query: `
    mutation UpdateDiscount($id: ID!, $data: DiscountUpdateInput!) {
      updateDiscount(where: { id: $id }, data: $data) { 
        id 
        title 
        percentage
        startDate
        endDate
        active
        }
        }
        `,
        variables: {
          id: discountId,
          data: {
            title: discount.title,
            percentage: discount.percentage,
            startDate: discount.startDate,
            endDate: discount.endDate,
            active: discount.active,
          },
        },
      };
      
      const res = await fetch(GRAPHQL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mutation),
      });

  const json = await res.json();
  if (json.errors) {
    console.error('Error updating discount:', json.errors);
    throw new Error(json.errors[0].message);
  }

  return json.data.updateDiscount;
}

export async function deleteDiscount(discountId: string) {
  const mutation = {
    query: `
      mutation DeleteDiscount($id: ID!) {
        deleteDiscount(where: { id: $id }) { id }
      }
    `,
    variables: { id: discountId },
  };

  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mutation),
  });

  const json = await res.json();
  if (json.errors) {
    console.error('Error deleting discount:', json.errors);
    throw new Error(json.errors[0].message);
  }

  return json.data.deleteDiscount;
}