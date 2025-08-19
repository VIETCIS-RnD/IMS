from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from database.models import AuditLog
from schemas import PaginatedAuditLogResponse, AuditLogOut
from typing import Optional
from .rbac_helper import ensure_permission_global


class AuditLogService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_audit_log(
        self,
        user_id: int,
        action: str,
        table_name: str,
        record_id: int,
        old_value: Optional[str] = None,
        new_value: Optional[str] = None,
        description: Optional[str] = None,
    ) -> AuditLog:
        """Tạo audit log mới"""
        new_audit_log = AuditLog(
            user_id=user_id,
            action=action,
            table_name=table_name,
            record_id=record_id,
            old_value=old_value,
            new_value=new_value,
            description=description,
        )
        self.db.add(new_audit_log)
        await self.db.commit()
        await self.db.refresh(new_audit_log)
        return new_audit_log

    async def get_all_audit_logs(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedAuditLogResponse:
        """Lấy tất cả audit logs với phân trang và tìm kiếm"""
        query = select(AuditLog).options(selectinload(AuditLog.user))
        if search:
            like = f"%{search}%"
            query = query.filter(
                (AuditLog.action.ilike(like))
                | (AuditLog.table_name.ilike(like))
                | (AuditLog.description.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(AuditLog.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        audit_logs = result.scalars().all()

        return PaginatedAuditLogResponse(
            data=[AuditLogOut.model_validate(audit_log) for audit_log in audit_logs],
            total=total,
            page=page,
            page_size=page_size,
        )

    # "For" methods that handle permissions and business logic
    async def create_audit_log_for(
        self,
        current_user_id: int,
        user_id: int,
        action: str,
        table_name: str,
        record_id: int,
        old_value: Optional[str] = None,
        new_value: Optional[str] = None,
        description: Optional[str] = None,
    ) -> AuditLog:
        """Create audit log with permission check"""
        await ensure_permission_global(current_user_id, "audit_log", "create")
        return await self.create_audit_log(
            user_id, action, table_name, record_id, old_value, new_value, description
        )

    async def get_all_audit_logs_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedAuditLogResponse:
        """Get all audit logs with permission check"""
        await ensure_permission_global(current_user_id, "audit_log", "view")
        return await self.get_all_audit_logs(page, page_size, search)
