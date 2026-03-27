import { NuxtAxiosInstance } from "@nuxtjs/axios";
import Cookies from "js-cookie";

const callApiRecursively = async <T>(
  axios: NuxtAxiosInstance,
  path: string,
  dataName: string,
  additionalParams?: { [k: string]: any }
) => {
  const accessToken = Cookies.get("accessToken");
  const limit = 1000;
  let data: T[] = [];
  let NextToken;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
  const res = await axios.get(path, {
    headers,
    params: { limit, ...(additionalParams && additionalParams) },
  });
  NextToken = res.data.NextToken;
  data = [...res.data[dataName]];

  while (NextToken) {
    const nextRes: {
      data: { [k: string]: any };
    } = await axios.get(path, {
      headers,
      params: {
        limit,
        NextToken,
        ...(additionalParams && additionalParams),
      },
    });
    data = [...data, ...nextRes.data[dataName]];
    NextToken = nextRes.data.NextToken;
  }
  return data;
};

export default callApiRecursively;
