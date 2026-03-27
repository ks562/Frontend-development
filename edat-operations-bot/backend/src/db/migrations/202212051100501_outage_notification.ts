import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('outage_notification', (table) => {
    table.increments('id');
    table.string('impact');
    table.string('type');
    table.string('platform');
    table.text('vendor_link');
    table.string('title');
    table.text('body');
    table.bigInteger('yammer_post_id').unique();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('outage_notification');
}
