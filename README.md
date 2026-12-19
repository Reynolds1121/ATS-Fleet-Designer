# ATS-Fleet-Designer

<img width="1677" height="990" alt="Screenshot 2026-12-19 130432" src="https://github.com/user-attachments/assets/c9872877-2ad0-4238-8d67-6548887e012f" />
^ Sick custom wrap of my buddy J-dub

On Windows 10 or 11 x64, extract the entire ZIP to a writable folder. Double-click Start Fleet Designer.cmd. Wait for the first preview build, then use ATS Fleet Designer.html in an up-to-date Edge or Chrome with hardware acceleration enabled. Keep the folder together. No server, game plugin or login is required.

1. Drop a PNG, JPG or WebP anywhere on the page. Transparent areas show the base paint.
2. Pick Trucks, Cars or Trailers, then a model and configuration. The arrows cycle through the selected category with the same artwork and placement.
3. Drag to orbit. Scroll to zoom. Use Left, Right, Front, Rear and Roof to check alignment. Double-click to reset the camera.
4. Choose a layout and adjust scale and position. Reset placement restores the default layout.
5. Name the wrap. Leave All supported vehicles selected and click Export fleet .scs. Choose a location if prompted and keep the tab open until it finishes. One file covers supported vehicles detected on your computer. Each uses the same image and placement. Choose Current vehicle only to export just one.

Fill without stretching preserves the image proportions and crops edges to cover each panel. Stretch to panels stretches the image across each face. Mirror sides reflects the opposite side, including any lettering. Panoramic runs a wide image around the vertical faces. Repeat pattern tiles a design. Fit artwork keeps its proportions with extra space filled in the base paint.

Fleet exports use 2048 textures by default. Choose 1024 for a faster test. 4096 is available for single vehicles. Keep the .scs file intact. Enable only one copy of a given design to avoid overlapping paint jobs. A design name and vehicle configuration identify a paint job. Use a different name to keep two versions.

# To install after review

Close ATS. Move the downloaded .scs into Documents\American Truck Simulator\mod. Create the mod folder if missing. Remove duplicate versions of the same paint job. Enable the package in Mod Manager, confirm changes, then use the paint shop with the matching vehicle. Check the in-game preview before buying. If a configuration does not appear, check Documents\American Truck Simulator\game.log.txt for errors mentioning the package.

# Convoy

Send the same exported .scs to everyone including the host. Everyone installs and enables it to see the design. Nobody else has to buy or equip the paint job. Replace older copies when you update the wrap.

# Sharing the designer

Send the original portable ZIP to anyone who wants to create wraps. They need their own installed Steam copy of American Truck Simulator. Keep Garage, catalog.js, garage-state.json and scan.js local. These are generated from the user's own game installation. The launcher reads local game files and writes previews in the extracted folder. It does not install mods, sign in or upload files.

# Coverage

This independent tool previews stock cabs and owned trailer bodies with representative parts. Only paintable surfaces accept the design. Shared panels, trim and lighting can differ in game. Check your wrap in the paint shop. The Cars tab includes installed Road Trip vehicles, including supported Ford and Dodge models. DLC is not included. The launcher checks installed packages in Documents\American Truck Simulator\mod and the Steam Workshop folder for ATS. It reads unpacked folders, standard ZIP packages, and compatible SCS HashFS v2 archives. Keep the vehicle mod enabled in the game. A wrap never includes the vehicle itself.

Open Garage scan for details. Use Source > Mods only when custom models are available. Some drivable cars use truck definitions and may be listed under Trucks. Scanning does not reproduce a profile's load order. Traffic cars, protected packages, nonstandard geometry, missing dependencies and replacement mods with duplicate vehicle IDs may not appear. In Convoy, all players also need the matching vehicle mods. Exports are experimental pending in-game verification.

Run Start Fleet Designer.cmd again after an ATS update or DLC change. For a manual rebuild, remove garage-state.json and run the launcher again. If Windows reports a missing VCRUNTIME140 DLL, install Microsoft's Visual C++ x64 Redistributable.

# Runtime

Includes a minimal Python 3.12 Windows runtime. Its license is in Runtime/LICENSE.txt. The launcher uses only the standard library. No SCS game content is bundled.
