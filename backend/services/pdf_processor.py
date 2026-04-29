import logging
import os
from typing import List
from pathlib import Path

from langchain_community.document_loaders import PyMuPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore

from backend.core.config import settings

# Import the shared connection instance we created in rag_retriever
from backend.services.rag_retriever import qdrant_client_instance

logger = logging.getLogger(__name__)

async def process_and_store_pdf(file_path: str) -> bool:
    """
    Enterprise pipeline to process a large PDF locally and store vectors 
    using the shared Qdrant connection to avoid file lock issues.
    """
    try:
        logger.info(f"Starting local PDF processing pipeline for file: {file_path}")
        
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"The document at {file_path} was not found.")

        # Step 1: Initialize PyMuPDF Loader
        logger.info("Extracting document content using PyMuPDF...")
        loader = PyMuPDFLoader(file_path)
        parsed_documents = await loader.aload()
        
        if not parsed_documents:
            raise ValueError("PyMuPDF returned empty data.")

        logger.info(f"Successfully extracted {len(parsed_documents)} pages from the PDF.")

        # Step 2: Chunking the Document
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1200,
            chunk_overlap=200,
            length_function=len,
            separators=["\n\n", "\n", " ", ""]
        )

        chunked_docs = text_splitter.split_documents(parsed_documents)
        logger.info(f"Document successfully split into {len(chunked_docs)} chunks.")

        # Step 3: Embeddings
        embeddings = OpenAIEmbeddings(
            model="text-embedding-3-large",
            openai_api_key=settings.OPENAI_API_KEY
        )
        
        collection_name = "fifa_exam_materials"

        # Step 4: Store Chunks in Local Qdrant using the SHARED CLIENT
        logger.info("Uploading vectors to shared Qdrant client instance...")
        
        QdrantVectorStore.from_documents(
            documents=chunked_docs,
            embedding=embeddings,
            client=qdrant_client_instance,  # <-- CRITICAL: Uses shared client instead of 'path'
            collection_name=collection_name,
            force_recreate=True 
        )

        logger.info("PDF processing and vector storage completed successfully.")
        
        os.remove(file_path)
        logger.info(f"Cleaned up temporary file: {file_path}")

        return True

    except Exception as e:
        logger.error(f"Critical error during local PDF processing: {str(e)}", exc_info=True)
        if os.path.exists(file_path):
            os.remove(file_path)
        raise