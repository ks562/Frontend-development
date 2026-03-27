/* eslint-disable import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { ApplicationModel } from './Application';
import { ExceptionTypeModel } from './ExceptionType';

interface ExceptionAttributes {
  id: number;
  name: string;
  justification: string;
  approvedBy: string;
  expiresAt: Date | null;
  applicationId: number;
  exceptionTypeId: number;
}

type ExceptionCreationAttributes = Optional<ExceptionAttributes, 'id'>;

export class ExceptionModel
  extends Model<ExceptionAttributes, ExceptionCreationAttributes>
  implements ExceptionAttributes
{
  id!: number;
  name!: string;
  justification!: string;
  approvedBy!: string;
  expiresAt!: Date;
  applicationId!: number;
  exceptionTypeId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly application?: ApplicationModel;
  readonly exceptionType?: ExceptionTypeModel;

  static associations: {
    // eslint-disable-next-line no-use-before-define
    application: Association<ExceptionModel, ApplicationModel>;
    // eslint-disable-next-line no-use-before-define
    exceptionType: Association<ExceptionModel, ExceptionTypeModel>;
  };
}

export const ExceptionSetup = {
  init(sequelize: Sequelize) {
    ExceptionModel.init(
      {
        id: {
          type: DataTypes.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        justification: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        approvedBy: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'approved_by',
          allowNull: false,
        },
        expiresAt: {
          type: DataTypes.DATE,
          // Set to a name that does not need quoted in SQL
          field: 'expires_at',
        },
        applicationId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'application_id',
          allowNull: false,
        },
        exceptionTypeId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'exception_type_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'exceptions',
      }
    );
  },

  associate() {
    ExceptionModel.belongsTo(ApplicationModel, {
      foreignKey: 'application_id',
      as: 'application',
    });
    ExceptionModel.belongsTo(ExceptionTypeModel, {
      foreignKey: 'exception_type_id',
      as: 'exceptionType',
    });
  },
};
