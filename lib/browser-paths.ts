/// <reference types="vite/client" />

export const publicDemo = import.meta.env.VITE_HANNY_DEMO === 'true';
const root = publicDemo ? import.meta.env.BASE_URL : '/';
export const studioEndpoint = root + 'api/studio';
export const assetEndpoint = root + 'api/assets';
