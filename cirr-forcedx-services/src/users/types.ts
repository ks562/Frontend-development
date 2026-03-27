export enum UserRole {
  read = 'read',
  deploy = 'deploy',
  admin = 'admin',
}

export interface UserTokenData {
  id: string;
  name: string;
  roles: string[];
  email?: string;
  systemId?: string;
  globalId?: string;
}

function normalizeRoles(inputRoles: string[]): Set<string> {
  return new Set(inputRoles.map((role) => role.toLowerCase()));
}

export class User {
  readonly id: string;
  readonly name: string;
  readonly roles: Set<string>;
  readonly email?: string;
  readonly systemId?: string;
  readonly globalId?: string;

  constructor(data: UserTokenData) {
    this.id = data.id;
    this.name = data.name;
    this.roles = normalizeRoles(data.roles);
    this.email = data.email;
    this.systemId = data.systemId;
    this.globalId = data.globalId;
  }

  hasRole(role: string): boolean {
    return this.roles.has(role.toLowerCase());
  }

  get isAdmin(): boolean {
    return this.hasRole(UserRole.admin);
  }

  get isReader(): boolean {
    return this.hasRole(UserRole.read);
  }

  get isDeployer(): boolean {
    return this.hasRole(UserRole.deploy);
  }
}

export interface UserRepo {
  retrieve(id: string): Promise<User | undefined>;
  registerOrUpdate(req: UserTokenData): Promise<User>;
  unregister(user: User): Promise<void>;
}
