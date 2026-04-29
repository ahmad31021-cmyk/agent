from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

# Internal modules
from backend.core.config import settings
from backend.api import chat_routes
from backend.api import document_routes  # <-- Yahan document_routes add kiya hai

# Configure logging for production visibility
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

# Initialize enterprise FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Backend API for Agentic RAG FIFA Exam Assistant"
)

# Enforce CORS policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers (Dono routes ab yahan linked hain)
app.include_router(chat_routes.router, prefix="/api/chat", tags=["Chat Interface"])
app.include_router(document_routes.router, prefix="/api/documents", tags=["Document Management"])

# Standard health check endpoint for deployment monitoring
@app.get("/health", tags=["System Monitoring"])
async def health_check():
    return {
        "status": "healthy",
        "environment": settings.ENVIRONMENT,
        "version": settings.VERSION
    }