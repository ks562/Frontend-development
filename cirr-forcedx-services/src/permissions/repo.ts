import type { FindOptions } from 'sequelize';

import { PermissionCreateRequest } from './types';
import { PermissionModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'permission' });

export async function create(req: PermissionCreateRequest): Promise<PermissionModel> {
  let result;
  try {
    result = await PermissionModel.create({
      ...req,
      rating: req.rating ?? null,
      notes: req.notes ?? null,
    });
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
  options: FindOptions<PermissionModel['_attributes']>
): Promise<PermissionModel[]> {
  let results;
  try {
    results = await PermissionModel.findAll(options);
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
  options: FindOptions<PermissionModel['_attributes']>
): Promise<PermissionModel> {
  let result;
  try {
    result = await PermissionModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}
