from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Supplier
from schemas import (
    SupplierCreate,
    SupplierUpdate,
    PaginatedSupplierResponse,
    SupplierResponse,
)
from typing import Optional
from .rbac_helper import ensure_permission_global


class SupplierService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_suppliers_list(
        self, search: Optional[str] = None
    ) -> list[SupplierResponse]:
        """Lấy tất cả suppliers cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Supplier)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Supplier.supplier_code.ilike(like))
                | (Supplier.supplier_name.ilike(like))
                | (Supplier.tax_code.ilike(like))
                | (Supplier.address.ilike(like))
            )

        query = query.order_by(Supplier.id.asc())
        result = await self.db.execute(query)
        suppliers = result.scalars().all()

        return [SupplierResponse.model_validate(supplier) for supplier in suppliers]

    async def get_all_suppliers(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedSupplierResponse:
        """Lấy tất cả suppliers với phân trang và tìm kiếm"""
        query = select(Supplier)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Supplier.supplier_code.ilike(like))
                | (Supplier.supplier_name.ilike(like))
                | (Supplier.tax_code.ilike(like))
                | (Supplier.address.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Supplier.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        suppliers = result.scalars().all()

        return PaginatedSupplierResponse(
            data=[SupplierResponse.model_validate(supplier) for supplier in suppliers],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_supplier_by_id(self, supplier_id: int) -> Optional[Supplier]:
        """Lấy supplier theo ID"""
        result = await self.db.execute(
            select(Supplier).filter(Supplier.id == supplier_id)
        )
        return result.scalar_one_or_none()

    async def create_supplier(self, supplier_data: SupplierCreate) -> Supplier:
        """Tạo supplier mới"""
        new_supplier = Supplier(
            supplier_code=supplier_data.supplier_code,
            supplier_name=supplier_data.supplier_name,
            tax_code=supplier_data.tax_code,
            address=supplier_data.address,
        )
        self.db.add(new_supplier)
        await self.db.commit()
        await self.db.refresh(new_supplier)
        return new_supplier

    async def update_supplier(
        self, supplier_id: int, supplier_data: SupplierUpdate
    ) -> Optional[Supplier]:
        """Cập nhật supplier"""
        # Lấy supplier trong cùng session
        result = await self.db.execute(
            select(Supplier).filter(Supplier.id == supplier_id)
        )
        supplier = result.scalar_one_or_none()
        if not supplier:
            return None
        if supplier_data.supplier_code is not None:
            supplier.supplier_code = supplier_data.supplier_code
        if supplier_data.supplier_name is not None:
            supplier.supplier_name = supplier_data.supplier_name
        if supplier_data.tax_code is not None:
            supplier.tax_code = supplier_data.tax_code
        if supplier_data.address is not None:
            supplier.address = supplier_data.address
        await self.db.commit()
        await self.db.refresh(supplier)
        return supplier

    async def delete_supplier(self, supplier_id: int) -> bool:
        """Xóa supplier"""
        # Lấy supplier trong cùng session
        result = await self.db.execute(
            select(Supplier).filter(Supplier.id == supplier_id)
        )
        supplier = result.scalar_one_or_none()
        if not supplier:
            return False
        await self.db.delete(supplier)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_suppliers_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedSupplierResponse:
        """Get all suppliers with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "view")
        return await self.get_all_suppliers(page, page_size, search)

    async def get_supplier_by_id_for(
        self, current_user_id: int, supplier_id: int
    ) -> Optional[Supplier]:
        """Get supplier by ID with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "view")
        return await self.get_supplier_by_id(supplier_id)

    async def create_supplier_for(
        self, current_user_id: int, supplier_data: SupplierCreate
    ) -> Supplier:
        """Create supplier with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "create")
        return await self.create_supplier(supplier_data)

    async def update_supplier_for(
        self, current_user_id: int, supplier_id: int, supplier_data: SupplierUpdate
    ) -> Optional[Supplier]:
        """Update supplier with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "update")
        return await self.update_supplier(supplier_id, supplier_data)

    async def get_all_suppliers_list_for(
        self, current_user_id: int, search: Optional[str] = None
    ) -> list[SupplierResponse]:
        """Get all suppliers list with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "view")
        return await self.get_all_suppliers_list(search)

    async def delete_supplier_for(self, current_user_id: int, supplier_id: int) -> bool:
        """Delete supplier with permission check"""
        await ensure_permission_global(current_user_id, "supplier", "delete")
        return await self.delete_supplier(supplier_id)
