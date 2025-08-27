from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime
from database.models import (
    InventoryExport,
    Vehicle,
    WorkShift,
    Branch,
    ExportDetail,
    MagneticCard,
)
from schemas import (
    InventoryExportCreate,
    InventoryExportUpdate,
    PaginatedInventoryExportResponse,
    InventoryExportResponse,
    InventoryExportUpdateResponse,
)
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class InventoryExportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_inventory_exports_list(
        self,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> List[InventoryExportUpdateResponse]:
        """Lấy tất cả inventory exports cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(InventoryExport)

        # Thêm filters
        if search:
            like = f"%{search}%"
            query = query.filter(InventoryExport.export_code.ilike(like))

        if work_shift_id:
            query = query.filter(InventoryExport.work_shift_id == work_shift_id)

        if vehicle_id:
            query = query.filter(InventoryExport.vehicle_id == vehicle_id)

        query = query.order_by(InventoryExport.id.desc())
        result = await self.db.execute(query)
        inventory_exports = result.scalars().all()

        return [
            InventoryExportUpdateResponse.model_validate(export)
            for export in inventory_exports
        ]

    async def get_all_inventory_exports(
        self,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> PaginatedInventoryExportResponse:
        """Lấy tất cả inventory exports với phân trang và tìm kiếm"""
        query = select(InventoryExport).options(
            selectinload(InventoryExport.vehicle).selectinload(
                Vehicle.vehicle_compartments
            ),
            selectinload(InventoryExport.export_details),
            selectinload(InventoryExport.magnetic_card),
            selectinload(InventoryExport.work_shift),
        )

        # Thêm filters
        if search:
            like = f"%{search}%"
            query = query.filter(InventoryExport.export_code.ilike(like))

        if work_shift_id:
            query = query.filter(InventoryExport.work_shift_id == work_shift_id)

        if vehicle_id:
            query = query.filter(InventoryExport.vehicle_id == vehicle_id)

        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results with eager loading
        query = (
            query.order_by(InventoryExport.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        inventory_exports = result.scalars().all()

        return PaginatedInventoryExportResponse(
            data=[
                InventoryExportResponse.model_validate(export)
                for export in inventory_exports
            ],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_inventory_export_by_id(
        self, export_id: int
    ) -> Optional[InventoryExport]:
        """Lấy inventory export theo ID với eager loading"""
        result = await self.db.execute(
            select(InventoryExport)
            .options(
                selectinload(InventoryExport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryExport.export_details),
                selectinload(InventoryExport.magnetic_card),
                selectinload(InventoryExport.work_shift),
            )
            .filter(InventoryExport.id == export_id)
        )
        return result.scalar_one_or_none()

    async def _get_next_order_number(self, export_date: datetime | str) -> int:
        """Lấy số thứ tự tiếp theo cho ngày xuất kho"""
        # Lấy ngày từ export_date (bỏ qua giờ phút giây)
        if isinstance(export_date, str):
            export_day = datetime.fromisoformat(export_date).date()
        else:
            export_day = export_date.date()

        # Tìm order number lớn nhất trong ngày
        result = await self.db.execute(
            select(InventoryExport.order_no)
            .filter(
                func.date(InventoryExport.export_date) == export_day,
                InventoryExport.order_no.isnot(None),
            )
            .order_by(InventoryExport.order_no.desc())
            .limit(1)
        )
        max_order = result.scalar_one_or_none()

        # Nếu chưa có order nào trong ngày, bắt đầu từ 1
        if max_order is None:
            return 1

        # Nếu đã có, tăng lên 1
        return max_order + 1

    async def _update_vehicle_and_card_status(
        self, vehicle_id: int, magnetic_card_id: int, status: int
    ):
        """Cập nhật trạng thái của vehicle và magnetic_card"""
        # Cập nhật trạng thái vehicle
        vehicle_result = await self.db.execute(
            select(Vehicle).filter(Vehicle.id == vehicle_id)
        )
        vehicle = vehicle_result.scalar_one_or_none()
        if vehicle:
            vehicle.status = status

        # Cập nhật trạng thái magnetic_card
        magnetic_card_result = await self.db.execute(
            select(MagneticCard).filter(MagneticCard.id == magnetic_card_id)
        )
        magnetic_card = magnetic_card_result.scalar_one_or_none()
        if magnetic_card:
            magnetic_card.status = status

    # "For" methods that handle permissions and business logic
    async def get_all_inventory_exports_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
        work_shift_id: Optional[int] = None,
        vehicle_id: Optional[int] = None,
    ) -> PaginatedInventoryExportResponse:
        """Get all inventory exports with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "view")
        return await self.get_all_inventory_exports(
            page, page_size, search, work_shift_id, vehicle_id
        )

    async def get_inventory_export_for(
        self, current_user_id: int, export_id: int
    ) -> InventoryExportResponse:
        """Get inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "view")

        export = await self.get_inventory_export_by_id(export_id)
        if not export:
            raise ValueError(f"Inventory export with ID {export_id} not found")

        return InventoryExportResponse.model_validate(export)

    async def create_inventory_export_for(
        self, current_user_id: int, export_data: InventoryExportCreate
    ) -> InventoryExportUpdateResponse:
        """Create inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "create")

        # Kiểm tra xe có tồn tại không
        vehicle_result = await self.db.execute(
            select(Vehicle).filter(Vehicle.id == export_data.vehicle_id)
        )
        vehicle = vehicle_result.scalar_one_or_none()
        if not vehicle:
            raise ValueError(f"Vehicle with ID {export_data.vehicle_id} not found")

        # Kiểm tra work shift có tồn tại không
        work_shift_result = await self.db.execute(
            select(WorkShift).filter(WorkShift.id == export_data.work_shift_id)
        )
        work_shift = work_shift_result.scalar_one_or_none()
        if not work_shift:
            raise ValueError(
                f"Work shift with ID {export_data.work_shift_id} not found"
            )

        # Kiểm tra branch có tồn tại không
        branch_result = await self.db.execute(
            select(Branch).filter(Branch.id == export_data.branch_id)
        )
        branch = branch_result.scalar_one_or_none()
        if not branch:
            raise ValueError(f"Branch with ID {export_data.branch_id} not found")

        # Kiểm tra magnetic card có tồn tại không
        magnetic_card_result = await self.db.execute(
            select(MagneticCard).filter(MagneticCard.id == export_data.magnetic_card_id)
        )
        magnetic_card = magnetic_card_result.scalar_one_or_none()
        if not magnetic_card:
            raise ValueError(
                f"Magnetic card with ID {export_data.magnetic_card_id} not found"
            )

        # Kiểm tra trạng thái của vehicle và magnetic_card
        if vehicle.status == 0:
            raise ValueError(
                f"Vehicle with ID {export_data.vehicle_id} is already in use"
            )
        if magnetic_card.status == 0:
            raise ValueError(
                f"Magnetic card with ID {export_data.magnetic_card_id} is already in use"
            )

        # Tự động tạo order number cho ngày hiện tại
        order_number = await self._get_next_order_number(export_data.export_date)

        new_export = InventoryExport(
            work_shift_id=export_data.work_shift_id,
            branch_id=export_data.branch_id,
            vehicle_id=export_data.vehicle_id,
            magnetic_card_id=export_data.magnetic_card_id,
            export_date=export_data.export_date,
            export_code=export_data.export_code,
            trans_type=export_data.trans_type,
            order_no=order_number,  # Tự động tạo từ backend
            seal_from=export_data.seal_from,
            seal_to=export_data.seal_to,
            seal_sample_from=export_data.seal_sample_from,
            seal_sample_to=export_data.seal_sample_to,
        )
        self.db.add(new_export)
        await self.db.commit()

        # Auto update daily balance for the export date
        try:
            from .daily_balance_service import DailyBalanceService
            daily_balance_service = DailyBalanceService(self.db)
            await daily_balance_service.update_daily_balance_for_date(
                new_export.export_date.date()
            )
        except Exception as e:
            # Log error but don't fail the export
            print(f"Warning: Failed to update daily balance: {e}")

        await self.db.refresh(new_export)

        # Cập nhật trạng thái vehicle và magnetic_card thành "đang sử dụng" (0)
        await self._update_vehicle_and_card_status(
            export_data.vehicle_id, export_data.magnetic_card_id, 0
        )

        # Tạo export details nếu có
        if hasattr(export_data, "export_details") and export_data.export_details:
            for detail_data in export_data.export_details:
                new_detail = ExportDetail(
                    inventory_export_id=new_export.id,
                    product_id=detail_data.product_id,
                    customer_id=detail_data.customer_id,
                    arm_id=detail_data.arm_id,
                    compartment_id=detail_data.compartment_id,
                    quantity=detail_data.quantity,
                    quantity_actual=detail_data.quantity_actual,
                    temperature=detail_data.temperature,
                    acc_before=detail_data.acc_before,
                    acc_after=detail_data.acc_after,
                    status=1,  # Backend tự động set mặc định là "mới tạo"
                )
                self.db.add(new_detail)

            await self.db.commit()

        # Load related data với eager loading
        result = await self.db.execute(
            select(InventoryExport)
            .options(
                selectinload(InventoryExport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryExport.export_details),
            )
            .filter(InventoryExport.id == new_export.id)
        )
        export_with_relations = result.scalar_one_or_none()

        if export_with_relations:
            return InventoryExportUpdateResponse.model_validate(export_with_relations)
        else:
            return InventoryExportUpdateResponse.model_validate(new_export)

    async def update_inventory_export_for(
        self, current_user_id: int, export_id: int, export_data: InventoryExportUpdate
    ) -> InventoryExportUpdateResponse:
        """Update inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "update")

        # Lấy export trong cùng session
        result = await self.db.execute(
            select(InventoryExport).filter(InventoryExport.id == export_id)
        )
        export = result.scalar_one_or_none()
        if not export:
            raise ValueError(f"Inventory export with ID {export_id} not found")

        # Lưu lại vehicle_id và magnetic_card_id cũ để cập nhật trạng thái
        old_vehicle_id = export.vehicle_id
        old_magnetic_card_id = export.magnetic_card_id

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

        if export_data.seal_from is not None:
            export.seal_from = export_data.seal_from
        if export_data.seal_to is not None:
            export.seal_to = export_data.seal_to
        if export_data.seal_sample_from is not None:
            export.seal_sample_from = export_data.seal_sample_from
        if export_data.seal_sample_to is not None:
            export.seal_sample_to = export_data.seal_sample_to

        await self.db.commit()
        await self.db.refresh(export)

        # Nếu có thay đổi vehicle hoặc magnetic_card, cập nhật trạng thái
        if (
            export_data.vehicle_id is not None
            and export_data.vehicle_id != old_vehicle_id
        ) or (
            export_data.magnetic_card_id is not None
            and export_data.magnetic_card_id != old_magnetic_card_id
        ):
            # Đặt trạng thái cũ về "rảnh" (1)
            await self._update_vehicle_and_card_status(
                old_vehicle_id, old_magnetic_card_id, 1
            )

            # Đặt trạng thái mới thành "đang sử dụng" (0)
            new_vehicle_id = (
                export_data.vehicle_id
                if export_data.vehicle_id is not None
                else old_vehicle_id
            )
            new_magnetic_card_id = (
                export_data.magnetic_card_id
                if export_data.magnetic_card_id is not None
                else old_magnetic_card_id
            )
            await self._update_vehicle_and_card_status(
                new_vehicle_id, new_magnetic_card_id, 0
            )

        # Load related data với eager loading
        result = await self.db.execute(
            select(InventoryExport)
            .options(
                selectinload(InventoryExport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryExport.export_details),
            )
            .filter(InventoryExport.id == export.id)
        )
        export_with_relations = result.scalar_one_or_none()

        if export_with_relations:
            return InventoryExportUpdateResponse.model_validate(export_with_relations)
        else:
            return InventoryExportUpdateResponse.model_validate(export)

    async def delete_inventory_export_for(
        self, current_user_id: int, export_id: int
    ) -> bool:
        """Delete inventory export with permission check"""
        await ensure_permission_global(current_user_id, "inventory_export", "delete")

        # Lấy export trong cùng session
        result = await self.db.execute(
            select(InventoryExport)
            .options(selectinload(InventoryExport.export_details))
            .filter(InventoryExport.id == export_id)
        )
        export = result.scalar_one_or_none()
        if not export:
            return False

        # Lưu lại vehicle_id và magnetic_card_id để cập nhật trạng thái
        vehicle_id = export.vehicle_id
        magnetic_card_id = export.magnetic_card_id

        # Xóa các export_details trước để tránh lỗi FK/NOT NULL
        if export.export_details:
            for detail in list(export.export_details):
                await self.db.delete(detail)
            await self.db.flush()

        # Sau đó xóa inventory_export
        await self.db.delete(export)
        await self.db.commit()

        # Cập nhật trạng thái vehicle và magnetic_card về "rảnh" (1)
        await self._update_vehicle_and_card_status(vehicle_id, magnetic_card_id, 1)

        return True
