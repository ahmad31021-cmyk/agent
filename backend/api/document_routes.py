from fastapi import APIRouter, HTTPException, status, UploadFile, File, BackgroundTasks
import shutil
import os
import logging
from pathlib import Path

# Actual enterprise PDF processor import
from backend.services.pdf_processor import process_and_store_pdf

logger = logging.getLogger(__name__)

router = APIRouter()

# Ensure temp directory exists for uploads
UPLOAD_DIR = Path("/tmp/fifa_uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/upload", status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """
    Accepts an exam PDF document, validates it, saves it temporarily, 
    and triggers background processing for chunking and vector storage.
    """
    if not file.filename.endswith(".pdf") or file.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only PDF files are allowed."
        )

    file_path = UPLOAD_DIR / file.filename

    try:
        # Save file to disk
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        logger.info(f"File {file.filename} saved successfully at {file_path}")

        # Trigger actual PDF processing in the background (PyMuPDF -> Qdrant)
        background_tasks.add_task(process_and_store_pdf, str(file_path))
        
        return {
            "status": "processing",
            "message": f"File {file.filename} uploaded successfully. Background vectorization started."
        }

    except Exception as e:
        logger.error(f"Failed to handle file upload: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while uploading the document."
        )
    finally:
        file.file.close()