declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV?: 'development' | 'test' | 'production' | string;
    PORT?: string;
    HOST?: string;
    APP_URL?: string;
    UPLOAD_DIR?: string;
    PRIVATEKEY?: string;
    RESET_PASSWORD_KEY?: string;
    JWT_EXPIRES_IN?: string;
    DB_DIALECT?: string;
    DB_STORAGE?: string;
    DB_NAME?: string;
    DB_USER?: string;
    DB_PASSWORD?: string;
    DB_HOST?: string;
    DB_PORT?: string;
    SMTP_HOST?: string;
    SMTP_PORT?: string;
    SMTP_USER?: string;
    SMTP_PASSWORD?: string;
    SMTP_FROM?: string;
    SEED_DEMO?: string;
    ADMIN_EMAIL?: string;
    ADMIN_PASSWORD?: string;
    ADMIN_FIRST_NAME?: string;
    ADMIN_LAST_NAME?: string;
  }
}
