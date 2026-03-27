import type { FindOptions } from 'sequelize';

import { ExceptionModel, ExceptionTypeModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'exception' });

interface ExceptionCreateInput {
  name: string;
  justification: string;
  approvedBy: string;
  expiresAt?: Date;
  applicationId: number;
  exceptionTypeId: number;
}

interface ExceptionTypeCreateRequest {
  name: string;
}

export async function create(req: ExceptionCreateInput): Promise<ExceptionModel> {
  let result;
  try {
    result = await ExceptionModel.create({
      ...req,
      expiresAt: req.expiresAt ?? null,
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
  options: FindOptions<ExceptionModel['_attributes']>
): Promise<ExceptionModel[]> {
  let results;
  try {
    results = await ExceptionModel.findAll(options);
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
  options: FindOptions<ExceptionModel['_attributes']>
): Promise<ExceptionModel> {
  let result;
  try {
    result = await ExceptionModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}

export async function createExceptionType(
  req: ExceptionTypeCreateRequest
): Promise<ExceptionTypeModel> {
  let result;
  try {
    result = await ExceptionTypeModel.create(req);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not created', 500);
  }
  return result;
}

export async function findAllExceptionTypes(
  options: FindOptions<ExceptionTypeModel['_attributes']>
): Promise<ExceptionTypeModel[]> {
  let results;
  try {
    results = await ExceptionTypeModel.findAll(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!results) {
    throw new UserSafeError('Entities not found', 404);
  }
  return results;
}

export async function findOneExceptionType(
  options: FindOptions<ExceptionTypeModel['_attributes']>
): Promise<ExceptionTypeModel> {
  let result;
  try {
    result = await ExceptionTypeModel.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}
