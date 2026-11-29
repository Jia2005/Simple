import os
from pathlib import Path

# Repo root: c:\Users\saipr\Desktop\Paytm_redesigned
REPO_ROOT = Path(__file__).resolve().parents[3]
KNOWLEDGE_BASE_DIR = Path(
    os.getenv("KNOWLEDGE_BASE_DIR", str(REPO_ROOT / "knowledge_base"))
)

MANIFEST_PATH = KNOWLEDGE_BASE_DIR / "sources_manifest.json"
RAW_DIR = KNOWLEDGE_BASE_DIR / "raw"
FAQS_DIR = RAW_DIR / "faqs"
PLATFORM_POLICIES_DIR = RAW_DIR / "platform_policies"
LENDER_POLICIES_DIR = RAW_DIR / "lender_policies"
RBI_REGULATIONS_DIR = RAW_DIR / "rbi_regulations"

REFERENCE_ONLY_DIR = KNOWLEDGE_BASE_DIR / "reference_only"
HISTORICAL_ARCHIVE_DIR = KNOWLEDGE_BASE_DIR / "historical_archive"
EXCLUDED_DIR = KNOWLEDGE_BASE_DIR / "excluded"

PROCESSED_DOCS_DIR = KNOWLEDGE_BASE_DIR / "processed" / "documents"
PROCESSED_CHUNKS_DIR = KNOWLEDGE_BASE_DIR / "processed" / "chunks"

INDEXES_DIR = KNOWLEDGE_BASE_DIR / "indexes"
CHROMA_DIR = INDEXES_DIR / "chroma"
BM25_DIR = INDEXES_DIR / "bm25"

EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "BAAI/bge-small-en-v1.5").strip()
EMBEDDING_MODEL_VERSION = os.getenv("EMBEDDING_MODEL_VERSION", "1.5").strip()

CHUNK_TARGET_TOKENS = int(os.getenv("CHUNK_TARGET_TOKENS", "450"))
CHUNK_OVERLAP_TOKENS = int(os.getenv("CHUNK_OVERLAP_TOKENS", "70"))

DENSE_TOP_K = int(os.getenv("DENSE_TOP_K", "10"))
SPARSE_TOP_K = int(os.getenv("SPARSE_TOP_K", "10"))
FINAL_TOP_K = int(os.getenv("FINAL_TOP_K", "5"))
RRF_K = int(os.getenv("RRF_K", "60"))

RAG_ADMIN_KEY = os.getenv("RAG_ADMIN_KEY", "finpath-dev-admin").strip()

ACTIVE_COLLECTIONS = [
    "platform_knowledge",
    "lender_policies",
    "regulatory_knowledge",
    "customer_faqs",
]
CUSTOMER_OFFER_COLLECTION = "customer_offer_kfs"
REFERENCE_COLLECTION = "reference_kfs_templates"
ALL_COLLECTIONS = ACTIVE_COLLECTIONS + [CUSTOMER_OFFER_COLLECTION, REFERENCE_COLLECTION]

DEMO_DATA_DIR = REPO_ROOT / "demo_data"
DEMO_KFS_DIR = REPO_ROOT / "demo_kfs"
