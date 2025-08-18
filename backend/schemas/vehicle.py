from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class VehicleCompartmentCreate(BaseModel):
    slot_number: int
    capacity: float


class VehicleCompartmentResponse(BaseModel):
    id: int
    vehicle_id: int
    slot_number: int
    capacity: float
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VehicleCreate(BaseModel):
    driver_name: Optional[str] = None
    license_plate: str
    vehicle_type: int
    barem_deadline: Optional[datetime] = None
    compartments: List[VehicleCompartmentCreate] = []


class VehicleUpdate(BaseModel):
    driver_name: Optional[str] = None
    license_plate: Optional[str] = None
    vehicle_type: Optional[int] = None
    barem_deadline: Optional[datetime] = None
    compartments: Optional[List[VehicleCompartmentCreate]] = None


class VehicleResponse(BaseModel):
    id: int
    driver_name: Optional[str] = None
    license_plate: str
    vehicle_type: int
    status: int
    barem_deadline: Optional[datetime] = None
    vehicle_compartments: List[VehicleCompartmentResponse] = []
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VehicleUpdateResponse(BaseModel):
    id: int
    driver_name: Optional[str] = None
    license_plate: str
    vehicle_type: int
    status: int
    barem_deadline: Optional[datetime] = None
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedVehicleResponse(BaseModel):
    data: list[VehicleResponse]
    total: int
    page: int
    page_size: int
