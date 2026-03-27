/* eslint-disable class-methods-use-this */

import { getConnectedAppCredentials, setConnectedAppCredentials } from './connectedApp';
import { EnvironmentModel } from './models';
import {
  Environment,
  EnvironmentWithCredentials,
  EnvironmentCreateInput,
  EnvironmentUpdateInput,
  EnvironmentRepo,
  SalesforceConnectedAppCredentials,
} from './types';
import { UserSafeError } from '../helpers/errors';

export default class EnvironmentDbRepo implements EnvironmentRepo {
  async create(req: EnvironmentCreateInput): Promise<Environment> {
    try {
      const row = await EnvironmentModel.create({
        name: req.name,
        isApprovalRequired: req.isApprovalRequired,
        loginUrl: req.loginUrl,
      });
      return {
        id: row.id,
        name: row.name,
        isApprovalRequired: row.isApprovalRequired,
        loginUrl: row.loginUrl,
      };
    } catch (err) {
      if (err.name === 'SequelizeUniqueConstraintError') {
        throw new UserSafeError(`An environment named "${req.name}" already exists`, 400);
      }
      throw err;
    }
  }

  async retrieveAll(): Promise<Environment[]> {
    const rows = await EnvironmentModel.findAll({
      order: [['name', 'ASC']],
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      isApprovalRequired: row.isApprovalRequired,
      loginUrl: row.loginUrl,
    }));
  }

  async retrieve(name: string): Promise<Environment> {
    const row = await EnvironmentModel.findOne({
      where: { name },
    });
    if (!row) {
      throw new UserSafeError(`Salesforce environment "${name}" not found. Is it registered?`, 404);
    }
    return {
      id: row.id,
      name: row.name,
      isApprovalRequired: row.isApprovalRequired,
      loginUrl: row.loginUrl,
    };
  }

  async retrieveWithCredentials(name: string): Promise<EnvironmentWithCredentials> {
    const environment = await this.retrieve(name);
    const credentials = await getConnectedAppCredentials(environment.name);
    return {
      ...environment,
      credentials,
    };
  }

  async update(name: string, req: EnvironmentUpdateInput): Promise<Environment> {
    await EnvironmentModel.update(req, {
      where: { name },
    });
    return this.retrieve(name);
  }

  async setConnectedAppCredentials(
    name: string,
    credentials: SalesforceConnectedAppCredentials
  ): Promise<void> {
    // Double check that the environment is registered
    const environment = await this.retrieve(name);
    await setConnectedAppCredentials(environment.name, credentials);
  }

  async delete(name: string): Promise<void> {
    await EnvironmentModel.destroy({
      where: { name },
    });
  }
}
