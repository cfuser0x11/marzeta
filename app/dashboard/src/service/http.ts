import { FetchOptions, $fetch as ohMyFetch } from "ofetch";
import { getAuthToken } from "utils/authStorage";

export const $fetch = ohMyFetch.create({
  baseURL: import.meta.env.VITE_BASE_API || "/api/",
});

export const fetcher = <T = any>(
  url: string,
  ops: FetchOptions<"json"> = {}
) => {
  const token = getAuthToken();
  if (token) {
    ops["headers"] = {
      ...(ops?.headers || {}),
      Authorization: `Bearer ${token}`,
    };
  }
  const prevOnError = ops.onResponseError;
  ops.onResponseError = (context) => {
    const isLoginEndpoint = context.request?.toString().includes("/admin/token");
    if (context.response?.status === 401 && !isLoginEndpoint && !window.location.hash.includes("/login")) {
      window.location.hash = "#/login";
    }
    if (prevOnError) {
      prevOnError(context);
    }
  };
  return $fetch<T>(url, ops);
};

export const fetch = fetcher;
