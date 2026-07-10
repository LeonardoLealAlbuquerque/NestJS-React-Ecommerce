import Api from "./api";

export const loginRequest = (params: { email: string; password: string }) => {
  return Api.post("/auth", params);
};

export const refreshRequest = (refreshToken: string) =>
  Api.post("/auth/refresh", { refreshToken });
