from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, BigInteger, ForeignKey
from .base import BaseModel
from models.vehicle_compartment import VehicleCompartment
from models.vehicle import Vehicle


class ImportDetailCompartment(BaseModel):
    """Model cho bảng ImportDetailCompartment - Chi tiết về các khoang xe trong một lần nhập kho"""
    __tablename__ = "import_detail_compartments"
    
    compartment_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("vehicle_compartments.id"))
    vehicle_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("vehicles.id"))
    quantity: Mapped[float] = mapped_column(Numeric(10, 2))
    
    # Relationships
    compartment: Mapped["VehicleCompartment"] = relationship("VehicleCompartment", back_populates="import_detail_compartments")
    vehicle: Mapped["Vehicle"] = relationship("Vehicle", back_populates="import_detail_compartments")
