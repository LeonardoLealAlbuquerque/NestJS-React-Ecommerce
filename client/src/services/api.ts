import axios from "axios";

const Api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

Api.interceptors.request.use((config) => {
  const isAuthRoute =
    config.url?.includes("/auth");

  if (isAuthRoute) return config;

  const token = localStorage.getItem("accessToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

Api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem("refreshToken");

        const res = await axios.post(
          `${import.meta.env.VITE_API_URL}/auth/refresh`,
          { refreshToken },
        );
        const newAccessToken = res.data.accessToken;

        localStorage.setItem("accessToken", newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return Api(originalRequest);
      } catch {
        window.location.href = "/signin";
      }
    }

    return Promise.reject(error);
  },
);
export default Api;
