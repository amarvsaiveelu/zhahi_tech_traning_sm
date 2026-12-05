import os
import sys

if sys.platform == "win32":
    # On Windows, Windows Application Control (Smart App Control) can block
    # unofficial or pip-downloaded pyd wheels (psycopg_binary).
    # Force psycopg to use its pure-ctypes python implementation:
    os.environ.setdefault("PSYCOPG_IMPL", "python")

    # Ensure PostgreSQL bin directory is in PATH and DLL search path
    pg_dirs = [
        r"C:\Program Files\PostgreSQL\18\bin",
        r"C:\Program Files\PostgreSQL\17\bin",
        r"C:\Program Files\PostgreSQL\16\bin",
        r"C:\Program Files\PostgreSQL\15\bin",
        r"C:\Program Files\PostgreSQL\14\bin",
    ]
    for pg_dir in pg_dirs:
        if os.path.isdir(pg_dir):
            if pg_dir not in os.environ.get("PATH", ""):
                os.environ["PATH"] = pg_dir + ";" + os.environ.get("PATH", "")
            if hasattr(os, "add_dll_directory"):
                try:
                    os.add_dll_directory(pg_dir)
                except Exception:
                    pass
            break
