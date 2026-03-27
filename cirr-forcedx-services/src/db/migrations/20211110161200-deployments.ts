import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export async function up(queryInterface: QueryInterface) {
  await queryInterface.createTable('environments', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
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

  await queryInterface.createTable('deployments', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    state: {
      type: DataTypes.STRING,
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
    environment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'environments',
        key: 'id',
      },
      onUpdate: 'cascade',
      onDelete: 'cascade',
    },
    change_request_id: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    workflow_run_id: {
      type: DataTypes.INTEGER,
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

  await queryInterface.createTable('deployment_log_chunks', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    deployment_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'deployments',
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
  await queryInterface.dropTable('deployment_log_chunks');
  await queryInterface.dropTable('deployments');
  await queryInterface.dropTable('environments');
}
