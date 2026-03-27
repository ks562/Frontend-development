import { SpaAuth } from "@elilillyco/spa_auth";
import { Context } from "@nuxt/types";
import Cookies from "js-cookie";
import jwtDecode from "jwt-decode";
import { AzureDetails } from "../@types/AzureDetails";

export default async function ({
  $auth,
  $config: { isLoggedIn },
}: Context & SpaAuth) {
  // If we have not yet logged in, do not proceed, as we will be redirected to the proper login
  // route.

  if (!isLoggedIn) return;

  const accessToken = Cookies.get("accessToken");
  // If accessToken has expired, retrieve
  if (!accessToken) {
    const { accessToken: newAccessToken } = await $auth.getGatewayAccessToken();
    const { exp } = jwtDecode<AzureDetails>(newAccessToken);

    const expires = new Date(exp * 1000);
    Cookies.set("accessToken", newAccessToken, {
      expires,
      sameSite: "strict",
      Secure: true,
    });
  }
}
