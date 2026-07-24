import bcrypt from 'bcrypt';
import { env } from '../config/env';

export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, env.BCRYPT_ROUNDS);

export const verifyPassword = (plain: string, hash: string): Promise<boolean> =>
  bcrypt.compare(plain, hash);

// 존재하지 않는 사용자 로그인 시에도 동일한 bcrypt 연산 비용을 소모하기 위한 더미 해시.
// 타이밍 차이를 이용한 사용자 열거(user enumeration) 공격을 완화한다.
// 시작 시 1회 실제 해시를 생성해 형식 유효성을 보장한다.
const DUMMY_HASH = bcrypt.hashSync('unused-dummy-password', env.BCRYPT_ROUNDS);

export const dummyVerify = (plain: string): Promise<boolean> =>
  bcrypt.compare(plain, DUMMY_HASH);
