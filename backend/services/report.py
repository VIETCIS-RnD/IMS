from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from database.models import (
    InventoryImport, 
    ImportDetail, 
    InventoryExport, 
    ExportDetail, 
    Supplier
)
from schemas.report import InventoryReportItem, InventoryReportResponse
from typing import Optional
from datetime import datetime, timedelta


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_inventory_report(
        self,
        start_date: datetime,
        end_date: datetime,
        supplier_id: Optional[int] = None
    ) -> InventoryReportResponse:
        """
        Tạo báo cáo xuất nhập tồn theo quantity_actual
        """
        # Tính tồn kho đầu kỳ (tất cả import/export trước start_date)
        # Tính tổng import trước start_date
        opening_import_query = select(
            func.coalesce(func.sum(ImportDetail.ltt), 0)
        ).join(
            InventoryImport, ImportDetail.inventory_import_id == InventoryImport.id
        ).where(
            and_(
                InventoryImport.import_date < start_date,
                ImportDetail.ltt.isnot(None)
            )
        )

        # Tính tổng export trước start_date
        opening_export_query = select(
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0)
        ).join(
            InventoryExport, ExportDetail.inventory_export_id == InventoryExport.id
        ).where(
            and_(
                InventoryExport.export_date < start_date,
                ExportDetail.quantity_actual.isnot(None)
            )
        )

        # Thêm filter supplier cho opening balance nếu có
        if supplier_id:
            opening_import_query = opening_import_query.where(
                InventoryImport.supplier_id == supplier_id
            )
            # Export không có supplier_id nên không cần filter

        # Thực thi queries tính tồn kho đầu kỳ
        opening_import_result = await self.db.execute(opening_import_query)
        opening_export_result = await self.db.execute(opening_export_query)
        
        opening_import = opening_import_result.scalar_one() or 0.0
        opening_export = opening_export_result.scalar_one() or 0.0
        
        # Convert to float to avoid type mismatch
        opening_import = float(opening_import)
        opening_export = float(opening_export)
        
        opening_balance = opening_import - opening_export

        # Xây dựng query cơ bản cho import trong kỳ
        import_query = select(
            InventoryImport.import_date.label('date'),
            Supplier.supplier_name,
            func.coalesce(func.sum(ImportDetail.ltt), 0).label('import_quantity')
        ).join(
            ImportDetail, InventoryImport.id == ImportDetail.inventory_import_id
        ).join(
            Supplier, InventoryImport.supplier_id == Supplier.id
        ).where(
            and_(
                InventoryImport.import_date >= start_date,
                InventoryImport.import_date <= end_date,
                ImportDetail.ltt.isnot(None)
            )
        ).group_by(
            InventoryImport.import_date,
            Supplier.supplier_name
        )

        # Xây dựng query cơ bản cho export trong kỳ
        export_query = select(
            InventoryExport.export_date.label('date'),
            func.coalesce(func.sum(ExportDetail.quantity_actual), 0).label('export_quantity')
        ).join(
            ExportDetail, InventoryExport.id == ExportDetail.inventory_export_id
        ).where(
            and_(
                InventoryExport.export_date >= start_date,
                InventoryExport.export_date <= end_date,
                ExportDetail.quantity_actual.isnot(None)
            )
        ).group_by(
            InventoryExport.export_date
        )

        # Thêm filter supplier nếu có
        if supplier_id:
            import_query = import_query.where(InventoryImport.supplier_id == supplier_id)
            # Lấy tên supplier để hiển thị
            supplier_result = await self.db.execute(
                select(Supplier.supplier_name).where(Supplier.id == supplier_id)
            )
            supplier_name = supplier_result.scalar_one_or_none()
        else:
            supplier_name = None

        # Thực thi queries
        import_result = await self.db.execute(import_query)
        export_result = await self.db.execute(export_query)

        # Chuyển đổi kết quả thành dictionaries
        import_data = {}
        for row in import_result:
            date_key = row.date.date()
            if date_key not in import_data:
                import_data[date_key] = {}
            import_data[date_key][row.supplier_name] = float(row.import_quantity)

        export_data = {}
        for row in export_result:
            date_key = row.date.date()
            export_data[date_key] = float(row.export_quantity)

        # Tạo danh sách ngày từ start_date đến end_date
        date_list = []
        current_date = start_date.date()
        while current_date <= end_date.date():
            date_list.append(current_date)
            current_date += timedelta(days=1)

        # Tính toán tồn kho và tạo kết quả
        running_balance = opening_balance  # Bắt đầu với tồn kho đầu kỳ
        report_items = []

        for date in date_list:
            # Tính import cho ngày này
            daily_import = 0.0
            suppliers_for_date = []
            
            if date in import_data:
                for supplier_name, import_qty in import_data[date].items():
                    daily_import += import_qty
                    suppliers_for_date.append(supplier_name)
            
            # Tính export cho ngày này
            daily_export = export_data.get(date, 0.0)
            
            # Cập nhật tồn kho: tồn kho đầu ngày + nhập - xuất = tồn kho cuối ngày
            ending_balance = running_balance + daily_import - daily_export
            
            # Tạo item cho báo cáo
            if supplier_id:
                # Nếu có filter supplier, chỉ hiển thị supplier đó
                if suppliers_for_date:
                    for supplier_name in suppliers_for_date:
                        supplier_import = import_data[date].get(supplier_name, 0.0)
                        report_items.append(InventoryReportItem(
                            supplier_name=supplier_name,
                            date=datetime.combine(date, datetime.min.time()),
                            opening_balance=running_balance,
                            import_quantity=supplier_import,
                            export_quantity=daily_export,
                            ending_balance=ending_balance
                        ))
                else:
                    # Hiển thị ngày ngay cả khi không có import/export
                    report_items.append(InventoryReportItem(
                        supplier_name=supplier_name or "Tổng hợp",
                        date=datetime.combine(date, datetime.min.time()),
                        opening_balance=running_balance,
                        import_quantity=0.0,
                        export_quantity=daily_export,
                        ending_balance=ending_balance
                    ))
            else:
                # Nếu không có filter supplier
                if suppliers_for_date:
                    # Hiển thị từng supplier riêng biệt
                    for supplier_name in suppliers_for_date:
                        supplier_import = import_data[date].get(supplier_name, 0.0)
                        report_items.append(InventoryReportItem(
                            supplier_name=supplier_name,
                            date=datetime.combine(date, datetime.min.time()),
                            opening_balance=running_balance,
                            import_quantity=supplier_import,
                            export_quantity=daily_export,
                            ending_balance=ending_balance
                        ))
                else:
                    # Hiển thị ngày ngay cả khi không có import/export
                    report_items.append(InventoryReportItem(
                        supplier_name="Tổng hợp",
                        date=datetime.combine(date, datetime.min.time()),
                        opening_balance=running_balance,
                        import_quantity=0.0,
                        export_quantity=daily_export,
                        ending_balance=ending_balance
                    ))
            
            # Cập nhật tồn kho cho ngày tiếp theo
            running_balance = ending_balance

        return InventoryReportResponse(
            data=report_items,
            total_records=len(report_items),
            start_date=start_date,
            end_date=end_date,
            supplier_filter=supplier_name
        )
