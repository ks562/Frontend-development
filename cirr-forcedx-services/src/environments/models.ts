/* eslint-disable no-use-before-define,import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { DeploymentModel } from '../deployments/models';

interface EnvironmentAttributes {
  id: number;
  name: string;
  isApprovalRequired: boolean;
  loginUrl: string;
}

type EnvironmentCreationAttributes = Optional<EnvironmentAttributes, 'id'>;

export class EnvironmentModel
  extends Model<EnvironmentAttributes, EnvironmentCreationAttributes>
  implements EnvironmentAttributes
{
  id!: number;
  name!: string;
  isApprovalRequired!: boolean;
  loginUrl!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly deployments?: DeploymentModel[];

  static associations: {
    deployments: Association<EnvironmentModel, DeploymentModel>;
  };
}

export const EnvironmentModelSetup = {
  init(sequelize: Sequelize) {
    EnvironmentModel.init(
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
        isApprovalRequired: {
          type: DataTypes.BOOLEAN,
          // Set to a name that does not need quoted in SQL
          field: 'is_approval_required',
          allowNull: false,
          defaultValue: true,
        },
        loginUrl: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'login_url',
          allowNull: false,
          defaultValue: 'https://login.salesforce.com',
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'environments',
      }
    );
  },

  associate() {
    EnvironmentModel.hasMany(DeploymentModel, {
      foreignKey: 'environment_id',
      as: 'deployments',
    });
  },
};
