from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, BigInteger, ForeignKey
from typing import TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .vehicle_compartment import VehicleCompartment
    from .vehicle import Vehicle
    from .inventory_import import InventoryImport


class ImportDetailCompartment(BaseModel):
    """Model cho bảng ImportDetailCompartment - Chi tiết về các khoang xe trong một lần nhập kho"""

    __tablename__ = "import_detail_compartments"

    inventory_import_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("inventory_imports.id"), index=True
    )
    compartment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicle_compartments.id"), index=True
    )
    vehicle_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicles.id"), index=True
    )
    quantity: Mapped[float] = mapped_column(Numeric(23, 2))

    # Relationships
    compartment: Mapped["VehicleCompartment"] = relationship(
        "VehicleCompartment", back_populates="import_detail_compartments"
    )
    vehicle: Mapped["Vehicle"] = relationship(
        "Vehicle", back_populates="import_detail_compartments"
    )
    inventory_import: Mapped["InventoryImport"] = relationship(
        "InventoryImport", back_populates="import_detail_compartments"
    )
