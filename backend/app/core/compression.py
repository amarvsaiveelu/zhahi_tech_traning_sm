import gzip
import io
import os
import shutil
import subprocess
import tempfile
from dataclasses import dataclass
from datetime import datetime
from typing import Optional

from app.db.database import new_id

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".tif"}
PDF_EXTS = {".pdf"}
VIDEO_EXTS = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v", ".flv", ".wmv"}
TEXT_DOC_EXTS = {".txt", ".csv", ".json", ".xml", ".html", ".md", ".log"}


@dataclass
class CompressionResult:
    data: bytes
    ext: str
    original_size: int
    compressed_size: int
    saved_percent: float
    method: str


def _calc_saved_percent(original_size: int, compressed_size: int) -> float:
    if original_size <= 0:
        return 0.0
    return round(max(0.0, (original_size - compressed_size) / original_size * 100), 2)


def _compress_image(content: bytes, ext: str) -> CompressionResult:
    original_size = len(content)
    try:
        from PIL import Image, ImageOps

        img = Image.open(io.BytesIO(content))
        img = ImageOps.exif_transpose(img)

        max_dim = 1920
        if max(img.width, img.height) > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        out = io.BytesIO()
        if ext in (".jpg", ".jpeg", ".bmp", ".tiff", ".tif"):
            if img.mode in ("RGBA", "LA", "P"):
                img = img.convert("RGB")
            elif img.mode != "RGB":
                img = img.convert("RGB")
            img.save(out, format="JPEG", optimize=True, quality=78)
            target_ext = ".jpg" if ext in (".bmp", ".tiff", ".tif") else ext
            method = "pillow-jpeg"
        elif ext == ".webp":
            img.save(out, format="WEBP", optimize=True, quality=78, method=6)
            target_ext = ".webp"
            method = "pillow-webp"
        elif ext == ".png":
            img.save(out, format="PNG", optimize=True, compress_level=9)
            target_ext = ".png"
            method = "pillow-png"
        else:
            return CompressionResult(content, ext, original_size, original_size, 0.0, "none")

        compressed = out.getvalue()
        if len(compressed) < original_size:
            return CompressionResult(
                compressed,
                target_ext,
                original_size,
                len(compressed),
                _calc_saved_percent(original_size, len(compressed)),
                method,
            )
    except Exception:
        pass
    return CompressionResult(content, ext, original_size, original_size, 0.0, "none")


def _compress_pdf(content: bytes, ext: str) -> CompressionResult:
    original_size = len(content)
    try:
        from pypdf import PdfReader, PdfWriter

        reader = PdfReader(io.BytesIO(content))
        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)

        for page in writer.pages:
            try:
                page.compress_content_streams()
            except Exception:
                pass

        try:
            writer.compress_identical_objects(remove_identicals=True, remove_orphans=True)
        except Exception:
            pass

        if reader.metadata:
            writer.add_metadata(reader.metadata)

        out = io.BytesIO()
        writer.write(out)
        compressed = out.getvalue()
        if len(compressed) < original_size:
            return CompressionResult(
                compressed,
                ext,
                original_size,
                len(compressed),
                _calc_saved_percent(original_size, len(compressed)),
                "pypdf-stream",
            )
    except Exception:
        pass
    return CompressionResult(content, ext, original_size, original_size, 0.0, "none")


def _get_ffmpeg_exe() -> Optional[str]:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def _compress_video(content: bytes, ext: str) -> CompressionResult:
    original_size = len(content)
    ffmpeg_exe = _get_ffmpeg_exe()
    if not ffmpeg_exe:
        return CompressionResult(content, ext, original_size, original_size, 0.0, "none")

    in_path = None
    out_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as in_file:
            in_file.write(content)
            in_path = in_file.name
        out_fd, out_path = tempfile.mkstemp(suffix=".mp4")
        os.close(out_fd)

        cmd = [
            ffmpeg_exe,
            "-y",
            "-i", in_path,
            "-vcodec", "libx264",
            "-crf", "28",
            "-preset", "veryfast",
            "-vf", "scale='min(1280,iw)':-2",
            "-acodec", "aac",
            "-b:a", "96k",
            "-movflags", "+faststart",
            out_path,
        ]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=180)
        if proc.returncode == 0 and os.path.isfile(out_path):
            with open(out_path, "rb") as f:
                compressed = f.read()
            if 0 < len(compressed) < original_size:
                return CompressionResult(
                    compressed,
                    ".mp4",
                    original_size,
                    len(compressed),
                    _calc_saved_percent(original_size, len(compressed)),
                    "ffmpeg-h264",
                )
    except Exception:
        pass
    finally:
        for p in (in_path, out_path):
            if p and os.path.isfile(p):
                try:
                    os.remove(p)
                except OSError:
                    pass
    return CompressionResult(content, ext, original_size, original_size, 0.0, "none")


def _compress_text_doc(content: bytes, ext: str) -> CompressionResult:
    original_size = len(content)
    try:
        compressed = gzip.compress(content, compresslevel=9)
        if len(compressed) < original_size:
            return CompressionResult(
                compressed,
                f"{ext}.gz",
                original_size,
                len(compressed),
                _calc_saved_percent(original_size, len(compressed)),
                "gzip",
            )
    except Exception:
        pass
    return CompressionResult(content, ext, original_size, original_size, 0.0, "none")


def compress_uploaded_file(content: bytes, filename: str, content_type: Optional[str] = None) -> CompressionResult:
    """
    Auto-compress uploaded documents, images, and video files before storage.
    Returns original bytes if compression does not reduce size.
    """
    ext = os.path.splitext(filename or "")[1].lower()
    if ext in IMAGE_EXTS:
        return _compress_image(content, ext)
    if ext in PDF_EXTS:
        return _compress_pdf(content, ext)
    if ext in VIDEO_EXTS or (content_type and content_type.startswith("video/")):
        return _compress_video(content, ext or ".mp4")
    if ext in TEXT_DOC_EXTS:
        return _compress_text_doc(content, ext)
    return CompressionResult(content, ext, len(content), len(content), 0.0, "none")


def store_compressed_upload(
    *,
    db,
    content: bytes,
    original_filename: str,
    target_dir: str,
    filename_prefix: str,
    url_prefix: str = "/uploads",
    content_type: Optional[str] = None,
    category: str = "general",
    uploaded_by_id: Optional[str] = None,
    forced_filename: Optional[str] = None,
) -> dict:
    """Compress raw bytes, write to disk, and record compression metadata in MongoDB."""
    os.makedirs(target_dir, exist_ok=True)
    result = compress_uploaded_file(content, original_filename, content_type)

    if forced_filename:
        base = os.path.splitext(forced_filename)[0]
        safe_filename = f"{base}{result.ext}"
    else:
        import time as _time
        import uuid as _uuid
        safe_filename = f"{filename_prefix}_{int(_time.time())}_{_uuid.uuid4().hex[:8]}{result.ext}"

    target_path = os.path.join(target_dir, safe_filename)
    with open(target_path, "wb") as f:
        f.write(result.data)

    file_url = f"{url_prefix.rstrip('/')}/{safe_filename}"

    if db is not None:
        db["file_uploads"].insert_one({
            "id": new_id(),
            "original_filename": original_filename,
            "stored_filename": safe_filename,
            "file_url": file_url,
            "category": category,
            "content_type": content_type,
            "original_size_bytes": result.original_size,
            "compressed_size_bytes": result.compressed_size,
            "saved_percent": result.saved_percent,
            "compression_method": result.method,
            "uploaded_by_id": str(uploaded_by_id) if uploaded_by_id else None,
            "created_at": datetime.utcnow(),
        })

    return {
        "file_url": file_url,
        "filename": safe_filename,
        "original_size": result.original_size,
        "compressed_size": result.compressed_size,
        "saved_percent": result.saved_percent,
        "compression_method": result.method,
    }
