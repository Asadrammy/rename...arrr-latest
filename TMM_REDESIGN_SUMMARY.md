# TMM Interface Redesign Summary

## Overview
The interface has been completely redesigned to match tinyMediaManager (TMM) layout and structure, with an additional "Rename Only" tab for Filebot-style renaming.

## New Components Created

### 1. TMMHeader (`components/TMMHeader.jsx`)
- Matches TMM's top header bar
- Features:
  - Logo and version number (tinymm 5.2.4)
  - Action buttons with dropdowns:
    - **Update source(s)**: Update all/selected, find missing, create offline, add source
    - **Search & scrape**: Search selected, force match, scrape metadata, unscraped
    - **Edit**: Edit movie, bulk edit, lock/unlock, watched flag, ratings, NFO operations
    - **Rename & cleanup**: Rename selected, dry run, undo, cleanup unwanted files, clear cache
  - Lock icon (green when locked, orange when unlocked)
  - Notification bell icon

### 2. TMMSidebar (`components/TMMSidebar.jsx`)
- Left navigation sidebar matching TMM
- Sections:
  - **Movies**: Film icon
  - **TV**: TV icon
  - **Rename Only**: File icon (new addition)
  - **Settings**: Gear icon
  - **Info**: Info icon
- Active section highlighted with blue background and white indicator bar

### 3. TMMListView (`components/TMMListView.jsx`)
- Left panel for listing movies/TV shows
- Features:
  - Search bar with magnifying glass
  - Filter button with dropdown
  - Table with columns: Title (sortable), Year, Icons (rating, new, NFO, images, folder, comments, play, edit)
  - Empty state messages
  - Footer showing count: "Movies: X of Y"

### 4. TMMDetailsPanel (`components/TMMDetailsPanel.jsx`)
- Right panel for displaying movie/show details
- Features:
  - Tabs: Details, Cast, Media files, Artwork, Trailer
  - Details tab includes:
    - Artwork placeholders: Poster (large), Fanart, Banner, Thumb, Clearlogo
    - Metadata fields: Year, Release date, Certification, Runtime, Genres, Director, Production, Country, Languages
    - Database IDs: IMDb, TMDB
    - Additional fields: Tagline, Plot, Movie set, TV show link, Edition, Tags, Path, Note
  - Play button in header

### 5. RenameOnlyView (`components/RenameOnlyView.jsx`)
- Filebot-style two-pane renaming interface
- Uses existing TwoPaneFileList component
- Accessible via sidebar "Rename Only" option

## Layout Structure

```
┌─────────────────────────────────────────────────┐
│ TMMHeader (top bar with actions)                 │
├──┬──────────────────────────────────────────────┤
│  │ TMMSidebar (left navigation)                 │
│  │                                               │
│  │  Movies                                       │
│  │  TV                                           │
│  │  Rename Only                                  │
│  │  Settings                                     │
│  │  Info                                         │
├──┼──────────────────┬───────────────────────────┤
│  │                  │                           │
│  │ TMMListView      │ TMMDetailsPanel           │
│  │ (Left Panel)     │ (Right Panel)             │
│  │                  │                           │
│  │ - Search/Filter  │ - Details tabs           │
│  │ - Movie table    │ - Artwork placeholders   │
│  │ - File list      │ - Metadata fields        │
│  │                  │                           │
└──┴──────────────────┴───────────────────────────┘
```

## Key Features

1. **TMM-Style Layout**: Dark header (#2d2d2d), light content area (#f5f5f5), split view with list/details panels
2. **Navigation**: Sidebar navigation matching TMM's structure
3. **Action Menus**: All dropdown menus from TMM header are implemented
4. **Rename Only Tab**: Separate view for Filebot-style renaming (two-pane layout)
5. **Responsive Design**: Proper flex layouts for split views

## Integration Points

- All existing functionality preserved
- File operations (identify, generate names, rename) work in both views
- Metadata fetching integrated with TMM header actions
- Settings and Help dialogs accessible via sidebar icons

## CSS Styling

- Dark theme for header and sidebar (#2d2d2d)
- Light theme for content areas (#f5f5f5, #ffffff)
- Proper borders and shadows matching TMM aesthetic
- Orange accent color for logo (#ff8800)
- Blue highlight for active elements (#4a90e2)

## Usage

1. **Movies/TV View**: Click Movies or TV in sidebar to see list view with details panel
2. **Rename Only View**: Click "Rename Only" in sidebar for Filebot-style two-pane renaming
3. **Header Actions**: Use dropdown menus in header for various operations
4. **Settings/Info**: Click respective icons in sidebar to open dialogs

## Files Modified

- `App.jsx`: Integrated TMM components, added state management for TMM sections
- `App.css`: Added TMM layout styles

## Files Created

- `components/TMMHeader.jsx` + `.css`
- `components/TMMSidebar.jsx` + `.css`
- `components/TMMListView.jsx` + `.css`
- `components/TMMDetailsPanel.jsx` + `.css`
- `components/RenameOnlyView.jsx` + `.css`

