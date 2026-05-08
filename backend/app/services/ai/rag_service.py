"""
LoopPrep AI - RAG Pipeline Service
Retrieval-Augmented Generation for personalized interview question retrieval
Uses ChromaDB as vector store and OpenAI embeddings
"""
from typing import List, Optional
import chromadb
from chromadb.config import Settings as ChromaSettings
from openai import AsyncOpenAI
from app.core.config import settings

client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)


class RAGService:
    """Retrieval-Augmented Generation for interview question bank"""

    def __init__(self):
        self.chroma_client = chromadb.HttpClient(
            host=settings.CHROMA_HOST,
            port=settings.CHROMA_PORT,
        )
        self._collections = {}

    def _get_collection(self, collection_name: str):
        if collection_name not in self._collections:
            self._collections[collection_name] = self.chroma_client.get_or_create_collection(
                name=f"{settings.CHROMA_COLLECTION_PREFIX}_{collection_name}",
                metadata={"hnsw:space": "cosine"},
            )
        return self._collections[collection_name]

    async def embed_text(self, text: str) -> List[float]:
        """Generate embedding for a text using OpenAI"""
        response = await client.embeddings.create(
            model=settings.OPENAI_EMBEDDING_MODEL,
            input=text,
        )
        return response.data[0].embedding

    async def index_question(
        self,
        question_id: str,
        question_text: str,
        round_type: str,
        company: Optional[str] = None,
        tags: Optional[List[str]] = None,
    ) -> None:
        """Add a question to the vector store"""
        collection = self._get_collection("questions")
        embedding = await self.embed_text(question_text)

        metadata = {
            "round_type": round_type,
            "company": company or "generic",
            "tags": ",".join(tags or []),
        }

        collection.upsert(
            ids=[question_id],
            embeddings=[embedding],
            documents=[question_text],
            metadatas=[metadata],
        )

    async def retrieve_similar_questions(
        self,
        query: str,
        round_type: str,
        company: Optional[str] = None,
        n_results: int = 5,
    ) -> List[dict]:
        """Retrieve semantically similar questions from vector store"""
        collection = self._get_collection("questions")
        query_embedding = await self.embed_text(query)

        where_filter = {"round_type": round_type}
        if company:
            where_filter["company"] = company

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where=where_filter if where_filter else None,
        )

        questions = []
        for i, doc in enumerate(results["documents"][0]):
            questions.append({
                "id": results["ids"][0][i],
                "text": doc,
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i],
            })
        return questions

    async def index_interview_experience(
        self,
        experience_id: str,
        content: str,
        company: str,
        role: str,
        round_type: str,
    ) -> None:
        """Index a real interview experience for RAG"""
        collection = self._get_collection("experiences")
        embedding = await self.embed_text(content)

        collection.upsert(
            ids=[experience_id],
            embeddings=[embedding],
            documents=[content],
            metadatas={
                "company": company,
                "role": role,
                "round_type": round_type,
            },
        )

    async def get_company_context(self, company: str, role: str) -> str:
        """Retrieve relevant interview experiences for context"""
        collection = self._get_collection("experiences")
        query = f"{company} {role} interview experience"
        query_embedding = await self.embed_text(query)

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=3,
            where={"company": company},
        )

        if not results["documents"][0]:
            return ""

        context_parts = results["documents"][0]
        return "\n\n".join(context_parts)


rag_service = RAGService()
