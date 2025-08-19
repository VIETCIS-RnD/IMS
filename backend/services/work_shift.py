from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from sqlalchemy.orm import selectinload
from database.models import (
    WorkShift,
    WorkShiftPumpDetail,
    WorkShiftTankDetail,
    Pump,
    Tank,
)
from schemas.work_shift import (
    WorkShiftUpdate,
    WorkShiftResponse,
    WorkShiftSimpleResponse,
    PaginatedWorkShiftResponse,
    WorkShiftPumpDetailUpdate,
    WorkShiftTankDetailUpdate,
)
from typing import Optional, List
from datetime import datetime, date
from .rbac_helper import ensure_permission_global


class WorkShiftService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_work_shift(self) -> WorkShift:
        """Tạo ca làm việc mới với logic nghiệp vụ"""
        # Lấy ngày hiện tại
        current_date = date.today()

        # Kết thúc ca cũ (nếu có) - chỉ lấy ca cuối cùng
        result = await self.db.execute(
            select(WorkShift)
            .filter(WorkShift.shift_date == current_date)
            .filter(WorkShift.is_active)
            .filter(WorkShift.is_closed)
            .order_by(WorkShift.shift_number.desc())
            .limit(1)
        )
        active_work_shift = result.scalar_one_or_none()
        if active_work_shift:
            active_work_shift.shift_end_time = datetime.now()
            active_work_shift.is_active = False
            active_work_shift.is_closed = True

        # Lấy số ca tiếp theo
        result = await self.db.execute(
            select(func.max(WorkShift.shift_number)).filter(
                WorkShift.shift_date == current_date
            )
        )
        max_number = result.scalar()
        next_shift_number = (max_number or 0) + 1

        # Tạo ca mới
        new_work_shift = WorkShift(
            shift_date=current_date,
            shift_number=next_shift_number,
            shift_start_time=datetime.now(),
            is_active=True,
            is_closed=False,
        )
        self.db.add(new_work_shift)
        await self.db.commit()
        await self.db.refresh(new_work_shift)

        # Tạo chi tiết cho tất cả pumps
        pumps = await self._get_all_pumps(self.db)
        for pump in pumps:
            # Lấy số cuối của ca trước làm số đầu của ca này
            previous_final = await self._get_previous_final_reading(self.db, pump.id)

            pump_detail = WorkShiftPumpDetail(
                work_shift_id=new_work_shift.id,
                pump_id=pump.id,
                initial_reading=previous_final,
            )
            self.db.add(pump_detail)

        # Tạo chi tiết cho tất cả tanks
        tanks = await self._get_all_tanks(self.db)
        for tank in tanks:
            tank_detail = WorkShiftTankDetail(
                work_shift_id=new_work_shift.id, tank_id=tank.id
            )
            self.db.add(tank_detail)

        await self.db.commit()

        # Lấy lại work shift với chi tiết đầy đủ
        result = await self.db.execute(
            select(WorkShift)
            .options(
                selectinload(WorkShift.pump_details).selectinload(
                    WorkShiftPumpDetail.pump
                ),
                selectinload(WorkShift.tank_details).selectinload(
                    WorkShiftTankDetail.tank
                ),
            )
            .filter(WorkShift.id == new_work_shift.id)
        )
        return result.scalar_one()

    async def _get_all_pumps(self, session) -> List[Pump]:
        """Lấy tất cả pumps"""
        result = await session.execute(select(Pump))
        return result.scalars().all()

    async def _get_all_tanks(self, session) -> List[Tank]:
        """Lấy tất cả tanks"""
        result = await session.execute(select(Tank))
        return result.scalars().all()

    async def _get_previous_final_reading(self, session, pump_id: int) -> float:
        """Lấy số cuối của ca trước cho pump cụ thể"""
        result = await session.execute(
            select(WorkShiftPumpDetail.final_reading)
            .join(WorkShift)
            .filter(WorkShiftPumpDetail.pump_id == pump_id)
            .order_by(WorkShift.shift_date.desc(), WorkShift.shift_number.desc())
            .limit(1)
        )
        return result.scalar() or 0

    async def get_work_shift_by_id(self, work_shift_id: int) -> Optional[WorkShift]:
        """Lấy ca làm việc theo ID với chi tiết đầy đủ"""
        # Lấy work shift
        result = await self.db.execute(
            select(WorkShift)
            .options(
                selectinload(WorkShift.pump_details).selectinload(
                    WorkShiftPumpDetail.pump
                ),
                selectinload(WorkShift.tank_details).selectinload(
                    WorkShiftTankDetail.tank
                ),
            )
            .filter(WorkShift.id == work_shift_id)
        )
        work_shift = result.scalar_one_or_none()
        if not work_shift:
            return None

        # Lấy tất cả pumps và tanks
        pumps = await self._get_all_pumps(self.db)
        tanks = await self._get_all_tanks(self.db)

        # Tạo pump_details cho tất cả pumps (nếu chưa có)
        existing_pump_ids = {pd.pump_id for pd in work_shift.pump_details}
        for pump in pumps:
            if pump.id not in existing_pump_ids:
                # Tạo pump detail mới với giá trị mặc định
                pump_detail = WorkShiftPumpDetail(
                    work_shift_id=work_shift.id,
                    pump_id=pump.id,
                    initial_reading=0,
                    final_reading=0,
                    trial_export=0,
                    export_quantity=0,
                    pump_code=pump.pump_code,
                    pump_name=pump.pump_name,
                )
                # Set relationship để có thể truy cập pump.pump_code
                pump_detail.pump = pump
                self.db.add(pump_detail)

        # Tạo tank_details cho tất cả tanks (nếu chưa có)
        existing_tank_ids = {td.tank_id for td in work_shift.tank_details}
        for tank in tanks:
            if tank.id not in existing_tank_ids:
                # Tạo tank detail mới với giá trị mặc định
                tank_detail = WorkShiftTankDetail(
                    work_shift_id=work_shift.id,
                    tank_id=tank.id,
                    height_overall=0,
                    height_water=0,
                    temperature=0,
                    specific_gravity=0,
                    vcf=0,
                    volume_overall=0,
                    volume_water=0,
                    volume_pipeline=0,
                    conversion_ltt=0,
                    conversion_l15=0,
                    tank_code=tank.tank_code,
                    tank_name=tank.tank_name,
                )
                # Set relationship để có thể truy cập tank.tank_code
                tank_detail.tank = tank
                self.db.add(tank_detail)

        await self.db.commit()

        # Lấy lại work shift với chi tiết đầy đủ
        result = await self.db.execute(
            select(WorkShift)
            .options(
                selectinload(WorkShift.pump_details).selectinload(
                    WorkShiftPumpDetail.pump
                ),
                selectinload(WorkShift.tank_details).selectinload(
                    WorkShiftTankDetail.tank
                ),
            )
            .filter(WorkShift.id == work_shift.id)
        )
        work_shift = result.scalar_one()

        # Cập nhật pump_code và tank_code cho data cũ (nếu chưa có) - chỉ set trong memory
        for pump_detail in work_shift.pump_details:
            if not pump_detail.pump_code and pump_detail.pump:
                pump_detail.pump_code = pump_detail.pump.pump_code
                pump_detail.pump_name = pump_detail.pump.pump_name

        for tank_detail in work_shift.tank_details:
            if not tank_detail.tank_code and tank_detail.tank:
                tank_detail.tank_code = tank_detail.tank.tank_code
                tank_detail.tank_name = tank_detail.tank.tank_name

        return work_shift

    async def get_all_work_shifts_list(
        self, search_date: Optional[date] = None
    ) -> List[WorkShiftSimpleResponse]:
        """Lấy tất cả ca làm việc cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(WorkShift)
        if search_date:
            query = query.filter(WorkShift.shift_date == search_date)

        query = query.order_by(
            WorkShift.shift_date.desc(), WorkShift.shift_number.desc()
        )
        result = await self.db.execute(query)
        work_shifts = result.scalars().all()

        return [WorkShiftSimpleResponse.model_validate(ws) for ws in work_shifts]

    async def get_all_work_shifts(
        self, page: int = 1, page_size: int = 10, search_date: Optional[date] = None
    ) -> PaginatedWorkShiftResponse:
        """Lấy tất cả ca làm việc với phân trang"""
        query = select(WorkShift)
        if search_date:
            query = query.filter(WorkShift.shift_date == search_date)

        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = query.order_by(
            WorkShift.shift_date.desc(), WorkShift.shift_number.desc()
        )
        query = query.offset((page - 1) * page_size).limit(page_size)
        result = await self.db.execute(query)
        work_shifts = result.scalars().all()

        return PaginatedWorkShiftResponse(
            data=[WorkShiftSimpleResponse.model_validate(ws) for ws in work_shifts],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def update_work_shift(
        self, work_shift_id: int, work_shift_data: WorkShiftUpdate
    ) -> Optional[WorkShift]:
        """Cập nhật ca làm việc"""
        result = await self.db.execute(
            select(WorkShift).filter(WorkShift.id == work_shift_id)
        )
        work_shift = result.scalar_one_or_none()
        if not work_shift:
            return None

        if work_shift_data.sealing_staff is not None:
            work_shift.sealing_staff = work_shift_data.sealing_staff
        if work_shift_data.ticket_writer is not None:
            work_shift.ticket_writer = work_shift_data.ticket_writer
        if work_shift_data.warehouse_manager is not None:
            work_shift.warehouse_manager = work_shift_data.warehouse_manager
        if work_shift_data.shift_end_time is not None:
            work_shift.shift_end_time = work_shift_data.shift_end_time
        if work_shift_data.is_closed is not None:
            work_shift.is_closed = work_shift_data.is_closed

        await self.db.commit()
        await self.db.refresh(work_shift)
        return work_shift

    async def update_pump_detail(
        self, work_shift_id: int, pump_id: int, pump_data: WorkShiftPumpDetailUpdate
    ) -> Optional[WorkShiftPumpDetail]:
        """Cập nhật chi tiết pump"""
        result = await self.db.execute(
            select(WorkShiftPumpDetail)
            .filter(WorkShiftPumpDetail.work_shift_id == work_shift_id)
            .filter(WorkShiftPumpDetail.pump_id == pump_id)
        )
        pump_detail = result.scalar_one_or_none()
        if not pump_detail:
            return None

        if pump_data.initial_reading is not None:
            pump_detail.initial_reading = float(pump_data.initial_reading)
        if pump_data.final_reading is not None:
            pump_detail.final_reading = float(pump_data.final_reading)
        if pump_data.trial_export is not None:
            pump_detail.trial_export = float(pump_data.trial_export)

        # Tính toán lượng xuất - convert tất cả về float để tránh Decimal/float conflict
        final_reading = float(pump_detail.final_reading or 0)
        initial_reading = float(pump_detail.initial_reading or 0)
        trial_export = float(pump_detail.trial_export or 0)

        pump_detail.export_quantity = final_reading - initial_reading - trial_export

        await self.db.commit()
        await self.db.refresh(pump_detail)
        return pump_detail

    async def update_tank_detail(
        self, work_shift_id: int, tank_id: int, tank_data: WorkShiftTankDetailUpdate
    ) -> Optional[WorkShiftTankDetail]:
        """Cập nhật chi tiết tank"""
        result = await self.db.execute(
            select(WorkShiftTankDetail)
            .filter(WorkShiftTankDetail.work_shift_id == work_shift_id)
            .filter(WorkShiftTankDetail.tank_id == tank_id)
        )
        tank_detail = result.scalar_one_or_none()
        if not tank_detail:
            return None

        if tank_data.height_overall is not None:
            tank_detail.height_overall = float(tank_data.height_overall)
        if tank_data.height_water is not None:
            tank_detail.height_water = (
                float(tank_data.height_water)
                if tank_data.height_water is not None
                else None
            )
        if tank_data.temperature is not None:
            tank_detail.temperature = float(tank_data.temperature)
        if tank_data.specific_gravity is not None:
            tank_detail.specific_gravity = float(tank_data.specific_gravity)
        if tank_data.vcf is not None:
            tank_detail.vcf = float(tank_data.vcf)
        if tank_data.volume_overall is not None:
            tank_detail.volume_overall = float(tank_data.volume_overall)
        if tank_data.volume_water is not None:
            tank_detail.volume_water = (
                float(tank_data.volume_water)
                if tank_data.volume_water is not None
                else None
            )
        if tank_data.volume_pipeline is not None:
            tank_detail.volume_pipeline = (
                float(tank_data.volume_pipeline)
                if tank_data.volume_pipeline is not None
                else None
            )
        if tank_data.conversion_ltt is not None:
            tank_detail.conversion_ltt = float(tank_data.conversion_ltt)
        if tank_data.conversion_l15 is not None:
            tank_detail.conversion_l15 = float(tank_data.conversion_l15)

        await self.db.commit()
        await self.db.refresh(tank_detail)
        return tank_detail

    async def delete_work_shift(self, work_shift_id: int) -> bool:
        """Xóa ca làm việc"""
        result = await self.db.execute(
            select(WorkShift).filter(WorkShift.id == work_shift_id)
        )
        work_shift = result.scalar_one_or_none()
        if not work_shift:
            return False

        # Xóa pump details trước
        await self.db.execute(
            delete(WorkShiftPumpDetail).filter(
                WorkShiftPumpDetail.work_shift_id == work_shift_id
            )
        )

        # Xóa tank details trước
        await self.db.execute(
            delete(WorkShiftTankDetail).filter(
                WorkShiftTankDetail.work_shift_id == work_shift_id
            )
        )

        # Xóa work shift
        await self.db.delete(work_shift)
        await self.db.commit()
        return True

    async def update_legacy_data(self):
        """Cập nhật data cũ để có pump_code và tank_code"""
        # Cập nhật pump details
        result = await self.db.execute(
            select(WorkShiftPumpDetail)
            .options(selectinload(WorkShiftPumpDetail.pump))
            .filter(WorkShiftPumpDetail.pump_code.is_(None))
        )
        pump_details = result.scalars().all()

        for pump_detail in pump_details:
            if pump_detail.pump:
                pump_detail.pump_code = pump_detail.pump.pump_code
                pump_detail.pump_name = pump_detail.pump.pump_name

        # Cập nhật tank details
        result = await self.db.execute(
            select(WorkShiftTankDetail)
            .options(selectinload(WorkShiftTankDetail.tank))
            .filter(WorkShiftTankDetail.tank_code.is_(None))
        )
        tank_details = result.scalars().all()

        for tank_detail in tank_details:
            if tank_detail.tank:
                tank_detail.tank_code = tank_detail.tank.tank_code
                tank_detail.tank_name = tank_detail.tank.tank_name

        await self.db.commit()
        return len(pump_details) + len(tank_details)

    # "For" methods that handle permissions and business logic
    async def create_work_shift_for(self, current_user_id: int) -> WorkShiftResponse:
        """Create work shift with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "create")

        work_shift = await self.create_work_shift()
        return WorkShiftResponse.model_validate(work_shift)

    async def get_work_shift_for(
        self, current_user_id: int, work_shift_id: int
    ) -> WorkShiftResponse:
        """Get work shift by ID with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "view")

        work_shift = await self.get_work_shift_by_id(work_shift_id)
        if not work_shift:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Work shift not found"
            )

        return WorkShiftResponse.model_validate(work_shift)

    async def get_all_work_shifts_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search_date: Optional[date] = None,
    ) -> PaginatedWorkShiftResponse:
        """Get all work shifts with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "view")

        return await self.get_all_work_shifts(page, page_size, search_date)

    async def update_work_shift_for(
        self, current_user_id: int, work_shift_id: int, work_shift_data: WorkShiftUpdate
    ) -> WorkShiftResponse:
        """Update work shift with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "update")

        work_shift = await self.get_work_shift_by_id(work_shift_id)
        if not work_shift:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Work shift not found"
            )

        updated_work_shift = await self.update_work_shift(
            work_shift_id, work_shift_data
        )
        if updated_work_shift is None:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Work shift not found after update",
            )

        return WorkShiftResponse.model_validate(updated_work_shift)

    async def update_pump_detail_for(
        self,
        current_user_id: int,
        work_shift_id: int,
        pump_id: int,
        pump_data: WorkShiftPumpDetailUpdate,
    ) -> WorkShiftResponse:
        """Update pump detail with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "update")

        pump_detail = await self.update_pump_detail(work_shift_id, pump_id, pump_data)
        if not pump_detail:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Pump detail not found"
            )

        # Return updated work shift
        work_shift = await self.get_work_shift_by_id(work_shift_id)
        return WorkShiftResponse.model_validate(work_shift)

    async def update_tank_detail_for(
        self,
        current_user_id: int,
        work_shift_id: int,
        tank_id: int,
        tank_data: WorkShiftTankDetailUpdate,
    ) -> WorkShiftResponse:
        """Update tank detail with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "update")

        tank_detail = await self.update_tank_detail(work_shift_id, tank_id, tank_data)
        if not tank_detail:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Tank detail not found"
            )

        # Return updated work shift
        work_shift = await self.get_work_shift_by_id(work_shift_id)
        return WorkShiftResponse.model_validate(work_shift)

    async def delete_work_shift_for(
        self, current_user_id: int, work_shift_id: int
    ) -> dict:
        """Delete work shift with permission check"""
        await ensure_permission_global(current_user_id, "work_shift", "delete")

        work_shift = await self.get_work_shift_by_id(work_shift_id)
        if not work_shift:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Work shift not found"
            )

        deleted = await self.delete_work_shift(work_shift_id)
        if not deleted:
            from fastapi import HTTPException, status

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not delete work shift",
            )

        return {"message": f"Work shift with ID: {work_shift_id} has been deleted"}
