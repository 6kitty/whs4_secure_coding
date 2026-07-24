import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatPrice, apiError } from '../lib/format';
import type { Transaction } from '../types';

const statusLabel: Record<string, string> = {
  REQUESTED: '요청됨', COMPLETED: '거래완료', CANCELLED: '취소됨',
};

export default function TransactionsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Transaction[]>([]);
  const [msg, setMsg] = useState('');

  async function load() {
    try {
      const r = await api.get('/transactions/me');
      setItems(r.data.items);
    } catch (e) { setMsg(apiError(e)); }
  }

  useEffect(() => { load(); }, []);

  async function complete(id: string) {
    try { await api.patch(`/transactions/${id}/complete`); await load(); }
    catch (e) { setMsg(apiError(e)); }
  }
  async function cancel(id: string) {
    if (!window.confirm('구매 요청을 취소하시겠습니까? 결제한 금액은 즉시 환불됩니다.')) return;
    try { await api.patch(`/transactions/${id}/cancel`); await load(); }
    catch (e) { setMsg(apiError(e)); }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">거래내역</h1>
      {msg && <p className="text-sm text-rose-600">{msg}</p>}
      {items.length === 0 && <p className="text-gray-400">거래 내역이 없습니다.</p>}
      <div className="space-y-2">
        {items.map((t) => {
          const isBuyer = t.buyerId === user?.id;
          return (
            <div key={t.id} className="flex items-center gap-3 bg-white p-3 rounded-lg border">
              <div className="w-12 h-12 bg-gray-100 rounded flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <Link to={`/products/${t.product.id}`} className="truncate font-medium hover:text-indigo-600 block">
                  {t.product.title}
                </Link>
                <p className="text-xs text-gray-400">
                  {isBuyer ? '구매' : '판매'} · {formatPrice(t.amount)} · {statusLabel[t.status]}
                </p>
              </div>
              {t.status === 'REQUESTED' && isBuyer && (
                <button onClick={() => cancel(t.id)} className="px-3 py-1.5 text-sm border border-rose-200 text-rose-600 rounded-md">취소</button>
              )}
              {t.status === 'REQUESTED' && !isBuyer && (
                <button onClick={() => complete(t.id)} className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-md">거래완료</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
