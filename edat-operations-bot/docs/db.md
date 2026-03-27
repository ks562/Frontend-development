# Working with the Database

The edat-operations-bot uses a Postgres database to persist database.
This file contains instructions for doing common database related development tasks.

## Local Development Setup

1. Follow development setup instructions in the [README](../README.md)
2. Install Docker Desktop if you haven't already
3. Run `./scripts/postgres.sh` to start Postgres locally
4. Set the `DATABASE_URL` environment variable for the local database
5. Run schema migrations to initialize the database (see below)
6. Run `./scripts/redis.sh` to start Redis locally

## Schema Migrations

The Postgres database schema is managed using schema migration scripts using the `knex` library.
Schema migration scripts allow our database schemas to remain in sync across our deployment environments.
They also help to ensure smooth transitions from one version to the next.

The following sections describe common development tasks.
Full documentation about `knex` migrations can be found in the [migrations section of the knex documentation](https://knexjs.org/#Migrations).

### Running Schema Migrations

Switch to the `backend` directory and run `npx knex migrate:latest` to run all existing schema migrations.

### Adding a New Schema Migrations

Anytime the database schema needs to be changed a new migration script should be created.
Make sure to plan schema updates so they can be smoothly rolled out to the dev, qa, and production environments.

1. Switch to the `backend` directory
2. Run `npx knex migrate:make NAME` to create a new empty migration script in `src/db/migrations`.
   Replace `NAME` with a descriptive name for your migration.
3. Open the new migration script in your text editor
4. Fill in the `up` function with your schema changes
5. Fill in the `down` function with code to undo the schema changes
6. Run `knex migrate:up` or `npx knex migrate:latest` to run your migration script
7. It is a good idea to also test rolling back your migration with `npx knex migrate:down`
