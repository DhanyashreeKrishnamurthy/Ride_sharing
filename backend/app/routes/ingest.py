from fastapi import APIRouter, Response
from app.database import requests_col, drivers_col

router = APIRouter()

# --- CORS Preflight (safe, optional but robust) ---
@router.options("/driver")
def options_driver():
    return Response(status_code=200)

@router.options("/request")
def options_request():
    return Response(status_code=200)

# --- Actual endpoints ---
@router.post("/driver")
def ingest_driver(driver: dict):
    drivers_col.insert_one(driver)
    return {"status": "driver_ingested"}

@router.post("/request")
def ingest_request(req: dict):
    requests_col.insert_one(req)
    return {"status": "request_ingested"}
