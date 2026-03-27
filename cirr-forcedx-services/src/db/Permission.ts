import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

interface PermissionAttributes {
  id: number;
  name: string;
  apiName: string;
  description: string;
  rating: string | null;
  notes: string | null;
}

type PermissionCreationAttributes = Optional<PermissionAttributes, 'id'>;

export class PermissionModel
  extends Model<PermissionAttributes, PermissionCreationAttributes>
  implements PermissionAttributes
{
  id!: number;
  name!: string;
  apiName!: string;
  description!: string;
  rating!: string;
  notes!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;
}

export const PermissionSetup = {
  init(sequelize: Sequelize) {
    PermissionModel.init(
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
        apiName: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'api_name',
          allowNull: false,
          unique: true,
        },
        description: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        rating: {
          type: DataTypes.STRING,
        },
        notes: {
          type: DataTypes.TEXT,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'permissions',
      }
    );
  },

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  associate() {},
};
