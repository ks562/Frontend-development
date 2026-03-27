import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

interface MetadataTypeAttributes {
  id: number;
  name: string;
  directoryName: string;
  suffix: string;
  hasMetaFile: boolean;
  inFolder: boolean;
  children: string | null;
}

type MetadataTypeCreationAttributes = Optional<MetadataTypeAttributes, 'id'>;

export class MetadataTypeModel
  extends Model<MetadataTypeAttributes, MetadataTypeCreationAttributes>
  implements MetadataTypeAttributes
{
  id!: number;
  name!: string;
  directoryName!: string;
  suffix!: string;
  hasMetaFile!: boolean;
  inFolder!: boolean;
  children!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;
}

export const MetadataTypeSetup = {
  init(sequelize: Sequelize) {
    MetadataTypeModel.init(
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
        directoryName: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'directory_name',
          allowNull: false,
        },
        suffix: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        hasMetaFile: {
          type: DataTypes.BOOLEAN,
          // Set to a name that does not need quoted in SQL
          field: 'has_meta_file',
          allowNull: false,
        },
        inFolder: {
          type: DataTypes.BOOLEAN,
          // Set to a name that does not need quoted in SQL
          field: 'in_folder',
          allowNull: false,
        },
        children: {
          type: DataTypes.TEXT,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'metadata_types',
      }
    );
  },

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  associate() {},
};
