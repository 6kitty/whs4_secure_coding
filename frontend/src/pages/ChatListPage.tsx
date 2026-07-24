import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

interface Room {
  id: string;
  product: { id: string; title: string; imagePath?: string | null };
  buyer: { id: string; nickname: string };
  seller: { id: string; nickname: string };
}

export default function ChatListPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  useEffect(() => { api.get('/chat/rooms').then((r) => setRooms(r.data.rooms)); }, []);

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">채팅</h1>
      {rooms.length === 0 && <p className="text-gray-400">채팅방이 없습니다.</p>}
      <div className="space-y-2">
        {rooms.map((r) => (
          <Link key={r.id} to={`/chat/${r.id}`} className="flex items-center gap-3 bg-white p-3 rounded-lg border hover:shadow-sm">
            <div className="w-12 h-12 bg-gray-100 rounded flex-shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-medium">{r.product.title}</p>
              <p className="text-xs text-gray-400">{r.buyer.nickname} ↔ {r.seller.nickname}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
