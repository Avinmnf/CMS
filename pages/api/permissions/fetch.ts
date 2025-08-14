const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
export async function fetchPermissions(): Promise<{ id: string; name: string }[]> {
    const res = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        query: `
          query {
            permissions {
              id
              name
            }
          }
        `,
      }),
    });
  
    const result = await res.json();
    if (result.errors) throw new Error('خطا در دریافت دسترسی‌ها');
  
    return result.data.permissions;
  }
  
  