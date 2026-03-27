import knex, { Knex } from 'knex';
import { NodeEnv } from '../config';

export async function testDbConnection(db: Knex): Promise<void> {
  try {
    await db.raw('select true');
  } catch (err) {
    throw new Error('Failed to connect to Postgres database');
  }
}

export async function connectToDb(databaseUrl: string, environment: NodeEnv): Promise<Knex> {
  const connectionOptions: Knex.PgConnectionConfig = {
    connectionString: databaseUrl,
  };
  if (environment !== NodeEnv.development) {
    connectionOptions.ssl = {
      // RDS certificates are singed by the internal AWS CA
      rejectUnauthorized: false,
    };
  }
  const db = knex({
    client: 'pg',
    connection: connectionOptions,
  }) as Knex;
  await testDbConnection(db);
  return db;
}
