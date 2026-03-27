import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('outage_notification', (table) => {
    table.string('status').defaultTo('active');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('outage_notification', (table) => {
    table.dropColumn('status');
  });
}
