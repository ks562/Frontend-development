/* eslint-disable import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { RegexTemplateModel } from './RegexTemplate';

interface RegexTemplateTypeAttributes {
  id: number;
  name: string;
}

type RegexTemplateTypeCreationAttributes = Optional<RegexTemplateTypeAttributes, 'id'>;

export class RegexTemplateTypeModel
  extends Model<RegexTemplateTypeAttributes, RegexTemplateTypeCreationAttributes>
  implements RegexTemplateTypeAttributes
{
  id!: number;
  name!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly regexTemplates?: RegexTemplateModel[];

  static associations: {
    // eslint-disable-next-line no-use-before-define
    regexTemplates: Association<RegexTemplateTypeModel, RegexTemplateModel>;
  };
}

export const RegexTemplateTypeSetup = {
  init(sequelize: Sequelize) {
    RegexTemplateTypeModel.init(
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
        tableName: 'regex_template_types',
      }
    );
  },

  associate() {
    RegexTemplateTypeModel.hasMany(RegexTemplateModel, {
      foreignKey: 'regex_template_type_id',
      as: 'regexTemplates',
    });
  },
};
