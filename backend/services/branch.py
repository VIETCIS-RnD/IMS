from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database.models import Branch
from schemas import BranchCreate, BranchUpdate, PaginatedBranchResponse, BranchResponse
from typing import Optional, List
from .rbac_helper import ensure_permission_global


class BranchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all_branches_list(
        self, search: Optional[str] = None
    ) -> List[BranchResponse]:
        """Lấy tất cả branches cho dropdown (không phân trang, có tìm kiếm)"""
        query = select(Branch)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Branch.branch_code.ilike(like)) | (Branch.branch_name.ilike(like))
            )

        query = query.order_by(Branch.id.asc())
        result = await self.db.execute(query)
        branches = result.scalars().all()

        return [BranchResponse.model_validate(branch) for branch in branches]

    async def get_all_branches(
        self, page: int = 1, page_size: int = 10, search: Optional[str] = None
    ) -> PaginatedBranchResponse:
        """Lấy tất cả branches với phân trang và tìm kiếm"""
        query = select(Branch)
        if search:
            like = f"%{search}%"
            query = query.filter(
                (Branch.branch_code.ilike(like)) | (Branch.branch_name.ilike(like))
            )
        # Get total count
        result = await self.db.execute(query)
        total = len(result.scalars().all())

        # Get paginated results
        query = (
            query.order_by(Branch.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self.db.execute(query)
        branches = result.scalars().all()

        return PaginatedBranchResponse(
            data=[BranchResponse.model_validate(branch) for branch in branches],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_branch_by_id(self, branch_id: int) -> Optional[Branch]:
        """Lấy branch theo ID"""
        result = await self.db.execute(select(Branch).filter(Branch.id == branch_id))
        return result.scalar_one_or_none()

    async def create_branch(self, branch_data: BranchCreate) -> Branch:
        """Tạo branch mới"""
        new_branch = Branch(
            branch_code=branch_data.branch_code, branch_name=branch_data.branch_name
        )
        self.db.add(new_branch)
        await self.db.commit()
        await self.db.refresh(new_branch)
        return new_branch

    async def update_branch(
        self, branch_id: int, branch_data: BranchUpdate
    ) -> Optional[Branch]:
        """Cập nhật branch"""
        # Lấy branch trong cùng session
        result = await self.db.execute(select(Branch).filter(Branch.id == branch_id))
        branch = result.scalar_one_or_none()
        if not branch:
            return None
        if branch_data.branch_code is not None:
            branch.branch_code = branch_data.branch_code
        if branch_data.branch_name is not None:
            branch.branch_name = branch_data.branch_name

        await self.db.commit()
        await self.db.refresh(branch)
        return branch

    async def delete_branch(self, branch_id: int) -> bool:
        """Xóa branch"""
        # Lấy branch trong cùng session
        result = await self.db.execute(select(Branch).filter(Branch.id == branch_id))
        branch = result.scalar_one_or_none()
        if not branch:
            return False
        await self.db.delete(branch)
        await self.db.commit()
        return True

    # "For" methods that handle permissions and business logic
    async def get_all_branches_for(
        self,
        current_user_id: int,
        page: int = 1,
        page_size: int = 10,
        search: Optional[str] = None,
    ) -> PaginatedBranchResponse:
        """Get all branches with permission check"""
        await ensure_permission_global(current_user_id, "branch", "view")
        return await self.get_all_branches(page, page_size, search)

    async def get_branch_by_id_for(
        self, current_user_id: int, branch_id: int
    ) -> Optional[Branch]:
        """Get branch by ID with permission check"""
        await ensure_permission_global(current_user_id, "branch", "view")
        return await self.get_branch_by_id(branch_id)

    async def create_branch_for(
        self, current_user_id: int, branch_data: BranchCreate
    ) -> Branch:
        """Create branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "create")
        return await self.create_branch(branch_data)

    async def update_branch_for(
        self, current_user_id: int, branch_id: int, branch_data: BranchUpdate
    ) -> Optional[Branch]:
        """Update branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "update")
        return await self.update_branch(branch_id, branch_data)

    async def get_all_branches_list_for(
        self, current_user_id: int, search: Optional[str] = None
    ) -> List[BranchResponse]:
        """Get all branches list with permission check"""
        await ensure_permission_global(current_user_id, "branch", "view")
        return await self.get_all_branches_list(search)

    async def delete_branch_for(self, current_user_id: int, branch_id: int) -> bool:
        """Delete branch with permission check"""
        await ensure_permission_global(current_user_id, "branch", "delete")
        return await self.delete_branch(branch_id)
