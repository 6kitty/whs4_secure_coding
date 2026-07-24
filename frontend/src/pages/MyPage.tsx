import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { apiError, formatPrice } from '../lib/format';
import type { User } from '../types';

export default function MyPage() {
  const { refreshUser } = useAuth();
  const [me, setMe] = useState<User | null>(null);
  const [nickname, setNickname] = useState('');
  const [bio, setBio] = useState('');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/users/me').then((r) => {
      setMe(r.data.user); setNickname(r.data.user.nickname); setBio(r.data.user.bio ?? '');
    });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    try {
      await api.patch('/users/me', { nickname, bio });
      await refreshUser();
      setMsg('프로필이 저장되었습니다.');
    } catch (err) { setMsg(apiError(err)); }
  }
  async function changePw(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    try {
      await api.patch('/users/me/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      setMsg('비밀번호가 변경되었습니다.');
    } catch (err) { setMsg(apiError(err)); }
  }

  if (!me) return <p className="text-gray-400">로딩 중…</p>;

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="bg-white p-6 rounded-lg border">
        <h1 className="text-xl font-bold mb-1">마이페이지</h1>
        <p className="text-sm text-gray-500 mb-1">{me.email}</p>
        <p className="text-sm text-gray-500 mb-4">
          잔액: <span className="font-semibold text-gray-900">{formatPrice(me.balance ?? 0)}</span>
        </p>
        {msg && <p className="text-sm text-indigo-600 mb-3">{msg}</p>}
        <form onSubmit={saveProfile} className="space-y-3">
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20}
            className="w-full border rounded-md px-3 py-2" placeholder="닉네임" />
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} rows={3}
            className="w-full border rounded-md px-3 py-2" placeholder="소개" />
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-md">프로필 저장</button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h2 className="font-bold mb-3">비밀번호 변경</h2>
        <form onSubmit={changePw} className="space-y-3">
          <input type="password" required placeholder="현재 비밀번호" value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="w-full border rounded-md px-3 py-2" />
          <input type="password" required placeholder="새 비밀번호" value={pw.newPassword}
            onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="w-full border rounded-md px-3 py-2" />
          <button className="px-4 py-2 bg-gray-800 text-white rounded-md">변경</button>
        </form>
      </div>
    </div>
  );
}
