/* eslint-disable import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { RegexTemplateTypeModel } from './RegexTemplateType';

interface RegexTemplateAttributes {
  id: number;
  pattern: string;
  description: string;
  approvedBy: string;
  regexTemplateTypeId: number;
}

type RegexTemplateCreationAttributes = Optional<RegexTemplateAttributes, 'id'>;

export class RegexTemplateModel
  extends Model<RegexTemplateAttributes, RegexTemplateCreationAttributes>
  implements RegexTemplateAttributes
{
  id!: number;
  pattern!: string;
  description!: string;
  approvedBy!: string;
  regexTemplateTypeId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly regexTemplateType?: RegexTemplateTypeModel;

  static associations: {
    // eslint-disable-next-line no-use-before-define
    regexTemplateType: Association<RegexTemplateModel, RegexTemplateTypeModel>;
  };
}

export const RegexTemplateSetup = {
  init(sequelize: Sequelize) {
    RegexTemplateModel.init(
      {
        id: {
          type: DataTypes.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        pattern: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        approvedBy: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'approved_by',
          allowNull: false,
        },
        regexTemplateTypeId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'regex_template_type_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'regex_templates',
      }
    );
  },

  associate() {
    RegexTemplateModel.belongsTo(RegexTemplateTypeModel, {
      foreignKey: 'regex_template_type_id',
      as: 'regexTemplateType',
    });
  },
};
