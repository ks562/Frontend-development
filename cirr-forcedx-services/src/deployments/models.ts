/* eslint-disable max-classes-per-file,no-use-before-define,import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { DeploymentState } from './types';
import { CodeRepositoryModel } from '../codeRepositories/models';
import { EnvironmentModel } from '../environments/models';

interface DeploymentAttributes {
  id: number;
  state: DeploymentState;
  codeRepositoryId: number;
  environmentId: number;
  changeRequestId: string;
  workflowRunId: number;
}

type DeploymentCreationAttributes = Optional<DeploymentAttributes, 'id'>;

export class DeploymentModel
  extends Model<DeploymentAttributes, DeploymentCreationAttributes>
  implements DeploymentAttributes
{
  id!: number;
  state!: DeploymentState;
  codeRepositoryId!: number;
  environmentId!: number;
  changeRequestId!: string;
  workflowRunId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly codeRepository?: CodeRepositoryModel;
  readonly logs?: DeploymentLogChunkModel[];
  readonly environment?: EnvironmentModel;

  static associations: {
    codeRepository: Association<DeploymentModel, CodeRepositoryModel>;
    logs: Association<DeploymentModel, DeploymentLogChunkModel>;
    environment: Association<DeploymentModel, EnvironmentModel>;
  };
}

export const DeploymentModelSetup = {
  init(sequelize: Sequelize) {
    DeploymentModel.init(
      {
        id: {
          type: DataTypes.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        state: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        codeRepositoryId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'code_repository_id',
          allowNull: false,
        },
        environmentId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'environment_id',
          allowNull: false,
        },
        changeRequestId: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'change_request_id',
          allowNull: false,
        },
        workflowRunId: {
          type: DataTypes.INTEGER,
          field: 'workflow_run_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'deployments',
      }
    );
  },

  associate() {
    DeploymentModel.belongsTo(CodeRepositoryModel, {
      foreignKey: 'code_repository_id',
      as: 'codeRepository',
    });
    DeploymentModel.hasMany(DeploymentLogChunkModel, {
      foreignKey: 'deployment_id',
      as: 'logs',
    });
    DeploymentModel.belongsTo(EnvironmentModel, {
      foreignKey: 'environment_id',
      as: 'environment',
    });
  },
};

interface DeploymentLogChunkAttributes {
  id: number;
  content: string;
  timestamp: Date;
  deploymentId: number;
}

type DeploymentLogChunkCreationAttributes = Optional<DeploymentLogChunkAttributes, 'id'>;

export class DeploymentLogChunkModel
  extends Model<DeploymentLogChunkAttributes, DeploymentLogChunkCreationAttributes>
  implements DeploymentLogChunkAttributes
{
  id!: number;
  content!: string;
  timestamp!: Date;
  deploymentId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly deployment?: DeploymentModel;

  static associations: {
    // eslint-disable-next-line no-use-before-define
    deployment: Association<DeploymentLogChunkModel, DeploymentModel>;
  };
}

export const DeploymentLogChunkModelSetup = {
  init(sequelize: Sequelize) {
    DeploymentLogChunkModel.init(
      {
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
        deploymentId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'deployment_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'deployment_log_chunks',
      }
    );
  },

  associate() {
    DeploymentLogChunkModel.belongsTo(DeploymentModel, {
      foreignKey: 'deployment_id',
      as: 'deployment',
    });
  },
};
