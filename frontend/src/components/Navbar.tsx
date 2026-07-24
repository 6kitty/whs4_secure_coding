import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-bold text-lg text-indigo-600">중고마켓</Link>
        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link to="/products/new" className="hover:text-indigo-600">상품등록</Link>
              <Link to="/chat" className="hover:text-indigo-600">채팅</Link>
              <Link to="/open-chat" className="hover:text-indigo-600">오픈채팅</Link>
              <Link to="/transactions" className="hover:text-indigo-600">거래내역</Link>
              <Link to="/mypage" className="hover:text-indigo-600">마이페이지</Link>
              {user.role === 'ADMIN' && <Link to="/admin" className="text-rose-600">관리자</Link>}
              <button onClick={handleLogout} className="text-gray-500 hover:text-gray-800">로그아웃</button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-indigo-600">로그인</Link>
              <Link to="/register" className="px-3 py-1.5 bg-indigo-600 text-white rounded-md">회원가입</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
