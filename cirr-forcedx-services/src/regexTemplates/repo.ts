import type { FindOptions } from 'sequelize';

import { RegexTemplateTypeCreateRequest, RegexTemplateCreateRequest } from './types';
import { RegexTemplateModel, RegexTemplateTypeModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'regexTemplate' });

export async function create(req: RegexTemplateCreateRequest): Promise<RegexTemplateModel> {
  let result;
  try {
    result = await RegexTemplateModel.create(req);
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
  options: FindOptions<RegexTemplateModel['_attributes']>
): Promise<RegexTemplateModel[]> {
  let results;
  try {
    results = await RegexTemplateModel.findAll(options);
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
  options: FindOptions<RegexTemplateModel['_attributes']>
): Promise<RegexTemplateModel> {
  let result;
  try {
    result = await RegexTemplateModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}

export async function createTemplateType(
  req: RegexTemplateTypeCreateRequest
): Promise<RegexTemplateTypeModel> {
  let result;
  try {
    result = await RegexTemplateTypeModel.create(req);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not created', 500);
  }
  return result;
}

export async function findAllTemplateTypes(
  options: FindOptions<RegexTemplateTypeModel['_attributes']>
): Promise<RegexTemplateTypeModel[]> {
  let results;
  try {
    results = await RegexTemplateTypeModel.findAll(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!results) {
    throw new UserSafeError('Entities not found', 404);
  }
  return results;
}

export async function findOneTemplateType(
  options: FindOptions<RegexTemplateTypeModel['_attributes']>
): Promise<RegexTemplateTypeModel> {
  let result;
  try {
    result = await RegexTemplateTypeModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}
