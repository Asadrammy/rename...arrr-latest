# Test Image Workflow - Verification Guide

## Overview

This document explains how to test the complete workflow to ensure real images are generated correctly.

## Test Script

A comprehensive test script has been created at:
```
scripts/test_image_workflow.py
```

## What the Test Does

The test script verifies the complete workflow:

1. **File Identification** - Identifies the media file and extracts metadata
2. **Metadata Fetching** - Fetches metadata from online sources (TheTVDB, TMDB, IMDb, etc.)
3. **Image Downloading** - Downloads poster and fanart images
4. **Image Validation** - Verifies downloaded images are valid (not corrupted)

## Running the Test

### List Available Test Files

```bash
cd rename...arrr
python scripts/test_image_workflow.py --list
```

### Run Test with Specific File

```bash
python scripts/test_image_workflow.py "test-files/Inception (2010) 720p WEB-DL H.264 AAC.mp4"
```

### Run Test with Default File

```bash
python scripts/test_image_workflow.py
```

## Test File Locations

### Primary Test Files (Better Named)
- `test-files/Inception (2010) 720p WEB-DL H.264 AAC.mp4` ✓
- `test-files/Breaking Bad S01E01 Pilot 1080p BluRay x265 DTS.mkv` ✓
- `test-files/Game of Thrones S02E05 The Ghost of Harrenhal 720p HDTV x264 AAC.mp4` ✓

### Test Library Files
- `test-library/Movies/Inception (2010)/Inception SE - SE.mp4`
- `test-library/TV Shows/Breaking Bad/Season 01/Breaking Bad - S01E01.mkv`

**Note:** Test library files have generic names that may not parse well for metadata lookup.

## Requirements for Successful Test

### 1. Internet Connectivity
The test requires internet access to fetch metadata and download images.

### 2. API Keys (Optional but Recommended)
- **TMDB API Key**: Sign up at https://www.themoviedb.org/ and get a free API key
  - Add to `backend/utils/config.py`: `TMDB_API_KEY = "your_key_here"`

### 3. Network Access
The following services are used:
- TheTVDB (scraping/API)
- TMDB (API - requires key)
- IMDb (scraping)
- ThePosterDB (API - for images)

## Expected Output

### Successful Test Output

```
======================================================================
Testing Complete Workflow: Identify -> Fetch Metadata -> Download Images
======================================================================

[1/4] Test file found: test-files\Inception (2010) 720p WEB-DL H.264 AAC.mp4
      Full path: D:\projects\rename\rename...arrr\test-files\Inception (2010) 720p WEB-DL H.264 AAC.mp4

[2/4] Identifying file...
      Title: Inception
      Type: movie
      Year: 2010

[3/4] Fetching metadata...
      Title: Inception
      Source: tmdb
      Has poster URL: True
      Has fanart URL: True

[4/4] Downloading images...

Image Download Results:
----------------------------------------------------------------------
  [OK] poster: poster.jpg
         Valid image (45234 bytes)
  [OK] fanart: fanart.jpg
         Valid image (123456 bytes)
----------------------------------------------------------------------

[SUCCESS] All images downloaded and validated successfully!

Generated files:
  - test-files/poster.jpg
  - test-files/fanart.jpg
```

## Image Validation

The test script validates images by:

1. **File Size Check**: Images must be at least 1KB
2. **File Signature Check**: Validates JPEG, PNG, GIF, or WEBP headers
3. **File Existence**: Ensures files were actually created

## Troubleshooting

### Issue: "Metadata not found"

**Possible Causes:**
- Network connectivity issues
- API keys not configured
- Title not in databases
- Scrapers blocked or rate-limited

**Solutions:**
1. Check internet connectivity
2. Configure TMDB API key
3. Try a different, well-known title
4. Test through the application UI instead

### Issue: "Downloaded file is too small"

**Cause:** Corrupted download or error page saved as image

**Solution:** The improved downloader now:
- Validates file signatures
- Checks minimum file size
- Automatically deletes corrupted files

### Issue: "No image URLs found in metadata"

**Cause:** Metadata fetched but doesn't contain image URLs

**Solution:** 
- Try a different metadata source
- Some sources may not provide images
- ThePosterDB is specifically for images

## Manual Testing Through UI

If the automated test has network issues, you can test manually:

1. **Start the application**
2. **Load a test file** (e.g., from test-files directory)
3. **Click "Identify Files"**
4. **Click "Fetch Metadata"** (wait for it to complete)
5. **Click "Download Images"**
6. **Check the file location** - images should be in the same directory as the media file

## Cleanup Corrupted Images

If you have corrupted images from previous tests:

```bash
python scripts/cleanup_corrupted_images.py "test-files"
python scripts/cleanup_corrupted_images.py "test-library"
```

## Summary

The test script verifies:
- ✅ File paths are correct
- ✅ File identification works
- ✅ Metadata fetching works (with proper network/API keys)
- ✅ Image downloading works
- ✅ Images are valid (not corrupted)

The improved image downloader now:
- ✅ Validates image file signatures
- ✅ Checks minimum file size (1KB)
- ✅ Automatically cleans up failed downloads
- ✅ Provides better error messages

## Next Steps

1. **Run the test script** to verify the workflow
2. **Test through the UI** if automated test has network issues
3. **Check generated images** in the file system
4. **Verify images open correctly** in an image viewer

---

**Last Updated:** 2025-12-18
**Script Location:** `scripts/test_image_workflow.py`

