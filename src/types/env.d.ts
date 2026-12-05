declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV?: string;
    BABEL_ENV?: string;
    APP_ENV?: string;
    APP_API_BASE_URL?: string;
    APP_ANDROID_API_BASE_URL?: string;
    APP_API_FALLBACK_URLS?: string;
    APP_WS_URL?: string;
    APP_ANDROID_WS_URL?: string;
    APP_SOCKET_PATH?: string;
    APP_CLOUDINARY_CLOUD_NAME?: string;
    APP_CLOUDINARY_UPLOAD_FOLDER?: string;
    APP_CLOUDINARY_UPLOAD_PRESET?: string;
    APP_STORAGE_PREFIX?: string;
    APP_GOOGLE_WEB_CLIENT_ID?: string;
  }
}

declare var process: {
  env: NodeJS.ProcessEnv;
  cwd: () => string;
};
