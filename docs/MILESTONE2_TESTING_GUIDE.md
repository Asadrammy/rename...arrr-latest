# Milestone 2 Testing Guide - Rename...arrr

**Version:** 1.0  
**Date:** Current Session  
**Status:** Complete Testing Instructions

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Test Data Setup](#test-data-setup)
3. [Testing Milestone 2 Features](#testing-milestone-2-features)
   - [Library Manager UI](#1-library-manager-ui)
   - [Library Scanning](#2-library-scanning)
   - [Status Indicators](#3-status-indicators)
   - [Batch Operations](#4-batch-operations)
   - [OFDB Scraper](#5-ofdb-scraper)
   - [HD-Trailers Scraper](#6-hd-trailers-scraper)
   - [Enhanced Organization Templates](#7-enhanced-organization-templates)
4. [Complete Testing Workflow](#complete-testing-workflow)
5. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### 1. Backend Server Running
```bash
cd rename...arrr/backend
python app.py
```
**Verify:** You should see `Uvicorn running on http://127.0.0.1:8000`

### 2. Frontend Running
```bash
cd rename...arrr/frontend
npm run dev
```
**Or Electron App:**
```bash
npm run electron:dev
```

### 3. Test Data Created
Run the dummy data generation script:
```bash
cd rename...arrr
python scripts/create_test_library.py
```

This creates a test library at: `test-library/` with sample media files.

---

## Test Data Setup

### Quick Setup

1. **Generate Test Library:**
   ```bash
   python scripts/create_test_library.py
   ```

2. **Verify Test Library Structure:**
   ```
   test-library/
   ├── Movies/
   │   ├── Inception (2010)/
   │   │   ├── Inception (2010) 720p WEB-DL H.264 AAC.mp4
   │   │   ├── Inception (2010) 720p WEB-DL H.264 AAC.nfo  (some files have this)
   │   │   └── poster.jpg  (some files have this)
   │   ├── The Matrix (1999)/
   │   │   └── The Matrix (1999) 1080p BluRay x264 AC3.mkv
   │   └── The Dark Knight (2008)/
   │       └── The Dark Knight (2008) 1080p BluRay x264 DTS.mkv
   ├── TV Shows/
   │   ├── Breaking Bad/
   │   │   ├── Season 01/
   │   │   │   ├── Breaking Bad S01E01 Pilot 1080p BluRay x265 DTS.mkv
   │   │   │   └── Breaking Bad S01E01 Pilot 1080p BluRay x265 DTS.nfo
   │   │   └── Season 02/
   │   │       └── Breaking Bad S02E01 Seven Thirty-Seven 720p HDTV.mkv
   │   └── Game of Thrones/
   │       └── Season 02/
   │           └── Game of Thrones S02E05 The Ghost of Harrenhal 720p HDTV x264 AAC.mp4
   └── Anime/
       ├── Attack on Titan/
       │   └── Season 01/
       │       └── Attack on Titan S01E01 To You, in 2000 Years 1080p WEB-DL x264.mkv
       └── One Piece/
           └── Season 01/
               └── One Piece S01E01 I'm Luffy! The Man Who's Gonna Be King of the Pirates! 720p.mkv
   ```

### Test Library Path

**Windows:**
```
D:\projects\rename\rename...arrr\test-library
```

**Note:** Adjust the path based on your actual project location.

---

## Testing Milestone 2 Features

### 1. Library Manager UI

#### Test: Access Library Manager Tab

**Steps:**
1. Open the application (Electron or browser)
2. Look at the top navigation tabs
3. Click on **"Library Manager"** tab

**Expected Results:**
- ✅ Tab switches from "File Renaming" to "Library Manager"
- ✅ Library Manager interface appears
- ✅ You see:
  - Header: "Library Manager"
  - Library path input field with placeholder "Library path..."
  - "Scan Library" button
  - Message: "No library scanned. Enter a path and click 'Scan Library' to begin."

**Screenshot Reference:**
- Should match the Library Manager view you provided

---

### 2. Library Scanning

#### Test: Scan Empty/Invalid Path

**Steps:**
1. In Library Manager tab
2. Leave the library path field empty
3. Click "Scan Library" button

**Expected Results:**
- ✅ Alert/error message appears: "Please enter a library path"

#### Test: Scan Invalid Path

**Steps:**
1. Enter an invalid path: `C:\NonExistent\Path`
2. Click "Scan Library"

**Expected Results:**
- ✅ Error message appears indicating directory not found
- ✅ Status shows error

#### Test: Scan Valid Library Path

**Steps:**
1. Enter the test library path:
   - Windows: `D:\projects\rename\rename...arrr\test-library`
   - (Adjust to your actual path)
2. Click "Scan Library" button
3. Wait for scanning to complete (watch for "Scanning..." status)

**Expected Results:**
- ✅ Button shows "Scanning..." during operation
- ✅ After completion, a table appears with:
  - Column headers: Checkbox, Title, Type, Year, Status, NFO, Poster, Fanart, Banner, Trailer, Metadata
  - Multiple rows (one per media file found)
  - File information populated:
    - Title (e.g., "Inception", "Breaking Bad")
    - Type (movie, series, anime)
    - Year (if available)
    - Status indicators (✓, ⚠, ✗)

**Expected File Count:**
- Approximately 8-10 files should be found

**Verify in Console (F12):**
- Check for API calls to `/api/library/scan`
- Check for API calls to `/api/library/status-detailed`
- No errors in console

---

### 3. Status Indicators

#### Test: View File Statuses

**Steps:**
1. After scanning the library (from Test 2.3)
2. Review the Status column in the table

**Expected Results:**
- ✅ Status indicators show:
  - **✓ Complete** (green) - Files with NFO, poster, and metadata
  - **⚠ Partial** (yellow) - Files with some items missing
  - **✗ Missing** (red) - Files with no metadata/NFO/images

#### Test: Check Individual Status Columns

**Steps:**
1. Look at each status column (NFO, Poster, Fanart, Banner, Trailer, Metadata)
2. Note which files have ✓ and which have ✗

**Expected Results:**
- ✅ Files that were created with NFO files show ✓ in NFO column
- ✅ Files that were created with poster.jpg show ✓ in Poster column
- ✅ Most files initially show ✗ (missing items)
- ✅ After batch operations, more ✓ should appear

#### Test: Filter by Status

**Steps:**
1. Find the Status filter dropdown (above the table)
2. Select "Complete" from dropdown
3. Select "Partial" from dropdown
4. Select "Missing" from dropdown
5. Select "All" from dropdown

**Expected Results:**
- ✅ Table filters to show only files matching selected status
- ✅ File count updates based on filter
- ✅ All files visible when "All" is selected

#### Test: Filter by Type

**Steps:**
1. Find the Type filter dropdown
2. Select "Movies" - should show only movie files
3. Select "TV Series" - should show only series files
4. Select "Anime" - should show only anime files
5. Select "All" - shows all files

**Expected Results:**
- ✅ Table filters correctly by media type
- ✅ Only files matching type are shown

---

### 4. Batch Operations

#### Test: Select Files for Batch Operations

**Steps:**
1. After scanning library
2. Click checkbox next to 2-3 files
3. Verify checkbox in header (select all) behavior

**Expected Results:**
- ✅ Selected files show highlighted row
- ✅ Selected count appears: "2 selected"
- ✅ Batch operations panel appears at bottom

#### Test: Batch Fetch Metadata

**Steps:**
1. Select 2-3 files (preferably files without metadata)
2. In Batch Operations panel, click **"Fetch Metadata"**
3. Wait for operation to complete

**Expected Results:**
- ✅ Progress indicator appears
- ✅ Operation log shows progress:
   - "Fetching metadata for: [filename]"
   - "Success: [filename]"
   - Or "Error: [filename] - [reason]"
- ✅ After completion, Metadata column shows ✓ for successful fetches
- ✅ Status column updates (Partial → Complete if all items now present)

**Verify:**
- Check backend logs for metadata fetching activity
- Check browser console for API calls to `/api/library/batch/fetch-metadata`
- Metadata should be cached (check database or subsequent scans should show metadata)

#### Test: Batch Generate NFO

**Steps:**
1. Select files that have metadata (from previous test or already have metadata)
2. Click **"Generate NFO"** in Batch Operations panel
3. Wait for operation to complete

**Expected Results:**
- ✅ Progress log shows NFO generation for each file
- ✅ NFO files created in same directory as media files
- ✅ NFO column shows ✓ for generated files
- ✅ Files can be opened in text editor to verify XML content

**Verify Files:**
- Navigate to file directories
- Look for `.nfo` files next to media files
- Open `.nfo` file - should contain XML with movie/series metadata

#### Test: Batch Download Images

**Steps:**
1. Select files that have metadata
2. Click **"Download Images"** in Batch Operations panel
3. Wait for operation to complete

**Expected Results:**
- ✅ Progress log shows image downloads
- ✅ Images downloaded to same directory as media files
- ✅ Poster, Fanart, Banner columns show ✓ for downloaded images
- ✅ Status column updates based on new images

**Verify Files:**
- Navigate to file directories
- Look for `poster.jpg`, `fanart.jpg`, `banner.jpg` files
- Images should be valid (can be opened in image viewer)

#### Test: Complete Batch Workflow

**Steps:**
1. Select multiple files that have NO metadata, NFO, or images
2. Click "Fetch Metadata" - wait for completion
3. Click "Generate NFO" - wait for completion
4. Click "Download Images" - wait for completion
5. Re-scan library to refresh status

**Expected Results:**
- ✅ All three operations complete successfully
- ✅ Files now show Complete (✓) status
- ✅ All columns (NFO, Poster, Fanart, Metadata) show ✓
- ✅ Status indicator changes from Missing (✗) to Complete (✓)

---

### 5. OFDB Scraper

#### Test: Fetch Metadata for German Movie (OFDB)

**Steps:**
1. Go to "File Renaming" tab
2. Select a movie file (e.g., `The Matrix (1999).mkv`)
3. Click "Identify Files"
4. Click on the file in the list
5. In Metadata panel, click "Fetch Metadata"
6. Check which scraper was used

**Expected Results:**
- ✅ Metadata fetches successfully
- ✅ Check browser console or backend logs for scraper priority:
  - TMDB should be tried first
  - OFDB may be tried as fallback (priority 30)
  - IMDb may be tried as final fallback
- ✅ Metadata displays correctly

**Note:** OFDB is a fallback scraper (priority 30), so it may not be the primary source unless TMDB fails. Check backend logs to see if OFDB was attempted.

#### Test: Direct OFDB Scraper Test (Backend)

**Alternative:** Test OFDB scraper directly via API or backend:

```python
# In Python console or test script
from backend.metadata.scrapers.ofdb_scraper import OFDBScraper

scraper = OFDBScraper()
metadata = scraper.fetch("Der Untergang", 2004)  # German movie
print(metadata)
```

**Expected Results:**
- ✅ Metadata fetched from OFDB.de
- ✅ Contains German language content if available
- ✅ Includes plot, actors, directors, ratings

---

### 6. HD-Trailers Scraper

#### Test: Fetch Metadata with Trailer URLs

**Steps:**
1. Go to "File Renaming" tab
2. Select a movie file
3. Click "Identify Files"
4. Click on the file
5. Click "Fetch Metadata"
6. Check metadata for trailer URLs

**Expected Results:**
- ✅ Metadata includes `trailer_urls` field
- ✅ Trailer URLs may include YouTube, Vimeo, or direct links
- ✅ Check backend logs for HD-Trailers scraper activity

**Note:** HD-Trailers scraper has lower priority (45), so it may only fetch trailers as additional data, not as primary metadata source.

#### Test: Trailer URLs in Metadata

**Steps:**
1. After fetching metadata for a movie
2. In Metadata panel, look for trailer information
3. Check the metadata structure (expand JSON if visible)

**Expected Results:**
- ✅ Metadata object includes `trailer_urls` array
- ✅ URLs are valid and accessible
- ✅ Multiple trailer sources may be present

---

### 7. Enhanced Organization Templates

#### Test: File Organization Templates

**Steps:**
1. Go to Settings (gear icon in header)
2. Navigate to "Files" tab in settings
3. Look for organization/move path templates

**Expected Results:**
- ✅ Settings show organization templates
- ✅ Templates include:
  - `{media_type}/{title} ({year})/`
  - `{media_type}/{title} ({year})/Season {season:02d}/` (for TV)
  - `{media_type}/Movies/{title} ({year})/`
  - `{media_type}/TV Shows/{title}/Season {season:02d}/`

#### Test: Apply Organization Template (Optional)

**Note:** This requires implementing file moving feature in UI. If not yet implemented, verify backend supports it.

**Steps:**
1. In File Renaming tab
2. Select files to rename
3. Configure move path template in settings
4. Perform rename with auto-move enabled

**Expected Results:**
- ✅ Files moved to organized directory structure
- ✅ Directory structure matches template
- ✅ Files organized by type, title, year, season (for TV)

---

## Complete Testing Workflow

### End-to-End Milestone 2 Test

Follow this complete workflow to test all Milestone 2 features:

```
1. SETUP
   ├─ Start backend server
   ├─ Start frontend/Electron app
   └─ Generate test library data

2. LIBRARY MANAGER UI
   ├─ Open Library Manager tab
   ├─ Verify UI elements present
   └─ Verify empty state message

3. LIBRARY SCANNING
   ├─ Enter test library path
   ├─ Click "Scan Library"
   └─ Verify table appears with files

4. STATUS INDICATORS
   ├─ Verify status column shows indicators
   ├─ Check NFO, Poster, Fanart columns
   ├─ Test filtering by status
   └─ Test filtering by type

5. BATCH OPERATIONS
   ├─ Select multiple files
   ├─ Batch fetch metadata
   ├─ Batch generate NFO
   ├─ Batch download images
   └─ Re-scan to verify status updates

6. SCRAPERS
   ├─ Test OFDB scraper (via metadata fetch)
   └─ Verify trailer URLs in metadata

7. VERIFICATION
   ├─ Check files in file system
   ├─ Verify NFO files created
   ├─ Verify images downloaded
   └─ Verify metadata cached

8. CLEANUP (Optional)
   └─ Delete test library or reset
```

---

## Troubleshooting

### Issue: "Cannot connect to backend"

**Solution:**
- Verify backend is running on `http://127.0.0.1:8000`
- Check backend logs for errors
- Verify no firewall blocking port 8000

### Issue: "Directory not found"

**Solution:**
- Verify test library path is correct
- Use absolute path (not relative)
- Windows: Use backslashes or forward slashes
- Check path in file explorer first

### Issue: "No files found" after scanning

**Solution:**
- Verify test library was created successfully
- Check that files have correct extensions (.mp4, .mkv, etc.)
- Verify files are actual files (not empty)
- Check backend logs for scanning errors

### Issue: Metadata fetch fails

**Solution:**
- Check internet connection
- Verify API keys (if required)
- Check backend logs for scraper errors
- Some scrapers may be rate-limited

### Issue: Batch operations hang or fail

**Solution:**
- Check browser console for errors
- Check backend logs
- Verify license limits (50/month free)
- Try with fewer files first
- Check network connectivity

### Issue: Images not downloading

**Solution:**
- Verify metadata was fetched successfully first
- Check internet connection
- Check backend logs for image download errors
- Verify image URLs in metadata are valid
- Some images may not be available for all titles

### Issue: NFO files not generated

**Solution:**
- Verify metadata was fetched first
- Check file permissions (can write to directory)
- Check backend logs for NFO generation errors
- Verify NFO generator is working

---

## Success Criteria Checklist

After completing all tests, verify:

### UI/UX
- [ ] Library Manager tab accessible and functional
- [ ] Library path input works correctly
- [ ] Scan Library button functional
- [ ] Table displays files correctly
- [ ] Status indicators show correctly (✓, ⚠, ✗)
- [ ] Filters work (status and type)
- [ ] Batch operations panel appears when files selected

### Functionality
- [ ] Library scanning finds all media files
- [ ] Status detection works (NFO, images, metadata)
- [ ] Batch metadata fetch works
- [ ] Batch NFO generation works
- [ ] Batch image download works
- [ ] Complete workflow works end-to-end

### Backend
- [ ] OFDB scraper integrated (check logs)
- [ ] HD-Trailers scraper integrated (check logs)
- [ ] Enhanced organization templates available
- [ ] API endpoints respond correctly
- [ ] Status tracking works accurately

### Files
- [ ] NFO files created correctly
- [ ] Images downloaded correctly
- [ ] Files organized correctly (if tested)
- [ ] Metadata cached correctly

---

## Test Report Template

After testing, document results:

```
MILESTONE 2 TEST REPORT
Date: ___________
Tester: ___________

TEST RESULTS:
□ Library Manager UI - PASS / FAIL
□ Library Scanning - PASS / FAIL
□ Status Indicators - PASS / FAIL
□ Batch Operations - PASS / FAIL
□ OFDB Scraper - PASS / FAIL
□ HD-Trailers Scraper - PASS / FAIL
□ Organization Templates - PASS / FAIL

ISSUES FOUND:
1. 
2. 
3. 

NOTES:
- 

OVERALL STATUS: PASS / FAIL
```

---

**Happy Testing! 🎉**

For questions or issues, check:
- Backend logs in terminal
- Browser console (F12)
- Backend API documentation
- GitHub issues (if applicable)

