import { AuthProvider } from "@elilillyco/spa_auth";
import { NuxtConfig } from "@nuxt/types";
import { Inject } from "@nuxt/types/app";

export default ({ $config }: NuxtConfig, inject: Inject) => {
  const authProvider = new AuthProvider({
    clientId: $config.AZURE_CLIENT_ID,
    scopes: ["openid", "profile", "offline_access", "email"],
    isGatewayScopeRequired: true,
    gatewayScopeType: "production",

    // Available options: TRACE, DEBUG, INFO, WARN, ERROR, FATAL
    logLevel: $config.AUTH_LOG_LEVEL || "WARN",
  });

  // In this case, we added a plugin to our application and this
  // will give the opportunity to get it from middleware and on pages
  // in asyncData/fetch
  inject("auth", authProvider);
};
