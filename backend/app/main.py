from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import ingest, match, analytics

app = FastAPI(
    title="Anticipatory Streaming Matching System",
    version="1.0"
)
origins = [
    "http://localhost:3000",
]

# ✅ SAFE + WORKING CORS CONFIG
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # allow all during development
    allow_credentials=False,      # MUST be False with "*"
    allow_methods=["*"],          # GET, POST, OPTIONS, etc.
    allow_headers=["*"],          # Content-Type, Authorization, etc.
)

app.include_router(ingest.router, prefix="/ingest")
app.include_router(match.router, prefix="/match")
app.include_router(analytics.router, prefix="/analytics")

@app.get("/")
def root():
    return {"status": "Backend running"}
