import { NuxtAxiosInstance } from "@nuxtjs/axios";
import Cookies from "js-cookie";

const sendData = async <T>(
  axios: NuxtAxiosInstance,
  payload: { path: string; body: [any] },
  additionalParams?: { [k: string]: any }
) => {
  const accessToken = Cookies.get("accessToken");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
  const body = [];
  for (const obj of payload.body) body.push(Object.assign({}, obj));
  const res = await axios.post(payload.path, body, {
    headers,
    params: { ...(additionalParams && additionalParams) },
  });

  return res.data as T[];
};

export default sendData;
