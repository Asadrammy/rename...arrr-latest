# SFV Test File

## Sample SFV File Created

A sample SFV file (`sample.sfv`) has been created in the project root directory for testing the SFV Checker functionality.

## How to Test

1. **Using the Sample File:**
   - The `sample.sfv` file contains example entries with dummy checksums
   - You can use this to 
   
   test the file selection dialog
   - Note: The checksums in this file are dummy values, so verification will likely fail unless you create matching test files

2. **Creating Real Test Files:**
   - To properly test verification, you would need:
     - An SFV file with real CRC32 checksums
     - The actual files referenced in the SFV file
     - Both in the same directory (or matching relative paths)

3. **Getting Real SFV Files:**
   - SFV files are commonly used in scene releases
   - You can find them in download packages (often named `*.sfv` or `checksums.sfv`)
   - Or generate your own using tools like:
     - QuickSFV
     - RapidCRC
     - HashMyFiles
     - Or command-line tools

## File Location

The sample SFV file is located at:
```
rename...arrr/sample.sfv
```

You can select this file using the "Select SFV File" button in the SFV Checker interface.

