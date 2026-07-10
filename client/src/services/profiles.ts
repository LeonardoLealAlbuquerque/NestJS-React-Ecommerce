import type { IProfile, IUpdateProfileInput } from "../interfaces/IProfile";
import Api from "./api";

export async function updateProfileRequest(payload: IUpdateProfileInput) {
  return Api.patch("/profile/user", payload);
};

export async function getProfile(): Promise<IProfile> {
  const { data } = await Api.get<IProfile>(`/profile/user`);
  return data;
}

export const ProfilesService = {
  getProfile,
  updateProfileRequest
}