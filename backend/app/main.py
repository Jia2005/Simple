import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import APP_NAME, CORS_ORIGINS
from app.core.database import init_db
from app.api import health, ai, documents, loans, insurance, payments, v1, rag, offers, loanmitra

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

app = FastAPI(
    title=APP_NAME,
    version="0.2.0",
    description="Backend APIs for the Paytm-style hackathon demo. Financial actions are simulated.",
)

allow_all = CORS_ORIGINS == ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all else CORS_ORIGINS,
    allow_credentials=not allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(health.router)
app.include_router(ai.router)
app.include_router(documents.router)
app.include_router(loans.router)
app.include_router(insurance.router)
app.include_router(payments.router)
app.include_router(v1.router)
app.include_router(rag.router)
app.include_router(offers.router)
app.include_router(loanmitra.router)


@app.get("/")
def root():
    return {"message": "Paytm Demo API is running", "docs": "/docs", "health": "/health"}
