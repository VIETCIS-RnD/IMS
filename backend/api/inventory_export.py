from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services.inventory_export import InventoryExportService
from schemas import (
    InventoryExportCreate,
    InventoryExportUpdate,
    InventoryExportResponse,
    InventoryExportUpdateResponse,
    PaginatedInventoryExportResponse,
    UpdateExportDetailsRequest,
)

router = APIRouter(prefix="/inventory-exports", tags=["Inventory Exports"])


@router.get("", response_model=PaginatedInventoryExportResponse)
async def list_inventory_exports(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy danh sách inventory exports với phân trang và tìm kiếm"""
    try:
        service = InventoryExportService(db)
        exports = await service.get_all_inventory_exports_for(
            current_user.id, page, page_size, search, work_shift_id, vehicle_id
        )
        return exports
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/list", response_model=list[InventoryExportUpdateResponse])
async def get_inventory_exports_list(
    search: str = Query("", alias="search"),
    work_shift_id: Optional[int] = Query(None, alias="work_shift_id"),
    vehicle_id: Optional[int] = Query(None, alias="vehicle_id"),
    db: AsyncSession = Depends(get_async_db),
):
    """Lấy danh sách tất cả inventory exports cho select dropdown"""
    try:
        service = InventoryExportService(db)
        return await service.get_all_inventory_exports_list(
            search or None, work_shift_id, vehicle_id
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/by-card-code/{card_code}", response_model=InventoryExportResponse)
async def get_new_inventory_export_by_card_code(
    card_code: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lấy đơn xuất kho mới theo MÃ thẻ từ (card_code) nếu còn export_detail có status = 1 hoặc 2.
    Nếu tất cả chi tiết đã hoàn thành (status = 3) thì không trả về.
    """
    try:
        service = InventoryExportService(db)
        export = await service.get_new_inventory_export_by_card_code_for(
            current_user.id, card_code
        )
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không có đơn mới cho mã thẻ này",
            )
        return export
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/by-card/{magnetic_card_id}", response_model=InventoryExportResponse)
async def get_new_inventory_export_by_card(
    magnetic_card_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lấy đơn xuất kho mới theo thẻ từ (các đơn còn trạng thái chi tiết = 1 - mới tạo hoặc 2 - đang tiến hành).
    Nếu tất cả chi tiết đã hoàn thành (status = 3) thì không trả về.
    """
    try:
        service = InventoryExportService(db)
        export = await service.get_new_inventory_export_by_card_for(
            current_user.id, magnetic_card_id
        )
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không có đơn mới cho thẻ từ này",
            )
        return export
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )

@router.get("/next-order/{export_date}")
async def get_next_order_number(
    export_date: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy mã đơn hàng tiếp theo cho ngày xuất kho"""
    try:
        service = InventoryExportService(db)
        order_number = await service._get_next_order_number(export_date)
        return {"next_order": order_number}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/next-seal-sample")
async def get_next_seal_sample_from(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy số niêm mẫu từ tiếp theo (max seal_sample_to + 1)"""
    try:
        service = InventoryExportService(db)
        next_seal_sample = await service.get_next_seal_sample_from()
        return {"next_seal_sample_from": next_seal_sample}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/next-seal")
async def get_next_seal_from(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy số niêm phong từ tiếp theo (max seal_to + 1)"""
    try:
        service = InventoryExportService(db)
        next_seal = await service.get_next_seal_from()
        return {"next_seal_from": next_seal}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{export_id}", response_model=InventoryExportResponse)
async def get_inventory_export(
    export_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Lấy thông tin inventory export theo ID"""
    try:
        service = InventoryExportService(db)
        export = await service.get_inventory_export_for(current_user.id, export_id)
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
        return InventoryExportResponse.model_validate(export)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/",
    response_model=InventoryExportUpdateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_inventory_export(
    export_data: InventoryExportCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Tạo inventory export mới"""
    try:
        service = InventoryExportService(db)
        export = await service.create_inventory_export_for(current_user.id, export_data)
        return InventoryExportUpdateResponse.model_validate(export)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.put("/update-export-details")
async def update_export_details(
    export_date: str,
    order_no: int,
    slot_number: int,
    update_data: UpdateExportDetailsRequest,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Cập nhật các trường của export_detail và trigger daily balance update

    - **export_date**: Ngày xuất kho (YYYY-MM-DD)
    - **order_no**: Số thứ tự đơn hàng
    - **slot_number**: Số ngăn chứa
    - **arm_id**: ID arm (tùy chọn)
    - **quantity_actual**: Số lượng thực tế (tùy chọn)
    - **temperature**: Nhiệt độ (tùy chọn)
    - **acc_before**: Số đếm trước (tùy chọn)
    - **acc_after**: Số đếm sau (tùy chọn)
    - **start_time**: Thời gian bắt đầu (YYYY-MM-DD HH:MM:SS) (tùy chọn)
    - **finish_time**: Thời gian kết thúc (YYYY-MM-DD HH:MM:SS) (tùy chọn)
    - **status**: Trạng thái (tùy chọn)
    """
    try:
        from services.inventory_export import InventoryExportService

        service = InventoryExportService(db)
        result = await service.update_export_details(
            export_date=export_date,
            order_no=order_no,
            slot_number=slot_number,
            arm_id=update_data.arm_id,
            quantity_actual=update_data.quantity_actual,
            temperature=update_data.temperature,
            acc_before=update_data.acc_before,
            acc_after=update_data.acc_after,
            start_time=update_data.start_time,
            finish_time=update_data.finish_time,
            status=update_data.status,
        )

        return result

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi cập nhật export detail: {str(e)}",
        )


@router.put("/{export_id}", response_model=InventoryExportUpdateResponse)
async def update_inventory_export(
    export_id: int,
    export_data: InventoryExportUpdate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật inventory export"""
    try:
        service = InventoryExportService(db)
        export = await service.update_inventory_export_for(
            current_user.id, export_id, export_data
        )
        if not export:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
        return InventoryExportUpdateResponse.model_validate(export)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete("/{export_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inventory_export(
    export_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa inventory export"""
    try:
        service = InventoryExportService(db)
        success = await service.delete_inventory_export_for(current_user.id, export_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Inventory export không tồn tại",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
