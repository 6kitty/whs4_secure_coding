import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { apiError } from '../lib/format';

export default function ProductFormPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', price: '', category: '' });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('price', form.price);
      fd.append('category', form.category);
      if (file) fd.append('image', file);
      const r = await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate(`/products/${r.data.product.id}`);
    } catch (err) {
      setError(apiError(err));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-lg mx-auto bg-white p-6 rounded-lg border">
      <h1 className="text-xl font-bold mb-4">상품 등록</h1>
      <form onSubmit={submit} className="space-y-3">
        <input required placeholder="제목 (2-120자)" value={form.title} maxLength={120}
          onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <input required type="number" min={0} placeholder="가격" value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <input required placeholder="카테고리" value={form.category} maxLength={50}
          onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <textarea required placeholder="상품 설명" value={form.description} maxLength={2000} rows={5}
          onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <input type="file" accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-sm" />
        <p className="text-xs text-gray-400">JPG/PNG/WebP, 최대 2MB</p>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button disabled={busy} className="w-full py-2 bg-indigo-600 text-white rounded-md disabled:opacity-50">
          {busy ? '등록 중…' : '등록하기'}
        </button>
      </form>
    </div>
  );
}
