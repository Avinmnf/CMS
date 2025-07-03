import React, { useEffect, useState } from 'react';

type AttributeValue = { id: string; value: string };
type Attribute = { id: string; name: string; values: AttributeValue[] };
type Category = { id: string; title: string; attributes: Attribute[] };
type Variant = {
  attributeValueIds: string[];
  price: number | '';
  stock: number | ''; // For UI only
};

export default function AddProduct() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [productTitle, setProductTitle] = useState('');
  const [productSlug, setProductSlug] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'published' | 'scheduled'>('draft');

  const [selectedAttrValues, setSelectedAttrValues] = useState<Record<string, Set<string>>>({});
  const [variants, setVariants] = useState<Variant[]>([]);
  const [defaultVariantPrice, setDefaultVariantPrice] = useState<number | ''>('');
  const [defaultVariantStock, setDefaultVariantStock] = useState<number | ''>('');

  useEffect(() => {
    fetch('/api/product-test/categories')
      .then(res => res.json())
      .then(data => setCategories(data));
  }, []);

  useEffect(() => {
    setSelectedAttrValues({});
    setVariants([]);
  }, [selectedCategoryId]);

  function cartesian(arrays: string[][]): string[][] {
    return arrays.reduce((a, b) => a.flatMap(d => b.map(e => [...d, e])), [[]] as string[][]);
  }

  useEffect(() => {
    if (!selectedCategoryId) return setVariants([]);
    const attrValuesArrays = Object.values(selectedAttrValues).map(set => Array.from(set));
    if (attrValuesArrays.length === 0 || attrValuesArrays.some(arr => arr.length === 0)) {
      setVariants([]);
      return;
    }
    const combos = cartesian(attrValuesArrays);
    const newVariants: Variant[] = combos.map(combo => ({ attributeValueIds: combo, price: '', stock: '' }));
    setVariants(newVariants);
  }, [selectedAttrValues]);

  function toggleAttrValue(attrId: string, valId: string) {
    setSelectedAttrValues(prev => {
      const prevSet = prev[attrId] ?? new Set();
      const newSet = new Set(prevSet);
      if (newSet.has(valId)) newSet.delete(valId);
      else newSet.add(valId);
      return { ...prev, [attrId]: newSet };
    });
  }

  function updateVariantField(index: number, field: 'price' | 'stock', value: string) {
    setVariants(prev => {
      const updated = [...prev];
      updated[index][field] = value === '' ? '' : Number(value);
      return updated;
    });
  }

  function applyDefaultsToVariants() {
    setVariants(prev =>
      prev.map(v => ({
        ...v,
        price: defaultVariantPrice === '' ? v.price : defaultVariantPrice,
        stock: defaultVariantStock === '' ? v.stock : defaultVariantStock,
      }))
    );
  }

  async function submitProduct() {
    if (!productTitle.trim()) return alert('Enter product title');
    if (!selectedCategoryId) return alert('Select a category');
    if (variants.length === 0) return alert('Select attribute values for variants');
    if (variants.some(v => v.price === '' || v.stock === '')) return alert('Fill price and stock');

    const variantsData = variants.map(v => ({
      attributeValues: { connect: v.attributeValueIds.map(id => ({ id })) },
      prices: {
        create: [{
          amount: Number(v.price),
          currency: 'IRR',
          priceType: 'regular',
        }],
      },
    }));

    const initialStocks = variants.map(v => Number(v.stock));

    const productData = {
      title: productTitle,
      slug: productSlug || productTitle.toLowerCase().replace(/\s+/g, '-'),
      description,
      status,
      category: { connect: { id: selectedCategoryId } },
      variants: { create: variantsData },
      initialStocks, // send separately for backend to create StockTransactions
    };

    try {
      const res = await fetch('/api/product-test/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: productData }),
      });
      if (!res.ok) throw new Error(await res.text());
      alert('Product added successfully!');
      setProductTitle('');
      setProductSlug('');
      setDescription('');
      setStatus('draft');
      setSelectedCategoryId('');
      setSelectedAttrValues({});
      setVariants([]);
    } catch (err: any) {
      alert('Error adding product: ' + err.message);
    }
    console.log('Variants:', JSON.stringify(variantsData, null, 2));

  }

  const selectedCategory = categories.find(cat => cat.id === selectedCategoryId);

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: 'auto' }}>
      <h1>Add New Product</h1>

      {/* Basic inputs */}
      <input value={productTitle} onChange={e => setProductTitle(e.target.value)} placeholder="Title" style={{ width: '100%', marginBottom: 10 }} />
      <input value={productSlug} onChange={e => setProductSlug(e.target.value)} placeholder="Slug (optional)" style={{ width: '100%', marginBottom: 10 }} />
      <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" rows={4} style={{ width: '100%', marginBottom: 10 }} />

      <select value={status} onChange={e => setStatus(e.target.value as any)} style={{ marginBottom: 10 }}>
        <option value="draft">Draft</option>
        <option value="published">Published</option>
        <option value="scheduled">Scheduled</option>
      </select>

      <select value={selectedCategoryId} onChange={e => setSelectedCategoryId(e.target.value)} style={{ marginBottom: 10 }}>
        <option value="">-- Select Category --</option>
        {categories.map(cat => (
          <option key={cat.id} value={cat.id}>{cat.title}</option>
        ))}
      </select>


      {/* Attributes */}
      {selectedCategory && (
        <div>
          <h3>Attributes</h3>
          {selectedCategory.attributes.map(attr => (
            <div key={attr.id} style={{ marginBottom: 15 }}>
              <b>{attr.name}</b><br />
              {attr.values.map(val => (
                <label key={val.id} style={{ marginRight: 10 }}>
                  <input type="checkbox" checked={selectedAttrValues[attr.id]?.has(val.id) || false} onChange={() => toggleAttrValue(attr.id, val.id)} /> {val.value}
                </label>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Default controls */}
      {variants.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h4>Default Price/Stock</h4>
          <input type="number" value={defaultVariantPrice} onChange={e => setDefaultVariantPrice(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Default Price" />
          <input type="number" value={defaultVariantStock} onChange={e => setDefaultVariantStock(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Default Stock" style={{ marginLeft: 10 }} />
          <button onClick={applyDefaultsToVariants} style={{ marginLeft: 10 }}>Apply to All</button>
        </div>
      )}

      {/* Variants */}
      {variants.length > 0 && (
        <table style={{ width: '100%', marginTop: 20 }}>
          <thead>
            <tr>
              <th>Attributes</th>
              <th>Price</th>
              <th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v, i) => {
              const labels = v.attributeValueIds.map(valId => {
                for (const attr of selectedCategory?.attributes || []) {
                  const val = attr.values.find(v => v.id === valId);
                  if (val) return `${attr.name}: ${val.value}`;
                }
                return '';
              });
              return (
                <tr key={i}>
                  <td>{labels.join(', ')}</td>
                  <td><input type="number" value={v.price} onChange={e => updateVariantField(i, 'price', e.target.value)} /></td>
                  <td><input type="number" value={v.stock} onChange={e => updateVariantField(i, 'stock', e.target.value)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <button onClick={submitProduct} style={{ marginTop: 30 }}>Add Product</button>
    </div>
  );
}
