/* eslint-disable import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { ExceptionModel } from './Exception';

interface ExceptionTypeAttributes {
  id: number;
  name: string;
}

type ExceptionTypeCreationAttributes = Optional<ExceptionTypeAttributes, 'id'>;

export class ExceptionTypeModel
  extends Model<ExceptionTypeAttributes, ExceptionTypeCreationAttributes>
  implements ExceptionTypeAttributes
{
  id!: number;
  name!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly exceptions?: ExceptionModel[];

  static associations: {
    // eslint-disable-next-line no-use-before-define
    exceptions: Association<ExceptionTypeModel, ExceptionModel>;
  };
}

export const ExceptionTypeSetup = {
  init(sequelize: Sequelize) {
    ExceptionTypeModel.init(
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
        tableName: 'exception_types',
      }
    );
  },

  associate() {
    ExceptionTypeModel.hasMany(ExceptionModel, {
      foreignKey: 'exception_type_id',
      as: 'exceptions',
    });
  },
};
