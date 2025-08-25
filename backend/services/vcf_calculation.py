from decimal import Decimal, ROUND_HALF_UP
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text, select
from database.models.vcf_tables import SKT8531, SKT8532, SKT8533, SKT8540
from typing import Tuple
from schemas.vcf_calculation import  VCFCalculationResponse


async def calculate_vcf_kg_lit15(
    db: AsyncSession,
    actual_quantity: Decimal,
    temp: Decimal,
    density: Decimal,
    density_type: str = 'D15'
) -> VCFCalculationResponse:
    """
    Tính VCF, Số kg, Lit 15 dựa trên stored procedure VCF_KG_LIT15
    
    Args:
        db: Database session
        actual_quantity: Số lit thực tế
        temp: Nhiệt độ
        density: Tỷ trọng
        density_type: Loại tỷ trọng ('D15' hoặc 'DTT')
    
    Returns:
        VCFCalculationResponse: Kết quả tính toán VCF
    """
    
    density_ss = int(density * 1000)
    temp_out = temp
    d_value = density
    vcf = Decimal('0')
    
    if density_type == 'DTT':
        # Xử lý cho DTT
        if 700 <= density_ss <= 849:
            # Sử dụng bảng SKT8531
            temp_out, d_value = await _get_density_from_table(
                db, SKT8531, density_ss, temp, 'D'
            )
        elif 850 <= density_ss <= 949:
            # Sử dụng bảng SKT8532
            temp_out, d_value = await _get_density_from_table(
                db, SKT8532, density_ss, temp, 'D'
            )
        elif 950 <= density_ss <= 999:
            # Sử dụng bảng SKT8533
            temp_out, d_value = await _get_density_from_table(
                db, SKT8533, density_ss, temp, 'd'
            )
        
        # Tính VCF từ D
        if d_value:
            vcf_1 = int(d_value * 1000)
            if vcf_1 % 2 != 0:
                vcf_1 += 1
            
            if 700 <= vcf_1 <= 998:
                vcf = await _get_vcf_from_table(db, vcf_1, temp)
    
    else:  # D15
        d_value = density
        vcf_1 = int(density * 1000)
        if vcf_1 % 2 != 0:
            vcf_1 += 1
        
        if 700 <= vcf_1 <= 998:
            vcf = await _get_vcf_from_table(db, vcf_1, temp)
    
    # Tính kg và lit15
    if density_type == 'DTT':
        kg = (actual_quantity * density).quantize(Decimal('1'), rounding=ROUND_HALF_UP)
    else:
        kg = (actual_quantity * vcf * (d_value - Decimal('0.0011'))).quantize(Decimal('1'), rounding=ROUND_HALF_UP)
    
    lit15 = actual_quantity * vcf
    
    return VCFCalculationResponse(
        temp_out=temp_out,
        density=density,
        d_value=d_value,
        vcf=vcf,
        kg=kg,
        lit15=lit15
    )


async def _get_density_from_table(
    db: AsyncSession, 
    table_class, 
    density_ss: int, 
    temp: Decimal,
    column_prefix: str
) -> Tuple[Decimal, Decimal]:
    """Lấy giá trị density từ bảng VCF"""
    
    # Tìm nhiệt độ >= temp
    stmt = select(table_class.temp, getattr(table_class, f'{column_prefix}{density_ss}')).where(
        table_class.temp >= temp
    ).order_by(table_class.temp).limit(1)
    
    result = await db.execute(stmt)
    row = result.first()
    
    if row:
        temp_out = row[0]
        d_value = row[1] or Decimal('0')
        
        # Nếu nhiệt độ không khớp, tìm nhiệt độ <= temp
        if temp_out != temp:
            stmt2 = select(table_class.temp, getattr(table_class, f'{column_prefix}{density_ss}')).where(
                table_class.temp <= temp
            ).order_by(table_class.temp.desc()).limit(1)
            
            result2 = await db.execute(stmt2)
            row2 = result2.first()
            
            if row2:
                temp_out2 = row2[0]
                d_value2 = row2[1] or Decimal('0')
                
                # Chọn nhiệt độ gần nhất
                if abs(temp_out2 - temp) < abs(temp_out - temp):
                    temp_out = temp_out2
                    d_value = d_value2
        
        return temp_out, d_value
    
    return temp, Decimal('0')


async def _get_vcf_from_table(db: AsyncSession, vcf_1: int, temp: Decimal) -> Decimal:
    """Lấy giá trị VCF từ bảng SKT8540"""
    
    column_name = f'D15_{vcf_1}'
    
    # Tìm nhiệt độ >= temp
    stmt = select(SKT8540.temp, getattr(SKT8540, column_name)).where(
        SKT8540.temp >= temp
    ).order_by(SKT8540.temp).limit(1)
    
    result = await db.execute(stmt)
    row = result.first()
    
    if row:
        temp_out = row[0]
        vcf = row[1] or Decimal('0')
        
        # Nếu nhiệt độ không khớp, tìm nhiệt độ <= temp
        if temp_out != temp:
            stmt2 = select(SKT8540.temp, getattr(SKT8540, column_name)).where(
                SKT8540.temp <= temp
            ).order_by(SKT8540.temp.desc()).limit(1)
            
            result2 = await db.execute(stmt2)
            row2 = result2.first()
            
            if row2:
                temp_out2 = row2[0]
                vcf2 = row2[1] or Decimal('0')
                
                # Chọn nhiệt độ gần nhất
                if abs(temp_out2 - temp) <= abs(temp_out - temp):
                    vcf = vcf2
        
        return vcf
    
    return Decimal('0')
