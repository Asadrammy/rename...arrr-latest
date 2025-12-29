# PowerShell script to create a valid ICO file from PNG
# This requires ImageMagick or a similar tool, or we can use online conversion

Write-Host "Creating icon.ico from icon.png..."
Write-Host ""
Write-Host "Option 1: Use an online converter like https://convertio.co/png-ico/"
Write-Host "Option 2: Install ImageMagick and run: magick convert icon.png icon.ico"
Write-Host "Option 3: Use a tool like IcoFX or GIMP to convert PNG to ICO"
Write-Host ""
Write-Host "For now, the installer will build without an icon."
Write-Host "You can add a valid icon.ico file later to frontend\build\icon.ico"

