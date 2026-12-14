import Api from "./api";

export interface ICurrentUser {
  id: string;
  name: string;
  email: string;
  avatarKey: string | null;
}

export const ACCOUNT_UPDATED_EVENT = "account-updated";

export function getAvatarUrl(avatarKey: string | null): string | null {
  if (!avatarKey) return null;

  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
  if (!apiUrl) return null;

  return `${apiUrl}/pictures/${encodeURIComponent(avatarKey)}`;
}

export const createUserRequest = (params: {
  name: string;
  email: string;
  password: string;
}) => {
  return Api.post("/user", params);
};

export async function getCurrentUser(): Promise<ICurrentUser> {
  const { data } = await Api.get<ICurrentUser>("/user/me");
  return data;
}

export async function uploadCurrentUserAvatar(
  avatar: File,
): Promise<ICurrentUser> {
  const formData = new FormData();
  formData.append("avatar", avatar);
  const { data } = await Api.patch<ICurrentUser>("/user/me/avatar", formData);
  return data;
}
