import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { fetchPermissions } from '../../api/permissions/fetch';
import { getRoleById, updateRolePermissions } from '../../api/roles';
import AdminLayout from '@/layout/AdminLayout';

interface Permission {
  id: string;
  name: string;
}

export default function RolePermissionsPage() {
  const router = useRouter();
  const { id } = router.query;

  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof id !== 'string') return;
  
    const load = async () => {
      try {
        const perms = await fetchPermissions();
        setAllPermissions(perms);
  
        const response = await getRoleById(id);
        const role = response.role; // چون داخلش یک شیء role هست
        const rolePermIds = (role.permissions || []).map((p: { id: string }) => String(p.id));
        setSelectedIds(rolePermIds);
      } catch (err) {
        console.error('❌ Error loading permissions:', err);
      } finally {
        setLoading(false);
      }
    };
  
    load();
  }, [id]);
  const handleSelect = (permId: string, checked: boolean) => {
    setSelectedIds(prev =>
      checked ? [...prev, permId] : prev.filter(id => id !== permId)
    );
  };

  const save = async () => {
    if (typeof id !== 'string') return;
    try {
      await updateRolePermissions(id, selectedIds);
      alert('✅ سطوح دسترسی ذخیره شد');
      router.back();
    } catch (err) {
      alert('❌ خطا در ذخیره‌سازی سطح دسترسی');
    }
  };

  if (loading) return <p className="p-4">در حال بارگذاری...</p>;

  return (
    <AdminLayout>
      <div className="p-4">
        <h2 className="text-xl mb-4">ویرایش سطح دسترسی نقش</h2>

        <div className="grid grid-cols-2 gap-2">
          {allPermissions.map(p => (
            <label key={p.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selectedIds.includes(String(p.id))}
                onChange={(e) => handleSelect(String(p.id), e.target.checked)}
              />
              <span>{p.name}</span>
            </label>
          ))}
        </div>

        <button
          onClick={save}
          className="mt-6 px-4 py-2 bg-blue-600 text-white rounded"
        >
          ذخیره
        </button>
      </div>
    </AdminLayout>
  );
}
