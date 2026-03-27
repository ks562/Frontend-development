import type { FindOptions } from 'sequelize';

import { ApplicationCreateRequest } from './types';
import { ApplicationModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'application' });

export async function create(req: ApplicationCreateRequest): Promise<ApplicationModel> {
  let result;
  try {
    result = await ApplicationModel.create(req);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not created', 500);
  }
  return result;
}

export async function findAll(
  options: FindOptions<ApplicationModel['_attributes']>
): Promise<ApplicationModel[]> {
  let results;
  try {
    results = await ApplicationModel.findAll(options);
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
  options: FindOptions<ApplicationModel['_attributes']>
): Promise<ApplicationModel> {
  let result;
  try {
    result = await ApplicationModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}
