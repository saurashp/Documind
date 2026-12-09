import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

PORT = int(os.getenv("PORT", "8000"))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/documind")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
INTERNAL_API_SECRET = os.getenv("INTERNAL_API_SECRET", "")

CHUNKS_COLLECTION = "document_chunks"

_mongo_client = MongoClient(MONGO_URI)


def get_db():
    """Return the documind MongoDB database reference."""
    return _mongo_client.get_default_database(default="documind")
