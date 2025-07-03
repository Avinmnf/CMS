import React, { useState, useEffect } from 'react';
import AdminLayout from '@/layout/AdminLayout';

type Category = { id: string; title: string; attributes: Attribute[] };
type Attribute = { id: string; name: string; values: AttributeValue[] };
type AttributeValue = { id: string; value: string };

export default function ManageProductCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryTitle, setNewCategoryTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // For adding attribute per category
  const [newAttrNameByCategory, setNewAttrNameByCategory] = useState<Record<string, string>>({});
  // For adding attribute value per attribute
  const [newAttrValueByAttr, setNewAttrValueByAttr] = useState<Record<string, string>>({});

  async function loadCategories() {
    setLoading(true);
    try {
      const res = await fetch('/api/product-test/categories');
      const response = await res.json();
  
      if (!response.success) {
        throw new Error(response.error || 'Failed to load categories.');
      }
  
      const categories = response.data.categories;
      setCategories(categories);
      setError(null);
    } catch (err) {
      setError('Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }
  

  useEffect(() => {
    loadCategories();
  }, []);

  async function addCategory() {
    if (!newCategoryTitle.trim()) {
      setError('Please enter a category title.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/product-test/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newCategoryTitle }),
      });
      if (!res.ok) throw new Error('Failed to add category.');
      setNewCategoryTitle('');
      setMessage('Category added successfully.');
      setError(null);
      await loadCategories();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setMessage(null);
    } finally {
      setLoading(false);
    }
  }

  async function addAttribute(categoryId: string) {
    const attrName = newAttrNameByCategory[categoryId]?.trim();
    if (!attrName) {
      setError('Enter an attribute name.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/product-test/attributes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: attrName, categoryIds: [categoryId] }),
      });
      if (!res.ok) throw new Error('Failed to add attribute.');
      setNewAttrNameByCategory(prev => ({ ...prev, [categoryId]: '' }));
      setMessage('Attribute added successfully.');
      setError(null);
      await loadCategories();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setMessage(null);
    } finally {
      setLoading(false);
    }
  }

  async function addAttributeValue(attributeId: string, categoryId: string) {
    const attrValue = newAttrValueByAttr[attributeId]?.trim();
    if (!attrValue) {
      setError('Enter an attribute value.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/product-test/attribute-values', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          value: attrValue,
          attributeId,
          categoryId // Add this
        }),
      });

      if (!res.ok) throw new Error('Failed to add attribute value.');
      setNewAttrValueByAttr(prev => ({ ...prev, [attributeId]: '' }));
      setMessage('Attribute value added successfully.');
      await loadCategories();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto p-6 font-sans">
        <h1 className="text-3xl font-bold mb-6 text-center">Manage Product Categories</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded border border-red-300">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded border border-green-300">{message}</div>
        )}

        {/* Add Category */}
        <section className="mb-10 p-6 border rounded shadow-sm bg-white">
          <h2 className="text-xl font-semibold mb-4">Add New Category</h2>
          <div className="flex space-x-3">
            <input
              aria-label="New category title"
              placeholder="Enter category title"
              value={newCategoryTitle}
              onChange={e => setNewCategoryTitle(e.target.value)}
              disabled={loading}
              className="flex-grow border border-gray-300 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={addCategory}
              disabled={loading}
              className={`px-5 py-2 rounded text-white font-semibold ${loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                }`}
            >
              {loading ? 'Adding...' : 'Add Category'}
            </button>
          </div>
        </section>

        {/* Categories List */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold mb-4">Categories & Attributes</h2>
          {loading ? (
            <p>Loading categories...</p>
          ) : categories.length === 0 ? (
            <p className="italic text-gray-500">No categories yet.</p>
          ) : (
            <ul className="space-y-8">
              {categories.map(cat => (
                <li
                  key={cat.id}
                  className="border border-gray-300 rounded p-4 bg-gray-50 shadow-sm"
                >
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">{cat.title}</h3>

                  {/* Existing attributes and values */}
                  {cat.attributes.length === 0 ? (
                    <p className="italic text-gray-600 mb-3">No attributes added yet.</p>
                  ) : (
                    <ul className="space-y-4 mb-6">
                      {cat.attributes.map(attr => (
                        <li key={attr.id} className="border p-3 rounded bg-white shadow-sm">
                          <div className="flex items-center justify-between mb-2">
                            <strong className="text-gray-800">{attr.name}</strong>
                          </div>

                          {attr.values.length === 0 ? (
                            <p className="text-sm italic text-gray-600 mb-2">No values added</p>
                          ) : (
                            <ul className="list-disc list-inside text-gray-700 mb-3">
                              {attr.values.map(val => (
                                <li key={val.id}>{val.value}</li>
                              ))}
                            </ul>
                          )}

                          {/* Add Attribute Value inline */}
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              placeholder="New attribute value"
                              value={newAttrValueByAttr[attr.id] || ''}
                              onChange={e =>
                                setNewAttrValueByAttr(prev => ({
                                  ...prev,
                                  [attr.id]: e.target.value,
                                }))
                              }
                              disabled={loading}
                              className="flex-grow border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button onClick={() => addAttributeValue(attr.id, cat.id)}>
                              Add Value
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Add Attribute inline */}
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="New attribute name"
                      value={newAttrNameByCategory[cat.id] || ''}
                      onChange={e =>
                        setNewAttrNameByCategory(prev => ({
                          ...prev,
                          [cat.id]: e.target.value,
                        }))
                      }
                      disabled={loading}
                      className="flex-grow border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => addAttribute(cat.id)}
                      disabled={loading}
                      className={`px-4 py-2 rounded text-white font-semibold ${loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                    >
                      Add Attribute
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
