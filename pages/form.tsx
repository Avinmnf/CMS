'use client';
import { useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';

type Field = {
  id: string;
  label: string;
  type: 'text' | 'number' | 'email' | '' | 'textarea';
  content?: string;
};

export default function DynamicForm() {
  const [fields, setFields] = useState<Field[]>([
    { id: crypto.randomUUID(), label: '', type: 'text' },
    { id: crypto.randomUUID(), label: '', type: 'email' },
    { id: crypto.randomUUID(), label: '', type: 'number' },
    { id: crypto.randomUUID(), label: '', type: '' },
  ]);

  const [textareaValue, setTextareaValue] = useState('');

  const addField = () => {
    setFields([...fields, { id: crypto.randomUUID(), label: '', type: '' }]);
  };

  const removeField = (id: string) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const handleChange = (id: string, key: 'label' | 'type', value: string) => {
    setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validFields: Field[] = fields
      .map(f => {
        if (!f.label.trim() && f.type !== 'textarea') return null;
        return { ...f, type: f.type || '' };
      })
      .filter((f): f is Field => f !== null);

    if (textareaValue.trim() !== '') {
      validFields.push({
        id: crypto.randomUUID(),
        label: '',
        type: 'textarea',
        content: textareaValue,
      });
    }

    if (validFields.length === 0) {
      alert('لطفاً حداقل یک فیلد با مقدار وارد کنید.');
      return;
    }

    try {
      const res = await fetch('/api/form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: validFields }),
      });

      const data = await res.json();
      if (data.success) {
        alert('ذخیره شد!');
        setFields(fields.map(f => ({ ...f, label: '' })));
        setTextareaValue('');
      } else {
        alert('خطا در ذخیره سازی');
        console.error(data.error);
      }
    } catch (err) {
      console.error(err);
      alert('خطا در اتصال به سرور');
    }
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="space-y-4">

        {fields.map((field) => (
          <div key={field.id} className="flex gap-2 items-start">
            <input
              type="text"
              placeholder="Label"
              value={field.label}
              onChange={e => handleChange(field.id, 'label', e.target.value)}
              className="border p-2 rounded flex-1"
            />

            <select
              value={field.type}
              onChange={e => handleChange(field.id, 'type', e.target.value)}
              className="border p-2 rounded w-36"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="email">Email</option>
              <option value="">-----</option>
            </select>

            <button
              type="button"
              onClick={() => removeField(field.id)}
              className="px-2 py-1 bg-red-500 text-white rounded"
            >
              حذف
            </button>
          </div>
        ))}

        <div className="flex gap-2 items-start">
          <label className="flex-1">
            <div>متن</div>
            <textarea
              placeholder="متن خود را وارد کنید"
              className="border p-2 rounded w-full h-24 mt-1"
              value={textareaValue}
              onChange={e => setTextareaValue(e.target.value)}
            />
          </label>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={addField}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            افزودن فیلد جدید
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-green-500 text-white rounded"
          >
            ذخیره
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
