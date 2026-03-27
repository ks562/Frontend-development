/* eslint-disable max-classes-per-file,import/no-cycle */

import { Association, DataTypes, Model, Optional, Sequelize } from 'sequelize';

import { CodeRepositoryModel } from '../codeRepositories/models';

interface ApprovedWorkflowAttributes {
  id: number;
  sha256: string;
  githubUrl: string | null;
  approvedBy: string;
  description: string;
}

type ApprovedWorkflowCreationAttributes = Optional<ApprovedWorkflowAttributes, 'id'>;

export class ApprovedWorkflowModel
  extends Model<ApprovedWorkflowAttributes, ApprovedWorkflowCreationAttributes>
  implements ApprovedWorkflowAttributes
{
  id!: number;
  sha256!: string;
  githubUrl!: string;
  approvedBy!: string;
  description!: string;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;
}

export const ApprovedWorkflowModelSetup = {
  init(sequelize: Sequelize) {
    ApprovedWorkflowModel.init(
      {
        id: {
          type: DataTypes.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        sha256: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        githubUrl: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'github_url',
        },
        approvedBy: {
          type: DataTypes.STRING,
          // Set to a name that does not need quoted in SQL
          field: 'approved_by',
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'approved_workflows',
      }
    );
  },

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  associate() {},
};

interface WorkflowExecutionAttributes {
  workflowRunId: number;
  approved: boolean;
  codeRepositoryId: number;
}

type WorkflowExecutionCreationAttributes = WorkflowExecutionAttributes;

export class WorkflowExecutionModel
  extends Model<WorkflowExecutionAttributes, WorkflowExecutionCreationAttributes>
  implements WorkflowExecutionAttributes
{
  workflowRunId!: number;
  approved!: boolean;
  codeRepositoryId!: number;

  readonly createdAt!: Date;
  readonly updatedAt!: Date;

  readonly codeRepository?: CodeRepositoryModel;

  static associations: {
    // eslint-disable-next-line no-use-before-define
    codeRepository: Association<WorkflowExecutionModel, CodeRepositoryModel>;
  };
}

export const WorkflowExecutionModelSetup = {
  init(sequelize: Sequelize) {
    WorkflowExecutionModel.init(
      {
        workflowRunId: {
          type: DataTypes.BIGINT,
          // Set to a name that does not need quoted in SQL
          field: 'workflow_run_id',
          allowNull: false,
          primaryKey: true,
        },
        approved: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
        },
        codeRepositoryId: {
          type: DataTypes.INTEGER,
          // Set to a name that does not need quoted in SQL
          field: 'code_repository_id',
          allowNull: false,
        },
      },
      {
        sequelize,
        // Set to a name that does not need quoted in SQL
        tableName: 'workflow_executions',
      }
    );
  },

  associate() {
    WorkflowExecutionModel.belongsTo(CodeRepositoryModel, {
      foreignKey: 'code_repository_id',
      as: 'codeRepository',
    });
  },
};
