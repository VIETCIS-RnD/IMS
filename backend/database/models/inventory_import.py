from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, Integer, BigInteger, ForeignKey
from typing import List, Optional, TYPE_CHECKING
from datetime import datetime
from .base import BaseModel

if TYPE_CHECKING:
    from .work_shift import WorkShift
    from .supplier import Supplier
    from .branch import Branch
    from .vehicle import Vehicle
    from .import_detail import ImportDetail
    from .import_detail_compartment import ImportDetailCompartment
    from .file import File


class InventoryImport(BaseModel):
    """Model cho bảng InventoryImport - Thông tin tổng quan về một lần nhập kho"""

    __tablename__ = "inventory_imports"

    voucher_date: Mapped[datetime] = mapped_column(DateTime)
    trans_type: Mapped[int] = mapped_column(Integer)
    work_shift_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("work_shifts.id"), index=True
    )
    supplier_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("suppliers.id"), index=True
    )
    branch_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("branches.id"), index=True
    )
    vehicle_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("vehicles.id"), index=True
    )
    note: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    import_no: Mapped[int] = mapped_column(Integer, index=True)
    import_code: Mapped[str] = mapped_column(String(50), index=True)
    import_date: Mapped[datetime] = mapped_column(DateTime, index=True)
    source_product: Mapped[int] = mapped_column(Integer)

    # Relationships
    work_shift: Mapped["WorkShift"] = relationship(
        "WorkShift", back_populates="inventory_imports"
    )
    supplier: Mapped["Supplier"] = relationship(
        "Supplier", back_populates="inventory_imports"
    )
    branch: Mapped["Branch"] = relationship(
        "Branch", back_populates="inventory_imports"
    )
    vehicle: Mapped["Vehicle"] = relationship(
        "Vehicle", back_populates="inventory_imports"
    )
    import_details: Mapped[List["ImportDetail"]] = relationship(
        "ImportDetail", back_populates="inventory_import"
    )
    import_detail_compartments: Mapped[List["ImportDetailCompartment"]] = relationship(
        "ImportDetailCompartment", back_populates="inventory_import"
    )
    files: Mapped[List["File"]] = relationship(
        "File", back_populates="inventory_import"
    )
