from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User
from services.daily_balance_service import DailyBalanceService

router = APIRouter(prefix="/daily-balance", tags=["Daily Balance"])


@router.post("/update/{balance_date}")
async def update_daily_balance(
    balance_date: str,
    product_id: int,
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Cập nhật tồn kho cho một ngày cụ thể, mặt hàng cụ thể và chi nhánh cụ thể
    
    - **balance_date**: Ngày cần cập nhật (YYYY-MM-DD)
    - **product_id**: ID mặt hàng
    - **branch_id**: ID chi nhánh
    """
    try:
        # Parse date
        try:
            target_date = datetime.strptime(balance_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Định dạng ngày không hợp lệ. Sử dụng YYYY-MM-DD"
            )
        
        service = DailyBalanceService(db)
        await service.update_daily_balance_for_date(target_date, product_id, branch_id)
        
        return {
            "message": f"Đã cập nhật tồn kho cho ngày {balance_date}, mặt hàng {product_id}, chi nhánh {branch_id}",
            "balance_date": balance_date,
            "product_id": product_id,
            "branch_id": branch_id
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi cập nhật tồn kho: {str(e)}"
        )


@router.post("/initialize")
async def initialize_historical_data(
    start_date: str,
    end_date: str,
    product_id: int,
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Khởi tạo dữ liệu lịch sử cho bảng daily_balance
    
    - **start_date**: Ngày bắt đầu (YYYY-MM-DD)
    - **end_date**: Ngày kết thúc (YYYY-MM-DD)
    - **product_id**: ID mặt hàng
    - **branch_id**: ID chi nhánh
    """
    try:
        # Parse dates
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d").date()
            end_dt = datetime.strptime(end_date, "%Y-%m-%d").date()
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
        
        service = DailyBalanceService(db)
        await service.initialize_historical_data(start_dt, end_dt, product_id, branch_id)
        
        return {
            "message": f"Đã khởi tạo dữ liệu tồn kho từ {start_date} đến {end_date} cho mặt hàng {product_id}, chi nhánh {branch_id}",
            "start_date": start_date,
            "end_date": end_date,
            "product_id": product_id,
            "branch_id": branch_id
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi khởi tạo dữ liệu: {str(e)}"
        )


@router.get("/status/{balance_date}")
async def get_daily_balance_status(
    balance_date: str,
    product_id: int,
    branch_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Kiểm tra trạng thái tồn kho cho một ngày, mặt hàng cụ thể và chi nhánh cụ thể
    
    - **balance_date**: Ngày cần kiểm tra (YYYY-MM-DD)
    - **product_id**: ID mặt hàng
    - **branch_id**: ID chi nhánh
    """
    try:
        # Parse date
        try:
            target_date = datetime.strptime(balance_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Định dạng ngày không hợp lệ. Sử dụng YYYY-MM-DD"
            )
        
        service = DailyBalanceService(db)
        balances = await service.get_balance_for_date_range(target_date, target_date, product_id, branch_id)
        
        if balances:
            balance = balances[0]
            return {
                "balance_date": balance_date,
                "product_id": product_id,
                "branch_id": branch_id,
                "opening_balance": float(balance.opening_balance),
                "total_import": float(balance.total_import),
                "total_export": float(balance.total_export),
                "closing_balance": float(balance.closing_balance),
                "exists": True
            }
        else:
            return {
                "balance_date": balance_date,
                "product_id": product_id,
                "branch_id": branch_id,
                "exists": False,
                "message": "Chưa có dữ liệu tồn kho cho ngày này"
            }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Lỗi khi kiểm tra trạng thái: {str(e)}"
        )
