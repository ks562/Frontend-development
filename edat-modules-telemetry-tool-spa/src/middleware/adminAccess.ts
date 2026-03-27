import { Context } from "@nuxt/types";

export default async function (ctx: Context) {
  const isAuth = await ctx.app.$auth.isLoggedIn();
  if (!isAuth) {
    return;
  }
  const claims = ctx.app.$auth.getIdTokenClaims();
  const roles = claims.idTokenClaims.roles ?? [];
  if (!roles.includes("admin")) {
    ctx.redirect("/adminAccessDenied");
  }
}
