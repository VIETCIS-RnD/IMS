from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Numeric, Integer, BigInteger, ForeignKey
from typing import List, TYPE_CHECKING
from .base import BaseModel

if TYPE_CHECKING:
    from .vehicle import Vehicle
    from .import_detail_compartment import ImportDetailCompartment
    from .export_detail import ExportDetail


class VehicleCompartment(BaseModel):
    """Model cho bảng VehicleCompartment - Lưu trữ thông tin về các khoang của phương tiện"""

    __tablename__ = "vehicle_compartments"

    vehicle_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicles.id"), index=True
    )
    slot_number: Mapped[int] = mapped_column(Integer)
    capacity: Mapped[float] = mapped_column(Numeric(23, 2))

    # Relationships
    vehicle: Mapped["Vehicle"] = relationship(
        "Vehicle", back_populates="vehicle_compartments"
    )
    import_detail_compartments: Mapped[List["ImportDetailCompartment"]] = relationship(
        "ImportDetailCompartment", back_populates="compartment"
    )
    export_details: Mapped[List["ExportDetail"]] = relationship(
        "ExportDetail", back_populates="compartment"
    )
