# Milestone 2 Testing - Quick Start Guide

**🚀 Get started testing Milestone 2 in 5 minutes!**

---

## ⚡ Quick Setup (3 Steps)

### Step 1: Create Test Data
```bash
cd rename...arrr
python scripts/create_test_library.py
```

### Step 2: Start Backend
```bash
cd backend
python app.py
```

### Step 3: Start Frontend
```bash
cd frontend
npm run dev
# OR for Electron:
npm run electron:dev
```

---

## 🎯 Quick Test (2 Minutes)

1. **Open Library Manager Tab**
   - Click "Library Manager" tab in the app

2. **Enter Library Path**
   ```
   D:\projects\rename\rename...arrr\test-library
   ```
   (Adjust to your actual path)

3. **Scan Library**
   - Click "Scan Library" button
   - Wait for scan to complete

4. **Verify Results**
   - ✅ Should see ~12 files in table
   - ✅ Status column shows ✓, ⚠, or ✗
   - ✅ Different statuses: Complete, Partial, Missing

---

## 📋 Test Checklist

- [ ] Library Manager tab opens
- [ ] Library path input works
- [ ] Scan Library button works
- [ ] Files appear in table after scan
- [ ] Status indicators show correctly
- [ ] Filters work (Status and Type)
- [ ] Can select files (checkboxes)
- [ ] Batch operations panel appears when files selected
- [ ] Batch fetch metadata works
- [ ] Batch generate NFO works
- [ ] Batch download images works

---

## 🔍 What to Test

### Essential Tests (Must Pass)
1. ✅ Library scanning finds all files
2. ✅ Status detection works (Complete/Partial/Missing)
3. ✅ Batch operations work (fetch, NFO, images)

### Optional Tests (Nice to Have)
- OFDB scraper (check backend logs)
- HD-Trailers scraper (check for trailer URLs)
- Enhanced organization templates

---

## 📊 Expected Results

After scanning `test-library`:

- **Total Files:** ~12 files
- **Complete Status:** 3-4 files (have NFO + poster + metadata)
- **Partial Status:** 1 file (has NFO, no images)
- **Missing Status:** 7-8 files (no metadata/NFO/images)

---

## 🐛 Quick Troubleshooting

**Problem:** "Cannot connect to backend"
- ✅ Check backend is running on port 8000

**Problem:** "Directory not found"
- ✅ Use absolute path, not relative
- ✅ Check path exists in file explorer

**Problem:** "No files found"
- ✅ Verify test library was created
- ✅ Check files have .mp4, .mkv extensions

**Problem:** Batch operations fail
- ✅ Check internet connection (for metadata fetching)
- ✅ Verify license limits not exceeded (50/month free)

---

## 📚 Full Documentation

For detailed testing instructions, see:
- **Complete Guide:** `docs/MILESTONE2_TESTING_GUIDE.md`
- **Test Data Info:** `test-library/README.md`

---

## ✨ Success Criteria

Milestone 2 is working if:
- ✅ Library Manager UI displays correctly
- ✅ Library scanning works
- ✅ Status indicators show accurate status
- ✅ Batch operations complete successfully
- ✅ Files are updated after batch operations

---

**Happy Testing! 🎉**

