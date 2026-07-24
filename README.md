# Tiny Second-hand Shopping Platform 🛒

보안(Secure Coding)에 중점을 둔 중고거래 플랫폼입니다. OWASP Top 10 · CWE · KISA Secure Coding Guide를 기준으로 인증·인가·입력검증·인젝션/XSS/CSRF 방어를 전 계층에 적용했습니다.

## 프로젝트 소개
사용자가 상품을 등록·검색·거래하고 1:1 채팅으로 소통하며, 부적절한 사용자·상품을 신고할 수 있습니다. 신고가 임계값(기본 5회) 이상 누적되면 상품은 자동 차단, 사용자는 자동 휴면 처리됩니다. 관리자는 사용자·상품·신고를 관리합니다.

## 기술 스택
| 영역 | 스택 |
|------|------|
| Frontend | React, TypeScript, TailwindCSS, Vite, React Router, Axios |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| 인증 | JWT(Access/Refresh), bcrypt |
| 검증 | Zod |
| 업로드 | Multer |
| 보안 | Helmet, express-rate-limit, cors, hpp, sanitize-html |
| 테스트 | Jest |
| 컨테이너 | Docker, docker-compose |

## 프로젝트 구조
```
whs4_securecoding/
├── docker-compose.yml          # db + backend + frontend
├── .env.example                # 루트(docker) 환경변수 예시
├── docs/                       # 설계·보안·체크리스트·유지보수·보고서
│   ├── 01-design.md            # 요구사항·UseCase·ERD·API·아키텍처
│   ├── 02-secure-coding.md     # 보안 적용 매핑
│   ├── 03-checklist.md         # 보안 체크리스트
│   ├── 04-maintenance.md       # 유지보수 계획
│   └── 05-report.md            # 최종 보고서
├── backend/
│   ├── prisma/schema.prisma    # ERD / DB 스키마
│   ├── prisma/seed.ts          # 시드 데이터
│   ├── src/
│   │   ├── config/             # env(zod 검증), prisma client
│   │   ├── middleware/         # auth, admin, validate, rateLimit, upload, error
│   │   ├── utils/              # jwt, password, sanitize, logger, httpError
│   │   ├── validators/         # Zod 스키마
│   │   ├── modules/            # auth/users/products/transactions/chat/reports/admin
│   │   ├── app.ts / server.ts
│   └── tests/                  # Jest 보안 단위 테스트
└── frontend/
    └── src/                    # pages, components, context, api, lib
```

## 환경 변수 설정
`.env.example`를 복사해 `.env`를 만들고 값을 채웁니다. **Secret은 하드코딩하지 않으며 32자 이상**을 사용하세요.

```bash
cp .env.example .env
# 무작위 시크릿 생성 예시
openssl rand -base64 48   # JWT_ACCESS_SECRET / JWT_REFRESH_SECRET 각각
```

| 변수 | 설명 |
|------|------|
| `POSTGRES_USER/PASSWORD/DB` | PostgreSQL 계정·DB명 |
| `REDIS_PASSWORD` | Redis 비밀번호(세션 폐기·분산 rate limit) |
| `JWT_ACCESS_SECRET` | Access 토큰 서명키(≥32자) |
| `JWT_REFRESH_SECRET` | Refresh 토큰 서명키(≥32자, Access와 다르게) |
| `CORS_ORIGIN` | 허용 Origin(쉼표 구분) |
| `REPORT_THRESHOLD` | 신고 누적 제재 임계값(기본 5) |
| `DOMAIN` / `ACME_EMAIL` | (운영 TLS) 도메인·Let's Encrypt 이메일 |
| `REDIS_URL`(백엔드) | 선택. 미설정 시 인메모리 폴백 |
| `FIELD_ENCRYPTION_KEY` | 선택. PII 필드 암호화 키(base64 32B) |

## Docker 실행 방법 (권장)
```bash
cp .env.example .env      # 값 채우기 (REDIS_PASSWORD 포함)
docker compose up --build
```
- Frontend: http://localhost:30001
- API: http://localhost:30000/api/health

`backend` 컨테이너는 기동 시 `prisma migrate deploy`로 스키마를 적용합니다. `redis`는 세션 폐기·분산 rate limit에 사용됩니다.

### 포트 구성
컨테이너 내부(앱) 포트는 **만번대**, 호스트로 노출(포트포워딩)하는 포트는 **3만번대**로 매핑합니다.

| 서비스 | 컨테이너 내부 | 호스트 발행 |
|--------|:---:|:---:|
| backend | 10000 | 30000 |
| frontend(nginx) | 10001 | 30001 |
| db(postgres) | 5432 | (내부 전용, 미노출) |
| redis | 6379 | (내부 전용, 미노출) |

운영(prod) 오버레이에서는 앱 포트를 발행하지 않고 Caddy(80/443)만 노출합니다.

### 운영 배포 (HTTPS, Caddy 자동 인증서)
```bash
# .env 에 DOMAIN, ACME_EMAIL 설정 후
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```
Caddy가 TLS를 종단하고 앱 포트는 외부로 노출되지 않습니다. 인증서/개인키는 커밋하지 마세요.

## 로컬 개발 실행 (Docker 미사용)
사전: Node.js 20+, 실행 중인 PostgreSQL.

```bash
# 1) Backend
cd backend
cp .env.example .env          # DATABASE_URL 등 설정
npm install
npm run prisma:generate
npm run prisma:migrate        # 개발용 마이그레이션
SEED_ADMIN_PASSWORD='Admin!2345Pass' SEED_USER_PASSWORD='Seller!2345Pass' npm run seed
npm run dev                   # http://localhost:10000

# 2) Frontend (새 터미널)
cd frontend
npm install
npm run dev                   # http://localhost:10001 (API는 10000으로 프록시)
```

기본 관리자 계정: `admin@example.com` / 시드 시 지정한 비밀번호.

## API 목록
| Method | Path | 인증 | 설명 |
|--------|------|------|------|
| POST | `/api/auth/register` | - | 회원가입 (rate limit) |
| POST | `/api/auth/login` | - | 로그인 (rate limit) |
| POST | `/api/auth/refresh` | 쿠키 | Access 토큰 재발급 |
| POST | `/api/auth/logout` | JWT | 로그아웃 |
| GET | `/api/users/me` | JWT | 내 정보 |
| PATCH | `/api/users/me` | JWT | 프로필 수정 |
| PATCH | `/api/users/me/password` | JWT | 비밀번호 변경 |
| GET | `/api/users/:id` | - | 공개 프로필 |
| GET | `/api/products` | - | 목록/검색 |
| GET | `/api/products/:id` | - | 상세 |
| POST | `/api/products` | JWT | 등록(이미지) |
| PATCH | `/api/products/:id` | JWT(본인) | 수정 |
| DELETE | `/api/products/:id` | JWT(본인) | 삭제 |
| PATCH | `/api/products/:id/status` | JWT(본인) | 판매상태 변경 |
| GET | `/api/transactions/me` | JWT | 내 거래 |
| POST | `/api/transactions` | JWT | 구매 요청 |
| PATCH | `/api/transactions/:id/complete` | JWT(판매자) | 거래 완료 |
| GET | `/api/chat/rooms` | JWT | 채팅방 목록 |
| POST | `/api/chat/rooms` | JWT | 채팅방 생성/조회 |
| GET | `/api/chat/rooms/:id/messages` | JWT(참여자) | 메시지 조회 |
| POST | `/api/chat/rooms/:id/messages` | JWT(참여자) | 메시지 전송 |
| POST | `/api/reports` | JWT | 사용자/상품 신고 |
| GET | `/api/admin/users` | ADMIN | 사용자 관리 |
| PATCH | `/api/admin/users/:id/status` | ADMIN | 휴면/활성 |
| GET | `/api/admin/products` | ADMIN | 상품 관리 |
| PATCH | `/api/admin/products/:id/status` | ADMIN | 차단/해제 |
| GET | `/api/admin/reports` | ADMIN | 신고 목록 |

## 보안 기능
- **입력 검증**: 모든 라우트 Zod 화이트리스트 검증 (Mass Assignment 방지)
- **인증**: JWT Access(단기) + Refresh(httpOnly·secure·SameSite=strict 쿠키) 회전
- **비밀번호**: bcrypt(cost 12), 10자+대/소문자·숫자·특수문자 정책
- **인가**: 관리자 역할 이중 검증, 리소스 소유권/참여자 검증 (IDOR 방지)
- **Injection**: Prisma 파라미터 바인딩 (SQL Injection 원천 차단)
- **XSS**: 저장 전 sanitize + React 이스케이프 + Helmet CSP
- **CSRF**: Bearer 헤더 인증 + SameSite=strict 쿠키
- **세션 폐기**: Refresh 토큰 jti 회전 + Redis denylist(재사용 탐지 시 전 세션 폐기), 비번 변경 시 tokenVersion 무효화
- **Rate Limit**: 전역·인증·민감작업 엔드포인트 제한(Redis 스토어로 분산 지원)
- **전송/저장 보호**: 운영 TLS(Caddy)+HSTS, AES-256-GCM 필드 암호화 헬퍼(선택), 최소권한 DB 계정
- **파일 업로드**: 확장자·MIME·크기·개수 제한, 파일명 랜덤화, 실행 차단 헤더
- **헤더/CORS**: Helmet(Clickjacking·nosniff 등), 허용 Origin 화이트리스트
- **Secret**: dotenv + Zod 검증, 하드코딩 금지, 부팅 시 fail-fast
- **에러/로그**: Stack Trace 은닉, 민감정보(비번/토큰) 자동 마스킹

자세한 내용은 [`docs/02-secure-coding.md`](docs/02-secure-coding.md), [`docs/03-checklist.md`](docs/03-checklist.md) 참조.

## 테스트 방법
```bash
cd backend
npm test        # Jest 보안 단위 테스트 (비밀번호 정책, XSS, 검증, JWT)
npm run typecheck   # 타입 검사
```

## 문서
- 설계: [`docs/01-design.md`](docs/01-design.md)
- Secure Coding 적용: [`docs/02-secure-coding.md`](docs/02-secure-coding.md)
- 보안 체크리스트: [`docs/03-checklist.md`](docs/03-checklist.md)
- 최종 보고서: [`docs/05-report.md`](docs/05-report.md)
- **레드팀 보안 감사(국내 SW 개발보안 가이드 7유형 매핑 · 취약점 패치)**: [`docs/06-redteam-audit.md`](docs/06-redteam-audit.md)
- **Assumed Breach 분석 & 오픈소스 하드닝**: [`docs/07-oss-hardening.md`](docs/07-oss-hardening.md)
- **레드팀 최종 감사(3차 관점·국내+국제 매핑·PoC·패치)**: [`docs/09-redteam-final.md`](docs/09-redteam-final.md)
- 보안 정책/시크릿 위생: [`SECURITY.md`](SECURITY.md)
- **GitHub Actions → OCI 배포 가이드**: [`docs/08-deploy-github-actions.md`](docs/08-deploy-github-actions.md)

> 참고: `User.tokenVersion` 컬럼이 추가되었습니다. 기존 DB에 적용하려면 `cd backend && npx prisma migrate dev --name add_token_version`(개발) 또는 배포 시 `prisma migrate deploy`를 실행하세요.

## 라이선스
MIT (필요에 따라 변경)
