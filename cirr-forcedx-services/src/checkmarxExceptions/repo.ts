import type { FindOptions } from 'sequelize';

import { ApplicationModel, CheckmarxExceptionModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'checkmarxException' });

interface CheckmarxExceptionCreateInput {
  appName: string;
  queryName: string;
  file: string;
  line: string;
  column: string;
  justification: string;
  approvedBy: string;
  expiresAt?: Date;
}

export async function create(req: CheckmarxExceptionCreateInput): Promise<CheckmarxExceptionModel> {
  try {
    const app = await ApplicationModel.findOne({
      where: {
        name: req.appName,
      },
    });
    if (!app) {
      throw new UserSafeError(`Application "${req.appName}" not found`, 404);
    }

    const result = await CheckmarxExceptionModel.create({
      applicationId: app.id,
      queryName: req.queryName,
      file: req.file,
      line: req.line,
      column: req.column,
      justification: req.justification,
      approvedBy: req.approvedBy,
      expiresAt: req.expiresAt ?? null,
    });
    if (!result) {
      throw new UserSafeError('Entity not created', 500);
    }

    return result;
  } catch (err) {
    logger.error(err);
    if (err.isUserSafe) {
      throw err;
    }
    throw new UserSafeError('Database error');
  }
}

export async function findAll(
  options: FindOptions<CheckmarxExceptionModel['_attributes']>
): Promise<CheckmarxExceptionModel[]> {
  let results;
  try {
    results = await CheckmarxExceptionModel.findAll(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!results) {
    throw new UserSafeError('Entities not found', 404);
  }
  return results;
}

export async function findOne(
  options: FindOptions<CheckmarxExceptionModel['_attributes']>
): Promise<CheckmarxExceptionModel> {
  let result;
  try {
    result = await CheckmarxExceptionModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}

export async function findForApp(
  appName: string
): Promise<{ app: ApplicationModel; checkmarxExceptions: CheckmarxExceptionModel[] }> {
  const app = await ApplicationModel.findOne({
    where: { name: appName },
    include: {
      model: CheckmarxExceptionModel,
      as: 'checkmarxExceptions',
    },
    order: [
      ['checkmarxExceptions', 'queryName', 'ASC'],
      ['checkmarxExceptions', 'file', 'ASC'],
    ],
  });
  if (!app) {
    throw new UserSafeError('App not found', 404);
  }
  const checkmarxExceptions = app.checkmarxExceptions ?? [];
  return { app, checkmarxExceptions };
}
