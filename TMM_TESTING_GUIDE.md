# Tiny Media Manager (TMM) Style - Complete Testing Guide

This guide will walk you through testing every single functionality in the TMM-style interface.

## Prerequisites

1. **Backend Server Running**
   ```bash
   cd backend
   python app.py
   ```
   - Backend should be running on `http://127.0.0.1:8000`
   - Verify by visiting `http://127.0.0.1:8000/api/health` in your browser

2. **Frontend Running**
   ```bash
   cd frontend
   npm start
   ```
   - This will start Vite dev server and Electron app

3. **Test Media Files**
   - Have some movie/TV show files ready for testing
   - Or use the test files in `test-files/` directory

---

## Part 1: Basic Setup and Navigation

### Step 1.1: Launch Application
1. Start backend server (if not already running)
2. Start frontend/Electron app
3. **Expected Result**: Application window opens with TMM-style interface
4. **Verify**: 
   - Top header with "MOVIES" and "TV" tabs
   - Action buttons: "Update source(s)", "Search & scrape", "Edit", "Rename & cleanup"
   - Left panel shows empty movie list
   - Right panel shows empty details panel

### Step 1.2: Check Connection Status
1. Look at the top right corner of the window
2. **Expected Result**: Status badge shows "Connected ✓" (green)
3. **If Disconnected**: 
   - Check backend is running
   - Check API URL in console (should be `http://127.0.0.1:8000`)

### Step 1.3: Switch Between Sections
1. Click "MOVIES" tab in header
   - **Expected**: Movies section loads, list view shows "Movies" tab
2. Click "TV" tab in header
   - **Expected**: TV section loads, list view shows "TV Shows" tab
3. Click sidebar "MOVIES" button
   - **Expected**: Same as clicking header tab
4. Click sidebar "TV" button
   - **Expected**: Same as clicking header tab

---

## Part 2: Loading Media Library

### Step 2.1: Load Library via Library Path
1. In the Movies section, find the "MEDIA LIBRARY PATH" input field
2. Enter a path to your media library (e.g., `D:\Media\Movies` or `C:\Users\YourName\Videos`)
3. Click "Load Library" button
4. **Expected Result**: 
   - Button shows "Scanning..." while processing
   - Files appear in the left list view
   - Footer shows "Movies: X of X" (where X is the number of files)
5. **Verify**: Files are displayed with Title and Year columns

### Step 2.2: Load Library via Update Sources
1. Click "Update source(s)" button in header
2. Select "Update all data sources" from dropdown
3. **Expected Result**: 
   - If library path is set, it scans and loads files
   - If no path, shows alert to enter library path first

### Step 2.3: Add Files Manually (Alternative Method)
1. Click the folder icon in the toolbar (if in Filebot view)
2. Or use the file selector in the rename-only view
3. Select one or more media files
4. **Expected Result**: Files appear in the list view

---

## Part 3: List View Functionality

### Step 3.1: Search Functionality
1. In the list view, find the search box (magnifying glass icon)
2. Type a movie title (e.g., "Matrix")
3. **Expected Result**: 
   - List filters in real-time
   - Only matching files are shown
   - Footer updates to show filtered count
4. Clear the search box
5. **Expected Result**: All files are shown again

### Step 3.2: Sorting
1. Click on "Title" column header
   - **Expected**: 
     - Up arrow (↑) appears next to "Title"
     - Files sorted alphabetically A-Z
2. Click "Title" again
   - **Expected**: 
     - Down arrow (↓) appears
     - Files sorted Z-A
3. Click on "Year" column header
   - **Expected**: Files sorted by year (ascending)
4. Click "Year" again
   - **Expected**: Files sorted by year (descending)

### Step 3.3: Filtering
1. Click "Filter" button next to search box
2. **Expected Result**: Filter panel appears below search bar
3. Enter a year in "Year" filter (e.g., "1999")
   - **Expected**: Only files from that year are shown
4. Enter a genre in "Genre" filter (e.g., "Action")
   - **Expected**: Only files with that genre are shown
5. Click "Clear Filters" button
   - **Expected**: All filters cleared, all files shown

### Step 3.4: Select a File
1. Click on any file row in the list
2. **Expected Result**: 
   - Row highlights (blue background)
   - Details panel on right updates with file information
   - If file has metadata, it displays in details panel

### Step 3.5: List View Icons Functionality
1. Select a file that has metadata
2. Hover over icons in the icon column:
   - **Star (Rating)**: Shows if file has rating (golden if rated)
   - **Plus (New)**: Indicator for new files
   - **FileText (NFO)**: Shows if NFO file exists (blue if present)
   - **Grid (Images)**: Shows if images exist (green if present)
   - **Folder**: Click to open file's folder location
   - **MessageCircle (Comments)**: Comments indicator
   - **Play**: Click to open/play the file
   - **Settings (Edit)**: Click to edit file (shows alert for now)

3. **Test Folder Icon**:
   - Click folder icon on a file
   - **Expected**: File Explorer opens to the file's directory

4. **Test Play Icon**:
   - Click play icon on a file
   - **Expected**: File opens in default media player

---

## Part 4: Search & Scrape Functionality

### Step 4.1: Open Search Dialog
1. Select a file from the list
2. Click "Search & scrape" button in header
3. Select "Search & scrape selected movie(s)" from dropdown
4. **Expected Result**: 
   - Search dialog opens
   - Search box is pre-filled with file's title (if available)
   - Dialog shows "Movies" or "TV Shows" tabs based on current section

### Step 4.2: Search for Metadata
1. In the search dialog, ensure correct media type is selected (Movies/TV)
2. Enter a movie title (e.g., "The Matrix")
3. Optionally enter a year (e.g., "1999")
4. Click "Search" button
5. **Expected Result**: 
   - Loading spinner appears
   - Search results appear below with:
     - Poster images
     - Title and original title
     - Year
     - Rating (if available)
     - Overview/plot
     - Source (TMDB, IMDb, etc.)

### Step 4.3: Select Search Result
1. Click on a search result
2. **Expected Result**: 
   - Dialog closes
   - Processing message appears: "Fetching metadata for [Title]..."
   - Metadata is fetched and applied to selected file
   - Details panel updates with new metadata
   - Success alert appears

### Step 4.4: Verify Metadata Applied
1. Check the details panel on the right
2. **Expected Result**: 
   - All metadata fields populated:
     - Year, Release date, Certification, Runtime
     - Genres, Director, Production, Country
     - Tagline, Plot
     - IMDb and TMDB IDs (as clickable links)
   - Artwork placeholders may show download buttons

### Step 4.5: Force Best Match
1. Select a file
2. Click "Search & scrape" → "Search & scrape selected movie(s) - force best match"
3. **Expected**: Same as Step 4.1-4.3, but may use different matching algorithm

### Step 4.6: Scrape All Unscraped
1. Load multiple files without metadata
2. Click "Search & scrape" → "Search & scrape all unscraped movie(s) - force best match"
3. **Expected Result**: 
   - Metadata fetched for all files without metadata
   - Processing message shows progress
   - All files updated

---

## Part 5: Details Panel Functionality

### Step 5.1: Details Tab
1. Select a file with metadata
2. Ensure "Details" tab is active (should be by default)
3. **Expected Result**: 
   - Left side: Artwork grid with placeholders or images
   - Right side: Complete metadata fields
   - Play button visible next to IMDb field

### Step 5.2: Artwork Display
1. If file has metadata with poster URLs:
   - **Expected**: Poster, fanart, banner images display in artwork grid
2. If artwork is missing:
   - **Expected**: Placeholder boxes with download buttons
3. Click download button on a placeholder
   - **Expected**: 
     - Image downloads
     - Placeholder updates to show downloaded image
     - File metadata updated

### Step 5.3: External Links
1. If file has IMDb ID:
   - Click on the IMDb ID link
   - **Expected**: Opens IMDb page in browser
2. If file has TMDB ID:
   - Click on the TMDB ID link
   - **Expected**: Opens TMDB page in browser

### Step 5.4: Play Button
1. Click the play button (▶) next to IMDb field
2. **Expected**: File opens in default media player

### Step 5.5: Cast Tab
1. Click "Cast" tab in details panel
2. **Expected Result**: 
   - If metadata has cast information:
     - Grid of cast members with photos
     - Actor names and characters displayed
   - If no cast info:
     - Message: "No cast information available"

### Step 5.6: Media Files Tab
1. Click "Media files" tab
2. **Expected Result**: 
   - File name displayed
   - Full file path shown
   - File size in MB
   - Video/audio codec information (if available)

### Step 5.7: Artwork Tab
1. Click "Artwork" tab
2. **Expected Result**: 
   - Gallery view of all artwork types:
     - Poster, Fanart, Banner, Thumb, Clearlogo
   - Each with image or placeholder
   - Download buttons on placeholders

### Step 5.8: Trailer Tab
1. Click "Trailer" tab
2. **Expected Result**: 
   - If trailer URL exists:
     - Play button with "Watch Trailer" link
     - Clicking opens trailer in browser
   - If no trailer:
     - Message: "No trailer information available"

---

## Part 6: Update Sources Functionality

### Step 6.1: Update All Data Sources
1. Click "Update source(s)" button
2. Select "Update all data sources"
3. **Expected Result**: 
   - If library path is set: Scans and reloads library
   - If no path: Alert to enter library path

### Step 6.2: Update Selected Movie
1. Select a file
2. Click "Update source(s)" → "Update selected movie(s)"
3. **Expected**: Fetches fresh metadata for selected file

### Step 6.3: Find Missing Movies
1. Click "Update source(s)" → "Find missing movies in all data sources"
2. **Expected**: Alert (functionality to be implemented)

### Step 6.4: Create Offline Movie
1. Click "Update source(s)" → "Create new offline movie"
2. **Expected**: Alert (functionality to be implemented)

---

## Part 7: Edit Functionality

### Step 7.1: Edit Movie
1. Select a file
2. Click "Edit" → "Edit movie"
3. **Expected**: Alert (edit dialog to be implemented)

### Step 7.2: Lock/Unlock Movie
1. Select a file
2. Click "Edit" → "Lock movie"
3. **Expected**: File is locked (prevents changes)
4. Click "Edit" → "Unlock movie"
5. **Expected**: File is unlocked

### Step 7.3: Toggle Watched Flag
1. Select a file
2. Click "Edit" → "Switch the 'watched' flag for selected movie(s)"
3. **Expected**: Watched status toggles (visual indicator may be added)

### Step 7.4: Fetch Ratings
1. Select one or more files
2. Click "Edit" → "Fetch ratings for selected movie(s)"
3. **Expected**: Ratings fetched and updated in metadata

### Step 7.5: Rewrite NFO
1. Select files with metadata
2. Click "Edit" → "Rewrite NFO for selected movie(s)"
3. **Expected**: 
   - NFO files generated/updated
   - Processing message shows progress
   - Success confirmation

### Step 7.6: Read NFO
1. Select files that have NFO files
2. Click "Edit" → "Read data from NFO for selected movie(s)"
3. **Expected**: Alert (functionality to be implemented)

### Step 7.7: Update Media Information
1. Select a file
2. Click "Edit" → "Update media information of selected movie(s)"
3. **Expected**: File re-identified, media info updated

---

## Part 8: Rename & Cleanup Functionality

### Step 8.1: Identify Files
1. Load files that haven't been identified
2. Files should show "pending" status
3. Use identify functionality (if available in current view)
4. **Expected**: Files identified, status changes to "identified"

### Step 8.2: Generate Names
1. With identified files, generate new names
2. **Expected**: New names generated, status changes to "ready"

### Step 8.3: Rename Selected (Dry Run)
1. Select files ready to rename
2. Click "Rename & cleanup" → "Rename/cleanup selected movie(s) - dry run"
3. **Expected Result**: 
   - Preview panel appears showing:
     - Number of files that would be renamed
     - Success/failure counts
     - Detailed list of changes
   - No actual files renamed

### Step 8.4: Rename Selected (Actual)
1. Review dry run results
2. Click "Rename & cleanup" → "Rename/cleanup selected movie(s)"
3. **Expected Result**: 
   - Processing message appears
   - Files are actually renamed
   - Success/failure alert shown
   - File list updates with new names

### Step 8.5: Undo Last Rename
1. After renaming files
2. Click "Rename & cleanup" → "Undo last rename"
3. **Expected**: Alert (functionality to be implemented)

### Step 8.6: Cleanup Unwanted Files
1. Select files/folders
2. Click "Rename & cleanup" → "Clean up 'unwanted' files/folders in selected media folder(s)"
3. **Expected**: Alert (functionality to be implemented)

---

## Part 9: Settings and Preferences

### Step 9.1: Open Settings
1. Click the gear icon (⚙) in top right
2. Or click "Settings" icon (wrench)
3. **Expected**: Settings dialog opens

### Step 9.2: Open Preferences
1. Click the settings/preferences icon
2. **Expected**: Settings dialog opens (same as settings)

### Step 9.3: Open Help/Info
1. Click the info icon (ⓘ) in top right
2. **Expected**: Help dialog opens with application information

---

## Part 10: Advanced Features

### Step 10.1: Batch Operations
1. Load multiple files
2. Use batch operations where available
3. **Expected**: Operations apply to all selected files

### Step 10.2: Multiple File Selection
1. Test selecting multiple files (if multi-select is implemented)
2. Apply operations to multiple files
3. **Expected**: Operations apply to all selected files

### Step 10.3: Filter by Media Type
1. Switch between Movies and TV sections
2. **Expected**: 
   - List view updates
   - Search dialog adapts to media type
   - Metadata fetching uses appropriate sources

---

## Troubleshooting

### Issue: Backend Not Connecting
- **Check**: Backend server is running on port 8000
- **Check**: No firewall blocking connection
- **Check**: API_BASE_URL in frontend code matches backend

### Issue: No Search Results
- **Check**: Internet connection
- **Check**: TMDB API key configured (for TMDB results)
- **Check**: Search query is correct
- **Try**: Different search terms

### Issue: Metadata Not Loading
- **Check**: File is properly identified first
- **Check**: File has a recognizable title
- **Check**: Backend logs for errors
- **Try**: Manual search & scrape

### Issue: Artwork Not Displaying
- **Check**: Metadata has artwork URLs
- **Check**: Internet connection for downloading
- **Check**: File permissions for saving images
- **Try**: Manual download via download button

### Issue: Files Not Appearing in List
- **Check**: Library path is correct
- **Check**: Files are in supported formats
- **Check**: File permissions
- **Check**: Backend logs for scanning errors

---

## Expected Behavior Summary

### When Everything Works:
- ✅ Files load from library path
- ✅ Search filters files in real-time
- ✅ Sorting works on all columns
- ✅ Selecting file shows details
- ✅ Search & scrape fetches metadata
- ✅ Metadata displays in details panel
- ✅ All tabs show appropriate content
- ✅ Artwork downloads and displays
- ✅ External links open in browser
- ✅ Rename operations work correctly
- ✅ All buttons trigger appropriate actions

### Known Limitations (To Be Implemented):
- ⚠️ Some edit functions show alerts (to be implemented)
- ⚠️ Bulk editing interface (to be implemented)
- ⚠️ Undo rename (to be implemented)
- ⚠️ Some cleanup functions (to be implemented)

---

## Testing Checklist

Use this checklist to ensure all features are tested:

- [ ] Application launches
- [ ] Backend connection works
- [ ] Section switching (Movies/TV)
- [ ] Library loading
- [ ] File selection
- [ ] Search functionality
- [ ] Sorting (Title, Year)
- [ ] Filtering (Year, Genre)
- [ ] List view icons
- [ ] Search & scrape dialog
- [ ] Metadata fetching
- [ ] Details panel display
- [ ] All detail tabs (Details, Cast, Media files, Artwork, Trailer)
- [ ] Artwork downloading
- [ ] External links (IMDb, TMDB)
- [ ] Play button
- [ ] Update sources actions
- [ ] Edit actions
- [ ] Rename operations
- [ ] Settings/Preferences
- [ ] Help/Info dialog

---

## Next Steps After Testing

1. **Report Issues**: Note any bugs or unexpected behavior
2. **Feature Requests**: Document any missing functionality
3. **Performance**: Note any slow operations
4. **UI/UX**: Suggest improvements to interface

---

## Quick Test Script

For a quick smoke test, follow these steps in order:

1. Launch app → Verify connection
2. Enter library path → Click "Load Library"
3. Select a file → Verify details panel updates
4. Click "Search & scrape" → Search for metadata
5. Select result → Verify metadata applied
6. Check all detail tabs → Verify content displays
7. Click "Rename & cleanup" → Test dry run
8. Verify all header buttons work

This covers the core functionality in ~5 minutes.

---

**End of Testing Guide**

For questions or issues, check the console logs (F12 in Electron) and backend logs for detailed error messages.

