export async function getRoleById(id: string) {
    const res = await fetch('/api/roles/' + id, { credentials: 'include' });
    const data = await res.json();
    return data;
}

export async function updateRolePermissions(id: string, permissionIds: string[]) {
    const res = await fetch(`/api/roles/${id}/permissions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ permissionIds }), // فقط IDها
    });
  
    if (!res.ok) throw new Error('خطا در ذخیره سطح دسترسی');
  }