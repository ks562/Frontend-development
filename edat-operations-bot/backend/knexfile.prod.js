function assertEnvVar(name) {
  const value = process.env[name];
  if (!value) {
    // eslint-disable-next-line no-console
    console.error(`Environment variable ${name} must be set`);
    process.exit(1);
  }
  return value;
}

module.exports = {
  client: 'pg',
  connection: {
    connectionString: assertEnvVar('DATABASE_URL'),
    ssl: {
      // RDS certificates are singed by the internal AWS CA
      rejectUnauthorized: false,
    },
  },
  migrations: {
    directory: './dist/db/migrations',
  },
};
