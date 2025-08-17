from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import MagneticCard
from schemas import MagneticCardCreate, MagneticCardUpdate, PaginatedMagneticCardResponse, MagneticCardResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global


class MagneticCardService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_magnetic_cards(self, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedMagneticCardResponse:
        """Lấy tất cả magnetic cards với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(MagneticCard)
            if search:
                like = f"%{search}%"
                query = query.filter(MagneticCard.card_code.ilike(like))
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results
            query = query.order_by(MagneticCard.id.asc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            magnetic_cards = result.scalars().all()
            
            return PaginatedMagneticCardResponse(
                data=[MagneticCardResponse.model_validate(card) for card in magnetic_cards],
                total=total,
                page=page,
                page_size=page_size
            )   

    async def get_magnetic_card_by_id(self, card_id: int) -> Optional[MagneticCard]:
        """Lấy magnetic card theo ID"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(MagneticCard).filter(MagneticCard.id == card_id)
            )
            return result.scalar_one_or_none()

    async def create_magnetic_card(self, card_data: MagneticCardCreate) -> MagneticCard:
        """Tạo magnetic card mới"""
        async with TenantSession(bind=engine) as session:
            new_card = MagneticCard(
                card_code=card_data.card_code,
                status=card_data.status
            )
            session.add(new_card)
            await session.commit()
            await session.refresh(new_card)
            return new_card

    async def update_magnetic_card(self, card_id: int, card_data: MagneticCardUpdate) -> Optional[MagneticCard]:
        """Cập nhật magnetic card"""
        async with TenantSession(bind=engine) as session:
            # Lấy card trong cùng session
            result = await session.execute(
                select(MagneticCard).filter(MagneticCard.id == card_id)
            )
            card = result.scalar_one_or_none()
            if not card:
                return None
            if card_data.card_code is not None:
                card.card_code = card_data.card_code
            if card_data.status is not None:
                card.status = card_data.status
            await session.commit()
            await session.refresh(card)
            return card

    async def delete_magnetic_card(self, card_id: int) -> bool:
        """Xóa magnetic card"""
        async with TenantSession(bind=engine) as session:
            # Lấy card trong cùng session
            result = await session.execute(
                select(MagneticCard).filter(MagneticCard.id == card_id)
            )
            card = result.scalar_one_or_none()
            if not card:
                return False
            await session.delete(card)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_magnetic_cards_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedMagneticCardResponse:
        """Get all magnetic cards with permission check"""
        await ensure_permission_global(current_user_id, "magnetic_card", "view")
        return await self.get_all_magnetic_cards(page, page_size, search)

    async def get_magnetic_card_by_id_for(self, current_user_id: int, card_id: int) -> Optional[MagneticCard]:
        """Get magnetic card by ID with permission check"""
        await ensure_permission_global(current_user_id, "magnetic_card", "view")
        return await self.get_magnetic_card_by_id(card_id)

    async def create_magnetic_card_for(self, current_user_id: int, card_data: MagneticCardCreate) -> MagneticCard:
        """Create magnetic card with permission check"""
        await ensure_permission_global(current_user_id, "magnetic_card", "create")
        return await self.create_magnetic_card(card_data)

    async def update_magnetic_card_for(self, current_user_id: int, card_id: int, card_data: MagneticCardUpdate) -> Optional[MagneticCard]:
        """Update magnetic card with permission check"""
        await ensure_permission_global(current_user_id, "magnetic_card", "update")
        return await self.update_magnetic_card(card_id, card_data)

    async def delete_magnetic_card_for(self, current_user_id: int, card_id: int) -> bool:
        """Delete magnetic card with permission check"""
        await ensure_permission_global(current_user_id, "magnetic_card", "delete")
        return await self.delete_magnetic_card(card_id)
