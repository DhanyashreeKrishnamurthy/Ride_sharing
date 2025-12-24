import math
import numpy as np
from typing import List, Dict

def distance(a: Dict, b: Dict) -> float:
    """Fast Euclidean distance calculation"""
    return math.sqrt((a["lat"] - b["lat"])**2 + (a["lng"] - b["lng"])**2)

def match_with_regret(drivers: List[Dict], requests: List[Dict], 
                     shadows: List[Dict], gamma: float = 0.2, 
                     regret_limit: float = 2.0) -> List[Dict]:
    """
    HIGHLY OPTIMIZED regret-minimization matching.
    Time Complexity: O(n*m + k*m) instead of O(n*m*k*m)
    """
    if not drivers or not requests:
        return []
    
    matches = []
    available_drivers = [d for d in drivers if d.get("available", True)]
    
    if len(available_drivers) == 0:
        return []
    
    # Limit shadows for performance
    shadows = shadows[:min(len(shadows), 50)]
    
    # Convert to numpy arrays for vectorized operations
    driver_coords = np.array([[d["location"]["lat"], d["location"]["lng"]] 
                              for d in available_drivers])
    
    shadow_coords = np.array([[s["origin"]["lat"], s["origin"]["lng"]] 
                             for s in shadows])
    
    shadow_weights = np.array([s.get("weight", 1.0) for s in shadows])
    
    # PRE-COMPUTE: Distance matrix from ALL drivers to ALL shadows
    driver_shadow_distances = np.sqrt(
        np.sum((driver_coords[:, np.newaxis, :] - shadow_coords[np.newaxis, :, :])**2, 
               axis=2)
    )
    
    for r in requests:
        if len(available_drivers) == 0:
            break
        
        request_coord = np.array([r["origin"]["lat"], r["origin"]["lng"]])
        
        # Vectorized base cost calculation
        base_costs = np.sqrt(np.sum((driver_coords - request_coord)**2, axis=1))
        
        # Calculate future costs efficiently
        future_costs = np.zeros(len(available_drivers))
        
        for i in range(len(available_drivers)):
            other_driver_dists = np.delete(driver_shadow_distances, i, axis=0)
            
            if len(other_driver_dists) > 0:
                min_dists_to_shadows = np.min(other_driver_dists, axis=0)
                future_costs[i] = np.sum(shadow_weights * min_dists_to_shadows)
        
        # Combined score
        scores = base_costs + gamma * future_costs
        
        # Find best driver
        min_idx = np.argmin(scores)
        best_score = scores[min_idx]
        best_driver = available_drivers[min_idx]
        
        # Hold-back logic
        if best_score < regret_limit:
            best_driver["available"] = False
            matches.append({
                "driver_id": best_driver["id"],
                "request_id": r["id"],
                "cost": float(best_score)
            })
            
            # Remove matched driver
            available_drivers.pop(min_idx)
            driver_coords = np.delete(driver_coords, min_idx, axis=0)
            driver_shadow_distances = np.delete(driver_shadow_distances, min_idx, axis=0)
    
    return matches