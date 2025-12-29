# Complete Step-by-Step Testing Guide - Rename...arrr

**Purpose:** This guide walks you through testing the entire application as a real user would, clicking through every feature and workflow to ensure everything works perfectly.

**Prerequisites:**
- Backend server running on `http://127.0.0.1:8000`
- Frontend application running (Electron or browser)
- Test media files ready (movies, TV series, anime)

---

## 🚀 STEP 1: START THE APPLICATION

### 1.1 Start Backend Server
```bash
cd rename...arrr/backend
python app.py
```
**Expected:** Server starts on `http://127.0.0.1:8000`
**Verify:** Open browser to `http://127.0.0.1:8000/api/health` - should return `{"status": "healthy"}`

### 1.2 Start Frontend
**Option A: Electron (Recommended)**
```bash
cd rename...arrr
npm start
```

**Option B: Browser Only**
```bash
cd rename...arrr/frontend
npm run dev:react
```
Then open `http://localhost:5173` in your browser

**Expected:** Application window opens with:
- Purple header with "Rename...arrr" logo
- Yellow toolbar with icons
- Status badge showing "Connected ✓" (green)
- Main content area with tabs

**✅ CHECK:** 
- [ ] Application window opens
- [ ] Status shows "Connected ✓" (not "Disconnected ✗")
- [ ] No error messages in console
- [ ] Page is scrollable (you can scroll up and down)

---

## 🎯 STEP 2: TEST BASIC UI ELEMENTS

### 2.1 Test Header Elements
**Actions:**
1. Look at the header bar (purple gradient)
2. Check the logo appears
3. Check "Rename...arrr" title
4. Verify status badge shows "Connected ✓"
5. Click the settings gear icon (⚙️)

**✅ CHECK:**
- [ ] Logo displays correctly
- [ ] Title is visible
- [ ] Status badge is green and says "Connected ✓"
- [ ] Settings dialog opens when clicking gear icon
- [ ] Settings dialog can be closed

### 2.2 Test Toolbar
**Actions:**
1. Look at the yellow toolbar below header
2. Hover over each icon to see tooltips
3. Click "AUTO TAG" button

**✅ CHECK:**
- [ ] All toolbar icons are visible
- [ ] Tooltips appear on hover
- [ ] "AUTO TAG" button is clickable

### 2.3 Test Navigation Tabs
**Actions:**
1. Click on "Rename" tab (should be active by default)
2. Click on "Episodes" tab
3. Click on "Subtitles" tab
4. Click on "Extended Attributes" tab
5. Click on "Filter" tab
6. Click on "List" tab
7. Return to "Rename" tab

**✅ CHECK:**
- [ ] Each tab is clickable
- [ ] Active tab is highlighted in purple
- [ ] Content changes when switching tabs
- [ ] No errors when switching tabs

### 2.4 Test Scrolling
**Actions:**
1. Make sure you have content that extends beyond the viewport
2. Try scrolling with mouse wheel
3. Try scrolling with scrollbar (if visible)
4. Try scrolling with keyboard (Page Up/Down, Arrow keys)

**✅ CHECK:**
- [ ] Page scrolls smoothly
- [ ] All content is accessible by scrolling
- [ ] No content is cut off or hidden

---

## 📁 STEP 3: TEST FILE SELECTION

### 3.1 Test Library Path Input
**Actions:**
1. Find the "MEDIA LIBRARY PATH" input field
2. Type a test path: `D:\projects\rename\rename...arrr\test-library`
3. Click "Load Library" button
4. Wait for files to load

**✅ CHECK:**
- [ ] Input field accepts text
- [ ] "Load Library" button is clickable
- [ ] Status message appears: "Loaded X files from [path]"
- [ ] Files appear in the two-pane layout (Original files / New Names)

### 3.2 Test File Selection via Toolbar
**Actions:**
1. Click the folder icon in the yellow toolbar
2. Select multiple media files (`.mkv`, `.mp4`, `.avi`, etc.)
3. Click "Open"

**✅ CHECK:**
- [ ] File dialog opens
- [ ] Can select multiple files
- [ ] Files appear in the "Original files" panel
- [ ] File names are displayed correctly

### 3.3 Test Preset Selection
**Actions:**
1. Find the "Preset:" dropdown
2. Click the dropdown
3. Select "Series"
4. Select "Movies"
5. Select "Animes"
6. Select "Ebook"
7. Select "Audiobooks"

**✅ CHECK:**
- [ ] Dropdown opens when clicked
- [ ] All preset options are available
- [ ] Selection changes when clicking different presets
- [ ] Preset icon changes (TV icon for Series, etc.)

---

## 🔍 STEP 4: TEST FILE IDENTIFICATION

### 4.1 Identify Single File
**Actions:**
1. Make sure you have at least one file in the "Original files" panel
2. Click the "Identify" button (or "AUTO TAG" in toolbar)
3. Wait for identification to complete
4. Check the file status

**✅ CHECK:**
- [ ] "Identify" button is enabled when files are present
- [ ] Processing overlay appears with "Identifying X file(s)..."
- [ ] File status changes to "identified" (checkmark appears)
- [ ] File information is displayed (title, year, episode, etc.)
- [ ] No error messages

### 4.2 Identify Multiple Files
**Actions:**
1. Load multiple files (at least 3-5)
2. Click "Identify" button
3. Wait for all files to be identified

**✅ CHECK:**
- [ ] All files are identified
- [ ] Processing shows correct count: "Identifying 5 file(s)..."
- [ ] Each file shows identification results
- [ ] No files fail to identify (unless they're invalid)

### 4.3 Verify Identification Results
**Actions:**
1. Click on an identified file in the "Original files" panel
2. Check the right panel shows file details
3. Verify parsed information is correct

**✅ CHECK:**
- [ ] File title is extracted correctly
- [ ] Year is extracted (if present in filename)
- [ ] Season/Episode numbers are correct (for TV series)
- [ ] Media type is detected correctly (movie/series/anime)

---

## ✏️ STEP 5: TEST NAME GENERATION

### 5.1 Generate Names for Identified Files
**Actions:**
1. Make sure you have identified files
2. Click the "Generate" button
3. Wait for name generation to complete
4. Check the "New Names" panel

**✅ CHECK:**
- [ ] "Generate" button is enabled when files are identified
- [ ] Processing overlay appears: "Generating names for X file(s)..."
- [ ] New names appear in the "New Names" panel
- [ ] New names follow the correct format
- [ ] Names are properly formatted (no special characters, proper spacing)

### 5.2 Compare Original vs New Names
**Actions:**
1. Look at the left panel (Original files)
2. Look at the right panel (New Names)
3. Compare each file's original name with its new name
4. Verify the transformation is correct

**✅ CHECK:**
- [ ] New names are more organized than original names
- [ ] Format matches the preset (Series: `Show Name - S01E01 - Episode Title`)
- [ ] Special characters are sanitized
- [ ] File extensions are preserved

### 5.3 Test Format Builder
**Actions:**
1. Click the "Format" button
2. Format Builder dialog opens
3. Try different format strings
4. Select a format
5. Click "Apply" or "Generate Names" again

**✅ CHECK:**
- [ ] Format Builder dialog opens
- [ ] Can input custom format strings
- [ ] Format preview shows example output
- [ ] Format is applied when selected
- [ ] New names regenerate with new format

---

## 📊 STEP 6: TEST METADATA FETCHING

### 6.1 Fetch Metadata for a Single File
**Actions:**
1. Select an identified file in the "Original files" panel
2. Look at the right panel (Metadata area)
3. Click "Fetch Data" button (or find "Fetch Metadata" button)
4. Wait for metadata to load
5. Check metadata is displayed

**✅ CHECK:**
- [ ] "Fetch Data" button is visible and clickable
- [ ] Metadata loading indicator appears
- [ ] Metadata appears with:
  - Title
  - Year
  - Plot/Overview
  - Genres
  - Rating
  - Poster image (if available)
- [ ] Source is shown (e.g., "Source: TheTVDB" or "Source: AniDB")

### 6.2 Test Different Media Types
**Actions:**
1. Test with a **Movie file**
   - Fetch metadata
   - Verify it comes from TMDB or IMDb
2. Test with a **TV Series file**
   - Fetch metadata
   - Verify it comes from TheTVDB
3. Test with an **Anime file**
   - Fetch metadata
   - Verify it comes from AniDB

**✅ CHECK:**
- [ ] Movie metadata fetches correctly
- [ ] TV Series metadata fetches correctly
- [ ] Anime metadata fetches correctly
- [ ] Correct source is used for each type
- [ ] All metadata fields are populated

### 6.3 Test Metadata Panel Tabs
**Actions:**
1. After fetching metadata, check the metadata panel
2. Click on different tabs (if available):
   - Details
   - Overview
   - Cast
   - Artwork
   - Media Files
   - Chapters
3. Verify content in each tab

**✅ CHECK:**
- [ ] All tabs are clickable
- [ ] Each tab shows relevant information
- [ ] Content is properly formatted
- [ ] No empty tabs (unless no data available)

---

## 📄 STEP 7: TEST NFO GENERATION

### 7.1 Generate NFO for Single File
**Actions:**
1. Make sure you've fetched metadata for a file
2. Find "Generate NFO" button in metadata panel
3. Click "Generate NFO"
4. Wait for completion
5. Check file system for `.nfo` file

**✅ CHECK:**
- [ ] "Generate NFO" button is enabled after fetching metadata
- [ ] Success message appears
- [ ] `.nfo` file is created in the same directory as media file
- [ ] NFO file contains XML with metadata
- [ ] NFO file can be opened in text editor

### 7.2 Verify NFO Content
**Actions:**
1. Open the generated `.nfo` file in a text editor
2. Check XML structure
3. Verify metadata fields are present

**✅ CHECK:**
- [ ] XML is well-formed
- [ ] Contains `<title>`, `<year>`, `<plot>`, etc.
- [ ] Metadata matches what was fetched
- [ ] Format is correct (Kodi format by default)

### 7.3 Test Different NFO Formats
**Actions:**
1. Check if there's a format selector (Kodi/Plex/Emby)
2. Generate NFO in Kodi format
3. Generate NFO in Plex format (if available)
4. Generate NFO in Emby format (if available)

**✅ CHECK:**
- [ ] Can select different NFO formats
- [ ] Each format generates correctly
- [ ] Format-specific fields are included

---

## 🖼️ STEP 8: TEST IMAGE DOWNLOAD

### 8.1 Download Images for Single File
**Actions:**
1. Make sure you've fetched metadata
2. Find "Download Images" button in metadata panel
3. Click "Download Images"
4. Wait for download to complete
5. Check file system for image files

**✅ CHECK:**
- [ ] "Download Images" button is enabled after fetching metadata
- [ ] Success message appears
- [ ] Images are downloaded to same directory as media file
- [ ] `poster.jpg` exists
- [ ] `fanart.jpg` exists (if available)
- [ ] Images can be opened in image viewer

### 8.2 Verify Image Quality
**Actions:**
1. Open `poster.jpg` in image viewer
2. Check image resolution
3. Verify image is not corrupted

**✅ CHECK:**
- [ ] Poster image is valid and viewable
- [ ] Image resolution is reasonable (not too small)
- [ ] Image is not corrupted
- [ ] Image matches the media content

---

## 🔄 STEP 9: TEST RENAMING OPERATIONS

### 9.1 Preview Rename (Dry Run)
**Actions:**
1. Make sure you have files with status "ready" (identified + names generated)
2. Click "Preview" button (or find preview option)
3. Check preview results

**✅ CHECK:**
- [ ] Preview button is enabled when files are ready
- [ ] Preview shows what would be renamed
- [ ] Shows original path → new path
- [ ] No actual files are renamed (dry run)

### 9.2 Execute Rename
**Actions:**
1. Make sure preview looks correct
2. Click "Rename" button
3. Confirm the operation (if confirmation dialog appears)
4. Wait for rename to complete
5. Check file system to verify files were renamed

**✅ CHECK:**
- [ ] "Rename" button is enabled when files are ready
- [ ] Confirmation dialog appears (if implemented)
- [ ] Processing overlay shows progress
- [ ] Success message appears
- [ ] Files are actually renamed in file system
- [ ] Original files no longer exist with old names
- [ ] New files exist with new names

### 9.3 Test Undo Functionality
**Actions:**
1. After renaming, look for "Undo" button
2. Click "Undo"
3. Verify files are renamed back

**✅ CHECK:**
- [ ] "Undo" button is available after rename
- [ ] Undo operation completes successfully
- [ ] Files are renamed back to original names
- [ ] History is maintained

---

## 📚 STEP 10: TEST LIBRARY MANAGER

### 10.1 Switch to Library Manager Tab
**Actions:**
1. Click on "Library Manager" tab (or find library view)
2. Verify library manager interface loads

**✅ CHECK:**
- [ ] Library Manager tab is clickable
- [ ] Interface loads without errors
- [ ] Table/grid view is displayed

### 10.2 Scan Library Directory
**Actions:**
1. Enter a library path (e.g., `D:\projects\rename\rename...arrr\test-library`)
2. Click "Scan" or "Load Library"
3. Wait for scan to complete
4. Check files appear in the table

**✅ CHECK:**
- [ ] Scan button works
- [ ] Files are discovered and listed
- [ ] Status indicators show for each file:
  - Metadata status
  - NFO status
  - Image status
- [ ] Table is scrollable if many files

### 10.3 Test Library Status Indicators
**Actions:**
1. Look at status columns in the table
2. Check different status indicators:
   - ✅ Green checkmark = Complete
   - ⚠️ Yellow warning = Partial
   - ❌ Red X = Missing
   - ⏳ Gray = Not checked

**✅ CHECK:**
- [ ] Status indicators are visible
- [ ] Colors are correct
- [ ] Status accurately reflects file state

### 10.4 Test Batch Operations
**Actions:**
1. Select multiple files in library manager
2. Find batch operation buttons:
   - "Batch Fetch Metadata"
   - "Batch Generate NFO"
   - "Batch Download Images"
3. Click each batch operation
4. Wait for completion

**✅ CHECK:**
- [ ] Batch operations are available
- [ ] Can select multiple files
- [ ] Batch operations process all selected files
- [ ] Progress indicator shows during batch operations
- [ ] Success/failure counts are displayed

---

## ⚙️ STEP 11: TEST SETTINGS & CONFIGURATION

### 11.1 Open Settings Dialog
**Actions:**
1. Click settings gear icon (⚙️) in header
2. Settings dialog opens

**✅ CHECK:**
- [ ] Settings dialog opens
- [ ] Dialog is modal (can't interact with main window)
- [ ] Dialog can be closed (X button or outside click)

### 11.2 Test Settings Options
**Actions:**
1. Browse through settings tabs/sections
2. Try changing various settings:
   - NFO format preference
   - Image download preferences
   - Naming format defaults
   - API keys (if applicable)
3. Click "Save" or "Apply"
4. Close settings
5. Reopen settings to verify changes persisted

**✅ CHECK:**
- [ ] All settings options are accessible
- [ ] Can change settings values
- [ ] Settings are saved
- [ ] Settings persist after closing/reopening dialog
- [ ] Settings affect application behavior

### 11.3 Test Theme Selector
**Actions:**
1. Find theme selector (sun/moon icon in header)
2. Click to toggle theme
3. Verify theme changes

**✅ CHECK:**
- [ ] Theme selector is clickable
- [ ] Theme changes (light/dark)
- [ ] All UI elements adapt to theme
- [ ] Theme preference is saved

---

## 🔍 STEP 12: TEST ERROR HANDLING

### 12.1 Test Invalid File Selection
**Actions:**
1. Try selecting a non-media file (e.g., `.txt`, `.doc`)
2. Try selecting a corrupted file
3. Check error messages

**✅ CHECK:**
- [ ] Appropriate error message appears
- [ ] Error message is clear and helpful
- [ ] Application doesn't crash
- [ ] Can recover and try again

### 12.2 Test Network Errors
**Actions:**
1. Disconnect internet
2. Try fetching metadata
3. Check error handling

**✅ CHECK:**
- [ ] Error message appears about network
- [ ] Error is user-friendly
- [ ] Application doesn't crash
- [ ] Can retry after reconnecting

### 12.3 Test Invalid Library Path
**Actions:**
1. Enter an invalid path in library path field
2. Click "Load Library"
3. Check error message

**✅ CHECK:**
- [ ] Error message appears
- [ ] Message explains what went wrong
- [ ] Can correct path and try again

### 12.4 Test Backend Disconnection
**Actions:**
1. Stop the backend server
2. Try performing an operation (identify, generate, etc.)
3. Check error handling

**✅ CHECK:**
- [ ] Status badge changes to "Disconnected ✗"
- [ ] Error message appears
- [ ] Operations are disabled or show error
- [ ] Can reconnect after restarting backend

---

## 📋 STEP 13: TEST EDGE CASES

### 13.1 Test Very Long Filenames
**Actions:**
1. Select a file with a very long filename
2. Try to identify and generate name
3. Verify it handles correctly

**✅ CHECK:**
- [ ] Long filenames are handled
- [ ] Generated names are within limits
- [ ] No truncation issues

### 13.2 Test Special Characters
**Actions:**
1. Select files with special characters in names
2. Test identification and renaming
3. Verify special characters are handled

**✅ CHECK:**
- [ ] Special characters are sanitized
- [ ] Files are renamed correctly
- [ ] No invalid characters in new names

### 13.3 Test Empty Library
**Actions:**
1. Enter a path to an empty directory
2. Click "Load Library"
3. Check behavior

**✅ CHECK:**
- [ ] Appropriate message appears ("No files found" or similar)
- [ ] Application doesn't error
- [ ] Can try different path

### 13.4 Test Large Batch Operations
**Actions:**
1. Load a large number of files (50+)
2. Try batch identify
3. Try batch generate names
4. Try batch rename

**✅ CHECK:**
- [ ] Large batches are handled
- [ ] Progress is shown
- [ ] Application remains responsive
- [ ] All files are processed

---

## 🎨 STEP 14: TEST UI RESPONSIVENESS

### 14.1 Test Window Resizing
**Actions:**
1. Resize the application window
2. Make it smaller
3. Make it larger
4. Check layout adapts

**✅ CHECK:**
- [ ] Layout adapts to window size
- [ ] No content is cut off
- [ ] Scrollbars appear when needed
- [ ] UI elements remain usable

### 14.2 Test Different Screen Resolutions
**Actions:**
1. Test on different window sizes
2. Test maximized window
3. Test minimized window
4. Test restored window

**✅ CHECK:**
- [ ] Works at all window sizes
- [ ] Maximized window uses full space
- [ ] Minimized window can be restored
- [ ] No layout breaking

### 14.3 Test Scrolling in Panels
**Actions:**
1. Load many files
2. Check if panels scroll independently
3. Test scrolling in each panel

**✅ CHECK:**
- [ ] Each panel scrolls independently
- [ ] Scrollbars appear when needed
- [ ] Scrolling is smooth
- [ ] All content is accessible

---

## ✅ STEP 15: FINAL VERIFICATION

### 15.1 Complete End-to-End Workflow
**Actions:**
1. Start fresh (clear any loaded files)
2. Load a library or select files
3. Identify files
4. Generate names
5. Fetch metadata
6. Generate NFO
7. Download images
8. Preview rename
9. Execute rename
10. Verify all files are correctly renamed

**✅ CHECK:**
- [ ] Complete workflow works without errors
- [ ] All steps complete successfully
- [ ] Files are properly renamed
- [ ] Metadata files are created
- [ ] Images are downloaded

### 15.2 Test Multiple Media Types
**Actions:**
1. Test with **Movies**
2. Test with **TV Series**
3. Test with **Anime**
4. Test with **Music** (if supported)
5. Test with **Subtitles** (if supported)

**✅ CHECK:**
- [ ] Each media type works correctly
- [ ] Correct metadata sources are used
- [ ] Naming formats are appropriate
- [ ] All features work for each type

### 15.3 Performance Check
**Actions:**
1. Monitor application during operations
2. Check for lag or freezing
3. Check memory usage (if possible)
4. Check CPU usage (if possible)

**✅ CHECK:**
- [ ] Application remains responsive
- [ ] No significant lag
- [ ] Memory usage is reasonable
- [ ] CPU usage is reasonable

---

## 📝 TESTING CHECKLIST SUMMARY

### Critical Features
- [ ] Application starts correctly
- [ ] Backend connection works
- [ ] File selection works
- [ ] File identification works
- [ ] Name generation works
- [ ] Metadata fetching works
- [ ] NFO generation works
- [ ] Image download works
- [ ] File renaming works
- [ ] Undo works
- [ ] Library manager works
- [ ] Batch operations work

### UI/UX
- [ ] Page is scrollable
- [ ] All buttons are clickable
- [ ] All dialogs open/close correctly
- [ ] Error messages are clear
- [ ] Status indicators work
- [ ] Theme switching works
- [ ] Settings are saved

### Edge Cases
- [ ] Invalid inputs are handled
- [ ] Network errors are handled
- [ ] Large batches work
- [ ] Special characters are handled
- [ ] Long filenames work

### Performance
- [ ] Application is responsive
- [ ] No freezing or lag
- [ ] Memory usage is reasonable

---

## 🐛 REPORTING ISSUES

If you find any issues during testing:

1. **Note the exact steps** that caused the issue
2. **Take a screenshot** if possible
3. **Check the browser console** (F12) for errors
4. **Check the backend terminal** for errors
5. **Document:**
   - What you were trying to do
   - What happened instead
   - Error messages (if any)
   - Steps to reproduce

---

## 🎉 TESTING COMPLETE!

Once you've completed all steps above, your application is thoroughly tested and ready for use!

**Remember:** This is a comprehensive guide. You don't need to test everything in one session. Break it down into manageable chunks and test systematically.

---

**Last Updated:** Current Session  
**Version:** 1.0

