from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, date
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services.report import ReportService
from services.rbac_helper import ensure_permission_global
from schemas.report import (
    InventoryReportResponse,
    ImportReportRequest, ImportReportResponse,
    ExportReportRequest, ExportReportResponse,
    WeeklyStatsResponse
)

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/overview")
async def get_overview_report(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user)
):
    """
    Lấy báo cáo tổng quan"""
    try:
        await ensure_permission_global(current_user.id, "report", "view_overview")
        service = ReportService(db)
        report = await service.get_overview_report()
        return report
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/inventory", response_model=InventoryReportResponse)
async def get_inventory_report(
    start_date: str = Query(..., description="Ngày bắt đầu (YYYY-MM-DD)"),
    end_date: str = Query(..., description="Ngày kết thúc (YYYY-MM-DD)"),
    product_id: int = Query(..., description="ID mặt hàng (bắt buộc)"),
    branch_id: int = Query(..., description="ID chi nhánh (bắt buộc)"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lấy báo cáo xuất nhập tồn theo quantity_actual
    
    - **start_date**: Ngày bắt đầu (định dạng YYYY-MM-DD)
    - **end_date**: Ngày kết thúc (định dạng YYYY-MM-DD)  
    - **product_id**: ID mặt hàng (bắt buộc)
    - **branch_id**: ID chi nhánh (bắt buộc)
    """
    try:
        await ensure_permission_global(current_user.id, "report", "view_inventory")
        # Parse dates
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            end_dt = datetime.strptime(end_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Định dạng ngày không hợp lệ. Sử dụng YYYY-MM-DD"
            )
        
        # Validate date range
        if start_dt > end_dt:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc"
            )
        
        # Set time to start and end of day
        start_dt = start_dt.replace(hour=0, minute=0, second=0, microsecond=0)
        end_dt = end_dt.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        service = ReportService(db)
        report = await service.get_inventory_report(
            start_date=start_dt,
            end_date=end_dt,
            product_id=product_id,
            branch_id=branch_id
        )
        
        return report
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi tạo báo cáo: {str(e)}"
        )


@router.get("/import", response_model=ImportReportResponse)
async def get_import_report(
    start_date: date,
    end_date: date,
    product_id: int,
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user)
):
    """
    Lấy báo cáo nhập kho theo mặt hàng
    """
    request = ImportReportRequest(
        start_date=start_date,
        end_date=end_date,
        product_id=product_id,
        branch_id=branch_id
    )
    await ensure_permission_global(current_user.id, "report", "view_import")
    report_service = ReportService(db)
    return await report_service.get_import_report(request)


@router.get("/export", response_model=ExportReportResponse)
async def get_export_report(
    start_date: date,
    end_date: date,
    product_id: int,
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user)
):
    """
    Lấy báo cáo xuất kho theo mặt hàng
    """
    request = ExportReportRequest(
        start_date=start_date,
        end_date=end_date,
        product_id=product_id,
        branch_id=branch_id
    )
    await ensure_permission_global(current_user.id, "report", "view_export")
    report_service = ReportService(db)
    return await report_service.get_export_report(request)


@router.get("/weekly-stats", response_model=WeeklyStatsResponse)
async def get_weekly_stats(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user)
):
    """
    Lấy thống kê nhập/xuất kho trong 7 ngày gần nhất
    """
    try:
        service = ReportService(db)
        stats = await service.get_weekly_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/stats", response_model=WeeklyStatsResponse)
async def get_stats(
    time_range: str = Query("1_week", description="Khoảng thời gian: 1_week, 1_month, 3_months, 6_months, 1_year, 3_years"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user)
):
    """
    Lấy thống kê nhập/xuất kho theo khoảng thời gian với nhóm dữ liệu
    """
    try:
        service = ReportService(db)
        stats = await service.get_stats_by_time_range_grouped(time_range)
        return stats
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
