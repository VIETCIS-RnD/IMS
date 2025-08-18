from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import BaseModel
from typing import Optional, TypeVar, Generic, Type
from services import RBACService
from .rbac_helper import ensure_permission_global

T = TypeVar('T', bound=BaseModel)


class BaseService(Generic[T]):
    def __init__(self, db: AsyncSession, model: Type[T]):
        self.db = db
        self.model = model

    async def get_by_id(self, id: int) -> Optional[T]:
        """Lấy record theo ID"""
        result = await self.db.execute(
            select(self.model).filter(self.model.id == id)
        )
        return result.scalar_one_or_none()

    async def get_all(self, page: int = 1, page_size: int = 10, search: Optional[str] = None):
        """Lấy tất cả records với phân trang và tìm kiếm"""
        query = select(self.model)
        if search:
            like = f"%{search}%"
            # Tìm kiếm trong các trường có thể search
            search_filters = []
            for column in self.model.__table__.columns:
                if hasattr(column, 'type') and hasattr(column.type, 'python_type'):
                    if column.type.python_type == str:
                        search_filters.append(column.ilike(like))
            if search_filters:
                query = query.filter(*search_filters)
        
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())
        
        # Get paginated results
        query = query.order_by(self.model.id.asc()).offset((page - 1) * page_size).limit(page_size)
        result = await self.db.execute(query)
        records = result.scalars().all()
        
        return {
            "data": records,
            "total": total,
            "page": page,
            "page_size": page_size
        }

    async def create(self, data: dict) -> T:
        """Tạo record mới"""
        new_record = self.model(**data)
        self.db.add(new_record)
        await self.db.commit()
        await self.db.refresh(new_record)
        return new_record

    async def update(self, id: int, data: dict) -> Optional[T]:
        """Cập nhật record"""
        result = await self.db.execute(
            select(self.model).filter(self.model.id == id)
        )
        record = result.scalar_one_or_none()
        if not record:
            return None
        
        for key, value in data.items():
            if hasattr(record, key):
                setattr(record, key, value)
        
        await self.db.commit()
        await self.db.refresh(record)
        return record

    async def delete(self, id: int) -> bool:
        """Xóa record"""
        result = await self.db.execute(
            select(self.model).filter(self.model.id == id)
        )
        record = result.scalar_one_or_none()
        if not record:
            return False
        await self.db.delete(record)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_by_id_for(self, current_user_id: int, id: int, resource_type: str) -> Optional[T]:
        """Get record by ID with permission check"""
        await ensure_permission_global(current_user_id, resource_type, "view")
        return await self.get_by_id(id)

    async def get_all_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None, resource_type: str = None):
        """Get all records with permission check"""
        if resource_type:
            await ensure_permission_global(current_user_id, resource_type, "view")
        return await self.get_all(page, page_size, search)

    async def create_for(self, current_user_id: int, data: dict, resource_type: str) -> T:
        """Create record with permission check"""
        await ensure_permission_global(current_user_id, resource_type, "create")
        return await self.create(data)

    async def update_for(self, current_user_id: int, id: int, data: dict, resource_type: str) -> Optional[T]:
        """Update record with permission check"""
        await ensure_permission_global(current_user_id, resource_type, "update")
        return await self.update(id, data)

    async def delete_for(self, current_user_id: int, id: int, resource_type: str) -> bool:
        """Delete record with permission check"""
        await ensure_permission_global(current_user_id, resource_type, "delete")
        return await self.delete(id)
