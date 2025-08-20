from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from schemas import BranchCreate, BranchUpdate, BranchResponse, PaginatedBranchResponse
from dependencies import get_current_user
from database.database import get_async_db
from services import BranchService, PermissionError

router = APIRouter(prefix="/branches", tags=["Branches"])


@router.get("/list", response_model=list[BranchResponse])
async def get_branches_list(
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Lấy danh sách tất cả branches cho select dropdown"""
    try:
        branch_service = BranchService(db)
        return await branch_service.get_all_branches_list_for(
            current_user.id, search or None
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=PaginatedBranchResponse)
async def get_branches(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Lấy danh sách tất cả branches (có tìm kiếm)"""
    branch_service = BranchService(db)
    try:
        return await branch_service.get_all_branches_for(
            current_user.id, page, page_size, search or None
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.post("/", response_model=BranchResponse, status_code=status.HTTP_201_CREATED)
async def create_branch(
    branch_data: BranchCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Tạo branch mới"""
    branch_service = BranchService(db)
    try:
        return await branch_service.create_branch_for(current_user.id, branch_data)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.put("/{branch_id}", response_model=BranchResponse)
async def update_branch(
    branch_id: int,
    branch_data: BranchUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Cập nhật branch"""
    branch_service = BranchService(db)
    try:
        return await branch_service.update_branch_for(
            current_user.id, branch_id, branch_data
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.delete("/{branch_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_branch(
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Xóa branch"""
    branch_service = BranchService(db)
    try:
        return await branch_service.delete_branch_for(current_user.id, branch_id)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.get("/{branch_id}", response_model=BranchResponse)
async def get_branch(
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user=Depends(get_current_user),
):
    """Lấy chi tiết branch"""
    branch_service = BranchService(db)
    try:
        return await branch_service.get_branch_for(current_user.id, branch_id)
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
