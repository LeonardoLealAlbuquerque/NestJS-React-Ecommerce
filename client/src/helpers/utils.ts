const BASE_URL = import.meta.env.BASE_URL;

export const getAssetPath = (path:string) => `${BASE_URL}${path}`;