ATS Fleet Designer

On Windows 10 or 11 x64, extract the entire ZIP to a writable folder. Double-click Start Fleet Designer.cmd. Wait for the first preview build, then use ATS Fleet Designer.html in an up-to-date Edge or Chrome with hardware acceleration enabled. Keep the folder together. No server, game plugin or login is required.

1. Pick a truck, car or trailer. Drop a PNG, JPG or WebP on the preview to replace the sample wrap.
2. Drop more images or click Text to add up to 10 layers total. Pick a layer on the left to edit it on the right. Use the arrows to change which layer sits on top.
3. Choose a straight camera view and click Move artwork. Drag your design into place. Use Show on to choose which faces get that layer. Adjust scale, rotation and opacity, or expand the extra controls to crop and resize each axis.
4. Right-drag on the preview to orbit while Move artwork stays selected. Left-drag to keep adjusting your layer. Scroll to zoom. Double-click in Orbit to reset the camera.
5. The fleet shares one design. Click Customize this vehicle to give the selected configuration its own copy. Later fleet edits won't change that copy.
6. Save project downloads an editable .fleet file. Drop it back onto the page to resume editing. It contains your source images, including cropped and hidden artwork. Share the exported .scs with friends instead.
7. Click Export .scs and name your paint job. Export the whole fleet in one file or just the current vehicle. Keep the tab open until it finishes.

Use Fit artwork for lettering and logos. Fill without stretching crops the edges to cover each face. Mirror sides flips lettering too. Wraps are static. GIFs aren't supported.

Fleet exports use 2048 textures by default. Choose 1024 for a faster test. 4096 is available for single vehicles. Keep the .scs file intact. Enable only one copy of a given design to avoid overlapping paint jobs. A design name and vehicle configuration identify a paint job. Use a different name to keep two versions.

To install after review

Close ATS. Move the downloaded .scs into Documents\American Truck Simulator\mod. Create the mod folder if missing. Remove duplicate versions of the same paint job. Enable the package in Mod Manager, confirm changes, then use the paint shop with the matching vehicle. Check the in-game preview before buying. If a configuration does not appear, check Documents\American Truck Simulator\game.log.txt for errors mentioning the package.

Convoy

Send the same exported .scs to everyone including the host. Everyone installs and enables it to see the design. Nobody else has to buy or equip the paint job. Replace older copies when you update the wrap.

Sharing the designer

Send the original portable ZIP to anyone who wants to create wraps. They need their own installed Steam copy of American Truck Simulator. Keep Garage, catalog.js, garage-state.json and scan.js local. These are generated from the user's own game installation. The launcher reads local game files and writes previews in the extracted folder. It does not install mods, sign in or upload files.

Coverage

This independent tool previews stock cabs and owned trailer bodies with representative parts. Only paintable surfaces accept the design. Shared panels, trim and lighting can differ in game. Check your wrap in the paint shop. The Cars tab includes installed Road Trip vehicles, including supported Ford and Dodge models. DLC is not included. The launcher checks installed packages in Documents\American Truck Simulator\mod and the Steam Workshop folder for ATS. It reads unpacked folders, standard ZIP packages, and compatible SCS HashFS v2 archives. Keep the vehicle mod enabled in the game. A wrap never includes the vehicle itself.

Open Garage scan for details. Use Source > Mods only when custom models are available. Some drivable cars use truck definitions and may be listed under Trucks. Scanning does not reproduce a profile's load order. Traffic cars, protected packages, nonstandard geometry, missing dependencies and replacement mods with duplicate vehicle IDs may not appear. In Convoy, all players also need the matching vehicle mods. Exports are experimental pending in-game verification.

Run Start Fleet Designer.cmd again after an ATS update or DLC change. For a manual rebuild, remove garage-state.json and run the launcher again. If Windows reports a missing VCRUNTIME140 DLL, install Microsoft's Visual C++ x64 Redistributable.

Runtime

Includes a minimal Python 3.12 Windows runtime. Its license is in Runtime/LICENSE.txt. The launcher uses only the standard library. No SCS game content is bundled.

Uninstall

Keep any .fleet projects you want. Close the designer and delete its extracted folder. To remove a paint job, disable it in Mod Manager and remove its .scs from the mod folder.
