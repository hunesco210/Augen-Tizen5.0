"""Create an unsigned, deterministic WGT for local signing, 2026-12-17."""
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from pathlib import Path
from xml.etree import ElementTree as ET
from hashlib import sha256
base=Path(__file__).resolve().parents[2]/'dist'
widget=base/'wgt5'
package=base/'Auger-Tizen-5.0.wgt'
conf=ET.parse(widget/'config.xml').getroot()
app=conf.find('{http://tizen.org/ns/widgets}application')
assert app.get('required_version')=='5.0' and len(app.get('package'))==10
for key in ['content','icon']:
    assert (widget/conf.find('{http://www.w3.org/ns/widgets}'+key).get('src')).is_file()
with ZipFile(package,'w') as z:
    for path in sorted(widget.rglob('*')):
        if not path.is_file(): continue
        assert not path.is_symlink()
        info=ZipInfo(path.relative_to(widget).as_posix(),(2026,12,17,0,0,0))
        info.create_system=3
        info.external_attr=0o100644<<16
        z.writestr(info,path.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(package) as z:
    assert z.testzip() is None and {'index.html','config.xml','js/compat.js','js/main.js','js/main.css','catalog/pt-BR.js'}<=set(z.namelist())
print(package.name, package.stat().st_size, sha256(package.read_bytes()).hexdigest())
