from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
    UploadFile,
    File as FastAPIFile,
    Form,
)
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from dependencies.tenant import get_current_tenant
from database.models import User, Tenant
from services.inventory_import import InventoryImportService
from utils.file_handler import FileHandler
from database.models import File as FileModel
from schemas import (
    InventoryImportCreate,
    InventoryImportUpdate,
    InventoryImportResponse,
    InventoryImportUpdateResponse,
    PaginatedInventoryImportResponse,
)

router = APIRouter(prefix="/inventory-imports", tags=["Inventory Imports"])


@router.get("/", response_model=PaginatedInventoryImportResponse)
async def list_inventory_imports(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách inventory imports với phân trang và tìm kiếm"""
    try:
        service = InventoryImportService(db)
        imports = await service.get_all_inventory_imports_for(
            current_user.id, page, page_size, search, work_shift_id, vehicle_id
        )
        return imports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/list", response_model=list[InventoryImportUpdateResponse])
async def get_inventory_imports_list(
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
):
    """Lấy danh sách inventory imports cho dropdown (không phân trang)"""
    try:
        service = InventoryImportService(db)
        imports = await service.get_all_inventory_imports_list(
            search, work_shift_id, vehicle_id
        )
        return imports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{import_id}", response_model=InventoryImportResponse)
async def get_inventory_import(
    import_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
    current_tenant: Optional[Tenant] = Depends(get_current_tenant),
):
    """Lấy thông tin inventory import theo ID"""
    try:
        service = InventoryImportService(db)
        import_item = await service.get_inventory_import_for(current_user.id, import_id)
        return import_item
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/",
    response_model=InventoryImportUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_inventory_import(
    import_data: InventoryImportCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo inventory import mới"""
    try:
        service = InventoryImportService(db)
        import_item = await service.create_inventory_import_for(
            current_user.id, import_data
        )
        return import_item
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/with-files",
    response_model=InventoryImportUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_inventory_import_with_files(
    work_shift_id: int = Form(...),
    branch_id: int = Form(...),
    vehicle_id: int = Form(...),
    supplier_id: int = Form(...),
    trans_type: int = Form(...),
    source_product: int = Form(...),
    voucher_date: str = Form(...),
    import_date: str = Form(...),
    import_code: str = Form(""),
    note: str = Form(""),
    import_details: str = Form("[]"),  # JSON string
    import_detail_compartments: str = Form("[]"),  # JSON string
    files: list[UploadFile] = FastAPIFile([]),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo inventory import mới với file upload"""
    try:
        import json

        # Parse JSON strings
        import_details_data = json.loads(import_details)
        import_detail_compartments_data = json.loads(import_detail_compartments)

        # Tạo import data
        import_data = InventoryImportCreate(
            work_shift_id=work_shift_id,
            branch_id=branch_id,
            vehicle_id=vehicle_id,
            supplier_id=supplier_id,
            trans_type=trans_type,
            source_product=source_product,
            voucher_date=voucher_date,
            import_date=import_date,
            import_code=import_code,
            note=note,
            import_details=import_details_data,
            import_detail_compartments=import_detail_compartments_data,
        )

        # Tạo inventory import
        service = InventoryImportService(db)
        import_item = await service.create_inventory_import_for(
            current_user.id, import_data
        )

        # Upload files nếu có
        if files:
            for file in files:
                if file.filename:
                    # Tạo record File trong database
                    file_record = FileModel(
                        file_name=file.filename,
                        file_path="",  # Sẽ cập nhật sau
                        inventory_import_id=import_item.id,
                    )
                    db.add(file_record)
                    await db.flush()  # Để lấy ID

                    # Lưu file vào hệ thống
                    original_filename, file_path = FileHandler.save_uploaded_file(
                        file, file_record.id
                    )

                    # Cập nhật file_path trong database
                    file_record.file_path = file_path
                    await db.commit()

        return import_item
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.put("/{import_id}", response_model=InventoryImportUpdateResponse)
async def update_inventory_import(
    import_id: int,
    import_data: InventoryImportUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật inventory import"""
    try:
        service = InventoryImportService(db)
        import_item = await service.update_inventory_import_for(
            current_user.id, import_id, import_data
        )
        return import_item
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/next-import/{import_date}")
async def get_next_import_number(
    import_date: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy số nhập kho tiếp theo cho ngày nhập kho"""
    try:
        service = InventoryImportService(db)
        import_number = await service._get_next_import_number(import_date)
        return {"next_import": import_number}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete("/{import_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inventory_import(
    import_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa inventory import"""
    try:
        service = InventoryImportService(db)
        success = await service.delete_inventory_import_for(current_user.id, import_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory import không tồn tại",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
