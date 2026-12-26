from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    PROJECT_NAME: str = "Zhahi Tech Training"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    
    # JWT Config
    SECRET_KEY: str = "super-secret-key-for-zhahi-tech-training-change-in-prod"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days for dev

    # Database Config (MongoDB)
    MONGODB_USERNAME: str = "amarnathzhahi_db_user"
    MONGODB_PASSWORD: str = "Y1W2VZ7sz9zQjCFb"
    MONGODB_URI: str = "mongodb+srv://amarnathzhahi_db_user:Y1W2VZ7sz9zQjCFb@zhahisms.peyycwq.mongodb.net"
    MONGODB_DB_NAME: str = "zhahisms"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:3000,http://127.0.0.1:3000,http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:5175"
    ADMIN_BOOTSTRAP_PASSWORD: str = "change-this-in-production"
    GEMINI_API_KEY: str | None = None

    # SMTP Email Config
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_FROM_NAME: str = "Zhahi Tech Training"
    SMTP_USE_TLS: bool = True

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    def validate_production_settings(self) -> None:
        if self.ENVIRONMENT.lower() == "production" and self.SECRET_KEY == "super-secret-key-for-zhahi-tech-training-change-in-prod":
            raise RuntimeError("SECRET_KEY must be configured in production.")

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
