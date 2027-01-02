"""Private descriptor-relative storage on the qualified macOS volume."""

import ctypes
import fcntl
import hashlib
import os
import stat
from contextlib import contextmanager
from uuid import UUID

from a2md.config import Settings

MIB = 1 << 20
DIRECTORY = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
READ = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
CREATE = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW


class UnsafeStorage(Exception):
    pass


def require(condition):
    if not condition:
        raise UnsafeStorage


def private(fd, directory=False):
    info = os.fstat(fd)
    require(info.st_uid == os.getuid())
    if directory:
        require(stat.S_ISDIR(info.st_mode) and stat.S_IMODE(info.st_mode) == 0o700)
    else:
        require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1)
        require(stat.S_IMODE(info.st_mode) in (0o400, 0o600))
    return info


def flush(fd):
    os.fsync(fd)
    fcntl.fcntl(fd, fcntl.F_FULLFSYNC)


@contextmanager
def root(settings: Settings, *, initialize=False, exclusive=False):
    """Pin the private directory. Reject a substituted profile or cluster."""
    base = settings.credential_dir
    require(settings.profile in ("development", "test") and base.resolve() == base.absolute())
    name = "artifacts-" + settings.profile
    parent = os.open(base, DIRECTORY)
    try:
        private(parent, True)
        if exclusive or initialize:
            fcntl.flock(parent, fcntl.LOCK_EX)
        with os.fdopen(os.open("cluster", READ, dir_fd=parent), "rb") as marker:
            private(marker.fileno())
            cluster = marker.read(128).strip()
            require(cluster.startswith(b"a2md_"))
        if initialize:
            os.mkdir(name, 0o700, dir_fd=parent)
        directory = os.open(name, DIRECTORY, dir_fd=parent)
        try:
            info = private(directory, True)
            identity = hashlib.sha256(cluster + f":{name}:{info.st_ino}".encode()).digest()
            if initialize:
                with os.fdopen(os.open(".identity", CREATE, 0o600, dir_fd=directory), "wb", 0) as f:
                    require(f.write(identity) == len(identity))
                    flush(f.fileno())
                os.fsync(directory)
                os.fsync(parent)
            with os.fdopen(os.open(".identity", READ, dir_fd=directory), "rb") as f:
                private(f.fileno())
                require(f.read(33) == identity)
            yield directory
        finally:
            os.close(directory)
    finally:
        os.close(parent)


def key(row, staged=False):
    require(isinstance(row.id, UUID) and row.storage_key == row.id.hex)
    return row.id.hex + (".part" if staged else "")


def checked(directory, row, staged=False):
    """Return a verified open handle. Never resolve the path again for reads."""
    name = key(row, staged)
    info = os.stat(name, dir_fd=directory, follow_symlinks=False)
    require(stat.S_ISREG(info.st_mode) and info.st_ino == row.inode and info.st_nlink == 1)
    f = os.fdopen(os.open(name, READ, dir_fd=directory), "rb")
    try:
        info = private(f.fileno())
        require(info.st_ino == row.inode and info.st_size == row.byte_size <= MIB)
        require(stat.S_IMODE(info.st_mode) == 0o400)
        require(hashlib.file_digest(f, "sha256").hexdigest() == row.sha256)
        f.seek(0)
        return f
    except BaseException:
        f.close()
        raise


def publish(directory, row):
    """Darwin RENAME_EXCL is an atomic same-directory no-replace rename."""
    with checked(directory, row, True) as f:
        flush(f.fileno())
        rename = ctypes.CDLL(None, use_errno=True).renameatx_np
        rename.argtypes = [
            ctypes.c_int,
            ctypes.c_char_p,
            ctypes.c_int,
            ctypes.c_char_p,
            ctypes.c_uint,
        ]
        if rename(directory, key(row, True).encode(), directory, key(row).encode(), 0x4):
            raise OSError(ctypes.get_errno(), "Exclusive publication failed")
    os.fsync(directory)
