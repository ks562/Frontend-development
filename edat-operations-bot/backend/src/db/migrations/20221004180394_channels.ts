import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('channels', (table) => {
    table.increments('id');
    table.string('name').unique();
    table.string('channel_id').unique();
    table.integer('assignment_group_id').references('assignment_groups.id');
    table.timestamps(false, true);
  });

  await knex.schema.alterTable('platforms', (table) => {
    table.integer('assignment_group_id').references('assignment_groups.id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('channels');
  await knex.schema.alterTable('platforms', (table) => {
    table.dropColumn('assignment_group_id');
  });
}
