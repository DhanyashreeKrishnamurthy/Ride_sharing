import numpy as np
import time
import uuid
from typing import List, Dict, Optional

def generate_shadow_requests(real_requests: List[Dict], 
                            event: Optional[Dict] = None, 
                            k: int = 30) -> List[Dict]:
    """
    Optimized shadow request generation using vectorized operations.
    """
    if not real_requests:
        return []
    
    k = min(k, 50)  # Performance limit
    
    shadows = []
    
    # Extract origin coordinates
    origins = np.array([[r["origin"]["lat"], r["origin"]["lng"]] 
                       for r in real_requests])
    
    # Generate all noise at once
    num_shadows = k * len(real_requests)
    noise = np.random.normal(0, 0.004, size=(num_shadows, 2))
    
    weight = 1.0
    if event:
        weight *= event.get("multiplier", 1.5)
    
    current_time = time.time()
    for i in range(k):
        start_idx = i * len(real_requests)
        end_idx = start_idx + len(real_requests)
        
        noisy_coords = origins + noise[start_idx:end_idx]
        
        for j, coord in enumerate(noisy_coords):
            shadows.append({
                "id": f"shadow-{current_time}-{i}-{j}",
                "origin": {
                    "lat": float(coord[0]),
                    "lng": float(coord[1])
                },
                "timestamp": current_time,
                "weight": weight
            })
    
    return shadows