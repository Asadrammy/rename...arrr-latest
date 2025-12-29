@echo off
cd /d "%~dp0"
echo Initializing git push...
echo.
echo Checking git status...
git status
echo.
echo Adding all files...
git add .
echo.
echo Committing changes...
git commit -m "Update: Latest code with all features and improvements"
echo.
echo Pushing to GitHub...
git push -u origin main
echo.
echo Done!
pause























