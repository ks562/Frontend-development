/* eslint-disable import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { ApplicationModel } from './Application';

interface CheckmarxExceptionAttributes {
  id: number;
  queryName: string;
  file: string;
  line: string;
  column: string;
  justification: string;
  approvedBy: string;
  expiresAt: Date | null;
  applicationId: number;
}

type CheckmarxExceptionCreationAttributes = Optional<CheckmarxExceptionAttributes, 'id'>;

export class CheckmarxExceptionModel
  extends Model<CheckmarxExceptionAttributes, CheckmarxExceptionCreationAttributes>
  implements CheckmarxExceptionAttributes
{
  id!: number;
  queryName!: string;
  file!: string;
  line!: string;
  column!: string;
  justification!: string;
  approvedBy!: string;
  expiresAt!: Date;
  applicationId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly application?: ApplicationModel;

  static associations: {
    // eslint-disable-next-line no-use-before-define
    application: Association<CheckmarxExceptionModel, ApplicationModel>;
  };
}

export const CheckmarxExceptionSetup = {
  init(sequelize: Sequelize) {
    CheckmarxExceptionModel.init(
      {
        id: {
          type: DataTypes.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        queryName: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'query_name',
          allowNull: false,
        },
        file: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        line: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        column: {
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
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'checkmarx_exceptions',
      }
    );
  },

  associate() {
    CheckmarxExceptionModel.belongsTo(ApplicationModel, {
      foreignKey: 'application_id',
      as: 'application',
    });
  },
};
