from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from database.models import InventoryExport, Vehicle, VehicleCompartment, WorkShift, Branch, ExportDetail, MagneticCard
from schemas import InventoryExportCreate, InventoryExportUpdate, PaginatedInventoryExportResponse, InventoryExportResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global
from datetime import datetime


class InventoryExportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_inventory_exports(self, page: int = 1, page_size: int = 10, search: Optional[str] = None, 
                                       work_shift_id: Optional[int] = None, vehicle_id: Optional[int] = None) -> PaginatedInventoryExportResponse:
        """Lấy tất cả inventory exports với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(InventoryExport)
            
            # Thêm filters
            if search:
                like = f"%{search}%"
                query = query.filter(InventoryExport.export_code.ilike(like))
            
            if work_shift_id:
                query = query.filter(InventoryExport.work_shift_id == work_shift_id)
            
            if vehicle_id:
                query = query.filter(InventoryExport.vehicle_id == vehicle_id)
            
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results with eager loading
            query = query.order_by(InventoryExport.id.desc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            inventory_exports = result.scalars().all()
            
            # Eager load related data for each export
            for export in inventory_exports:
                await self._load_export_related_data(session, export)
            
            return PaginatedInventoryExportResponse(
                data=[InventoryExportResponse.model_validate(export) for export in inventory_exports],
                total=total,
                page=page,
                page_size=page_size
            )

    async def get_inventory_export_by_id(self, export_id: int) -> Optional[InventoryExport]:
        """Lấy inventory export theo ID với eager loading"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(InventoryExport).filter(InventoryExport.id == export_id)
            )
            export = result.scalar_one_or_none()
            
            if export:
                await self._load_export_related_data(session, export)
            
            return export

    async def _load_export_related_data(self, session, export: InventoryExport):
        """Eager load related data cho inventory export"""
        # Lấy thông tin xe
        vehicle_result = await session.execute(
            select(Vehicle).filter(Vehicle.id == export.vehicle_id)
        )
        export.vehicle = vehicle_result.scalar_one_or_none()
        
        # Lấy thông tin thẻ từ
        magnetic_card_result = await session.execute(
            select(MagneticCard).filter(MagneticCard.id == export.magnetic_card_id)
        )
        export.magnetic_card = magnetic_card_result.scalar_one_or_none()
        
        # Lấy export details
        details_result = await session.execute(
            select(ExportDetail)
            .filter(ExportDetail.inventory_export_id == export.id)
            .order_by(ExportDetail.order_no)
        )
        export.export_details = details_result.scalars().all()

    async def create_inventory_export(self, export_data: InventoryExportCreate) -> InventoryExport:
        """Tạo inventory export mới"""
        async with TenantSession(bind=engine) as session:
            # Kiểm tra xe có tồn tại không
            vehicle_result = await session.execute(
                select(Vehicle).filter(Vehicle.id == export_data.vehicle_id)
            )
            vehicle = vehicle_result.scalar_one_or_none()
            if not vehicle:
                raise ValueError(f"Vehicle with ID {export_data.vehicle_id} not found")
            
            # Kiểm tra work shift có tồn tại không
            work_shift_result = await session.execute(
                select(WorkShift).filter(WorkShift.id == export_data.work_shift_id)
            )
            work_shift = work_shift_result.scalar_one_or_none()
            if not work_shift:
                raise ValueError(f"Work shift with ID {export_data.work_shift_id} not found")
            
            # Kiểm tra branch có tồn tại không
            branch_result = await session.execute(
                select(Branch).filter(Branch.id == export_data.branch_id)
            )
            branch = branch_result.scalar_one_or_none()
            if not branch:
                raise ValueError(f"Branch with ID {export_data.branch_id} not found")
            
            # Kiểm tra magnetic card có tồn tại không
            magnetic_card_result = await session.execute(
                select(MagneticCard).filter(MagneticCard.id == export_data.magnetic_card_id)
            )
            magnetic_card = magnetic_card_result.scalar_one_or_none()
            if not magnetic_card:
                raise ValueError(f"Magnetic card with ID {export_data.magnetic_card_id} not found")
            
            new_export = InventoryExport(
                work_shift_id=export_data.work_shift_id,
                branch_id=export_data.branch_id,
                vehicle_id=export_data.vehicle_id,
                magnetic_card_id=export_data.magnetic_card_id,
                export_date=export_data.export_date,
                export_code=export_data.export_code,
                trans_type=export_data.trans_type
            )
            session.add(new_export)
            await session.commit()
            await session.refresh(new_export)
            
            # Tạo export details nếu có
            if hasattr(export_data, 'export_details') and export_data.export_details:
                for detail_data in export_data.export_details:
                    new_detail = ExportDetail(
                        inventory_export_id=new_export.id,
                        product_id=detail_data.product_id,
                        customer_id=detail_data.customer_id,
                        pump_id=detail_data.pump_id,
                        compartment_id=detail_data.compartment_id,

                        quantity=detail_data.quantity,
                        quantity_actual=detail_data.quantity_actual,
                        temperature=detail_data.temperature,
                        acc_before=detail_data.acc_before,
                        acc_after=detail_data.acc_after,
                        start_time=detail_data.start_time,
                        finish_time=detail_data.finish_time,
                        order_no=detail_data.order_no,
                        status=detail_data.status
                    )
                    session.add(new_detail)
                
                await session.commit()
            
            return new_export

    async def update_inventory_export(self, export_id: int, export_data: InventoryExportUpdate) -> Optional[InventoryExport]:
        """Cập nhật inventory export"""
        async with TenantSession(bind=engine) as session:
            export = await self.get_inventory_export_by_id(export_id)
            if not export:
                return None
            
            # Cập nhật các trường
            if export_data.work_shift_id is not None:
                export.work_shift_id = export_data.work_shift_id
            if export_data.branch_id is not None:
                export.branch_id = export_data.branch_id
            if export_data.vehicle_id is not None:
                export.vehicle_id = export_data.vehicle_id
            if export_data.magnetic_card_id is not None:
                export.magnetic_card_id = export_data.magnetic_card_id
            if export_data.export_date is not None:
                export.export_date = export_data.export_date
            if export_data.export_code is not None:
                export.export_code = export_data.export_code
            if export_data.trans_type is not None:
                export.trans_type = export_data.trans_type
            
            await session.commit()
            await session.refresh(export)
            return export

    async def delete_inventory_export(self, export_id: int) -> bool:
        """Xóa inventory export"""
        async with TenantSession(bind=engine) as session:
            export = await self.get_inventory_export_by_id(export_id)
            if not export:
                return False
            await session.delete(export)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_inventory_exports_for(self, current_user_id: int, page: int = 1, page_size: int = 10, 
                                           search: Optional[str] = None, work_shift_id: Optional[int] = None, 
                                           vehicle_id: Optional[int] = None) -> PaginatedInventoryExportResponse:
        """Get all inventory exports with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "view")
        
        async with TenantSession(bind=engine) as session:
            return await self.get_all_inventory_exports(page, page_size, search, work_shift_id, vehicle_id)

    async def get_inventory_export_for(self, current_user_id: int, export_id: int) -> InventoryExportResponse:
        """Get inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "view")
        
        async with TenantSession(bind=engine) as session:
            export = await self.get_inventory_export_by_id(export_id)
            if not export:
                raise ValueError(f"Inventory export with ID {export_id} not found")
            return InventoryExportResponse.model_validate(export)



    async def create_inventory_export_for(self, current_user_id: int, export_data: InventoryExportCreate) -> InventoryExportResponse:
        """Create inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "create")
        
        async with TenantSession(bind=engine) as session:
            export = await self.create_inventory_export(export_data)
            return InventoryExportResponse.model_validate(export)

    async def update_inventory_export_for(self, current_user_id: int, export_id: int, export_data: InventoryExportUpdate) -> InventoryExportResponse:
        """Update inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "update")
        
        async with TenantSession(bind=engine) as session:
            export = await self.update_inventory_export(export_id, export_data)
            if not export:
                raise ValueError(f"Inventory export with ID {export_id} not found")
            return InventoryExportResponse.model_validate(export)

    async def delete_inventory_export_for(self, current_user_id: int, export_id: int) -> bool:
        """Delete inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "delete")
        
        async with TenantSession(bind=engine) as session:
            return await self.delete_inventory_export(export_id)
