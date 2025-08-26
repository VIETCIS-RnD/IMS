from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from dependencies.database import get_global_db
from services.vcf_calculation import calculate_vcf_kg_lit15
from schemas.vcf_calculation import VCFCalculationRequest, VCFCalculationResponse

router = APIRouter(prefix="/vcf", tags=["VCF Calculation"])


@router.post("/calculate", response_model=VCFCalculationResponse)
async def calculate_vcf(
    request: VCFCalculationRequest,
    db: AsyncSession = Depends(get_global_db)
):
    """
    Tính toán VCF, kg và lit 15
    
    - **actual_quantity**: Số lit thực tế
    - **temp**: Nhiệt độ
    - **density**: Tỷ trọng
    - **density_type**: Loại tỷ trọng ('D15' hoặc 'DTT')
    """
    
    try:
        # Validate density_type
        if request.density_type not in ['D15', 'DTT']:
            raise HTTPException(
                status_code=400, 
                detail="density_type phải là 'D15' hoặc 'DTT'"
            )
        
        # Validate density range
        density_ss = request.density * 1000
        if not (700 <= density_ss <= 999):
            raise HTTPException(
                status_code=400,
                detail="Tỷ trọng phải trong khoảng 0.700 - 0.999"
            )
        
        # Calculate VCF
        result = await calculate_vcf_kg_lit15(
            db=db,
            actual_quantity=request.actual_quantity,
            temp=request.temp,
            density=request.density,
            density_type=request.density_type
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Lỗi khi tính toán VCF: {str(e)}"
        )



