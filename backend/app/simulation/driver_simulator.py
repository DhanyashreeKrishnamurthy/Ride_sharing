import random
import uuid

def generate_drivers(n=20, center=(12.9716, 77.5946)):
    drivers = []

    for _ in range(n):
        drivers.append({
            "id": str(uuid.uuid4()),
            "location": {
                "lat": center[0] + random.uniform(-0.03, 0.03),
                "lng": center[1] + random.uniform(-0.03, 0.03)
            },
            "available": True
        })

    return drivers
