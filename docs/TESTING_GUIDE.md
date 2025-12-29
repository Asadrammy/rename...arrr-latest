# Testing Guide - Milestone 1

## ✅ Already Tested
1. **Identify Files** - Working ✓
2. **Generate Names** - Working ✓

---

## 🧪 Next Steps to Test

### Step 3: Fetch Metadata (REQUIRED FIRST)

**Why this is needed:** Before you can create NFO files or download images, you need to fetch metadata from the websites (AniDB, TheTVDB, ThePosterDB).

**How to test:**
1. Select a file that you've already identified (from your previous tests)
2. Look at the **right panel** - you should see a "Metadata" section
3. Click the **"Fetch Metadata"** button
4. Wait for the metadata to load (it will fetch from AniDB/TheTVDB/ThePosterDB)
5. **Verify:**
   - Metadata appears showing title, year, plot, genres, rating
   - Check the browser console (F12) to see which website was used
   - Verify the source is shown (e.g., "Source: TheTVDB" or "Source: AniDB")

**What to check:**
- ✅ Metadata loads successfully
- ✅ Title, year, plot are displayed
- ✅ Source website is shown
- ✅ Works for movies, series, and anime files

---

### Step 4: Create Info Files (NFO Generation)

**After fetching metadata, you can create NFO files.**

**How to test:**
1. Make sure you've completed Step 3 (Fetch Metadata) first
2. In the Metadata panel, click the **"Generate NFO"** button
3. **Verify:**
   - A success message appears showing the NFO file path
   - Check the file system - an `.nfo` file should be created next to your media file
   - Open the `.nfo` file in a text editor to verify it contains XML with metadata

**What to check:**
- ✅ NFO file is created in the same directory as the media file
- ✅ NFO file contains proper XML structure
- ✅ Metadata (title, plot, year, etc.) is in the NFO file
- ✅ File format is correct (Kodi format by default)

**Example:**
- If your file is: `Breaking Bad - S01E01.mkv`
- NFO file should be: `Breaking Bad - S01E01.nfo`

---

### Step 5: Download Images

**After fetching metadata, you can download images (posters, fanart, banners).**

**How to test:**
1. Make sure you've completed Step 3 (Fetch Metadata) first
2. In the Metadata panel, click the **"Download Images"** button
3. **Verify:**
   - A success message appears showing how many images were downloaded
   - Check the file system - images should be in the same directory as your media file
   - Look for files like `poster.jpg` and `fanart.jpg`

**What to check:**
- ✅ Images are downloaded to the same directory as the media file
- ✅ Poster image exists (`poster.jpg`)
- ✅ Fanart image exists (`fanart.jpg`)
- ✅ Images are valid (can be opened in an image viewer)

**Example:**
- If your file is: `Breaking Bad - S01E01.mkv`
- Images should be:
  - `poster.jpg` (in the same directory)
  - `fanart.jpg` (in the same directory)

---

## 📋 Complete Testing Workflow

### For a Single File:

```
1. Select File
   ↓
2. Click "Identify Files" ✅ (DONE)
   ↓
3. Click "Generate Names" ✅ (DONE)
   ↓
4. Select the file in the middle panel
   ↓
5. Click "Fetch Metadata" ⬅️ TEST THIS NEXT
   ↓
6. Click "Generate NFO" ⬅️ THEN TEST THIS
   ↓
7. Click "Download Images" ⬅️ THEN TEST THIS
```

### For Multiple Files (Batch):

You can also test batch operations through the Library API:
- Batch fetch metadata
- Batch generate NFO
- Batch download images

---

## 🔍 Testing Different Media Types

### Test with:
1. **Movie file** - e.g., `The Matrix (1999).mkv`
2. **TV Series file** - e.g., `Breaking Bad S01E01.mkv`
3. **Anime file** - e.g., `Attack on Titan S01E01.mkv`

For each type, verify:
- ✅ Metadata fetches from the correct source (AniDB for anime, TheTVDB for series/movies)
- ✅ NFO file is generated correctly
- ✅ Images are downloaded and organized properly

---

## 🌐 Website Testing

### Verify Direct Scraping Works:

**AniDB (https://anidb.net/)**
- Test with an anime file
- Check that metadata comes from AniDB
- Verify anime-specific fields are populated

**TheTVDB (https://thetvdb.com/)**
- Test with a TV series file
- Check that metadata comes from TheTVDB
- Verify series/episode information is correct

**ThePosterDB (https://theposterdb.com/)**
- Test image downloads
- Verify poster/fanart URLs come from ThePosterDB
- Check that images download successfully

---

## ⚠️ Common Issues to Watch For

1. **"Please fetch metadata first"** - Make sure you click "Fetch Metadata" before NFO/Images
2. **No metadata found** - The file might not be recognized, try a different file
3. **Images not downloading** - Check network connection, verify image URLs in metadata
4. **NFO file empty** - Make sure metadata was fetched successfully first

---

## 📊 What Counts Toward License Limits

- **Renames:** Each file rename operation (you've tested this)
- **Tasks:** 
  - Batch metadata fetch
  - Batch NFO generation
  - Batch image download

**Note:** Single file operations (fetch metadata, generate NFO, download images for one file) do NOT count as tasks. Only batch operations count.

---

## 🎯 Quick Test Checklist

- [ ] Fetch metadata for a movie file
- [ ] Fetch metadata for a TV series file
- [ ] Fetch metadata for an anime file
- [ ] Generate NFO file (verify it's created and contains data)
- [ ] Download images (verify poster.jpg and fanart.jpg exist)
- [ ] Test with files from different sources (AniDB, TheTVDB)
- [ ] Verify images are valid and can be opened
- [ ] Check that NFO files are properly formatted XML

---

## 💡 Tips

1. **Use the browser console (F12)** to see detailed logs of what's happening
2. **Check the backend terminal** for any error messages
3. **Test with real files** that you know exist in the databases
4. **Start with one file** before testing batch operations
5. **Verify file paths** - make sure files are in accessible locations

---

**Ready to test! Start with Step 3 (Fetch Metadata) and work your way through the steps above.**

