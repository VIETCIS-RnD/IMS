from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Branch
from schemas import BranchCreate, BranchUpdate, PaginatedBranchResponse, BranchResponse
from typing import Optional
from services import RBACService
from database.tenant_session import TenantSession
from database.database import engine
from .rbac_helper import ensure_permission_global


class BranchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_branches(self, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedBranchResponse:
        """Lấy tất cả branches với phân trang và tìm kiếm"""
        async with TenantSession(bind=engine) as session:
            query = select(Branch)
            if search:
                like = f"%{search}%"
                query = query.filter(
                    (Branch.branch_code.ilike(like)) | (Branch.branch_name.ilike(like))
                )
            # Get total count
            result = await session.execute(query)
            total = len(result.scalars().all())
            
            # Get paginated results
            query = query.order_by(Branch.id.asc()).offset((page - 1) * page_size).limit(page_size)
            result = await session.execute(query)
            branches = result.scalars().all()
            
            return PaginatedBranchResponse(
                data=[BranchResponse.model_validate(branch) for branch in branches],
                total=total,
                page=page,
                page_size=page_size
            )   

    async def get_branch_by_id(self, branch_id: int) -> Optional[Branch]:
        """Lấy branch theo ID"""
        async with TenantSession(bind=engine) as session:
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            return result.scalar_one_or_none()

    async def create_branch(self, branch_data: BranchCreate) -> Branch:
        """Tạo branch mới"""
        async with TenantSession(bind=engine) as session:
            new_branch = Branch(
                branch_code=branch_data.branch_code,
                branch_name=branch_data.branch_name
            )
            session.add(new_branch)
            await session.commit()
            await session.refresh(new_branch)
            return new_branch

    async def update_branch(self, branch_id: int, branch_data: BranchUpdate) -> Optional[Branch]:
        """Cập nhật branch"""
        async with TenantSession(bind=engine) as session:
            # Lấy branch trong cùng session
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            branch = result.scalar_one_or_none()
            if not branch:
                return None
            if branch_data.branch_code is not None:
                branch.branch_code = branch_data.branch_code
            if branch_data.branch_name is not None:
                branch.branch_name = branch_data.branch_name
            await session.commit()
            await session.refresh(branch)
            return branch

    async def delete_branch(self, branch_id: int) -> bool:
        """Xóa branch"""
        async with TenantSession(bind=engine) as session:
            # Lấy branch trong cùng session
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            branch = result.scalar_one_or_none()
            if not branch:
                return False
            await session.delete(branch)
            await session.commit()
            return True

    # "For" methods that handle permissions and business logic
    async def get_all_branches_for(self, current_user_id: int, page: int = 1, page_size: int = 10, search: Optional[str] = None) -> PaginatedBranchResponse:
        """Get all branches with permission check"""
        await ensure_permission_global(current_user_id, "branch", "view")
        
        async with TenantSession(bind=engine) as session:
            return await self.get_all_branches(page, page_size, search)

    async def get_branch_for(self, current_user_id: int, branch_id: int) -> BranchResponse:
        """Get branch by ID with permission check"""
        await ensure_permission_global(current_user_id, "branch", "view")
        
        async with TenantSession(bind=engine) as session:
            # Lấy branch trong cùng session
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            branch = result.scalar_one_or_none()
            if not branch:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
            
            return BranchResponse.model_validate(branch)

    async def create_branch_for(self, current_user_id: int, branch_data: BranchCreate) -> BranchResponse:
        """Create branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "create")
        
        async with TenantSession(bind=engine) as session:
            
            branch = await self.create_branch(branch_data)
            return BranchResponse.model_validate(branch)

    async def update_branch_for(self, current_user_id: int, branch_id: int, branch_data: BranchUpdate) -> BranchResponse:
        """Update branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "update")
        
        async with TenantSession(bind=engine) as session:
            # Lấy branch trong cùng session
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            branch = result.scalar_one_or_none()
            if not branch:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
            
            # Cập nhật branch
            if branch_data.branch_code is not None:
                branch.branch_code = branch_data.branch_code
            if branch_data.branch_name is not None:
                branch.branch_name = branch_data.branch_name
            await session.commit()
            await session.refresh(branch)
            
            return BranchResponse.model_validate(branch)

    async def delete_branch_for(self, current_user_id: int, branch_id: int) -> dict:
        """Delete branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "delete")
        
        async with TenantSession(bind=engine) as session:
            # Lấy branch trong cùng session
            result = await session.execute(
                select(Branch).filter(Branch.id == branch_id)
            )
            branch = result.scalar_one_or_none()
            if not branch:
                from fastapi import HTTPException, status
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
            
            await session.delete(branch)
            await session.commit()
            
            return {"message": f"Branch with ID: {branch_id} has been deleted"}
