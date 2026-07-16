import os

# .env dosyasındaki ayarları sisteme yükleyen basit ve güvenli okuyucu
if os.path.exists(".env"):
    with open(".env") as f:
        for line in f:
            if line.strip() and not line.startswith("#"):
                key, value = line.strip().split("=", 1)
                os.environ[key] = value

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL")

settings = Settings()