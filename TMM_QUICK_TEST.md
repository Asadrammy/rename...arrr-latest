# TMM Quick Test Reference

## 🚀 Quick Start (5 Minutes)

1. **Start Backend**
   ```bash
   cd backend
   python app.py
   ```

2. **Start Frontend**
   ```bash
   cd frontend
   npm start
   ```

3. **Load Library**
   - Enter path in "MEDIA LIBRARY PATH" field
   - Click "Load Library"
   - Wait for files to appear

4. **Test Core Features**
   - Select a file → Details panel updates
   - Search in list → Filters results
   - Click "Search & scrape" → Find metadata
   - Select result → Metadata applied
   - Check all tabs in details panel

---

## 📋 Feature Test Matrix

| Feature | How to Test | Expected Result |
|---------|-------------|-----------------|
| **Load Library** | Enter path → Click "Load Library" | Files appear in list |
| **Search** | Type in search box | List filters in real-time |
| **Sort** | Click column headers | Files sorted by column |
| **Filter** | Click Filter → Enter criteria | List filtered |
| **Select File** | Click file row | Details panel updates |
| **Search & Scrape** | Header → Search & scrape → Selected | Dialog opens, search, select result |
| **Metadata Display** | Select file with metadata | All fields populated |
| **Artwork** | File with metadata → Artwork tab | Images display or download buttons |
| **Cast Tab** | File with cast → Cast tab | Cast grid with photos |
| **Media Files Tab** | Any file → Media files tab | File info displayed |
| **Trailer Tab** | File with trailer → Trailer tab | Trailer link available |
| **Rename** | Ready files → Rename & cleanup → Dry run | Preview shows changes |
| **Update Sources** | Header → Update sources → All | Library rescanned |
| **Edit Actions** | Header → Edit → Various | Actions execute or show alerts |
| **External Links** | Click IMDb/TMDB IDs | Opens in browser |
| **Play Button** | Click play icon/button | File opens in player |

---

## 🔍 Common Test Scenarios

### Scenario 1: New File Workflow
1. Load library with new files
2. Select file → Should show "pending" or "identified"
3. Click "Search & scrape" → Find correct match
4. Select result → Metadata applied
5. Check details panel → All info populated
6. Download artwork → Images appear
7. Generate names → New names created
8. Rename (dry run) → Preview changes
9. Rename (actual) → Files renamed

### Scenario 2: Existing Library
1. Load library with existing files
2. Files should be identified automatically
3. Select file → Check if metadata exists
4. If no metadata → Use "Search & scrape"
5. If metadata exists → Verify all tabs work
6. Test sorting/filtering on large list
7. Test batch operations

### Scenario 3: TV Shows
1. Switch to "TV" section
2. Load TV show library
3. Select TV show file
4. Search & scrape → Should find TV show
5. Check details → TV-specific metadata
6. Test all tabs

---

## ⚠️ Troubleshooting Quick Fixes

| Problem | Quick Fix |
|---------|-----------|
| No connection | Check backend running on port 8000 |
| No search results | Check internet, try different query |
| No metadata | File needs identification first |
| No artwork | Click download buttons |
| Files not loading | Check library path, file permissions |
| Slow performance | Check backend logs, reduce file count |

---

## ✅ Testing Checklist

### Basic Functionality
- [ ] App launches
- [ ] Backend connects
- [ ] Files load from library
- [ ] File selection works
- [ ] Details panel updates

### Search & Metadata
- [ ] Search dialog opens
- [ ] Search finds results
- [ ] Metadata applies correctly
- [ ] All metadata fields populate

### Details Panel
- [ ] Details tab shows info
- [ ] Cast tab shows cast (if available)
- [ ] Media files tab shows file info
- [ ] Artwork tab shows/downloads images
- [ ] Trailer tab shows trailer link

### Actions
- [ ] Update sources works
- [ ] Edit actions work
- [ ] Rename operations work
- [ ] All header buttons functional

---

## 🎯 Key Test Points

1. **Search & Scrape** - Most important feature
   - Must work for both Movies and TV
   - Should find correct matches
   - Should apply metadata correctly

2. **Details Panel** - Information display
   - All tabs must work
   - Artwork must load/download
   - Links must open correctly

3. **List View** - File management
   - Search, sort, filter all functional
   - Icons provide useful actions
   - Selection updates details panel

4. **Rename Operations** - File management
   - Dry run shows preview
   - Actual rename works correctly
   - Files update after rename

---

**For detailed testing, see `TMM_TESTING_GUIDE.md`**

