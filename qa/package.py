"""Rebuild a reproducible unpacked-extension archive from ext/."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
source = root / 'ext'
archive = root / 'downloads/Bet-Analyser-Chrome.zip'
archive.parent.mkdir(exist_ok=True)
files = {f.relative_to(source).as_posix(): f.read_bytes()
         for f in sorted(source.rglob('*')) if f.is_file() and not f.is_symlink()
         and f.suffix in {'.js', '.png', '.html', '.css', '.json'}}
with ZipFile(archive, 'w') as out:
    for name, data in files.items():
        out.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(archive) as out:
    assert 'manifest.json' in files
    assert {name: out.read(name) for name in out.namelist()} == files
    print(len(files), 'files verified in', archive.name)
