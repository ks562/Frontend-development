/*
 * Database Helper Functions
 */

import type { Model, FindOptions } from 'sequelize';

import { UserSafeError } from './errors';
import { rootLogger } from './logger';

const logger = rootLogger.child({ module: 'dataService' });

// Passing in a class in order to use its static methods is weird in
// TypeScript, but this is how the original JavaScript was written. In
// order to support this we create the type ModelClass, which has the
// static methods we want to use. The types for each of these functions
// were taken from the decalaration file linked below.
// https://github.com/sequelize/sequelize/blob/main/types/lib/model.d.ts
type ModelClass<M extends Model> = {
  findOne(this: ModelClass<M>, options?: FindOptions<M['_attributes']>): Promise<M>;
  findAll(this: ModelClass<M>, options?: FindOptions<M['_attributes']>): Promise<M[]>;
  create(this: ModelClass<M>, values?: M['_creationAttributes']): Promise<M>;
};

export async function findOne<M extends Model>(
  model: ModelClass<M>,
  options?: FindOptions<M['_attributes']>
): Promise<M> {
  let result;
  try {
    result = await model.findOne(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not found', 404);
  }
  return result;
}

export async function findAll<M extends Model>(
  model: ModelClass<M>,
  options?: FindOptions<M['_attributes']>
): Promise<M[]> {
  let results;
  try {
    results = await model.findAll(options);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!results) {
    throw new UserSafeError('Entities not found', 404);
  }
  return results;
}

export async function create<M extends Model>(
  model: ModelClass<M>,
  values?: M['_creationAttributes']
): Promise<M> {
  let result;
  try {
    result = await model.create(values);
  } catch (err) {
    logger.error(err);
    throw new UserSafeError('Database error');
  }
  if (!result) {
    throw new UserSafeError('Entity not created', 500);
  }
  return result;
}
