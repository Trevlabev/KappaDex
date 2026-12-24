"""Provision NSIS 3.11 amd64 support from the hash-pinned Debian package.

The upstream Windows 3.11 installer omits amd64 stubs. Debian 3.11-1
builds those stubs/plugins from the same NSIS version. Do not replace
the host compiler or modify its other target architectures.
"""
import hashlib
import io
import pathlib
import struct
import sys
import tarfile

SHA256 = "103a3284c1a5356efa0aba90fdfc391c3cde8e7df8726377cef0f98471584047"
PACKAGE = "https://deb.debian.org/debian/pool/main/n/nsis/nsis-common_3.11-1_all.deb"


def extract_support(archive, destination):
    data = pathlib.Path(archive).read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit("NSIS amd64 support package checksum mismatch")
    if not data.startswith(b"!<arch>\n"):
        raise SystemExit("Invalid Debian archive")
    pos = 8
    while pos < len(data):
        hdr = data[pos:pos + 60]
        size = int(hdr[48:58].strip())
        body = data[pos + 60:pos + 60 + size]
        if hdr[:16].strip().rstrip(b"/") == b"data.tar.xz":
            break
        pos += 60 + size + size % 2
    else:
        raise SystemExit("Missing package data")
    files = {}
    with tarfile.open(fileobj=io.BytesIO(body), mode="r:xz") as tar:
        for member in tar.getmembers():
            path = pathlib.PurePosixPath(member.name)
            if path.parts[:3] != ("usr", "share", "nsis") or not member.isfile():
                continue
            rel = pathlib.PurePosixPath(*path.parts[3:])
            if (len(rel.parts) == 2 and rel.parts[0] == "Stubs" and rel.name.endswith("-amd64-unicode")) or (
                    len(rel.parts) == 3 and rel.parts[:2] == ("Plugins", "amd64-unicode") and rel.suffix == ".dll") or str(rel) == "Bin/RegTool-amd64.bin":
                payload = tar.extractfile(member).read()
                pe = struct.unpack_from("<I", payload, 60)[0]
                if payload[:2] != b"MZ" or payload[pe:pe + 6] != b"PE\0\0\x64\x86":
                    raise SystemExit(f"Unexpected binary architecture: {rel}")
                files[str(rel)] = payload
        copyright_member = tar.getmember("./usr/share/doc/nsis-common/copyright")
        license_bytes = tar.extractfile(copyright_member).read()
    required = {"Stubs/zlib-amd64-unicode", "Plugins/amd64-unicode/System.dll",
                "Plugins/amd64-unicode/nsDialogs.dll"}
    if not required.issubset(files):
        raise SystemExit("Incomplete amd64 support package")
    root = pathlib.Path(destination)
    for rel, payload in files.items():
        target = root / rel
        if target.exists() and target.read_bytes() != payload:
            raise SystemExit(f"Refusing to replace differing existing target: {rel}")
    for rel, payload in files.items():
        target = root / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(payload)
    (root / "NSIS-debian-amd64-copyright.txt").write_bytes(license_bytes)
    print(f"Verified and provisioned {len(files)} NSIS amd64 support files from SHA256 {SHA256}")


if __name__ == "__main__":
    extract_support(sys.argv[1], sys.argv[2])
