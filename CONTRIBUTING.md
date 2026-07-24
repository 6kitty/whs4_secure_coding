# Contributing

## 개발 환경
`README.md`의 "로컬 개발 실행" 절차를 따르세요.

## PR 규칙
- 브랜치: `feature/*`, `fix/*`
- 커밋 전: `npm run typecheck && npm test` (backend), `npm run typecheck` (frontend)
- 커밋 전: `gitleaks detect` 로 시크릿 미포함 확인
- 보안에 영향 있는 변경은 PR 본문에 위협 모델/영향 범위를 기술

## 코드 스타일
- TypeScript strict, 계층 분리(route → validate → auth → controller → service)
- 모든 신규 입력에 Zod 스키마 추가, 사용자 입력은 저장 전 sanitize
- 비밀/자격증명 하드코딩 금지
