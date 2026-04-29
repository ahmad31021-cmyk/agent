
import logging
from typing import List, Dict, Any
from qdrant_client import QdrantClient
from langchain_openai import OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore

from backend.core.config import settings

logger = logging.getLogger(__name__)

# ==========================================
# SINGLETON QDRANT CLIENT
# ==========================================
# By initializing the client here, all API requests will share the SAME 
# connection lock. This prevents the "Already accessed" PermissionError.
qdrant_client_instance = QdrantClient(path=settings.QDRANT_PATH)

class RAGRetriever:
    """
    Enterprise-grade, lightweight retrieval system utilizing a shared Local Qdrant instance
    and cloud-based OpenAI Embeddings. Optimized for low-memory environments.
    """
    def __init__(self):
        # Fast startup: Defer heavy initialization until data is actually present
        self.collection_name = "fifa_exam_materials"
        self.embeddings = None
        self.retriever = None

    def _initialize_retriever_if_ready(self) -> bool:
        """
        Checks if the vector database contains the required collection and 
        initializes the retriever components if data is available.
        """
        try:
            # Verify collection existence to prevent startup crashes on empty states
            collections_response = qdrant_client_instance.get_collections()
            collection_names = [col.name for col in collections_response.collections]

            if self.collection_name not in collection_names:
                return False

            # Initialize components only when data is confirmed available
            if self.embeddings is None:
                logger.info("Collection found. Initializing OpenAI embeddings...")
                self.embeddings = OpenAIEmbeddings(
                    model="text-embedding-3-large",
                    openai_api_key=settings.OPENAI_API_KEY
                )

            if self.retriever is None:
                vector_store = QdrantVectorStore(
                    client=qdrant_client_instance,
                    collection_name=self.collection_name,
                    embedding=self.embeddings
                )
                
                # Fetch top 10 most relevant chunks directly. 
                # (Lowered 'k' to 10 since we are directly feeding this to the LLM without local re-ranking)
                self.retriever = vector_store.as_retriever(search_kwargs={"k": 10})
                logger.info("Cloud-based RAG retriever successfully initialized.")

            return True
        except Exception as e:
            logger.error(f"Failed to initialize RAG retriever: {e}", exc_info=True)
            return False

    async def get_relevant_context(self, query: str) -> List[Dict[str, Any]]:
        """
        Executes a semantic search against the Qdrant vector store asynchronously.
        """
        # Ensure retriever is ready before executing the query
        if self.retriever is None:
            is_ready = self._initialize_retriever_if_ready()
            if not is_ready:
                logger.warning("Vector database is currently empty. Awaiting initial document upload.")
                return []

        try:
            logger.info(f"Executing semantic search for query: {query}")
            
            # Retrieve documents asynchronously
            docs = await self.retriever.ainvoke(query)
            
            formatted_sources = []
            for doc in docs:
                formatted_sources.append({
                    "content": doc.page_content,
                    "page_number": doc.metadata.get("page", None)
                })
            
            return formatted_sources
        except Exception as e:
            logger.error(f"Semantic search failed during retrieval: {str(e)}", exc_info=True)
            return []