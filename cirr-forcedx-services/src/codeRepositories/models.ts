/* eslint-disable no-use-before-define,import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { ApplicationModel } from '../db/Application';
import { DeploymentModel } from '../deployments/models';
import { WorkflowExecutionModel } from '../workflowChecker/models';

interface CodeRepositoryAttributes {
  id: number;
  name: string;
  applicationId: number;
}

type CodeRepositoryCreationAttributes = Optional<CodeRepositoryAttributes, 'id'>;

export class CodeRepositoryModel
  extends Model<CodeRepositoryAttributes, CodeRepositoryCreationAttributes>
  implements CodeRepositoryAttributes
{
  id!: number;
  name!: string;
  applicationId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly application?: ApplicationModel;
  readonly deployments?: DeploymentModel[];
  readonly workflowExecutions?: WorkflowExecutionModel[];

  static associations: {
    application: Association<CodeRepositoryModel, ApplicationModel>;
    deployments: Association<CodeRepositoryModel, DeploymentModel>;
    workflowExecutions: Association<CodeRepositoryModel, WorkflowExecutionModel>;
  };
}

export const CodeRepositoryModelSetup = {
  init(sequelize: Sequelize) {
    CodeRepositoryModel.init(
      {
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
        applicationId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'application_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'code_repositories',
      }
    );
  },

  associate() {
    CodeRepositoryModel.belongsTo(ApplicationModel, {
      foreignKey: 'application_id',
      as: 'application',
    });
    CodeRepositoryModel.hasMany(DeploymentModel, {
      foreignKey: 'code_repository_id',
      as: 'deployments',
    });
    CodeRepositoryModel.hasMany(WorkflowExecutionModel, {
      foreignKey: 'code_repository_id',
      as: 'workflowExecutions',
    });
  },
};
