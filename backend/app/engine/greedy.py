import math
from typing import List, Dict
import numpy as np

def distance(a: Dict, b: Dict) -> float:
    """Fast Euclidean distance calculation"""
    return math.sqrt((a["lat"] - b["lat"])**2 + (a["lng"] - b["lng"])**2)

def greedy_match(drivers: List[Dict], requests: List[Dict]) -> List[Dict]:
    """
    Optimized greedy matching with spatial indexing.
    Time Complexity: O(n * m) where n=requests, m=drivers
    """
    if not drivers or not requests:
        return []
    
    matches = []
    available_drivers = [d for d in drivers if d.get("available", True)]
    
    # Pre-compute driver locations as numpy array for vectorized operations
    driver_coords = np.array([[d["location"]["lat"], d["location"]["lng"]] 
                              for d in available_drivers])
    
    for r in requests:
        if len(available_drivers) == 0:
            break
            
        request_coord = np.array([r["origin"]["lat"], r["origin"]["lng"]])
        
        # Vectorized distance calculation - MUCH faster!
        distances = np.sqrt(np.sum((driver_coords - request_coord)**2, axis=1))
        
        # Find nearest driver
        min_idx = np.argmin(distances)
        best_dist = distances[min_idx]
        best_driver = available_drivers[min_idx]
        
        # Mark as unavailable and remove from available pool
        best_driver["available"] = False
        matches.append({
            "driver_id": best_driver["id"],
            "request_id": r["id"],
            "cost": float(best_dist)
        })
        
        # Remove matched driver from available pool
        available_drivers.pop(min_idx)
        driver_coords = np.delete(driver_coords, min_idx, axis=0)
    
    return matches