import crypto from 'crypto';
import { env } from '../config/env';

// AES-256-GCM 필드 암호화 헬퍼(선택적).
// DB 유출(assumed breach: 백업 탈취) 시 채팅/PII 평문 노출을 막기 위한 저장 시 암호화용.
// 사용하려면 FIELD_ENCRYPTION_KEY(base64 32바이트)를 설정하고, 서비스에서 저장 전 encryptField,
// 조회 후 decryptField를 호출한다. 키 회전은 버전 프리픽스(v1)로 확장 가능.
//
// 예) message.content 암호화:
//   data: { content: encryptField(clean) }         // 저장
//   return { ...m, content: decryptField(m.content) } // 조회

function getKey(): Buffer {
  if (!env.FIELD_ENCRYPTION_KEY) {
    throw new Error('FIELD_ENCRYPTION_KEY is not configured');
  }
  const key = Buffer.from(env.FIELD_ENCRYPTION_KEY, 'base64');
  if (key.length !== 32) {
    throw new Error('FIELD_ENCRYPTION_KEY must decode to 32 bytes (base64)');
  }
  return key;
}

export function encryptField(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12); // GCM 권장 96-bit nonce
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64')}.${tag.toString('base64')}.${enc.toString('base64')}`;
}

export function decryptField(payload: string): string {
  const key = getKey();
  const parts = payload.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Unsupported encrypted field format');
  }
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const data = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag); // 무결성 검증(변조 시 예외)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

// 32바이트 키 생성 도우미: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
