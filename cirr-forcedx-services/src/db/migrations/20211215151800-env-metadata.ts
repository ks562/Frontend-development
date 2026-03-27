import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface) {
  await queryInterface.addColumn('environments', 'login_url', {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'https://login.salesforce.com',
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.removeColumn('environments', 'login_url');
}
