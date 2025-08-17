from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from database.models import Tank
from schemas import TankCreate, TankUpdate, PaginatedTankResponse, TankResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global


class TankService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_tanks(self, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedTankResponse:
        """Lấy tất cả tanks với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(Tank).options(selectinload(Tank.product))
            if search:
                like = f"%{search}%"
                query = query.filter(
                    (Tank.tank_code.ilike(like)) | 
                    (Tank.tank_name.ilike(like))
                )
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results
            query = query.order_by(Tank.id.asc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            tanks = result.scalars().all()
            
            return PaginatedTankResponse(
                data=[TankResponse.model_validate(tank) for tank in tanks],
                total=total,
                page=page,
                page_size=page_size
            )   

    async def get_tank_by_id(self, tank_id: int) -> Optional[Tank]:
        """Lấy tank theo ID"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(Tank).options(selectinload(Tank.product)).filter(Tank.id == tank_id)
            )
            return result.scalar_one_or_none()

    async def create_tank(self, tank_data: TankCreate) -> Tank:
        """Tạo tank mới"""
        async with TenantSession(bind=engine) as session:
            new_tank = Tank(
                tank_code=tank_data.tank_code,
                tank_name=tank_data.tank_name,
                capacity=tank_data.capacity,
                tank_type=tank_data.tank_type,
                product_id=tank_data.product_id
            )
            session.add(new_tank)
            await session.commit()
            await session.refresh(new_tank)
            return new_tank

    async def update_tank(self, tank_id: int, tank_data: TankUpdate) -> Optional[Tank]:
        """Cập nhật tank"""
        async with TenantSession(bind=engine) as session:
            # Lấy tank trong cùng session
            result = await session.execute(
                select(Tank).filter(Tank.id == tank_id)
            )
            tank = result.scalar_one_or_none()
            if not tank:
                return None
            if tank_data.tank_code is not None:
                tank.tank_code = tank_data.tank_code
            if tank_data.tank_name is not None:
                tank.tank_name = tank_data.tank_name
            if tank_data.capacity is not None:
                tank.capacity = tank_data.capacity
            if tank_data.tank_type is not None:
                tank.tank_type = tank_data.tank_type
            if tank_data.product_id is not None:
                tank.product_id = tank_data.product_id
            await session.commit()
            await session.refresh(tank)
            return tank

    async def delete_tank(self, tank_id: int) -> bool:
        """Xóa tank"""
        async with TenantSession(bind=engine) as session:
            # Lấy tank trong cùng session
            result = await session.execute(
                select(Tank).filter(Tank.id == tank_id)
            )
            tank = result.scalar_one_or_none()
            if not tank:
                return False
            await session.delete(tank)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_tanks_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedTankResponse:
        """Get all tanks with permission check"""
        await ensure_permission_global(current_user_id, "tank", "view")
        
        async with TenantSession(bind=engine) as session:
            return await self.get_all_tanks(page, page_size, search)

    async def get_tank_by_id_for(self, current_user_id: int, tank_id: int) -> Optional[Tank]:
        """Get tank by ID with permission check"""
        await ensure_permission_global(current_user_id, "tank", "view")
        
        async with TenantSession(bind=engine) as session:
            return await self.get_tank_by_id(tank_id)

    async def create_tank_for(self, current_user_id: int, tank_data: TankCreate) -> Tank:
        """Create tank with permission check"""
        await ensure_permission_global(current_user_id, "tank", "create")
        
        async with TenantSession(bind=engine) as session:
            return await self.create_tank(tank_data)

    async def update_tank_for(self, current_user_id: int, tank_id: int, tank_data: TankUpdate) -> Optional[Tank]:
        """Update tank with permission check"""
        await ensure_permission_global(current_user_id, "tank", "update")
        
        async with TenantSession(bind=engine) as session:
            return await self.update_tank(tank_id, tank_data)

    async def delete_tank_for(self, current_user_id: int, tank_id: int) -> bool:
        """Delete tank with permission check"""
        await ensure_permission_global(current_user_id, "tank", "delete")
        
        async with TenantSession(bind=engine) as session:
            return await self.delete_tank(tank_id)
