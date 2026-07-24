import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { api, getAccessToken } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../lib/format';
import type { GlobalMessage } from '../types';

// 카카오톡 오픈채팅 모티브: 노란 포인트 컬러, 말풍선, 상대 메시지엔 닉네임 표시.
const KAKAO_YELLOW = '#FEE500';

export default function OpenChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<GlobalMessage[]>([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [connected, setConnected] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    api.get('/chat/global/messages').then((r) => setMessages(r.data.messages)).catch((e) => setErr(apiError(e)));

    // 소켓은 서버→클라이언트 실시간 push 전용(쓰기는 REST로만). 재연결 시마다 최신 access token으로 재인증.
    const socket = io({
      path: '/socket.io',
      auth: (cb: (data: { token: string | null }) => void) => cb({ token: getAccessToken() }),
    });
    socketRef.current = socket;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('global:message', (msg: GlobalMessage) => {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });

    return () => { socket.disconnect(); };
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView(); }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.post('/chat/global/messages', { content: text });
      setText('');
    } catch (e) { setErr(apiError(e)); }
  }

  return (
    <div className="max-w-lg mx-auto bg-[#B2C7DA] rounded-lg border overflow-hidden flex flex-col h-[75vh]">
      <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: KAKAO_YELLOW }}>
        <h1 className="font-bold text-gray-900">오픈채팅 · 전체 유저</h1>
        <span className={`text-xs px-2 py-0.5 rounded-full ${connected ? 'bg-green-600 text-white' : 'bg-gray-400 text-white'}`}>
          {connected ? '실시간 연결됨' : '연결 중…'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.map((m) => {
          const mine = m.sender.id === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} items-end gap-2`}>
              {!mine && <div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0" />}
              <div className={`max-w-[70%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                {!mine && <span className="text-xs text-gray-600 mb-0.5 ml-1">{m.sender.nickname}</span>}
                <span
                  className={`px-3 py-2 rounded-2xl text-sm break-words ${mine ? 'text-gray-900 rounded-br-sm' : 'bg-white text-gray-900 rounded-bl-sm'}`}
                  style={mine ? { backgroundColor: KAKAO_YELLOW } : undefined}
                >
                  {m.content}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {err && <p className="text-xs text-rose-600 px-4">{err}</p>}
      <form onSubmit={send} className="flex gap-2 p-3 bg-white border-t">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
          placeholder="메시지 입력" className="flex-1 border rounded-full px-4 py-2" />
        <button className="px-4 py-2 rounded-full font-medium text-gray-900" style={{ backgroundColor: KAKAO_YELLOW }}>전송</button>
      </form>
    </div>
  );
}
