import { Context } from "@nuxt/types";

export default async function (ctx: Context) {
  const postLogoutRedirectUri = new URL(
    ctx.app.$auth.config.auth.postLogoutRedirectUri
  );
  const postLogoutRedirectUriPath = postLogoutRedirectUri.pathname;

  const isLoggedIn = await ctx.app.$auth.isLoggedIn();

  ctx.$config = { ...ctx.$config, isLoggedIn };

  if (!isLoggedIn) {
    if (
      ctx.route.path === "/auth/callback" ||
      ctx.route.path === "/auth/login" ||
      ctx.route.path === postLogoutRedirectUriPath
    ) {
      return;
    }
    ctx.redirect("/auth/login");
    return;
  }

  if (ctx.route.path === postLogoutRedirectUriPath) {
    ctx.app.$auth.signout();
  }
}
