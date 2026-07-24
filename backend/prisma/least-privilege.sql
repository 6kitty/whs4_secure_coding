-- 최소권한 런타임 DB 계정 예시 (assumed breach 대비: 컨테이너/자격증명 침해 시 피해 범위 축소)
--
-- 원칙: 마이그레이션은 소유자(owner) 계정으로 수행하고, 애플리케이션 런타임은
--       DDL 권한이 없는 이 계정을 사용한다 → 침해 시 스키마 변조/DROP 차단.
--
-- 사용법(예): 소유자 계정으로 접속 후 실행하고, 앱 DATABASE_URL을 app_runtime 계정으로 설정.

CREATE ROLE app_runtime LOGIN PASSWORD 'CHANGE_ME_STRONG';

GRANT CONNECT ON DATABASE secondhand TO app_runtime;
GRANT USAGE ON SCHEMA public TO app_runtime;

-- 데이터 조작(DML)만 허용, 스키마 변경(DDL)은 불허
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_runtime;

-- 이후 생성되는 테이블/시퀀스에도 동일 권한 자동 부여
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_runtime;

-- 주의: CREATE/DROP/ALTER, SUPERUSER, CREATEROLE 등은 부여하지 않는다.
