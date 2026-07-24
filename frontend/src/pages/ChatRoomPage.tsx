import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/format';

interface Message { id: string; senderId: string; content: string; createdAt: string; }

export default function ChatRoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const r = await api.get(`/chat/rooms/${id}/messages`);
      setMessages(r.data.messages);
    } catch (e) { setErr(apiError(e)); }
  }

  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [id]);
  useEffect(() => { bottomRef.current?.scrollIntoView(); }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const r = await api.post(`/chat/rooms/${id}/messages`, { content: text });
      setMessages((m) => [...m, r.data.message]);
      setText('');
    } catch (e) { setErr(apiError(e)); }
  }

  return (
    <div className="max-w-lg mx-auto bg-white rounded-lg border flex flex-col h-[70vh]">
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.senderId === user?.id ? 'justify-end' : 'justify-start'}`}>
            <span className={`px-3 py-2 rounded-lg text-sm max-w-[70%] break-words ${
              m.senderId === user?.id ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>
              {m.content}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      {err && <p className="text-xs text-rose-600 px-4">{err}</p>}
      <form onSubmit={send} className="flex gap-2 p-3 border-t">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
          placeholder="메시지 입력" className="flex-1 border rounded-md px-3 py-2" />
        <button className="px-4 py-2 bg-indigo-600 text-white rounded-md">전송</button>
      </form>
    </div>
  );
}
