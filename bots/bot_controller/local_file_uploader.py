import logging
import os
import shutil
import threading
from pathlib import Path

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)


class LocalFileUploader:
    """Same interface as S3FileUploader / AzureFileUploader, but copies the file into a local directory."""

    def __init__(self, directory, filename):
        """
        Args:
            directory (str): Root directory of the local storage (the FileSystemStorage location)
            filename (str): The name of the stored file, relative to directory
        """
        self.directory = directory
        self.filename = filename
        self._upload_thread = None

    def upload_file(self, file_path: str, callback=None):
        self._upload_thread = threading.Thread(target=self._upload_worker, args=(file_path, callback), daemon=True)
        self._upload_thread.start()

    def _upload_worker(self, file_path: str, callback=None):
        try:
            file_path = Path(file_path)
            if not file_path.exists():
                raise FileNotFoundError(f"File not found: {file_path}")

            destination = Path(self.directory) / self.filename
            # Make sure the destination stays inside the storage directory
            if not destination.resolve().is_relative_to(Path(self.directory).resolve()):
                raise ValueError(f"Invalid destination filename: {self.filename}")
            os.makedirs(destination.parent, exist_ok=True)

            # Copy to a temp file first, then rename, so a partially written file is never visible
            tmp_destination = destination.with_name(destination.name + ".part")
            shutil.copyfile(file_path, tmp_destination)
            os.replace(tmp_destination, destination)

            logger.info(f"Successfully saved {file_path} to {destination}")

            if callback:
                callback(True)

        except Exception as e:
            logger.error(f"Local save error: {e}")
            if callback:
                callback(False)

    def wait_for_upload(self):
        if self._upload_thread and self._upload_thread.is_alive():
            self._upload_thread.join()

    def delete_file(self, file_path: str):
        """Delete a file from the local filesystem."""
        file_path = Path(file_path)
        if file_path.exists():
            file_path.unlink()
