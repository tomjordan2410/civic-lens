import "../src/environment";

export = {
  development: {
    ...(process.env.DB_URL ? { use_env_variable: "DB_URL" } : {}),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "civic-lens",
    host: "127.0.0.1",
    dialect: "postgres",
  },
  test: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "database_test",
    host: "127.0.0.1",
    dialect: "postgres",
  },
  production: {
    ...(process.env.DB_URL ? { use_env_variable: "DB_URL" } : {}),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "database_production",
    host: "127.0.0.1",
    dialect: "postgres",
  }
}
