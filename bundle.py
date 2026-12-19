import zipfile,sys,io
from pathlib import Path
py=Path(sys.executable).parent
lib=py/'Lib'
b=io.BytesIO()
with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as std:
 for path in list(lib.glob('*.py'))+[p for folder in ['encodings','re','json','collections','urllib','importlib','logging','zipfile'] for p in (lib/folder).rglob('*.py')]:
  std.write(path,path.relative_to(lib).as_posix())
out=Path('Share');out.mkdir(exist_ok=True)
with zipfile.ZipFile(out/'ATS-Fleet-Designer-Windows.zip','w',zipfile.ZIP_DEFLATED) as z:
 for filename in ['ATS Fleet Designer.html','studio.js','fleet.js','render.js','pack.js','studio.css','README.txt','catalog.py','library.py','launcher.py','mods.py','Start Fleet Designer.cmd']:
  z.write(filename)
 for f in ['python.exe','python312.dll','LICENSE.txt']:z.write(py/f,'Runtime/'+f)
 z.writestr('Runtime/python312.zip',b.getvalue())
 z.writestr('Runtime/python312._pth','python312.zip\r\n..\r\n')
print('Package ready')
