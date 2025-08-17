from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, Integer, BigInteger, ForeignKey
from typing import List
from datetime import datetime
from .base import BaseModel
from models.work_shift import WorkShift
from models.supplier import Supplier
from models.branch import Branch
from models.vehicle import Vehicle
from models.import_detail import ImportDetail


class InventoryImport(BaseModel):
    """Model cho bảng InventoryImport - Thông tin tổng quan về một lần nhập kho"""
    __tablename__ = "inventory_imports"
    
    voucher_date: Mapped[datetime] = mapped_column(DateTime)
    trans_type: Mapped[int] = mapped_column(Integer)
    work_shift_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("work_shifts.id"))
    supplier_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("suppliers.id"))
    branch_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("branches.id"))
    files: Mapped[str] = mapped_column(String(1000), nullable=True)
    vehicle_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("vehicles.id"))
    note: Mapped[str] = mapped_column(String(300), nullable=True)
    import_no: Mapped[int] = mapped_column(Integer)
    import_date: Mapped[datetime] = mapped_column(DateTime)
    source_product: Mapped[int] = mapped_column(Integer)
    
    # Relationships
    work_shift: Mapped["WorkShift"] = relationship("WorkShift", back_populates="inventory_imports")
    supplier: Mapped["Supplier"] = relationship("Supplier", back_populates="inventory_imports")
    branch: Mapped["Branch"] = relationship("Branch", back_populates="inventory_imports")
    vehicle: Mapped["Vehicle"] = relationship("Vehicle", back_populates="inventory_imports")
    import_details: Mapped[List["ImportDetail"]] = relationship("ImportDetail", back_populates="inventory_import")
