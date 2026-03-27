import type { ConnectionOptions } from 'tls';

import { Sequelize } from 'sequelize';

import type { Config } from '../config';
import { rootLogger } from '../helpers/logger';

import { ApplicationSetup } from './Application';
import { CheckmarxExceptionSetup } from './CheckmarxException';
import { ExceptionSetup } from './Exception';
import { ExceptionTypeSetup } from './ExceptionType';
import { MetadataTypeSetup } from './MetadataType';
import { PermissionSetup } from './Permission';
import { RegexTemplateSetup } from './RegexTemplate';
import { RegexTemplateTypeSetup } from './RegexTemplateType';
import { CodeRepositoryModelSetup } from '../codeRepositories/models';
import { DeploymentModelSetup, DeploymentLogChunkModelSetup } from '../deployments/models';
import { EnvironmentModelSetup } from '../environments/models';
import { UserModelSetup } from '../users/models';
import { ApprovedWorkflowModelSetup, WorkflowExecutionModelSetup } from '../workflowChecker/models';

// Re-export model classes
export { ApplicationModel } from './Application';
export { CheckmarxExceptionModel } from './CheckmarxException';
export { ExceptionModel } from './Exception';
export { ExceptionTypeModel } from './ExceptionType';
export { MetadataTypeModel } from './MetadataType';
export { PermissionModel } from './Permission';
export { RegexTemplateModel } from './RegexTemplate';
export { RegexTemplateTypeModel } from './RegexTemplateType';

const logger = rootLogger.child({ module: 'db' });

interface ModelSetup {
  init(sequelize: Sequelize): void;
  associate(): void;
}

const modelSetups: ModelSetup[] = [
  ApplicationSetup,
  CheckmarxExceptionSetup,
  ExceptionSetup,
  ExceptionTypeSetup,
  MetadataTypeSetup,
  PermissionSetup,
  RegexTemplateSetup,
  RegexTemplateTypeSetup,
  CodeRepositoryModelSetup,
  EnvironmentModelSetup,
  DeploymentModelSetup,
  DeploymentLogChunkModelSetup,
  ApprovedWorkflowModelSetup,
  UserModelSetup,
  WorkflowExecutionModelSetup,
];

interface DialectOptions {
  ssl?: ConnectionOptions;
}

export function setupDb(config: Config): Sequelize {
  const dialectOptions: DialectOptions = {};
  if (config.nodeEnv !== 'development') {
    dialectOptions.ssl = {
      rejectUnauthorized: false,
    };
  }

  const sequelize = new Sequelize(config.database.url, {
    dialect: 'postgres',
    dialectOptions,
    define: {
      // Rename timestamp columns, so they don't need to be quoted in SQL
      timestamps: true,
      underscored: true,
    },
    logging: (message: string) => {
      logger.debug(message);
    },
  });

  // Run model setup functions
  modelSetups.forEach((modelSetup) => modelSetup.init(sequelize));
  modelSetups.forEach((modelSetup) => modelSetup.associate());

  return sequelize;
}
