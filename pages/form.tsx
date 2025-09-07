'use client';
import { useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';

type Field = {
  id: string;
  label: string;
  type: 'text' | 'number' | 'email' | '' | 'textarea';
  content?: string;
  parentId?: string | null;
};

export default function DynamicForm() {
  const [title, setTitle] = useState('');
  const [fields, setFields] = useState<Field[]>([
    { id: crypto.randomUUID(), label: '', type: 'text' },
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
        body: JSON.stringify({
          title: title.trim() || 'فرم بدون عنوان',
          fields: validFields,
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert('فرم ذخیره شد!');
        setTitle('');
        setFields([{ id: crypto.randomUUID(), label: '', type: 'text' }]);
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

  const fieldClasses =
    'border border-gray-300 p-2 rounded-md flex-1 focus:outline-none focus:ring-2 focus:ring-blue-400';
  const selectClasses =
    'border border-gray-300 p-2 rounded-md w-36 focus:outline-none focus:ring-2 focus:ring-blue-400';
  const buttonClasses =
    'px-3 py-1 rounded-md text-white transition-colors';

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* عنوان فرم */}
        <div>
          <label className="block mb-2 font-semibold text-gray-700">عنوان فرم</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="مثلاً فرم ثبت نام"
            className={`${fieldClasses} w-full`}
          />
        </div>

        {/* فیلدهای فرم */}
        {fields.map((field) => (
          <div key={field.id} className="flex gap-2 items-start">
            <input
              type="text"
              placeholder="Label"
              value={field.label}
              onChange={e => handleChange(field.id, 'label', e.target.value)}
              className={fieldClasses}
            />

            <select
              value={field.type}
              onChange={e => handleChange(field.id, 'type', e.target.value)}
              className={selectClasses}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="email">Email</option>
              <option value="">-----</option>
            </select>

            <button
              type="button"
              onClick={() => removeField(field.id)}
              className={`${buttonClasses} bg-red-500 hover:bg-red-600`}
            >
              حذف
            </button>
          </div>
        ))}

        {fields.map((field) => (
          <div key={field.id + '_2'} className="flex gap-2 items-start">
            <input
              type="text"
              placeholder="Label"
              value={field.label}
              onChange={e => handleChange(field.id, 'label', e.target.value)}
              className={fieldClasses}
            />

            <select
              value={field.type}
              onChange={e => handleChange(field.id, 'type', e.target.value)}
              className={selectClasses}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="email">Email</option>
              <option value="">-----</option>
            </select>

            <button
              type="button"
              onClick={() => removeField(field.id)}
              className={`${buttonClasses} bg-red-500 hover:bg-red-600`}
            >
              حذف
            </button>
          </div>
        ))}

        {fields.map((field) => (
          <div key={field.id + '_3'} className="flex gap-2 items-start">
            <input
              type="text"
              placeholder="Label"
              value={field.label}
              onChange={e => handleChange(field.id, 'label', e.target.value)}
              className={fieldClasses}
            />

            <select
              value={field.type}
              onChange={e => handleChange(field.id, 'type', e.target.value)}
              className={selectClasses}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="email">Email</option>
              <option value="">-----</option>
            </select>

            <button
              type="button"
              onClick={() => removeField(field.id)}
              className={`${buttonClasses} bg-red-500 hover:bg-red-600`}
            >
              حذف
            </button>
          </div>
        ))}
            <button
            type="button"
            onClick={addField}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
          >
            افزودن فیلد جدید
          </button>

        {/* Textarea */}
        <div>
          <label className="block mb-2 font-semibold text-gray-700">متن</label>
          <textarea
            placeholder="متن خود را وارد کنید"
            className={`${fieldClasses} w-full h-24`}
            value={textareaValue}
            onChange={e => setTextareaValue(e.target.value)}
          />
        </div>
        

        {/* دکمه‌ها */}
        <div className="flex gap-3 flex-wrap">
      
          <button
            type="submit"
            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors"
          >
            ذخیره فرم
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
