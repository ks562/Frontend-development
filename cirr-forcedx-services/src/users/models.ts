import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

interface UserRow {
  id: string;
  name: string;
  roles: string;
  email?: string;
  systemId?: string;
  globalId?: string;
}

type UserCreationAttributes = Optional<UserRow, 'id'>;

export class UserModel extends Model<UserRow, UserCreationAttributes> implements UserRow {
  id!: string;
  name!: string;
  roles!: string;
  email!: string;
  systemId!: string;
  globalId!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;
}

export const UserModelSetup = {
  init(sequelize: Sequelize) {
    UserModel.init(
      {
        id: {
          type: DataTypes.UUIDV4,
          autoIncrement: true,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        roles: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        email: {
          type: DataTypes.STRING,
        },
        systemId: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'system_id',
        },
        globalId: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'global_id',
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'users',
      }
    );
  },

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  associate() {},
};
