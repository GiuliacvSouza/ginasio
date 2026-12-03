process.env.NODE_ENV ??= "test";
if (process.env.RUN_DB_TESTS === "1") {
  const testUrl = new URL(process.env.TEST_DATABASE_URL ?? "");
  if (
    !["postgresql:", "postgres:"].includes(testUrl.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(testUrl.hostname) ||
    !/^\/[a-zA-Z0-9_]+_test$/.test(testUrl.pathname) ||
    testUrl.search || testUrl.hash
  ) {
    throw new Error("TEST_DATABASE_URL deve apontar para uma base local descartavel com sufixo _test");
  }
  process.env.DATABASE_URL = testUrl.href;
  process.env.DB_SSL = "false";
} else {
  process.env.DATABASE_URL = "postgresql://unused:unused@127.0.0.1:5432/unused";
}
process.env.CORS_ORIGINS ??= "http://localhost:8080";
process.env.JWT_SECRET ??= "test-secret-with-at-least-32-characters";
process.env.ADMIN_BOOTSTRAP_SECRET ??= "bootstrap-secret-used-only-in-local-test";
process.env.JWT_EXPIRES_IN_SEGUNDOS ??= "3600";
process.env.LOGIN_MAX_ATTEMPTS ??= "5";
process.env.LOGIN_WINDOW_MS ??= "900000";
process.env.VENDUS_MODE ??= "mock";
process.env.VENDUS_BASE_URL ??= "https://www.vendus.pt/ws/v1.1";
process.env.VENDUS_TIMEOUT_MS ??= "5000";
process.env.VENDUS_DOCUMENT_MODE ??= "tests";
process.env.RUN_DB_TESTS ??= "0";
