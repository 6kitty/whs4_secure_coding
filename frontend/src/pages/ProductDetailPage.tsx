import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatPrice, statusLabel, apiError } from '../lib/format';
import type { Product } from '../types';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => setProduct(r.data.product)).catch(() => setProduct(null));
  }, [id]);

  if (!product) return <p className="text-center text-gray-400 py-10">상품을 찾을 수 없습니다.</p>;

  const isOwner = user?.id === product.seller?.id;

  async function startChat() {
    try {
      const r = await api.post('/chat/rooms', { productId: product!.id });
      navigate(`/chat/${r.data.room.id}`);
    } catch (e) { setMsg(apiError(e)); }
  }
  async function requestBuy() {
    try {
      await api.post('/transactions', { productId: product!.id });
      setMsg('구매 요청이 접수되었습니다.');
    } catch (e) { setMsg(apiError(e)); }
  }
  async function report() {
    const reason = window.prompt('신고 사유를 입력하세요 (5자 이상)');
    if (!reason) return;
    try {
      await api.post('/reports', { targetType: 'PRODUCT', targetId: product!.id, reason });
      setMsg('신고가 접수되었습니다.');
    } catch (e) { setMsg(apiError(e)); }
  }
  async function remove() {
    if (!window.confirm('삭제하시겠습니까?')) return;
    try { await api.delete(`/products/${product!.id}`); navigate('/'); }
    catch (e) { setMsg(apiError(e)); }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg border overflow-hidden">
      <div className="aspect-video bg-gray-100 flex items-center justify-center">
        {product.imagePath
          ? <img src={product.imagePath} alt={product.title} className="w-full h-full object-contain" />
          : <span className="text-gray-300">이미지 없음</span>}
      </div>
      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{product.title}</h1>
          <span className="text-xs px-2 py-1 bg-gray-100 rounded">{statusLabel[product.status]}</span>
        </div>
        <p className="text-2xl font-bold">{formatPrice(product.price)}</p>
        <p className="text-sm text-gray-500">카테고리: {product.category}</p>
        {/* React가 기본 이스케이프하므로 XSS 안전 */}
        <p className="whitespace-pre-wrap text-gray-700">{product.description}</p>
        <p className="text-sm text-gray-400">판매자: {product.seller?.nickname}</p>

        {msg && <p className="text-sm text-indigo-600">{msg}</p>}

        <div className="flex flex-wrap gap-2 pt-2">
          {user && !isOwner && (
            <>
              <button onClick={requestBuy} className="px-4 py-2 bg-indigo-600 text-white rounded-md">구매요청</button>
              <button onClick={startChat} className="px-4 py-2 border rounded-md">채팅하기</button>
              <button onClick={report} className="px-4 py-2 text-rose-600 border border-rose-200 rounded-md">신고</button>
            </>
          )}
          {isOwner && (
            <button onClick={remove} className="px-4 py-2 text-rose-600 border border-rose-200 rounded-md">삭제</button>
          )}
        </div>
      </div>
    </div>
  );
}
