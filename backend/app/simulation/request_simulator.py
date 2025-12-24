import random
import uuid
import time

def generate_requests(n=10, center=(12.9716, 77.5946)):
    requests = []

    for _ in range(n):
        requests.append({
            "id": str(uuid.uuid4()),
            "origin": {
                "lat": center[0] + random.uniform(-0.02, 0.02),
                "lng": center[1] + random.uniform(-0.02, 0.02)
            },
            "destination": {
                "lat": center[0] + random.uniform(-0.05, 0.05),
                "lng": center[1] + random.uniform(-0.05, 0.05)
            },
            "timestamp": time.time()
        })

    return requests
