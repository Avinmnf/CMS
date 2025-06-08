import { useState } from 'react';
import AdminLayout from "../../layout/AdminLayout";
import ComponentCard from '../../components/common/ComponentCard';
import Label from '../../components/form/Label';
import Input from '../../components/form/input/InputField';

export default function AddMenu() {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('لطفاً عنوان منو را وارد کنید.');
      return;
    }

    setSaving(true);
    const mutation = `
      mutation CreateMenu($title: String!, $slug: String) {
        createMenu(data: {
          title: $title,
          slug: $slug
        }) {
          id
          title
          slug
        }
      }
    `;


 try {
    const res = await fetch('http://localhost:3000/api/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: mutation,
        variables: { title, slug: slug.trim() || null }
      }),
    });

    const json = await res.json();

    if (json.data?.createMenu) {
      setStatus('✅ منو با موفقیت ایجاد شد!');
      setTitle('');
      setSlug('');
    } else {
      setStatus('❌ خطا در ایجاد منو');
      console.error(json.errors);
    }
  } catch (error) {
    setStatus('❌ خطا در ارتباط با سرور');
    console.error(error);
  } finally {
    setSaving(false);
  }
};
  return (
    <AdminLayout>
      <div className="max-w-md mx-auto p-8">
        <ComponentCard title="افزودن منوی جدید">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label>عنوان منو</Label>
              <Input
                name="title"
                type="text"
                placeholder="مثلاً: منوی اصلی"
                onChange={e => setTitle(e.target.value)}
                disabled={saving}
              />
            </div>
            <div>
              <Label>آدرس صفحه (اختیاری)</Label>
              <Input
                name="slug"
                type="text"
                placeholder="آدرس صفحه (slug)"
                onChange={e => setSlug(e.target.value)}
                disabled={saving}
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'در حال ذخیره...' : 'ذخیره منو'}
              </button>
            </div>
            {status && <p className="mt-4 text-center text-sm">{status}</p>}
          </form>
        </ComponentCard>
      </div>
    </AdminLayout>
  );
}
