import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from database.models.vcf_tables import SKT8531, SKT8532, SKT8533, SKT8540
from decimal import Decimal
import os


async def seed_vcf_tables(db: AsyncSession):
    """Seed dữ liệu cho các bảng VCF từ file ODS"""
    
    print("🌱 Bắt đầu seed dữ liệu VCF tables...")
    
    # Đường dẫn thư mục chứa file ODS
    current_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(current_dir, "data_vcf")
    
    # Seed SKT8531 (Tỷ trọng 700-849)
    skt8531_file = os.path.join(data_dir, "SKT8531.ods")
    if os.path.exists(skt8531_file):
        print("📊 Seeding SKT8531 từ file ODS...")
        await seed_sk8531_from_ods(db, skt8531_file)
    else:
        print("⚠️ File SKT8531.ods không tồn tại, bỏ qua")
    
    # Seed SKT8532 (Tỷ trọng 850-949)
    skt8532_file = os.path.join(data_dir, "SKT8532.ods")
    if os.path.exists(skt8532_file):
        print("📊 Seeding SKT8532 từ file ODS...")
        await seed_sk8532_from_ods(db, skt8532_file)
    else:
        print("⚠️ File SKT8532.ods không tồn tại, bỏ qua")
    
    # Seed SKT8533 (Tỷ trọng 950-999)
    skt8533_file = os.path.join(data_dir, "SKT8533.ods")
    if os.path.exists(skt8533_file):
        print("📊 Seeding SKT8533 từ file ODS...")
        await seed_sk8533_from_ods(db, skt8533_file)
    else:
        print("⚠️ File SKT8533.ods không tồn tại, bỏ qua")
    
    # Seed SKT8540 (VCF D15)
    skt8540_file = os.path.join(data_dir, "SKT8540.ods")
    if os.path.exists(skt8540_file):
        print("📊 Seeding SKT8540 từ file ODS...")
        await seed_sk8540_from_ods(db, skt8540_file)
    else:
        print("⚠️ File SKT8540.ods không tồn tại, bỏ qua")
    
    print("✅ Seed dữ liệu VCF tables hoàn thành!")


async def seed_sk8531_from_ods(db: AsyncSession, file_path: str):
    """Seed SKT8531 từ file ODS"""
    try:
        # Đọc file ODS
        df = pd.read_excel(file_path, engine="odf")
        print(f"   📖 Đọc được {len(df)} dòng dữ liệu")
        
        # Kiểm tra xem đã có dữ liệu chưa
        count_result = await db.execute(text('SELECT COUNT(*) FROM "SKT8531"'))
        count = count_result.scalar()
        if count > 0:
            print("   ℹ️ SKT8531 đã có dữ liệu, bỏ qua")
            return
        
        # Thêm dữ liệu mới
        for index, row in df.iterrows():
            data = {}
            
            # Thêm cột temp
            if 'Temp' in row:
                data['temp'] = Decimal(str(row['Temp'])) if pd.notna(row['Temp']) else None
            
            # Thêm các cột tỷ trọng D700-D849
            for i in range(700, 850):
                col_name = f'D{i}'
                if col_name in row:
                    data[col_name] = Decimal(str(row[col_name])) if pd.notna(row[col_name]) else None
            
            # Thêm cột is_system
            data['is_system'] = 1
            
            # Tạo object SKT8531
            skt8531 = SKT8531(**data)
            db.add(skt8531)
            
            # Commit mỗi 100 dòng
            if index % 100 == 0:
                await db.commit()
        
        await db.commit()
        print(f"   ✅ Đã thêm {len(df)} dòng vào SKT8531")
        
    except Exception as e:
        await db.rollback()
        print(f"   ❌ Lỗi khi seed SKT8531: {e}")
        raise


async def seed_sk8532_from_ods(db: AsyncSession, file_path: str):
    """Seed SKT8532 từ file ODS"""
    try:
        # Đọc file ODS
        df = pd.read_excel(file_path, engine="odf")
        print(f"   📖 Đọc được {len(df)} dòng dữ liệu")
        
        # Kiểm tra xem đã có dữ liệu chưa
        count_result = await db.execute(text('SELECT COUNT(*) FROM "SKT8532"'))
        count = count_result.scalar()
        if count > 0:
            print("   ℹ️ SKT8532 đã có dữ liệu, bỏ qua")
            return
        
        # Thêm dữ liệu mới
        for index, row in df.iterrows():
            data = {}
            
            # Thêm cột temp
            if 'Temp' in row:
                data['temp'] = Decimal(str(row['Temp'])) if pd.notna(row['Temp']) else None
            
            # Thêm các cột tỷ trọng D850-D949
            for i in range(850, 950):
                col_name = f'D{i}'
                if col_name in row:
                    data[col_name] = Decimal(str(row[col_name])) if pd.notna(row[col_name]) else None
            
            # Thêm cột is_system
            data['is_system'] = 1
            
            # Tạo object SKT8532
            skt8532 = SKT8532(**data)
            db.add(skt8532)
            
            # Commit mỗi 100 dòng
            if index % 100 == 0:
                await db.commit()
        
        await db.commit()
        print(f"   ✅ Đã thêm {len(df)} dòng vào SKT8532")
        
    except Exception as e:
        await db.rollback()
        print(f"   ❌ Lỗi khi seed SKT8532: {e}")
        raise


async def seed_sk8533_from_ods(db: AsyncSession, file_path: str):
    """Seed SKT8533 từ file ODS"""
    try:
        # Đọc file ODS
        df = pd.read_excel(file_path, engine="odf")
        print(f"   📖 Đọc được {len(df)} dòng dữ liệu")
        
        # Kiểm tra xem đã có dữ liệu chưa
        count_result = await db.execute(text('SELECT COUNT(*) FROM "SKT8533"'))
        count = count_result.scalar()
        if count > 0:
            print("   ℹ️ SKT8533 đã có dữ liệu, bỏ qua")
            return
        
        # Thêm dữ liệu mới
        for index, row in df.iterrows():
            data = {}
            
            # Thêm cột temp
            if 'Temp' in row:
                data['temp'] = Decimal(str(row['Temp'])) if pd.notna(row['Temp']) else None
            
            # Thêm các cột tỷ trọng d950-d999 (chữ thường)
            for i in range(950, 1000):
                col_name = f'd{i}'
                if col_name in row:
                    data[col_name] = Decimal(str(row[col_name])) if pd.notna(row[col_name]) else None
            
            # Thêm cột is_system
            data['is_system'] = 1
            
            # Tạo object SKT8533
            skt8533 = SKT8533(**data)
            db.add(skt8533)
            
            # Commit mỗi 100 dòng
            if index % 100 == 0:
                await db.commit()
        
        await db.commit()
        print(f"   ✅ Đã thêm {len(df)} dòng vào SKT8533")
        
    except Exception as e:
        await db.rollback()
        print(f"   ❌ Lỗi khi seed SKT8533: {e}")
        raise


async def seed_sk8540_from_ods(db: AsyncSession, file_path: str):
    """Seed SKT8540 từ file ODS"""
    try:
        # Đọc file ODS
        df = pd.read_excel(file_path, engine="odf")
        print(f"   📖 Đọc được {len(df)} dòng dữ liệu")
        
        # Kiểm tra xem đã có dữ liệu chưa
        count_result = await db.execute(text('SELECT COUNT(*) FROM "SKT8540"'))
        count = count_result.scalar()
        if count > 0:
            print("   ℹ️ SKT8540 đã có dữ liệu, bỏ qua")
            return
        
        # Thêm dữ liệu mới
        for index, row in df.iterrows():
            data = {}
            
            # Thêm cột temp
            if 'Temp' in row:
                data['temp'] = Decimal(str(row['Temp'])) if pd.notna(row['Temp']) else None
            
            # Thêm các cột VCF D15_700-D15_998 (chỉ số chẵn)
            for i in range(700, 999, 2):
                col_name = f'D15_{i}'
                if col_name in row:
                    data[col_name] = Decimal(str(row[col_name])) if pd.notna(row[col_name]) else None
            
            # Thêm cột is_system
            data['is_system'] = 1
            
            # Tạo object SKT8540
            skt8540 = SKT8540(**data)
            db.add(skt8540)
            
            # Commit mỗi 100 dòng
            if index % 100 == 0:
                await db.commit()
        
        await db.commit()
        print(f"   ✅ Đã thêm {len(df)} dòng vào SKT8540")
        
    except Exception as e:
        await db.rollback()
        print(f"   ❌ Lỗi khi seed SKT8540: {e}")
        raise
