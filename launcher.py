"""Build local previews from the user's own Steam installation."""
from pathlib import Path
import os, sys, re, winreg, json
home=Path(__file__).resolve().parent
def valid(path):
    return all((path/name).is_file() for name in ('base.scs','base_vehicle.scs','base_share.scs','def.scs'))
def find_game():
    paths=[]
    for key,name,field in [(winreg.HKEY_CURRENT_USER,r'Software\Valve\Steam','SteamPath'),(winreg.HKEY_LOCAL_MACHINE,r'SOFTWARE\WOW6432Node\Valve\Steam','InstallPath')]:
        try:
            with winreg.OpenKey(key,name) as k:paths.append(Path(winreg.QueryValueEx(k,field)[0]))
        except OSError:pass
    paths += [Path(os.environ.get('ProgramFiles(x86)',r'C:\Program Files (x86)'))/'Steam']
    for steam in list(paths):
        try:
            vdf=(steam/'steamapps/libraryfolders.vdf').read_text('utf8',errors='ignore')
            paths.extend(Path(p.replace('\\\\','\\')) for p in re.findall(r'"path"\s*"([^"]+)"',vdf))
        except OSError:pass
    for folder in paths:
        game=folder/'steamapps/common/American Truck Simulator'
        if valid(game):return game
    while True:
        print('In Steam, right-click American Truck Simulator and choose Manage > Browse local files.')
        path=Path(input('Paste that folder path here and press Enter. ').strip().strip('"'))
        if valid(path):return path.resolve()
        print('ATS game files were missing in that folder.')
def main():
    os.chdir(home)
    game=find_game()
    os.environ['AFD_GAME']=str(game)
    import catalog,mods
    sources=mods.installed(game)
    stamp=home/'garage-state.json'
    archives=[game/(s+'.scs') for s in ['base','base_share','base_vehicle','def']]+sorted(game.glob('dlc*.scs'))
    base=json.dumps([(p.name,p.stat().st_size,p.stat().st_mtime_ns) for p in archives])
    state=base+'\nv3'+mods.signature(sources)
    full='--refresh' in sys.argv or not stamp.exists() or stamp.read_text().split('\n')[0]!=base
    rebuild=full or not (home/'scan.js').exists() or not stamp.exists() or stamp.read_text()!=state or not (home/'catalog.js').exists() or not (home/'Garage').is_dir()
    if not rebuild:
        models=json.loads((home/'catalog.js').read_text().split('=',1)[1][:-1])
        rebuild=not all((home/'Garage'/(k+'.js')).exists() for k in {p[0] for m in models for p in m['parts']})
    if rebuild:
        print('Building previews from your ATS installation. Keep this window open.',flush=True)
        catalog.rebuild=full
        catalog.generate(sources)
        stamp.write_text(state)
    if '--check' not in sys.argv:os.startfile(str(home/'ATS Fleet Designer.html'))
    else:print('Ready')
if __name__=='__main__':main()
