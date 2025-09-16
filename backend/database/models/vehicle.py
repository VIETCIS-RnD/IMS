from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, Integer
from typing import List, Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_import import InventoryImport
    from .inventory_export import InventoryExport
    from .vehicle_compartment import VehicleCompartment
    from .import_detail_compartment import ImportDetailCompartment


class Vehicle(BaseModel):
    """Model cho bảng Vehicle - Lưu trữ thông tin về các phương tiện vận chuyển"""

    __tablename__ = "vehicles"

    driver_name: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    license_plate: Mapped[str] = mapped_column(String(30), index=True)
    vehicle_type: Mapped[int] = mapped_column(Integer)
    barem_deadline: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    status: Mapped[int] = mapped_column(Integer, index=True)

    # Relationships
    inventory_imports: Mapped[List["InventoryImport"]] = relationship(
        "InventoryImport", back_populates="vehicle"
    )
    inventory_exports: Mapped[List["InventoryExport"]] = relationship(
        "InventoryExport", back_populates="vehicle"
    )
    vehicle_compartments: Mapped[List["VehicleCompartment"]] = relationship(
        "VehicleCompartment", back_populates="vehicle"
    )
    import_detail_compartments: Mapped[List["ImportDetailCompartment"]] = relationship(
        "ImportDetailCompartment", back_populates="vehicle"
    )
