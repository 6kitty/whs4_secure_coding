import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/format';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(apiError(err));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-sm mx-auto bg-white p-6 rounded-lg border">
      <h1 className="text-xl font-bold mb-4">로그인</h1>
      <form onSubmit={submit} className="space-y-3">
        <input type="email" required placeholder="이메일" value={email}
          onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-md px-3 py-2" />
        <input type="password" required placeholder="비밀번호" value={password}
          onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-md px-3 py-2" />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button disabled={busy} className="w-full py-2 bg-indigo-600 text-white rounded-md disabled:opacity-50">
          {busy ? '처리 중…' : '로그인'}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-3">
        계정이 없으신가요? <Link to="/register" className="text-indigo-600">회원가입</Link>
      </p>
    </div>
  );
}
