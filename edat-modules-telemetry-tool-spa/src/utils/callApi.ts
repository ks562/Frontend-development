import { NuxtAxiosInstance } from "@nuxtjs/axios";
import Cookies from "js-cookie";

const callApi = async <T>(
  axios: NuxtAxiosInstance,
  path: string,
  additionalParams?: { [k: string]: any }
) => {
  const accessToken = Cookies.get("accessToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
  const res = await axios.get(path, {
    headers,
    params: { ...(additionalParams && additionalParams) },
  });

  return res.data as T[];
};

export default callApi;
