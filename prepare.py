from pathlib import Path
import zipfile,sys
def update(f,fn):
 p=Path(f);s=p.read_text('utf-8-sig');p.write_text(fn(s),encoding='utf-8')
def html(s):
 a=s.index('<dialog id=instructions>');b=s.index('<form method=dialog>',a)
 return s[:a]+'''<dialog id=instructions><h2>Install a paint job</h2>
<p>Close ATS. Move the exported <strong>.scs</strong> file into <strong>Documents → American Truck Simulator → mod</strong>. Create the mod folder if needed. Leave the file packed.</p>
<p>Enable the wrap in Mod Manager, confirm changes and visit the paint shop with a supported truck or owned trailer.</p>
<h3>Playing Convoy with friends?</h3>
<p>Send everyone the same <strong>.scs</strong> file, including the host. Each player needs to install and enable it to see your wrap. They can keep their own paint jobs. Convoy won’t send a local mod for you.</p>
<p>If you update your wrap, share the new file and have everyone replace the old copy before joining.</p>
<p>Fleet Designer is an independent tool. The preview uses stock parts and studio lighting. Check the fit in the paint shop before buying.</p>'''+s[b:]
if __name__=='__main__':
 update('ATS Fleet Designer.html',html)
 update('studio.css',lambda s:s if '#instructions{' in s else s+'\n#instructions{width:min(510px,94vw);max-height:90dvh;overflow:auto}#instructions h3{margin:22px 0 0}#instructions strong{color:#f0f6ff}\n')
 update('library.py',lambda s:s.replace(next(x for x in s.splitlines() if x.startswith('root=')),"import os\nroot=Path(os.environ.get('AFD_GAME','.'))") if 'AFD_GAME' not in s else s)
 update('catalog.py',lambda s:s.replace('import functools,hashlib','import functools,hashlib\nrebuild=False').replace('if not cache.exists():','if rebuild or not cache.exists():').replace("if __name__=='__main__':","def generate():").replace(" Path('catalog.js').write_text"," if not models:raise RuntimeError('No supported ATS vehicles found. Check your game installation.')\n Path('catalog.js').write_text")+"\nif __name__=='__main__':\n from launcher import find_game\n import library\n root=library.root=find_game()\n rebuild=True\n generate()\n" if 'def generate()' not in s else s)
 update('README.txt',lambda s:s.split('Coverage')[0].replace('Open ATS Fleet Designer.html','On Windows 10 or 11 x64, extract the entire ZIP to a writable folder. Double-click Start Fleet Designer.cmd. Wait for the first preview build, then use ATS Fleet Designer.html').replace('One file covers all 61 cabs and 110 paintable trailer configurations.','One file covers supported vehicles detected on your computer.')+"""Convoy

Send the same exported .scs to everyone including the host. Everyone installs and enables it to see the design. Nobody else has to buy or equip the paint job. Replace older copies when you update the wrap.

Sharing the designer

Send the original portable ZIP to anyone who wants to create wraps. They need their own installed Steam copy of American Truck Simulator. Keep Garage, catalog.js and garage-state.json local. These are generated from the user's own game installation. The launcher reads local game files and writes previews in the extracted folder. It does not install mods, sign in or upload files.

Coverage

This independent tool previews stock cabs and owned trailer bodies with representative parts. Only paintable surfaces accept the design. Shared panels, trim and lighting can differ in game. Check your wrap in the paint shop. Third-party vehicles are not supported. Exports are experimental pending in-game verification.

Run Start Fleet Designer.cmd again after an ATS update or DLC change. For a manual rebuild, remove garage-state.json and run the launcher again. If Windows reports a missing VCRUNTIME140 DLL, install Microsoft's Visual C++ x64 Redistributable.

Runtime

Includes a minimal Python 3.12 Windows runtime. Its license is in Runtime/LICENSE.txt. The launcher uses only the standard library. No SCS game content is bundled.
""" )

