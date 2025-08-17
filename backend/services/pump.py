from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from database.models import Pump
from schemas import PumpCreate, PumpUpdate, PaginatedPumpResponse, PumpResponse, PumpUpdateResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global


class PumpService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_pumps(self, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedPumpResponse:
        """Lấy tất cả pumps với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(Pump).options(selectinload(Pump.tank))
            if search:
                like = f"%{search}%"
                query = query.filter(
                    (Pump.pump_code.ilike(like)) | 
                    (Pump.pump_name.ilike(like))
                )
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results
            query = query.order_by(Pump.id.asc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            pumps = result.scalars().all()
            
            return PaginatedPumpResponse(
                data=[PumpResponse.model_validate(pump) for pump in pumps],
                total=total,
                page=page,
                page_size=page_size
            )   

    async def get_pump_by_id(self, pump_id: int) -> Optional[Pump]:
        """Lấy pump theo ID"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(Pump).options(selectinload(Pump.tank)).filter(Pump.id == pump_id)
            )
            return result.scalar_one_or_none()

    async def create_pump(self, pump_data: PumpCreate) -> Pump:
        """Tạo pump mới"""
        async with TenantSession(bind=engine) as session:
            new_pump = Pump(
                pump_code=pump_data.pump_code,
                pump_name=pump_data.pump_name,
                tank_id=pump_data.tank_id
            )
            session.add(new_pump)
            await session.commit()
            await session.refresh(new_pump)
            return new_pump

    async def update_pump(self, pump_id: int, pump_data: PumpUpdate) -> Optional[Pump]:
        """Cập nhật pump"""
        async with TenantSession(bind=engine) as session:
            # Lấy pump trong cùng session
            result = await session.execute(
                select(Pump).filter(Pump.id == pump_id)
            )
            pump = result.scalar_one_or_none()
            if not pump:
                return None
            if pump_data.pump_code is not None:
                pump.pump_code = pump_data.pump_code
            if pump_data.pump_name is not None:
                pump.pump_name = pump_data.pump_name
            if pump_data.tank_id is not None:
                pump.tank_id = pump_data.tank_id
            await session.commit()
            await session.refresh(pump)
            return pump

    async def delete_pump(self, pump_id: int) -> bool:
        """Xóa pump"""
        async with TenantSession(bind=engine) as session:
            # Lấy pump trong cùng session
            result = await session.execute(
                select(Pump).filter(Pump.id == pump_id)
            )
            pump = result.scalar_one_or_none()
            if not pump:
                return False
            await session.delete(pump)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_pumps_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedPumpResponse:
        """Get all pumps with permission check"""
        await ensure_permission_global(current_user_id, "pump", "view")
        return await self.get_all_pumps(page, page_size, search)

    async def get_pump_by_id_for(self, current_user_id: int, pump_id: int) -> Optional[Pump]:
        """Get pump by ID with permission check"""
        await ensure_permission_global(current_user_id, "pump", "view")
        return await self.get_pump_by_id(pump_id)

    async def create_pump_for(self, current_user_id: int, pump_data: PumpCreate) -> Pump:
        """Create pump with permission check"""
        await ensure_permission_global(current_user_id, "pump", "create")
        return await self.create_pump(pump_data)

    async def update_pump_for(self, current_user_id: int, pump_id: int, pump_data: PumpUpdate) -> Optional[Pump]:
        """Update pump with permission check"""
        await ensure_permission_global(current_user_id, "pump", "update")
        return await self.update_pump(pump_id, pump_data)

    async def delete_pump_for(self, current_user_id: int, pump_id: int) -> bool:
        """Delete pump with permission check"""
        await ensure_permission_global(current_user_id, "pump", "delete")
        return await self.delete_pump(pump_id)
