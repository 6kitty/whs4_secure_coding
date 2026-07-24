import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';
import type { Product, Paginated } from '../types';

export default function HomePage() {
  const [data, setData] = useState<Paginated<Product> | null>(null);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get<Paginated<Product>>('/products', { params: { q: search || undefined, page } })
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, [search, page]);

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q); }}
        className="flex gap-2 mb-6"
      >
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="상품 검색"
          className="flex-1 border rounded-md px-3 py-2"
          maxLength={100}
        />
        <button className="px-4 py-2 bg-indigo-600 text-white rounded-md">검색</button>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {data?.items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {data && data.items.length === 0 && <p className="text-center text-gray-400 py-10">상품이 없습니다.</p>}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n} onClick={() => setPage(n)}
              className={`w-8 h-8 rounded ${n === data.page ? 'bg-indigo-600 text-white' : 'bg-white border'}`}
            >{n}</button>
          ))}
        </div>
      )}
    </div>
  );
}
