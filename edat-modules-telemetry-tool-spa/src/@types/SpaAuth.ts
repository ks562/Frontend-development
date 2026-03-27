interface AuthProviderType {
  clientId: string;
  scopes: string[];
  isGatewayScopeRequired: boolean;
  gatewayScopeType: string;
  logLevel: string;
}

declare module "@elilillyco/spa_auth" {
  class AuthProvider {
    constructor(config: AuthProviderType);
  }
  interface AuthFunctions {
    getGatewayAccessToken: () => { accessToken: string };
    isLoggedIn: () => boolean;
  }
  interface SpaAuth {
    $auth: AuthFunctions;
  }
}
