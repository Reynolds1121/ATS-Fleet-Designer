@echo off
setlocal
pushd "%~dp0"
if exist "Runtime\python.exe" (
 "Runtime\python.exe" -B launcher.py
) else (
 py -3 -B launcher.py
)
if errorlevel 1 (
 echo Fleet Designer could not start. Check that the whole ZIP was extracted.
 pause
)
popd
endlocal
