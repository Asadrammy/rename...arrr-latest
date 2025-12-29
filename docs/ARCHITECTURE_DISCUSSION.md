# Architecture Discussion - Rename...arrr

## Overview
This document discusses the architectural decisions for Rename...arrr, explaining the rationale behind key design choices.

## 1. Layered Architecture

### Why Layers?
- **Separation of Concerns**: Each layer has a specific responsibility
- **Maintainability**: Changes in one layer don't affect others
- **Testability**: Each layer can be tested independently
- **Extensibility**: Easy to add new features without breaking existing code

### Layer Breakdown:

#### Presentation Layer (GUI)
- **Purpose**: User interface only, no business logic
- **Technology**: PyQt6 for modern, native-looking UI
- **Design Pattern**: MVC-inspired (View only, delegates to controllers)
- **Rationale**: 
  - PyQt6 provides professional UI components
  - Supports theming and customization
  - Cross-platform (though we focus on Windows first)

#### Core Business Logic
- **Purpose**: All renaming, parsing, identification logic
- **Design Pattern**: Service-oriented, stateless where possible
- **Rationale**: 
  - Reusable by both GUI and CLI
  - Easy to test
  - Clear separation from UI

#### Metadata Layer
- **Purpose**: Abstract data fetching from sources
- **Design Pattern**: Strategy pattern (different fetchers for different sources)
- **Key Decision**: Scraping prioritized over APIs
  - **Why**: More reliable, no API keys needed, no rate limits
  - **Fallback**: APIs when scraping fails or unavailable
- **Implementation**: Base fetcher class, concrete implementations

#### Media Processing
- **Purpose**: Extract technical metadata from files
- **Technology**: pymediainfo (MediaInfo library)
- **Rationale**: Industry standard for media analysis

## 2. Data Storage Strategy

### SQLite Database
**Why SQLite?**
- Embedded (no server needed)
- Lightweight
- Reliable
- Supports complex queries
- Perfect for desktop app

### What We Store:
1. **Rename History**: For undo functionality
2. **Media Cache**: Avoid re-fetching metadata
3. **Presets**: User-defined naming formats
4. **Settings**: Application preferences

### File-Based Storage:
- **Config**: JSON (human-readable, easy to edit)
- **License**: Simple text file (can be cryptographically signed later)
- **Usage Tracking**: JSON (simple, no DB needed)

## 3. Naming Engine Design

### Dual Format Support
- **Filebot Format**: Complex expression language
- **TMM Format**: Simpler template strings
- **Custom Format**: User-friendly builder

### Implementation Approach:
1. **Parser**: Parse format strings into AST (Abstract Syntax Tree)
2. **Evaluator**: Evaluate AST with media metadata
3. **Preview**: Show result before applying

### Why This Approach?
- Flexible: Support multiple format styles
- Extensible: Easy to add new format types
- User-friendly: Preview before applying

## 4. Scraping vs API Strategy

### Priority: Scraping First
**Advantages:**
- No API keys required
- No rate limits (with proper throttling)
- More data available
- Works even if API changes

**Challenges:**
- Sites may change structure
- Need robust error handling
- May be slower

### Fallback: APIs
**When to Use:**
- Scraping fails
- API is free and reliable
- Scraping is blocked/restricted

### Implementation:
```python
class FetcherManager:
    def fetch(self, media_info):
        # Try scrapers first
        for scraper in self.scrapers:
            try:
                result = scraper.fetch(media_info)
                if result:
                    return result
            except Exception:
                continue
        
        # Fallback to APIs
        for api in self.apis:
            try:
                result = api.fetch(media_info)
                if result:
                    return result
            except Exception:
                continue
        
        return None
```

## 5. License System Design

### Simple Offline License
**Why Simple?**
- User requirement: "easy offline license system"
- No server needed
- Works offline
- Easy to implement

### Implementation:
- **Free Version**: JSON file tracks usage (50/month)
- **Licensed Version**: `license.arrr` file in app directory
- **Validation**: Check file existence (can add crypto signature later)

### Future Enhancement:
- Cryptographic signature validation
- License expiration dates
- Feature-based licensing

## 6. Undo/Redo System

### Design: History Database
**Why Database?**
- Persistent across app restarts
- Can undo operations from days ago
- Searchable history
- Exportable for backup

### Structure:
```sql
CREATE TABLE rename_history (
    id INTEGER PRIMARY KEY,
    original_path TEXT,
    new_path TEXT,
    operation_type TEXT,  -- 'rename', 'move', 'delete'
    timestamp DATETIME,
    metadata_json TEXT,   -- Store all context
    can_undo BOOLEAN      -- Some operations can't be undone
);
```

### Implementation:
- Record every operation
- Store original state
- Reverse operation when undo requested
- Validate files still exist before undo

## 7. Media Manager Design

### Inspiration: TinyMediaManager
**Key Features:**
- Library scanning
- Status indicators
- Batch operations
- Inline editing

### Implementation:
- **Scanner**: Recursively scan directory
- **Identifier**: Identify each file
- **Cache**: Store in database
- **Display**: Show in table with status columns
- **Actions**: Edit, fetch, download, rename

### Status Indicators:
- ✅ Green checkmark: Data present
- ❌ Red X: Missing data
- ⚠️ Yellow: Warning/partial

## 8. Theme System

### Design: CSS-Based Themes
**Why CSS?**
- Easy to customize
- Separate from code
- User can create themes
- Like CrystalDiskInfo (user requirement)

### Structure:
```
themes/
├── default/
│   ├── theme.json        # Theme metadata
│   └── style.css         # Stylesheet
├── dark/
│   ├── theme.json
│   └── style.css
└── custom_character/
    ├── theme.json
    ├── style.css
    └── images/           # Character images
```

### Implementation:
- Load CSS on startup
- Apply to QApplication
- Allow runtime switching
- Support custom images

## 9. CLI Design

### Command Structure:
```bash
renamearrr rename --input "path" --format "format"
renamearrr match --file "file.mkv"
renamearrr fetch --library "path"
renamearrr batch --config "config.json"
```

### Why This Structure?
- Familiar to users of similar tools
- Scriptable
- Automation-friendly
- Can be used in scripts/cron

### Implementation:
- Share core logic with GUI
- Use argparse or click
- JSON output for scripting
- Progress indicators

## 10. Error Handling Strategy

### Levels:
1. **User Errors**: Clear messages, suggestions
2. **Network Errors**: Retry logic, fallback sources
3. **File Errors**: Validation, safe operations
4. **System Errors**: Logging, graceful degradation

### Logging:
- File-based logging
- Different levels (DEBUG, INFO, WARNING, ERROR)
- Rotating logs
- User-visible errors separate from technical logs

## 11. Performance Considerations

### Caching Strategy:
- **Metadata Cache**: Avoid re-fetching
- **Image Cache**: Store downloaded images
- **Database Indexes**: Fast queries
- **Lazy Loading**: Load data on demand

### Background Processing:
- Long operations in threads
- Progress indicators
- Cancelable operations
- Non-blocking UI

### Optimization:
- Batch operations where possible
- Database transactions
- Efficient file operations
- Memory management

## 12. Security & Privacy

### No Personal Information:
- User requirement explicitly stated
- No telemetry
- No external connections (except for metadata)
- Local storage only

### Safe File Operations:
- Validate paths
- Prevent overwrites (unless confirmed)
- Backup originals (optional)
- Atomic operations where possible

### License Validation:
- Simple file check (can enhance later)
- No online validation
- Works offline

## 13. Extensibility Points

### Plugin Architecture (Future):
- Plugin interface
- Load plugins from directory
- Extend functionality without code changes

### Custom Formats:
- User-defined format strings
- Save as presets
- Share presets

### Custom Scrapers:
- Implement base fetcher
- Add to configuration
- Automatic discovery

## 14. Testing Strategy

### Unit Tests:
- Core logic (parsing, renaming)
- Format evaluation
- Metadata extraction

### Integration Tests:
- End-to-end workflows
- File operations
- Database operations

### Manual Testing:
- Real media files
- Various formats
- Edge cases

## 15. Deployment Strategy

### Windows:
- PyInstaller for .exe
- NSIS/Inno Setup for installer
- Include all dependencies
- Proper uninstaller

### Docker:
- Multi-stage build
- Minimal image size
- Volume mounts for media
- Environment configuration

## Questions & Decisions Needed

### Open Questions:
1. **API Keys**: Some services require registration. Should we:
   - Provide default keys (may get rate limited)
   - Ask user to register (better, but more setup)
   - **Decision**: Ask user, provide instructions

2. **Default Presets**: Which formats to include?
   - **Decision**: Include Filebot-style and TMM-style defaults

3. **Image Sizes**: What sizes to download?
   - **Decision**: Configurable, with sensible defaults

4. **Error Recovery**: How to handle partial failures?
   - **Decision**: Continue with successful items, report failures

## Conclusion

This architecture provides:
- ✅ Clear separation of concerns
- ✅ Extensibility for future features
- ✅ Maintainable codebase
- ✅ Performance optimization
- ✅ User-friendly design
- ✅ Meets all requirements

Ready to proceed with implementation!

