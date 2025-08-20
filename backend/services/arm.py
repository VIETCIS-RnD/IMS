from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from database.models import Arm
from schemas import ArmCreate, ArmUpdate, PaginatedArmResponse, ArmResponse
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class ArmService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_arms_list(
        self, search: Optional[str] = None
    ) -> List[ArmResponse]:
        """Lấy tất cả arms cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Arm).options(selectinload(Arm.tank))
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Arm.arm_code.ilike(like)) | (Arm.arm_name.ilike(like))
            )

        query = query.order_by(Arm.id.asc())
        result = await self.db.execute(query)
        arms = result.scalars().all()

        return [ArmResponse.model_validate(arm) for arm in arms]

    async def get_all_arms(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedArmResponse:
        """Lấy tất cả arms với phân trang và tìm kiếm"""
        query = select(Arm).options(selectinload(Arm.tank))
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Arm.arm_code.ilike(like)) | (Arm.arm_name.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Arm.id.asc()).offset((page - 1) * page_size).limit(page_size)
        )
        result = await self.db.execute(query)
        arms = result.scalars().all()

        return PaginatedArmResponse(
            data=[ArmResponse.model_validate(arm) for arm in arms],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_arm_by_id(self, arm_id: int) -> Optional[Arm]:
        """Lấy arm theo ID"""
        result = await self.db.execute(
            select(Arm).options(selectinload(Arm.tank)).filter(Arm.id == arm_id)
        )
        return result.scalar_one_or_none()

    async def create_arm(self, arm_data: ArmCreate) -> Arm:
        """Tạo arm mới"""
        new_arm = Arm(
            arm_code=arm_data.arm_code,
            arm_name=arm_data.arm_name,
            tank_id=arm_data.tank_id,
        )
        self.db.add(new_arm)
        await self.db.commit()
        await self.db.refresh(new_arm)
        return new_arm

    async def update_arm(self, arm_id: int, arm_data: ArmUpdate) -> Optional[Arm]:
        """Cập nhật arm"""
        # Lấy arm trong cùng session
        result = await self.db.execute(select(Arm).filter(Arm.id == arm_id))
        arm = result.scalar_one_or_none()
        if not arm:
            return None
        if arm_data.arm_code is not None:
            arm.arm_code = arm_data.arm_code
        if arm_data.arm_name is not None:
            arm.arm_name = arm_data.arm_name
        if arm_data.tank_id is not None:
            arm.tank_id = arm_data.tank_id
        await self.db.commit()
        await self.db.refresh(arm)
        return arm

    async def delete_arm(self, arm_id: int) -> bool:
        """Xóa arm"""
        # Lấy arm trong cùng session
        result = await self.db.execute(select(Arm).filter(Arm.id == arm_id))
        arm = result.scalar_one_or_none()
        if not arm:
            return False
        await self.db.delete(arm)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_arms_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedArmResponse:
        """Get all arms with permission check"""
        await ensure_permission_global(current_user_id, "arm", "view")
        return await self.get_all_arms(page, page_size, search)

    async def get_arm_by_id_for(
        self, current_user_id: int, arm_id: int
    ) -> Optional[Arm]:
        """Get arm by ID with permission check"""
        await ensure_permission_global(current_user_id, "arm", "view")
        return await self.get_arm_by_id(arm_id)

    async def create_arm_for(self, current_user_id: int, arm_data: ArmCreate) -> Arm:
        """Create arm with permission check"""
        await ensure_permission_global(current_user_id, "arm", "create")
        return await self.create_arm(arm_data)

    async def update_arm_for(
        self, current_user_id: int, arm_id: int, arm_data: ArmUpdate
    ) -> Optional[Arm]:
        """Update arm with permission check"""
        await ensure_permission_global(current_user_id, "arm", "update")
        return await self.update_arm(arm_id, arm_data)

    async def delete_arm_for(self, current_user_id: int, arm_id: int) -> bool:
        """Delete arm with permission check"""
        await ensure_permission_global(current_user_id, "arm", "delete")
        return await self.delete_arm(arm_id)
