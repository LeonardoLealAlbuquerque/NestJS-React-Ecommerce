import Api from "./api";

export const createUserRequest = (params: {
  name: string;
  email: string;
  password: string;
}) => {
  return Api.post("/user", params);
};
