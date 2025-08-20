from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File as FastAPIFile,
    status,
    Query,
)
from sqlalchemy.ext.asyncio import AsyncSession
from database.database import get_async_db
from dependencies.auth import get_current_user
from database.models import User, File as FileModel
from utils.file_handler import FileHandler
from typing import List

router = APIRouter(prefix="/file-upload", tags=["File Upload"])


@router.post("/upload/{inventory_import_id}", status_code=status.HTTP_201_CREATED)
async def upload_files(
    inventory_import_id: int,
    files: List[UploadFile] = FastAPIFile(...),
    db: AsyncSession = Depends(get_async_db),
):
    """
    Upload nhiều file cho một inventory import
    """
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Không có file nào được upload",
        )

    uploaded_files = []

    for file in files:
        if file.filename:
            # Tạo record File trong database trước để lấy ID
            file_record = FileModel(
                file_name=file.filename,
                file_path="",  # Sẽ cập nhật sau
                inventory_import_id=inventory_import_id,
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

            uploaded_files.append(
                {
                    "id": file_record.id,
                    "file_name": original_filename,
                    "file_path": file_path,
                }
            )

    return {
        "message": f"Upload thành công {len(uploaded_files)} file",
        "files": uploaded_files,
    }


@router.delete("/{file_id}", status_code=status.HTTP_200_OK)
async def delete_file(
    file_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Xóa file theo ID
    """
    from sqlalchemy import select

    # Lấy file record từ database
    result = await db.execute(select(FileModel).filter(FileModel.id == file_id))
    file_record = result.scalar_one_or_none()

    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File không tồn tại"
        )

    # Xóa file từ hệ thống
    if FileHandler.file_exists(file_record.file_path):
        FileHandler.delete_file(file_record.file_path)

    # Xóa record từ database
    await db.delete(file_record)
    await db.commit()

    return {"message": "Xóa file thành công"}


@router.get("/download/{file_id}")
async def download_file(
    file_id: int,
    token: str = Query(None, description="Authentication token"),
    db: AsyncSession = Depends(get_async_db),
):
    """
    Download file theo ID
    """
    from sqlalchemy import select
    from fastapi.responses import FileResponse
    from jose import JWTError, jwt
    from config.settings import settings

    # Xác thực token nếu có
    if token:
        try:
            payload = jwt.decode(
                token,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM],
            )
            user_id: str = payload.get("sub")
            if user_id is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Token không hợp lệ",
                )
        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Token không hợp lệ"
            )

    # Lấy file record từ database
    result = await db.execute(select(FileModel).filter(FileModel.id == file_id))
    file_record = result.scalar_one_or_none()

    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File không tồn tại"
        )

    # Kiểm tra file có tồn tại trong hệ thống không
    if not FileHandler.file_exists(file_record.file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File không tồn tại trong hệ thống",
        )

    # Trả về file để download
    return FileResponse(
        path=file_record.file_path,
        filename=file_record.file_name,
        media_type="application/octet-stream",
    )


@router.get("/inventory-import/{inventory_import_id}")
async def get_files_by_inventory_import(
    inventory_import_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lấy danh sách files của một inventory import
    """
    from sqlalchemy import select

    # Lấy danh sách files từ database
    result = await db.execute(
        select(FileModel).filter(FileModel.inventory_import_id == inventory_import_id)
    )
    files = result.scalars().all()

    return {
        "inventory_import_id": inventory_import_id,
        "files": [
            {
                "id": file.id,
                "file_name": file.file_name,
                "file_path": file.file_path,
                "created_at": file.created_at,
            }
            for file in files
        ],
    }


@router.get("/file/{file_id}")
async def get_file_by_id(
    file_id: int,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lấy thông tin file theo ID
    """
    from sqlalchemy import select

    # Lấy file record từ database
    result = await db.execute(select(FileModel).filter(FileModel.id == file_id))
    file_record = result.scalar_one_or_none()

    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File không tồn tại"
        )

    return {
        "id": file_record.id,
        "file_name": file_record.file_name,
        "file_path": file_record.file_path,
        "inventory_import_id": file_record.inventory_import_id,
        "created_at": file_record.created_at,
    }
