from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, desc
from sqlalchemy.orm import selectinload
from datetime import datetime
from database.models import (
    InventoryExport,
    Vehicle,
    WorkShift,
    Branch,
    ExportDetail,
    MagneticCard,
    VehicleCompartment,
    Arm,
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

    async def get_new_inventory_export_by_card(
        self, magnetic_card_id: int
    ) -> Optional[InventoryExport]:
        """Lấy đơn xuất kho mới (export detail status = 1, 2) theo thẻ từ, ưu tiên bản ghi mới nhất"""
        query = (
            select(InventoryExport)
            .join(ExportDetail)
            .where(
                InventoryExport.magnetic_card_id == magnetic_card_id,
                ExportDetail.status.in_([1, 2]),
            )
            .order_by(desc(InventoryExport.id))
            .limit(1)
            .options(
                selectinload(InventoryExport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.product),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.customer),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.arm)
                .selectinload(Arm.tank),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.compartment),
                selectinload(InventoryExport.magnetic_card),
                selectinload(InventoryExport.work_shift),
            )
        )
        result = await self.db.execute(query)
        return result.scalars().first()

    async def get_new_inventory_export_by_card_for(
        self, current_user_id: int, magnetic_card_id: int
    ) -> Optional[InventoryExportResponse]:
        """Permission check + trả về đơn mới theo thẻ từ (status=1)"""
        await ensure_permission_global(current_user_id, "inventory_export", "view")
        export = await self.get_new_inventory_export_by_card(magnetic_card_id)
        if not export:
            return None
        return InventoryExportResponse.model_validate(export)

    async def get_new_inventory_export_by_card_code(
        self, card_code: str
    ) -> Optional[InventoryExport]:
        """Lấy đơn xuất kho mới (detail status in [1,2]) theo mã thẻ từ (card_code)."""
        query = (
            select(InventoryExport)
            .join(MagneticCard, InventoryExport.magnetic_card_id == MagneticCard.id)
            .join(ExportDetail)
            .where(
                func.lower(MagneticCard.card_code) == card_code.lower(),
                ExportDetail.status.in_([1, 2]),
            )
            .order_by(desc(InventoryExport.id))
            .limit(1)
            .options(
                selectinload(InventoryExport.vehicle).selectinload(
                    Vehicle.vehicle_compartments
                ),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.product),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.customer),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.arm)
                .selectinload(Arm.tank),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.compartment),
                selectinload(InventoryExport.magnetic_card),
                selectinload(InventoryExport.work_shift),
            )
        )
        result = await self.db.execute(query)
        return result.scalars().first()

    async def get_new_inventory_export_by_card_code_for(
        self, current_user_id: int, card_code: str
    ) -> Optional[InventoryExportResponse]:
        await ensure_permission_global(current_user_id, "inventory_export", "view")
        export = await self.get_new_inventory_export_by_card_code(card_code)
        if not export:
            return None
        return InventoryExportResponse.model_validate(export)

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
        selectinload(InventoryExport.export_details)
            .selectinload(ExportDetail.product),
            selectinload(InventoryExport.export_details)
            .selectinload(ExportDetail.customer),
            selectinload(InventoryExport.export_details)
            .selectinload(ExportDetail.arm)
            .selectinload(Arm.tank),
            selectinload(InventoryExport.export_details)
            .selectinload(ExportDetail.compartment),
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
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.product),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.customer),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.arm)
                .selectinload(Arm.tank),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.compartment),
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

    async def get_next_seal_sample_from(self) -> int:
        """Lấy số niêm mẫu từ tiếp theo (max seal_sample_to + 1)"""
        # Tìm seal_sample_to lớn nhất trong database
        result = await self.db.execute(
            select(func.max(InventoryExport.seal_sample_to)).where(
                InventoryExport.seal_sample_to.isnot(None)
            )
        )
        max_seal_sample_to = result.scalar_one_or_none()

        # Nếu không có niêm mẫu nào, bắt đầu từ 1
        return (max_seal_sample_to or 0) + 1

    async def get_next_seal_from(self) -> int:
        """Lấy số niêm phong từ tiếp theo (max seal_to + 1)"""
        # Tìm seal_to lớn nhất trong database
        result = await self.db.execute(
            select(func.max(InventoryExport.seal_to)).where(
                InventoryExport.seal_to.isnot(None)
            )
        )
        max_seal_to = result.scalar_one_or_none()

        # Nếu không có niêm phong nào, bắt đầu từ 1
        return (max_seal_to or 0) + 1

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

        # Normalize export_date về 00:00:00
        normalized_export_date = datetime.combine(
            export_data.export_date.date(), datetime.min.time()
        )

        # Tự động tạo order number cho ngày hiện tại
        order_number = await self._get_next_order_number(export_data.export_date)

        new_export = InventoryExport(
            work_shift_id=export_data.work_shift_id,
            branch_id=export_data.branch_id,
            vehicle_id=export_data.vehicle_id,
            magnetic_card_id=export_data.magnetic_card_id,
            export_date=normalized_export_date,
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
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.product),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.customer),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.arm)
                .selectinload(Arm.tank),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.compartment),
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
            # Normalize export_date về 00:00:00
            normalized_export_date = datetime.combine(
                export_data.export_date.date(), datetime.min.time()
            )
            export.export_date = normalized_export_date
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
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.product),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.customer),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.arm)
                .selectinload(Arm.tank),
                selectinload(InventoryExport.export_details)
                .selectinload(ExportDetail.compartment),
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

    async def _check_all_export_details_completed(
        self, inventory_export_id: int
    ) -> bool:
        """
        Kiểm tra xem tất cả export details của một export đã hoàn thành chưa (status = 3)
        """
        # Đếm tổng số export details
        total_query = select(func.count(ExportDetail.id)).where(
            ExportDetail.inventory_export_id == inventory_export_id
        )
        total_result = await self.db.execute(total_query)
        total_details = total_result.scalar_one()

        # Đếm số export details có status = 3
        completed_query = select(func.count(ExportDetail.id)).where(
            and_(
                ExportDetail.inventory_export_id == inventory_export_id,
                ExportDetail.status == 3,
            )
        )
        completed_result = await self.db.execute(completed_query)
        completed_details = completed_result.scalar_one()

        # Trả về True nếu tất cả đều có status = 3
        return total_details > 0 and total_details == completed_details

    async def update_export_details(
        self,
        export_date: str,
        order_no: int,
        slot_number: int,
        arm_id: Optional[int] = None,
        quantity_actual: Optional[float] = None,
        temperature: Optional[float] = None,
        acc_before: Optional[float] = None,
        acc_after: Optional[float] = None,
        start_time: Optional[str] = None,
        finish_time: Optional[str] = None,
        status: Optional[int] = None,
    ) -> dict:
        """
        Cập nhật các trường của export_detail và trigger daily balance update
        """
        # Parse export_date
        try:
            target_date = datetime.strptime(export_date, "%Y-%m-%d")
        except ValueError:
            raise ValueError("Định dạng ngày không hợp lệ. Sử dụng YYYY-MM-DD")

        # Parse start_time và finish_time nếu có
        parsed_start_time = None
        parsed_finish_time = None

        if start_time:
            try:
                parsed_start_time = datetime.strptime(start_time, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                raise ValueError(
                    "Định dạng start_time không hợp lệ. Sử dụng YYYY-MM-DD HH:MM:SS"
                )

        if finish_time:
            try:
                parsed_finish_time = datetime.strptime(finish_time, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                raise ValueError(
                    "Định dạng finish_time không hợp lệ. Sử dụng YYYY-MM-DD HH:MM:SS"
                )

        # Tìm inventory_export theo export_date và order_no
        from sqlalchemy import and_

        export_query = select(InventoryExport).where(
            and_(
                InventoryExport.export_date
                >= datetime.combine(target_date, datetime.min.time()),
                InventoryExport.export_date
                <= datetime.combine(target_date, datetime.max.time()),
                InventoryExport.order_no == order_no,
            )
        )

        export_result = await self.db.execute(export_query)
        inventory_export = export_result.scalar_one_or_none()

        if not inventory_export:
            raise ValueError(
                f"Không tìm thấy inventory export với export_date={export_date} và order_no={order_no}"
            )

        # Tìm export_detail theo inventory_export_id và slot_number
        detail_query = (
            select(ExportDetail)
            .join(
                VehicleCompartment, ExportDetail.compartment_id == VehicleCompartment.id
            )
            .where(
                and_(
                    ExportDetail.inventory_export_id == inventory_export.id,
                    VehicleCompartment.slot_number == slot_number,
                )
            )
        )

        detail_result = await self.db.execute(detail_query)
        export_detail = detail_result.scalar_one_or_none()

        if not export_detail:
            raise ValueError(
                f"Không tìm thấy export detail với slot_number={slot_number} cho inventory export ID={inventory_export.id}"
            )

        # Cập nhật các trường
        if arm_id is not None:
            export_detail.arm_id = arm_id
        if quantity_actual is not None:
            export_detail.quantity_actual = quantity_actual
        if temperature is not None:
            export_detail.temperature = temperature
        if acc_before is not None:
            export_detail.acc_before = acc_before
        if acc_after is not None:
            export_detail.acc_after = acc_after
        if parsed_start_time is not None:
            export_detail.start_time = parsed_start_time
        if parsed_finish_time is not None:
            export_detail.finish_time = parsed_finish_time
        if status is not None:
            export_detail.status = status

        await self.db.commit()

        # Kiểm tra xem tất cả export details đã hoàn thành chưa (status = 3)
        all_details_completed = await self._check_all_export_details_completed(
            inventory_export.id
        )

        # Nếu tất cả đã hoàn thành, update vehicle và magnetic card về status = 1
        if all_details_completed:
            await self._update_vehicle_and_card_status(
                inventory_export.vehicle_id,
                inventory_export.magnetic_card_id,
                1,  # status = 1: có thể sử dụng lại
            )

        # Trigger cập nhật daily balance cho product của export detail này
        try:
            from .daily_balance_service import DailyBalanceService

            daily_balance_service = DailyBalanceService(self.db)
            await daily_balance_service.update_daily_balance_for_date(
                target_date.date(), export_detail.product_id, inventory_export.branch_id
            )
        except Exception as e:
            print(
                f"Warning: Failed to update daily balance for product {export_detail.product_id}: {e}"
            )

        return {
            "message": "Cập nhật export detail thành công",
            "export_date": export_date,
            "order_no": order_no,
            "slot_number": slot_number,
            "all_details_completed": all_details_completed,
            "updated_fields": {
                "arm_id": arm_id,
                "quantity_actual": quantity_actual,
                "temperature": temperature,
                "acc_before": acc_before,
                "acc_after": acc_after,
                "start_time": start_time,
                "finish_time": finish_time,
                "status": status,
            },
        }
