import type { User } from '../src/users';

declare global {
  namespace Express {
    interface Request {
      user: User;
      session: Express.Session;
      flash: (message: string, type?: string) => void;
    }
  }
}
