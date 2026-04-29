import logging
from typing import TypedDict, List, Dict, Any, Literal
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from pydantic import BaseModel, Field

from backend.core.config import settings
from backend.services.rag_retriever import RAGRetriever
from backend.utils.prompts import (
    TRICK_ANALYSIS_SYSTEM_PROMPT, 
    FINAL_ANSWER_SYSTEM_PROMPT,
    DOC_GRADER_SYSTEM_PROMPT,
    QUERY_REWRITER_SYSTEM_PROMPT
)

logger = logging.getLogger(__name__)

# Output Schema for the Document Grader
class GradeDocuments(BaseModel):
    """Binary score for relevance check on retrieved documents."""
    binary_score: str = Field(description="Documents are relevant to the question, 'yes' or 'no'")

# 1. Define the CRAG State
class AgentState(TypedDict):
    query: str
    thread_id: str
    retrieved_sources: List[Dict[str, Any]]
    trick_analysis: str
    final_answer: str
    retries: int

class FIFAExamAgent:
    def __init__(self):
        # Base LLM for complex tasks
        self.llm = ChatOpenAI(
            model="gpt-4o",
            temperature=0, 
            openai_api_key=settings.OPENAI_API_KEY
        )
        
        # LLM configured to output strict JSON grading (yes/no)
        self.grader_llm = self.llm.with_structured_output(GradeDocuments)
        
        # Initialize RAG Retriever (This loads the heavy BGE model)
        self.retriever = RAGRetriever()
        self.graph = self._build_graph()

    def _build_graph(self):
        """Constructs the CRAG + Trick Verification workflow."""
        workflow = StateGraph(AgentState)
        
        workflow.add_node("retrieve", self.retrieve_node)
        workflow.add_node("grade_documents", self.grade_documents_node)
        workflow.add_node("rewrite_query", self.rewrite_query_node)
        workflow.add_node("analyze_trick", self.analyze_trick_node)
        workflow.add_node("generate_answer", self.generate_answer_node)
        
        workflow.set_entry_point("retrieve")
        workflow.add_edge("retrieve", "grade_documents")
        
        workflow.add_conditional_edges(
            "grade_documents",
            self.decide_to_generate,
            {
                "rewrite": "rewrite_query",
                "generate": "analyze_trick",
            }
        )
        
        workflow.add_edge("rewrite_query", "retrieve")
        workflow.add_edge("analyze_trick", "generate_answer")
        workflow.add_edge("generate_answer", END)
        
        return workflow.compile()

    async def retrieve_node(self, state: AgentState) -> Dict[str, Any]:
        logger.info(f"Node [Retrieve]: Fetching context for query: {state['query']}")
        sources = await self.retriever.get_relevant_context(state["query"])
        return {"retrieved_sources": sources}

    async def grade_documents_node(self, state: AgentState) -> Dict[str, Any]:
        logger.info(f"Node [Grade Docs]: Evaluating {len(state['retrieved_sources'])} chunks.")
        
        relevant_docs = []
        for doc in state["retrieved_sources"]:
            system_prompt = DOC_GRADER_SYSTEM_PROMPT.format(
                document=doc["content"], 
                question=state["query"]
            )
            messages = [SystemMessage(content=system_prompt)]
            
            grade = await self.grader_llm.ainvoke(messages)
            if grade.binary_score == "yes":
                relevant_docs.append(doc)
                
        logger.info(f"Grading complete: {len(relevant_docs)} relevant docs found.")
        return {"retrieved_sources": relevant_docs}

    def decide_to_generate(self, state: AgentState) -> Literal["rewrite", "generate"]:
        if not state["retrieved_sources"] and state.get("retries", 0) < 2:
            logger.info("Router: Documents irrelevant. Routing to rewrite_query.")
            return "rewrite"
        else:
            logger.info("Router: Documents relevant (or max retries hit). Routing to analyze_trick.")
            return "generate"

    async def rewrite_query_node(self, state: AgentState) -> Dict[str, Any]:
        logger.info("Node [Rewrite Query]: Formulating a better search query.")
        messages = [
            SystemMessage(content=QUERY_REWRITER_SYSTEM_PROMPT),
            HumanMessage(content=state["query"])
        ]
        response = await self.llm.ainvoke(messages)
        better_query = response.content
        current_retries = state.get("retries", 0)
        
        logger.info(f"Rewrote query to: {better_query}")
        return {"query": better_query, "retries": current_retries + 1}

    async def analyze_trick_node(self, state: AgentState) -> Dict[str, Any]:
        logger.info("Node [Analyze Trick]: Hunting for traps in the question.")
        context_str = "\n\n".join([s["content"] for s in state["retrieved_sources"]])
        
        if not context_str:
            return {"trick_analysis": "No relevant context found in the official rules to analyze tricks."}
            
        user_prompt = f"Question: {state['query']}\n\nContext:\n{context_str}"
        messages = [
            SystemMessage(content=TRICK_ANALYSIS_SYSTEM_PROMPT),
            HumanMessage(content=user_prompt)
        ]
        response = await self.llm.ainvoke(messages)
        return {"trick_analysis": response.content}

    async def generate_answer_node(self, state: AgentState) -> Dict[str, Any]:
        logger.info("Node [Generate Answer]: Crafting final response.")
        context_str = "\n\n".join([s["content"] for s in state["retrieved_sources"]])
        
        if not context_str:
            return {"final_answer": "I'm sorry, but I couldn't find the answer to this question in the provided FIFA documentation."}
            
        system_prompt = FINAL_ANSWER_SYSTEM_PROMPT.format(
            context=context_str,
            trick_analysis=state["trick_analysis"]
        )
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=state["query"])
        ]
        response = await self.llm.ainvoke(messages)
        return {"final_answer": response.content}


# ==========================================
# CRITICAL FIX: SINGLETON AGENT INSTANCE
# ==========================================
# By initializing the Agent here globally, the 1GB BGE-Reranker model is loaded 
# into RAM only once when the server starts, not on every single chat message.
# ==========================================
logger.info("Initializing FIFA Agent and loading BGE-Reranker into RAM...")
global_agent_instance = FIFAExamAgent()

async def process_exam_query(query: str, thread_id: str) -> Dict[str, Any]:
    """Entry function to execute the LangGraph CRAG pipeline using the shared Agent instance."""
    initial_state = {
        "query": query,
        "thread_id": thread_id,
        "retrieved_sources": [],
        "trick_analysis": "",
        "final_answer": "",
        "retries": 0
    }
    
    # Use the globally initialized agent
    final_state = await global_agent_instance.graph.ainvoke(initial_state)
    
    return {
        "final_answer": final_state["final_answer"],
        "sources": [
            {"page_number": src["page_number"], "content_snippet": src["content"]} 
            for src in final_state["retrieved_sources"]
        ]
    }