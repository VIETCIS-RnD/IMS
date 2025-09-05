from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from database.models import InitialInventory
from schemas.initial_inventory import (
    InitialInventoryCreate,
    InitialInventoryUpdate,
)
from typing import List, Optional, Tuple


class InitialInventoryService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def upsert(self, payload: InitialInventoryCreate) -> InitialInventory:
        existing_q = select(InitialInventory).where(
            and_(
                InitialInventory.product_id == payload.product_id,
                InitialInventory.branch_id == payload.branch_id,
                InitialInventory.effective_date == payload.effective_date,
            )
        )
        result = await self.db.execute(existing_q)
        existing = result.scalar_one_or_none()

        if existing:
            existing.initial_quantity = payload.initial_quantity
            existing.note = payload.note
            await self.db.commit()
            await self.db.refresh(existing)
            return existing

        item = InitialInventory(
            product_id=payload.product_id,
            branch_id=payload.branch_id,
            effective_date=payload.effective_date,
            initial_quantity=payload.initial_quantity,
            note=payload.note,
        )
        self.db.add(item)
        await self.db.commit()
        await self.db.refresh(item)
        return item

    async def update(self, record_id: int, payload: InitialInventoryUpdate) -> Optional[InitialInventory]:
        item = await self.db.get(InitialInventory, record_id)
        if not item:
            return None
        item.initial_quantity = payload.initial_quantity
        item.note = payload.note
        await self.db.commit()
        await self.db.refresh(item)
        return item

    async def list(
        self,
        product_id: Optional[int] = None,
        branch_id: Optional[int] = None,
    ) -> List[InitialInventory]:
        stmt = select(InitialInventory)
        if product_id is not None:
            stmt = stmt.where(InitialInventory.product_id == product_id)
        if branch_id is not None:
            stmt = stmt.where(InitialInventory.branch_id == branch_id)
        stmt = stmt.order_by(InitialInventory.effective_date.desc())
        result = await self.db.execute(stmt)
        return result.scalars().all()

    async def list_paginated(
        self,
        product_id: Optional[int],
        branch_id: Optional[int],
        page: int,
        page_size: int,
    ) -> Tuple[List[InitialInventory], int]:
        filters = []
        if product_id is not None:
            filters.append(InitialInventory.product_id == product_id)
        if branch_id is not None:
            filters.append(InitialInventory.branch_id == branch_id)

        # Total count
        count_stmt = select(func.count()).select_from(InitialInventory)
        if filters:
            count_stmt = count_stmt.where(and_(*filters))
        total = (await self.db.execute(count_stmt)).scalar_one()

        # Items
        stmt = select(InitialInventory)
        if filters:
            stmt = stmt.where(and_(*filters))
        stmt = stmt.order_by(InitialInventory.effective_date.desc())
        if page_size > 0:
            stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        result = await self.db.execute(stmt)
        items = result.scalars().all()
        return items, int(total)

    async def delete(self, record_id: int) -> bool:
        item = await self.db.get(InitialInventory, record_id)
        if not item:
            return False
        effective_date = item.effective_date
        product_id = item.product_id
        branch_id = item.branch_id
        await self.db.delete(item)
        await self.db.commit()

        # Recalculate balances from effective_date
        try:
            from .daily_balance_service import DailyBalanceService
            daily_service = DailyBalanceService(self.db)
            await daily_service.update_daily_balance_for_date(effective_date, product_id, branch_id)
        except Exception as e:
            print(f"Warning: failed to update balances after initial inventory delete: {e}")
        return True

    async def latest(self, product_id: int, branch_id: int) -> Optional[InitialInventory]:
        stmt = (
            select(InitialInventory)
            .where(
                and_(
                    InitialInventory.product_id == product_id,
                    InitialInventory.branch_id == branch_id,
                )
            )
            .order_by(InitialInventory.effective_date.desc())
            .limit(1)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

