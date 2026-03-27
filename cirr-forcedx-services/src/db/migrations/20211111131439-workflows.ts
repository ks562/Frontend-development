import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface) {
  await queryInterface.createTable('approved_workflows', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    sha256: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    github_url: {
      type: DataTypes.STRING,
    },
    approved_by: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  });
  await queryInterface.createTable('workflow_executions', {
    workflow_run_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
    },
    approved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    code_repository_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'code_repositories',
        key: 'id',
      },
      onUpdate: 'cascade',
      onDelete: 'cascade',
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.dropTable('workflow_executions');
  await queryInterface.dropTable('approved_workflows');
}
