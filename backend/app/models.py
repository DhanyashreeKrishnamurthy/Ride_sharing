from pydantic import BaseModel
from typing import Optional
import time

class Location(BaseModel):
    lat: float
    lng: float

class RideRequest(BaseModel):
    id: str
    origin: Location
    destination: Location
    timestamp: float = time.time()

class Driver(BaseModel):
    id: str
    location: Location
    available: bool = True

class MatchResult(BaseModel):
    driver_id: str
    request_id: str
    cost: float
