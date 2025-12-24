from fastapi import APIRouter
from app.database import matches_col

router = APIRouter()

@router.get("/summary")
def analytics_summary():
    matches = list(matches_col.find())

    if not matches:
        return {"message": "No matches yet"}

    total_matches = len(matches)
    avg_cost = sum(m.get("cost", 0) for m in matches) / total_matches

    return {
        "total_matches": total_matches,
        "average_cost": avg_cost,
        "note": "Analytics computed from persisted matches"
    }
