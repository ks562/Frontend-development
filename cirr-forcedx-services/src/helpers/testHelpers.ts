import bodyParser from 'body-parser';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

import { User, UserRole } from '../users';

const developer = new User({
  id: 'C000000',
  name: 'Dan Developer',
  roles: [UserRole.read],
});
const deployer = new User({
  id: 'C000001',
  name: 'Bob Deployer',
  roles: [UserRole.deploy],
});
const admin = new User({
  id: 'C000002',
  name: 'Carol Example',
  roles: [UserRole.admin],
});

export function createTestApp(): express.Express {
  const app = express();
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.get('Authorization') === 'admin') {
      req.user = admin;
    } else if (req.get('Authorization') === 'deployer') {
      req.user = deployer;
    } else {
      req.user = developer;
    }
    next();
  });

  return app;
}
