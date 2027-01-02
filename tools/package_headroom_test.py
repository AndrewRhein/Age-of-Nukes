"""Independent boundary and exact ZIP-byte parity for desktop packaging diagnostics.

Run: python3 tools/package_headroom_test.py [path/to/representative.pck]
The optional file is copied into a temporary fixture; no original is modified.
"""
import contextlib
import io
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import zipfile

script = pathlib.Path(__file__).with_name("desktop.sh").read_text()
marker = "python3 - \"$dest\" <<'PY'\n"
assert script.count(marker) == 1
code = script.split(marker, 1)[1].split("\nPY\n", 1)[0]
report = code[code.index("print(target,"):]
mib = 1024**2
cap = 512*mib
unpacked_cap = 1024**3
warning = "Warning: Windows update is at or above 480 MiB"


def check(packed, unpacked, warn, failure):
    out = io.StringIO()
    error = None
    with contextlib.redirect_stdout(out):
        try:
            exec(report, {"target": "sample.zip", "packed": packed,
                          "unpacked": unpacked, "sys": sys})
        except SystemExit as exc:
            error = exc.code
    text = out.getvalue()
    assert f"sample.zip {packed/1e6:.0f} MB to download, {unpacked/1e6:.0f} MB unpacked" in text
    assert f"{packed} bytes packed; {cap-packed} bytes ({(cap-packed)/mib:.2f} MiB) remaining" in text
    assert (warning in text) == warn, text
    assert error == ("Too large for the installed launcher" if failure else None), error


check(479*mib, 1, False, False)
check(480*mib-1, 1, False, False)
check(480*mib, 1, True, False)
check(cap-1, unpacked_cap, True, False)
check(cap, unpacked_cap, True, False)
check(cap+1, 1, True, True)
check(1, unpacked_cap+1, False, True)

assert len(sys.argv) <= 2, "Usage: package_headroom_test.py [representative.pck]"
with tempfile.TemporaryDirectory(prefix="aon-package-budget-") as folder:
    base = pathlib.Path(folder)
    stage, dest = base/"stage", base/"dest"
    (stage/"engine").mkdir(parents=True)
    dest.mkdir()
    pack = stage/"Age of Nukes.pck"
    if len(sys.argv) == 2:
        shutil.copyfile(pathlib.Path(sys.argv[1]), pack)
    else:
        pack.write_bytes(b"sample-pack\0" * 1234)
    (stage/"ROSTER.md").write_text("Sample roster\n")
    (stage/"engine"/"b.mjs").write_text("export const b = 2;\n")
    (stage/"engine"/"a.mjs").write_text("export const a = 1;\n")
    # Reproduce the original order, time metadata and deflate level.
    files = [pack, stage/"ROSTER.md", *sorted((stage/"engine").glob("*.mjs"))]
    for f in files:
        os.utime(f, (1700000000, 1700000000))
    reference = base/"reference.zip"
    with zipfile.ZipFile(reference, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
        for f in files:
            z.write(f, f.relative_to(stage))
    result = subprocess.run([sys.executable, "-c", code, str(dest)], cwd=stage,
                            text=True, capture_output=True, check=True)
    target = dest/"Age-of-Nukes-Update.zip"
    assert reference.read_bytes() == target.read_bytes(), "ZIP bytes changed"
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        for f in files:
            assert z.read(str(f.relative_to(stage))) == f.read_bytes()
    assert f"{target.stat().st_size} bytes packed" in result.stdout
    print(f"Pass: exact ZIP bytes unchanged ({target.stat().st_size} bytes), all entries verified")
print("Pass: exact 480 MiB warning, 512 MiB and 1 GiB hard-limit boundaries")
