import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { apiError } from '../lib/format';

type Tab = 'users' | 'products' | 'reports';

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('users');
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  async function load() {
    setMsg('');
    try {
      const r = await api.get(`/admin/${tab}`);
      setRows(r.data.items);
    } catch (e) { setMsg(apiError(e)); }
  }
  useEffect(() => { load(); }, [tab]);

  async function setUserStatus(id: string, status: string) {
    try { await api.patch(`/admin/users/${id}/status`, { status }); load(); }
    catch (e) { setMsg(apiError(e)); }
  }
  async function setProductStatus(id: string, status: string) {
    try { await api.patch(`/admin/products/${id}/status`, { status }); load(); }
    catch (e) { setMsg(apiError(e)); }
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">관리자</h1>
      <div className="flex gap-2 mb-4">
        {(['users', 'products', 'reports'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-sm ${tab === t ? 'bg-indigo-600 text-white' : 'bg-white border'}`}>
            {t === 'users' ? '사용자' : t === 'products' ? '상품' : '신고'}
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-rose-600 mb-2">{msg}</p>}

      <div className="bg-white rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <tbody>
            {tab === 'users' && rows.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="p-3">{u.nickname} <span className="text-gray-400">({u.email})</span></td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">{u.status} · 신고 {u.reportCount}</td>
                <td className="p-3 text-right">
                  {u.status === 'ACTIVE'
                    ? <button onClick={() => setUserStatus(u.id, 'DORMANT')} className="text-rose-600">휴면</button>
                    : <button onClick={() => setUserStatus(u.id, 'ACTIVE')} className="text-indigo-600">활성</button>}
                </td>
              </tr>
            ))}
            {tab === 'products' && rows.map((p) => (
              <tr key={p.id} className="border-b">
                <td className="p-3">{p.title}</td>
                <td className="p-3">{p.status} · 신고 {p.reportCount}</td>
                <td className="p-3 text-right">
                  {p.status !== 'BLOCKED'
                    ? <button onClick={() => setProductStatus(p.id, 'BLOCKED')} className="text-rose-600">차단</button>
                    : <button onClick={() => setProductStatus(p.id, 'ON_SALE')} className="text-indigo-600">해제</button>}
                </td>
              </tr>
            ))}
            {tab === 'reports' && rows.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="p-3">{r.targetType}</td>
                <td className="p-3">{r.targetProduct?.title ?? r.targetUser?.nickname ?? '-'}</td>
                <td className="p-3 text-gray-500">{r.reason}</td>
                <td className="p-3 text-gray-400">{r.reporter?.nickname}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-center text-gray-400 py-8">데이터 없음</p>}
      </div>
    </div>
  );
}
