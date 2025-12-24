from fastapi import APIRouter, HTTPException
from app.database import requests_col, drivers_col, matches_col
from app.engine.greedy import greedy_match
from app.engine.shadow_generator import generate_shadow_requests
from app.engine.regret_matching import match_with_regret
import time
from bson import ObjectId

router = APIRouter()

def serialize_doc(doc):
    """Convert MongoDB document to JSON-safe format"""
    if isinstance(doc, dict):
        return {k: serialize_doc(v) for k, v in doc.items() if k != '_id'}
    elif isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    elif isinstance(doc, ObjectId):
        return str(doc)
    else:
        return doc

@router.post("/run")
def run_matching(mode: str = "regret"):
    """
    Optimized matching endpoint with proper serialization.
    Returns matches with arrows visible in frontend.
    """
    start_time = time.time()
    
    try:
        # 1. Load recent unmatched data
        requests_raw = list(requests_col.find().limit(100))
        drivers_raw = list(drivers_col.find({"available": True}).limit(200))
        
        # Serialize documents (remove _id)
        requests = [serialize_doc(r) for r in requests_raw]
        drivers = [serialize_doc(d) for d in drivers_raw]
        
        if not requests or not drivers:
            return {
                "mode": mode,
                "matches": [], 
                "num_matches": 0,
                "message": "No requests or drivers available",
                "computation_time_ms": 0
            }
        
        print(f"Matching {len(requests)} requests with {len(drivers)} drivers using {mode} mode")
        
        # 2. Generate shadows efficiently
        shadow_start = time.time()
        shadows = generate_shadow_requests(requests, k=30)
        shadow_time = time.time() - shadow_start
        
        # 3. Run optimized matcher
        match_start = time.time()
        if mode == "greedy":
            matches = greedy_match(drivers, requests)
        else:
            matches = match_with_regret(drivers, requests, shadows, gamma=0.2)
        match_time = time.time() - match_start
        
        print(f"Generated {len(matches)} matches in {match_time*1000:.2f}ms")
        
        # 4. Persist matches if any
        if matches:
            # Store in database
            matches_col.insert_many([m.copy() for m in matches])
            
            # Update driver availability in database
            matched_driver_ids = [m['driver_id'] for m in matches]
            drivers_col.update_many(
                {"id": {"$in": matched_driver_ids}},
                {"$set": {"available": False}}
            )
        
        # 5. Clean response with serialization
        total_time = time.time() - start_time
        
        response = {
            "mode": mode,
            "matches": serialize_doc(matches),
            "num_matches": len(matches),
            "performance": {
                "total_time_ms": round(total_time * 1000, 2),
                "shadow_generation_ms": round(shadow_time * 1000, 2),
                "matching_ms": round(match_time * 1000, 2),
                "num_requests": len(requests),
                "num_drivers": len(drivers),
                "num_shadows": len(shadows)
            }
        }
        
        print(f"Returning {len(matches)} matches to frontend")
        return response
        
    except Exception as e:
        print(f"Matching error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Matching failed: {str(e)}")


@router.get("/status")
def get_match_status():
    """Get current matching system status"""
    try:
        total_requests = requests_col.count_documents({})
        total_drivers = drivers_col.count_documents({})
        available_drivers = drivers_col.count_documents({"available": True})
        total_matches = matches_col.count_documents({})
        
        return {
            "total_requests": total_requests,
            "total_drivers": total_drivers,
            "available_drivers": available_drivers,
            "total_matches": total_matches,
            "status": "operational"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/reset")
def reset_all_data():
    """Reset all data for fresh start"""
    try:
        requests_col.delete_many({})
        drivers_col.delete_many({})
        matches_col.delete_many({})
        
        return {
            "message": "All data cleared successfully",
            "status": "reset_complete"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))