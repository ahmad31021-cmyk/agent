from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    # App Information
    PROJECT_NAME: str = "FIFA Agent Exam SaaS API"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    
    # CORS Security configuration for Next.js frontend
    CORS_ORIGINS: List[str] = ["http://localhost:3000"]
    
    # LLM Configuration
    OPENAI_API_KEY: str
    
    # Local Vector Database Configuration (No running server needed)
    QDRANT_PATH: str = "local_qdrant_db"
    
    class Config:
        env_file = ".env"
        env_file_encoding = 'utf-8'
        case_sensitive = True
        extra = "ignore"

# Instantiate settings to be imported across the app
settings = Settings()