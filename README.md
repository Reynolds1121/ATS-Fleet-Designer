# ATS-Fleet-Designer

<img width="1677" height="990" alt="Screenshot 2026-12-19 130432" src="https://github.com/user-attachments/assets/c9872877-2ad0-4238-8d67-6548887e012f" />
^ Sick custom wrap of my buddy J-dub

## Requirements

- Windows 10 or 11 (64-bit)
- American Truck Simulator installed through Steam
- Chrome or Edge with hardware acceleration enabled

## Getting Started

ATS Fleet Designer is completely portable. Everything runs locally and stays inside the extracted folder.

1. Download [ATS-Fleet-Designer-Windows.zip](https://github.com/Reynolds1121/ATS-Fleet-Designer/releases/latest/download/ATS-Fleet-Designer-Windows.zip) and extract the entire ZIP.
2. Double-click `Start Fleet Designer.cmd`.
3. Allow the program to scan your game files and build your vehicle previews.
4. The designer will open in your browser.

Python is included. No additional installation, account or game plugin is required.

## Creating a Wrap

1. Pick a truck, car or trailer and drop a PNG, JPG or WebP onto the preview. The first image replaces the sample wrap.
2. Drop in more images or click **Text**. You can use up to 10 layers per design.
3. Select a layer on the left. Use **Show on** to choose where it appears. Adjust rotation, size, position, crop and opacity on the right.
4. Select **Move artwork**. Left-drag to position your layer and right-drag to look around the vehicle. Scroll to zoom.
5. Click **Customize this vehicle** if a particular configuration needs its own layout. It gets a separate copy of the fleet design.
6. Click **Export .scs** and name your wrap. Export the entire fleet in one file or just the current vehicle.

Use **Save project** to keep an editable `.fleet` file. Drop it onto the designer to pick up where you left off. Projects contain your original images, including hidden layers and cropped areas. Share the `.scs` file with your Convoy group.

## Wrap Layouts

- **Fill without stretching** preserves the image proportions and crops the edges to cover each panel.
- **Stretch to panels** stretches the image across each surface.
- **Mirror sides** reflects the design on the opposite side, including lettering.
- **Panoramic** wraps a continuous image around the vehicle.
- **Repeat pattern** tiles the image across the vehicle.
- **Fit artwork** keeps the entire image visible and fills the remaining space with your selected base color.

## Export Quality

| Resolution | Recommended Use |
|---|---|
| 1024 | Quick testing and smaller files |
| 2048 | Full fleet exports |
| 4096 | High-resolution individual vehicle wraps |

Keep the designer open until your export finishes.

## Installing Your Wrap

1. Close American Truck Simulator.
2. Move your exported .scs file into the following folder.

`Documents\American Truck Simulator\mod`

3. Create the mod folder if it doesn't exist.
4. Launch ATS and enable your wrap through Mod Manager.
5. Confirm your changes and visit a paint shop.

Do not extract the .scs file.

If you're updating an existing wrap, replace the previous version to avoid conflicts.

## Convoy Support

If you want your friends to see your custom wrap, everyone in the Convoy, including the host, needs to install and enable the same .scs file.

Your friends can still use their own paint jobs. They don't need Fleet Designer unless they want to create their own wraps.

If you're using a modded vehicle, everyone will also need the corresponding vehicle mod.

## Vehicle Support

My current installation includes 185 paintable vehicle configurations.

| Vehicle Type | Paintable Configurations |
|---|---:|
| Trucks | 61 |
| Trailers | 110 |
| Ford | 4 |
| Dodge and Ram | 10 |

Your available vehicles will depend on your installed game files, DLC and mods.

Fleet Designer automatically scans your local mod folder and Steam Workshop for compatible vehicles.

Use **Garage Scan** to check which vehicles were detected.

Some modded cars may appear under Trucks due to how their creators configured them.

Protected mods, traffic vehicles, custom materials and nonstandard vehicle models may not be supported.

## Updating Your Vehicle Library

Run `Start Fleet Designer.cmd` again after installing new vehicles, DLC or game updates.

If you need to manually rebuild your vehicle library, delete `garage-state.json` and run the launcher again.

## Privacy

Everything runs locally on your computer.

- No accounts or authentication.
- No artwork or game files are uploaded.
- No modifications to your original game files.
- No background services.
- No bundled SCS game assets.

Vehicle previews are generated using your own installation of American Truck Simulator.

## Uninstalling

Save any projects you want to keep outside the extracted folder. Close Fleet Designer and delete the folder.

All generated vehicle previews are stored inside that folder.

Exported wraps saved elsewhere will remain untouched. If you also want to remove a wrap from ATS, switch back to another paint job, disable the mod through Mod Manager and delete the corresponding .scs file.

## Known Limitations

This project is currently in beta. Vehicle previews use representative accessories and lighting, so some surfaces may appear differently in-game.

I'm still testing compatibility across different vehicles and configurations. If something doesn't line up correctly, please open an issue with the vehicle name, configuration and a screenshot of the problem.

## Disclaimer

ATS Fleet Designer is an independent project and is not affiliated with or endorsed by SCS Software.

Use at your own risk. I recommend backing up your game profile before installing any third-party mods.

## Support

If you enjoy using Fleet Designer and want to support my projects, you can [buy me a coffee](https://ko-fi.com/rynlds).
