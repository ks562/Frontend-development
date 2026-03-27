/* eslint-disable no-use-before-define,import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { CheckmarxExceptionModel } from './CheckmarxException';
import { ExceptionModel } from './Exception';
import { CodeRepositoryModel } from '../codeRepositories/models';

interface ApplicationAttributes {
  id: number;
  name: string;
}

type ApplicationCreationAttributes = Optional<ApplicationAttributes, 'id'>;

export class ApplicationModel
  extends Model<ApplicationAttributes, ApplicationCreationAttributes>
  implements ApplicationAttributes
{
  id!: number;
  name!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly checkmarxExceptions?: CheckmarxExceptionModel[];
  readonly exceptions?: ExceptionModel[];
  readonly codeRepositories?: CodeRepositoryModel[];

  static associations: {
    checkmarxExceptions: Association<ApplicationModel, CheckmarxExceptionModel>;
    exceptions: Association<ApplicationModel, ExceptionModel>;
    codeRepositories: Association<ApplicationModel, CodeRepositoryModel>;
  };
}

export const ApplicationSetup = {
  init(sequelize: Sequelize) {
    ApplicationModel.init(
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
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'applications',
      }
    );
  },

  associate() {
    ApplicationModel.hasMany(CheckmarxExceptionModel, {
      foreignKey: 'application_id',
      as: 'checkmarxExceptions',
    });
    ApplicationModel.hasMany(ExceptionModel, {
      foreignKey: 'application_id',
      as: 'exceptions',
    });
    ApplicationModel.hasMany(CodeRepositoryModel, {
      foreignKey: 'application_id',
      as: 'codeRepositories',
    });
  },
};
