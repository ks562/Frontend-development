import type { Knex } from 'knex';

function assertEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] ?? defaultValue;
  if (!value) {
    // eslint-disable-next-line no-console
    console.error(`Environment variable ${name} must be set`);
    process.exit(1);
  }
  return value;
}

const connectionOptions: Knex.PgConnectionConfig = {
  connectionString: assertEnvVar('DATABASE_URL'),
};

const nodeEnv = assertEnvVar('NODE_ENV', 'production');
if (nodeEnv !== 'development') {
  // Enforce SSL
  connectionOptions.ssl = {
    // RDS certificates are singed by the internal AWS CA
    rejectUnauthorized: false,
  };
}

const config: Knex.Config = {
  client: 'pg',
  connection: connectionOptions,
  migrations: {
    extension: 'ts',
    directory: './src/db/migrations',
  },
};

export default config;
