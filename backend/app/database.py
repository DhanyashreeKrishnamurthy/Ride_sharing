from pymongo import MongoClient
from bson import ObjectId



client = MongoClient(MONGO_URI)
db = client["anticipatory_matching"]

requests_col = db["requests"]
drivers_col = db["drivers"]
matches_col = db["matches"]
metrics_col = db["metrics"]
synthetic_col = db["synthetic_requests"]


def serialize_doc(doc):
    """Convert MongoDB document to JSON-serializable dict"""
    if not doc:
        return doc
    doc = dict(doc)
    if "_id" in doc and isinstance(doc["_id"], ObjectId):
        doc["_id"] = str(doc["_id"])
    return doc

def serialize_any(obj):
    """
    Recursively serialize MongoDB objects to JSON-safe format.
    Handles ObjectId, datetime, and nested structures.
    """
    from bson import ObjectId
    from datetime import datetime
    
    if isinstance(obj, ObjectId):
        return str(obj)
    elif isinstance(obj, datetime):
        return obj.isoformat()
    elif isinstance(obj, dict):
        return {k: serialize_any(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [serialize_any(item) for item in obj]
    else:
        return obj