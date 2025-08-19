from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import (
    DateTime,
    Numeric,
    Integer,
    BigInteger,
    ForeignKey,
    String,
    Identity,
)
from typing import Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .inventory_export import InventoryExport
    from .product import Product
    from .customer import Customer
    from .pump import Pump
    from .vehicle_compartment import VehicleCompartment


class ExportDetail(BaseModel):
    """Model cho bảng ExportDetail - Chi tiết của một lần xuất kho"""

    __tablename__ = "export_details"

    inventory_export_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("inventory_exports.id"), index=True
    )
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("products.id"), index=True
    )
    customer_id: Mapped[Optional[int]] = mapped_column(
        BigInteger, ForeignKey("customers.id"), nullable=True, index=True
    )
    pump_id: Mapped[Optional[int]] = mapped_column(
        BigInteger, ForeignKey("pumps.id"), nullable=True, index=True
    )
    compartment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicle_compartments.id"), index=True
    )
    quantity: Mapped[float] = mapped_column(Numeric(10, 2))
    seal: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    seal_sample: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    quantity_actual: Mapped[Optional[float]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    temperature: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    acc_before: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    acc_after: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    start_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    finish_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    order_no: Mapped[int] = mapped_column(BigInteger, Identity(), autoincrement=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False)

    # Relationships
    inventory_export: Mapped["InventoryExport"] = relationship(
        "InventoryExport", back_populates="export_details"
    )
    product: Mapped["Product"] = relationship(
        "Product", back_populates="export_details"
    )
    customer: Mapped[Optional["Customer"]] = relationship(
        "Customer", back_populates="export_details"
    )
    pump: Mapped[Optional["Pump"]] = relationship(
        "Pump", back_populates="export_details"
    )
    compartment: Mapped["VehicleCompartment"] = relationship(
        "VehicleCompartment", back_populates="export_details"
    )
