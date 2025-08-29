from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from database.models import (
    InventoryImport, 
    ImportDetail, 
    InventoryExport, 
    ExportDetail,   
    Supplier,
    Branch,
    Product
)

from typing import Optional
from datetime import datetime, timedelta
from .daily_balance_service import DailyBalanceService
from schemas.report import (
    InventoryReportResponse, InventoryReportItem,
    ImportReportRequest, ImportReportResponse, ImportReportItem,
    ExportReportRequest, ExportReportResponse, ExportReportItem
)


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.daily_balance_service = DailyBalanceService(db)

    async def get_inventory_report(
        self,
        start_date: datetime,
        end_date: datetime,
        product_id: int,
        branch_id: int
    ) -> InventoryReportResponse:
        """
        Tạo báo cáo xuất nhập tồn theo quantity_actual - Sử dụng daily balance table
        """

        # Chuyển đổi datetime sang date
        start_date_only = start_date.date()
        end_date_only = end_date.date()

        # Lấy tên product
        product_result = await self.db.execute(
            select(Product.product_name).where(Product.id == product_id)
        )
        product_name = product_result.scalar_one_or_none()
        if not product_name:
            raise ValueError(f"Không tìm thấy product với ID {product_id}")

        # Lấy dữ liệu từ daily balance table cho product này và branch này
        try:
            daily_balances = await self.daily_balance_service.get_balance_for_date_range(
                start_date_only, end_date_only, product_id, branch_id
            )
        except Exception as e:
            print(f"Error in get_balance_for_date_range: {e}")
            daily_balances = []

        # Nếu không có dữ liệu trong daily balance, tính toán và lưu vào
        if not daily_balances:
            try:
                await self.daily_balance_service.initialize_historical_data(
                    start_date_only, end_date_only, product_id, branch_id
                )
                daily_balances = await self.daily_balance_service.get_balance_for_date_range(
                    start_date_only, end_date_only, product_id, branch_id
                )
            except Exception as e:
                print(f"Error in initialize_historical_data: {e}")
                daily_balances = []

        # Lấy tên branch
        branch_result = await self.db.execute(
            select(Branch.branch_name).where(Branch.id == branch_id)
        )
        branch_name = branch_result.scalar_one_or_none()

        # Tạo danh sách ngày từ start_date đến end_date
        date_list = []
        current_date = start_date_only
        while current_date <= end_date_only:
            date_list.append(current_date)
            current_date += timedelta(days=1)

        # Tạo report items từ daily balance data
        report_items = []
        daily_balance_dict = {balance.balance_date: balance for balance in daily_balances}

        for date in date_list:
            balance = daily_balance_dict.get(date)
            
            if balance:
                # Có dữ liệu trong daily balance
                report_items.append(InventoryReportItem(
                    product_name=product_name,
                    date=datetime.combine(date, datetime.min.time()),
                    opening_balance=float(balance.opening_balance),
                    import_quantity=float(balance.total_import),
                    export_quantity=float(balance.total_export),
                    ending_balance=float(balance.closing_balance),
                    branch_name=branch_name or "Không xác định"
                ))
            else:
                # Không có dữ liệu, tạo record với giá trị 0
                report_items.append(InventoryReportItem(
                    product_name=product_name,
                    date=datetime.combine(date, datetime.min.time()),
                    opening_balance=0.0,
                    import_quantity=0.0,
                    export_quantity=0.0,
                    ending_balance=0.0,
                    branch_name=branch_name or "Không xác định"
                ))

        try:
            return InventoryReportResponse(
                data=report_items,
                total_records=len(report_items),
                start_date=start_date,
                end_date=end_date,
                product_filter=product_name,
                branch_filter=branch_name
            )
        except Exception as e:
            print(f"Error creating response: {e}")
            # Fallback response
            return InventoryReportResponse(
                data=[],
                total_records=0,
                start_date=start_date,
                end_date=end_date,
                product_filter=product_name or "Unknown",
                branch_filter=branch_name or "Unknown"
            )

    async def get_inventory_report_legacy(
        self,
        start_date: datetime,
        end_date: datetime,
        supplier_id: Optional[int] = None
    ) -> InventoryReportResponse:
        """
        Tạo báo cáo xuất nhập tồn theo quantity_actual - Phiên bản cũ (để so sánh)
        """
        # Tính tồn kho đầu kỳ (tất cả import/export trước start_date)
        # Tối ưu: Sử dụng index trên import_date và export_date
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
        # TODO: Với dữ liệu lớn, có thể cân nhắc:
        # 1. Tạo bảng tổng hợp daily_balance để cache tồn kho theo ngày
        # 2. Sử dụng materialized view
        # 3. Tính tồn kho đầu kỳ từ bảng cache thay vì scan toàn bộ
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

    async def get_import_report(self, request: ImportReportRequest) -> ImportReportResponse:
        """
        Lấy báo cáo nhập kho theo mặt hàng
        """
        from database.models import ImportDetail, InventoryImport, Product, Branch
        
        # Lấy tên mặt hàng
        product_query = select(Product.product_name).where(Product.id == request.product_id)
        product_result = await self.db.execute(product_query)
        product_name = product_result.scalar_one()
        
        # Lấy tên chi nhánh nếu có
        branch_name = None
        if request.branch_id:
            branch_query = select(Branch.branch_name).where(Branch.id == request.branch_id)
            branch_result = await self.db.execute(branch_query)
            branch_name = branch_result.scalar_one()
        
        
        # Query để lấy dữ liệu nhập kho với eager loading - lấy theo InventoryImport
        query = select(InventoryImport).options(
            selectinload(InventoryImport.supplier),
            selectinload(InventoryImport.vehicle),
            selectinload(InventoryImport.branch),
            selectinload(InventoryImport.import_details).selectinload(ImportDetail.product)
        ).where(
            and_(
                InventoryImport.import_date >= datetime.combine(request.start_date, datetime.min.time()),
                InventoryImport.import_date <= datetime.combine(request.end_date, datetime.max.time())
            )
        )
        
        # Thêm filter theo chi nhánh nếu có
        if request.branch_id:
            query = query.where(InventoryImport.branch_id == request.branch_id)
        
        query = query.order_by(InventoryImport.import_date.desc())
        
        result = await self.db.execute(query)
        inventory_imports = result.scalars().all()
        
        # Tạo danh sách items
        import_items = []
        total_import = 0.0
        
        for inventory_import in inventory_imports:
            # Tìm ImportDetail cho product_id này
            product_import_details = [
                detail for detail in inventory_import.import_details 
                if detail.product_id == request.product_id and detail.ltt and detail.ltt > 0
            ]
            
            if product_import_details:
                # Tính tổng ltt cho product này trong lệnh nhập này
                import_quantity = sum(float(detail.ltt) for detail in product_import_details)
                
                import_items.append(ImportReportItem(
                    product_name=product_name,
                    date=inventory_import.import_date,
                    import_quantity=import_quantity,
                    supplier_name=inventory_import.supplier.supplier_name,
                    vehicle_plate=inventory_import.vehicle.license_plate,
                    import_code=inventory_import.import_code,
                    import_date=inventory_import.import_date,
                    branch_name=inventory_import.branch.branch_name
                ))
                total_import += import_quantity
        
        return ImportReportResponse(
            items=import_items,
            product_filter=product_name,
            branch_filter=branch_name,
            total_import=total_import
        )

    async def get_export_report(self, request: ExportReportRequest) -> ExportReportResponse:
        """
        Lấy báo cáo xuất kho theo mặt hàng
        """
        from database.models import ExportDetail, InventoryExport, Product, Branch
        
        # Lấy tên mặt hàng
        product_query = select(Product.product_name).where(Product.id == request.product_id)
        product_result = await self.db.execute(product_query)
        product_name = product_result.scalar_one()
        
        # Lấy tên chi nhánh nếu có
        branch_name = None
        if request.branch_id:
            branch_query = select(Branch.branch_name).where(Branch.id == request.branch_id)
            branch_result = await self.db.execute(branch_query)
            branch_name = branch_result.scalar_one()
        
        # Query để lấy dữ liệu xuất kho với eager loading - lấy theo InventoryExport
        query = select(InventoryExport).options(
            selectinload(InventoryExport.vehicle),
            selectinload(InventoryExport.branch),
            selectinload(InventoryExport.export_details).selectinload(ExportDetail.product)
        ).where(
            and_(
                InventoryExport.export_date >= datetime.combine(request.start_date, datetime.min.time()),
                InventoryExport.export_date <= datetime.combine(request.end_date, datetime.max.time())
            )
        )
        
        # Thêm filter theo chi nhánh nếu có
        if request.branch_id:
            query = query.where(InventoryExport.branch_id == request.branch_id)
        
        query = query.order_by(InventoryExport.export_date.desc())
        
        result = await self.db.execute(query)
        inventory_exports = result.scalars().all()
        
        # Tạo danh sách items
        export_items = []
        total_export = 0.0
        
        for inventory_export in inventory_exports:
            # Tìm ExportDetail cho product_id này
            product_export_details = [
                detail for detail in inventory_export.export_details 
                if detail.product_id == request.product_id and detail.quantity_actual and detail.quantity_actual > 0
            ]
            
            if product_export_details:
                # Tính tổng quantity cho product này trong lệnh xuất này
                export_quantity = sum(float(detail.quantity_actual) for detail in product_export_details)
                
                export_items.append(ExportReportItem(
                    product_name=product_name,
                    date=inventory_export.export_date,
                    export_quantity=export_quantity,
                    vehicle_plate=inventory_export.vehicle.license_plate,
                    export_code=inventory_export.export_code,
                    export_date=inventory_export.export_date,
                    branch_name=inventory_export.branch.branch_name
                ))
                total_export += export_quantity
        
        return ExportReportResponse(
            items=export_items,
            product_filter=product_name,
            branch_filter=branch_name,
            total_export=total_export
        )
