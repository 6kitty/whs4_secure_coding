import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/format';

// 서버 정책과 동일한 클라이언트 사전 검증 (UX용, 서버가 최종 검증)
function validatePassword(pw: string): string | null {
  if (pw.length < 10) return '비밀번호는 최소 10자입니다.';
  if (!/[a-z]/.test(pw)) return '소문자를 포함해야 합니다.';
  if (!/[A-Z]/.test(pw)) return '대문자를 포함해야 합니다.';
  if (!/[0-9]/.test(pw)) return '숫자를 포함해야 합니다.';
  if (!/[^A-Za-z0-9]/.test(pw)) return '특수문자를 포함해야 합니다.';
  return null;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', nickname: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const pwErr = validatePassword(form.password);
    if (pwErr) { setError(pwErr); return; }
    setError(''); setBusy(true);
    try {
      await register(form.email, form.password, form.nickname);
      navigate('/');
    } catch (err) {
      setError(apiError(err));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-sm mx-auto bg-white p-6 rounded-lg border">
      <h1 className="text-xl font-bold mb-4">회원가입</h1>
      <form onSubmit={submit} className="space-y-3">
        <input type="email" required placeholder="이메일" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <input required placeholder="닉네임 (2-20자)" value={form.nickname} minLength={2} maxLength={20}
          onChange={(e) => setForm({ ...form, nickname: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <input type="password" required placeholder="비밀번호" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full border rounded-md px-3 py-2" />
        <p className="text-xs text-gray-400">10자 이상, 대/소문자·숫자·특수문자 포함</p>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button disabled={busy} className="w-full py-2 bg-indigo-600 text-white rounded-md disabled:opacity-50">
          {busy ? '처리 중…' : '가입하기'}
        </button>
      </form>
      <p className="text-sm text-gray-500 mt-3">
        이미 계정이 있으신가요? <Link to="/login" className="text-indigo-600">로그인</Link>
      </p>
    </div>
  );
}
