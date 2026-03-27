import type { FindOptions } from 'sequelize';

import { MetadataTypeCreateInput } from './types';
import { MetadataTypeModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'metadataType' });

export async function create(req: MetadataTypeCreateInput): Promise<MetadataTypeModel> {
  let result;
  try {
    result = await MetadataTypeModel.create({
      ...req,
      children: req.children ?? null,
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
  options: FindOptions<MetadataTypeModel['_attributes']>
): Promise<MetadataTypeModel[]> {
  let results;
  try {
    results = await MetadataTypeModel.findAll(options);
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
  options: FindOptions<MetadataTypeModel['_attributes']>
): Promise<MetadataTypeModel> {
  let result;
  try {
    result = await MetadataTypeModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}
