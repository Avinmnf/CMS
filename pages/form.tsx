'use client';
import { useState } from 'react';
import AdminLayout from '@/layout/AdminLayout';

type Field = {
  id: string;
  label: string;
  type: 'text' | 'number' | 'email' | '' | 'textarea';
  content: string;
  parentId?: string | null;
};

export default function DynamicForm() {
  const [title, setTitle] = useState('');
  const [fields, setFields] = useState<Field[]>([
    { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
    { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
    { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
  ]);

  const [userValues, setUserValues] = useState<Record<string, string>>({});
  const [textareaValue, setTextareaValue] = useState('');

  const addField = () =>
    setFields([...fields, { id: crypto.randomUUID(), label: '', type: '', content: '' }]);
  const removeField = (id: string) => setFields(fields.filter(f => f.id !== id));

  const handleChange = (id: string, key: 'label' | 'type', value: string) => {
    setFields(fields.map(f => (f.id === id ? { ...f, [key]: value } : f)));
  };

  const handleUserValueChange = (id: string, value: string) => {
    setUserValues(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validFields: Field[] = fields.filter(f => f.label.trim() || f.type === 'textarea');

    const submission = validFields.map(f => ({
      ...f,
      content: userValues[f.id] || '', // مقدار وارد شده توسط کاربر
    }));

    try {
      const res = await fetch('/api/form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() || 'فرم بدون عنوان', fields: submission }),
      });
      const data = await res.json();
      if (data.success) {
        alert('فرم ذخیره شد!✅');
        setTitle('');
        setFields([
          { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
          { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
          { id: crypto.randomUUID(), label: '', type: 'text', content: '' },
        ]);
        setUserValues({});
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

  const fieldClasses = 'border border-gray-300 p-2 rounded-md flex-1 focus:outline-none focus:ring-2 focus:ring-blue-400';
  const selectClasses = 'border border-gray-300 p-2 rounded-md w-36 focus:outline-none focus:ring-2 focus:ring-blue-400';
  const buttonClasses = 'px-3 py-1 rounded-md text-white transition-colors';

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

        <hr className="my-4 border-gray-300" />

        {/* فیلدهای فرم */}
        {fields.map(field => (
          <div key={field.id} className="flex gap-2 items-start">
            {/* عنوان */}
            <input
              type="text"
              placeholder="عنوان"
              value={field.label}
              onChange={e => handleChange(field.id, 'label', e.target.value)}
              className={fieldClasses}
            />

            {/* نوع */}
            <select
              value={field.type}
              onChange={e => handleChange(field.id, 'type', e.target.value)}
              className={selectClasses}
            >
              <option value="text">متن</option>
              <option value="number">شماره</option>
              <option value="email">ایمیل</option>
              <option value="">-----</option>
            </select>

            {/* مقدار فقط frontend */}
            {field.type !== 'textarea' && (
              <input
                type={field.type || 'text'}
                placeholder="مقدار"
                value={userValues[field.id] || ''}
                onChange={e => handleUserValueChange(field.id, e.target.value)}
                className={fieldClasses}
                disabled
              />
            )}

            <button
              type="button"
              onClick={() => removeField(field.id)}
              className={`${buttonClasses} bg-red-500 hover:bg-red-600`}
            >
              حذف
            </button>
          </div>
        ))}

        {/* دکمه افزودن فیلد */}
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
            disabled
          />
        </div>

        {/* دکمه ذخیره */}
        <div className="flex gap-3 flex-wrap">
          <button
            type="submit"
            className="px-4 py-2 bg-green-700 text-white rounded-md hover:bg-green-600 transition-colors"
          >
            ذخیره فرم
          </button>
        </div>
      </form>

      {/* نمایش مقادیر وارد شده توسط کاربر */}
      {Object.keys(userValues).length > 0 || textareaValue ? (
        <div className="mt-6 p-4 border rounded-lg bg-gray-50">
          <h2 className="font-bold mb-2 text-lg">مقادیر وارد شده توسط کاربر</h2>
          <div className="space-y-2">
            {fields.map(field => {
              if (!userValues[field.id]) return null;
              return (
                <div key={field.id} className="flex justify-between border-b pb-1">
                  <span className="font-medium">{field.label || 'بدون عنوان'}</span>
                  <span>{userValues[field.id]}</span>
                </div>
              );
            })}
            {textareaValue && (
              <div className="flex justify-between border-b pb-1">
                <span className="font-medium">متن</span>
                <span>{textareaValue}</span>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
