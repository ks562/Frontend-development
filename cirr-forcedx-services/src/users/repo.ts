/* eslint-disable class-methods-use-this */

import { UserModel } from './models';
import { User, UserRepo, UserTokenData } from './types';

export default class UserDbRepo implements UserRepo {
  async retrieve(id: string): Promise<User | undefined> {
    const row = await UserModel.findOne({
      where: { id },
    });
    if (!row) {
      return undefined;
    }
    let roles: string[] = [];
    if (row.roles.length > 0) {
      roles = row.roles.split(',');
    }
    return new User({
      id: row.id,
      name: row.name,
      roles,
      email: row.email,
      systemId: row.systemId,
      globalId: row.globalId,
    });
  }

  async registerOrUpdate(req: UserTokenData): Promise<User> {
    const user = new User(req);

    const currentRegistration = await this.retrieve(req.id);
    if (currentRegistration) {
      // Update user information if it has changed
      const updates = [];

      if (currentRegistration.name !== req.name) {
        updates.push(['name', req.name]);
      }

      const currentRoles = Array.from(currentRegistration.roles).join(',');
      const reqRoles = Array.from(user.roles).join(',');
      if (currentRoles !== reqRoles) {
        updates.push(['roles', reqRoles]);
      }

      if (currentRegistration.email !== req.email) {
        updates.push(['email', req.email]);
      }

      if (currentRegistration.systemId !== req.systemId) {
        updates.push(['systemId', req.systemId]);
      }

      if (currentRegistration.globalId !== req.globalId) {
        updates.push(['globalId', req.globalId]);
      }

      if (updates.length > 0) {
        await UserModel.update(Object.fromEntries(updates), {
          where: { id: req.id },
        });
      }
    } else {
      // Register the user with the app
      await UserModel.create({
        id: user.id,
        name: user.name,
        roles: Array.from(user.roles).join(','),
        email: user.email,
        systemId: user.systemId,
        globalId: user.globalId,
      });
    }

    return user;
  }

  async unregister(user: User): Promise<void> {
    await UserModel.destroy({
      where: { id: user.id },
    });
  }
}
