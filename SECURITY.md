# Security Policy

## 취약점 신고 (Reporting a Vulnerability)
보안 취약점을 발견하면 **공개 이슈로 올리지 마시고** 비공개로 제보해 주세요.
- 이메일: security@example.com (배포 시 실제 주소로 교체)
- GitHub Security Advisories(Private) 사용 권장
- 접수 후 3영업일 내 회신, 90일 책임 공개(coordinated disclosure) 원칙

## 지원 범위
| 버전 | 지원 |
|------|------|
| main | ✅ |

## 시크릿 관리 원칙 (기여자 필독)
아래 값은 **절대 커밋하지 않습니다.** `.env`/시크릿 매니저로만 주입하세요.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (각 32자 이상, 서로 다르게)
- `POSTGRES_PASSWORD`, `DATABASE_URL`, `REDIS_URL`(비밀번호 포함 시)
- 시드 비밀번호(`SEED_*`), TLS 개인키/인증서(`*.key`, `*.pem`, `*.crt`)

커밋 전 `gitleaks detect`로 시크릿 유출을 점검하세요(`.gitleaks.toml` 포함, CI에서 자동 실행).

## 시크릿 유출/침해 시 대응 (Incident Runbook)
1. **JWT 시크릿 유출**: `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` 즉시 회전 → 발급된 모든 토큰 무효화. 필요 시 전 사용자 `tokenVersion` 일괄 증가.
2. **DB 자격증명 유출**: DB 비밀번호 회전, 접근 로그 점검, 영향 계정 `tokenVersion` 증가.
3. **Refresh 토큰 탈취 정황**: Redis denylist에 등록되며, 재사용 탐지 시 해당 사용자 세션 전체 폐기.
4. **컨테이너 침해**: 이미지 재빌드/배포, 시크릿 전량 회전, 최소권한 DB 계정으로 피해 범위 제한.

## 적용된 보안 통제 요약
JWT(HS256 고정)·bcrypt·Zod 입력검증·Prisma 바인딩·sanitize+CSP·Helmet·CORS 화이트리스트·Rate Limit·업로드 매직바이트 검증·에러/로그 은닉. 상세: `docs/02-secure-coding.md`, `docs/06-redteam-audit.md`, `docs/07-oss-hardening.md`.
