import os
import shutil
from pathlib import Path
from fastapi import UploadFile


class FileHandler:
    """Utility class để xử lý file upload và download"""

    UPLOAD_DIR = "uploads/files"

    @classmethod
    def get_upload_path(cls) -> Path:
        """Lấy đường dẫn thư mục upload"""
        return Path(cls.UPLOAD_DIR)

    @classmethod
    def save_uploaded_file(cls, file: UploadFile, file_id: int) -> tuple[str, str]:
        """
        Lưu file được upload

        Args:
            file: File được upload
            file_id: ID của file trong database

        Returns:
            tuple: (file_name, file_path)
        """
        # Tạo thư mục nếu chưa tồn tại
        upload_path = cls.get_upload_path()
        upload_path.mkdir(parents=True, exist_ok=True)

        # Tạo tên file với ID để tránh trùng lặp
        file_extension = Path(file.filename).suffix if file.filename else ""
        new_filename = f"{file_id}{file_extension}"
        file_path = upload_path / new_filename

        # Lưu file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        return file.filename or "unknown", str(file_path)

    @classmethod
    def delete_file(cls, file_path: str) -> bool:
        """
        Xóa file từ hệ thống

        Args:
            file_path: Đường dẫn file cần xóa

        Returns:
            bool: True nếu xóa thành công, False nếu không
        """
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception:
            return False

    @classmethod
    def get_file_path(cls, file_id: int, file_extension: str = "") -> str:
        """
        Tạo đường dẫn file dựa trên ID

        Args:
            file_id: ID của file
            file_extension: Phần mở rộng của file

        Returns:
            str: Đường dẫn file
        """
        upload_path = cls.get_upload_path()
        filename = f"{file_id}{file_extension}"
        return str(upload_path / filename)

    @classmethod
    def file_exists(cls, file_path: str) -> bool:
        """
        Kiểm tra file có tồn tại không

        Args:
            file_path: Đường dẫn file

        Returns:
            bool: True nếu file tồn tại
        """
        return os.path.exists(file_path)
