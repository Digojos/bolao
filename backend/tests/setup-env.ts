if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/world_cup_pool?schema=public";
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-secret-123456";
}

if (!process.env.PORT) {
  process.env.PORT = "3333";
}
