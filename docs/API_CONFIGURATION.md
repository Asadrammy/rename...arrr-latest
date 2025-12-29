# API Configuration Guide

## TMDB API Key Configuration

### ✅ Successfully Configured

Your TMDB API key has been configured and is working!

**API Key:** `9ed35a72103e2caad9cab048c2dcf39d`  
**Config Location:** `C:\Users\Dell\.renamearrr\config.json`

### Test Results

✅ **Metadata Fetching:** Working  
✅ **Image Downloads:** Working  
✅ **Image Validation:** All images valid

**Example Test Output:**
```
[SUCCESS] All images downloaded and validated successfully!

Generated files:
  - test-files\poster.jpg (885,559 bytes)
  - test-files\fanart.jpg (298,887 bytes)
```

## Configuration Methods

### Method 1: Using the Configuration Script (Recommended)

```bash
python scripts/configure_tmdb_api.py <your_api_key>
```

**Example:**
```bash
python scripts/configure_tmdb_api.py 9ed35a72103e2caad9cab048c2dcf39d
```

### Method 2: Manual Configuration

Edit the config file directly:
- **Windows:** `C:\Users\<username>\.renamearrr\config.json`
- **Linux/Mac:** `~/.renamearrr/config.json`

Add or update:
```json
{
  "tmdb_api_key": "9ed35a72103e2caad9cab048c2dcf39d"
}
```

### Method 3: Programmatic Configuration

```python
from utils.config import Config

config = Config()
config.set('tmdb_api_key', 'your_api_key_here')
```

## API Credentials

### TMDB API Key
- **Type:** API Key (v3)
- **Usage:** Used for all TMDB API requests
- **Status:** ✅ Configured

### TMDB Read Access Token
- **Type:** Bearer Token (v4)
- **Usage:** Not currently used (v3 API is used)
- **Note:** Keep this for future v4 API support

## Verification

To verify your API key is working:

```bash
python scripts/test_image_workflow.py "test-files/Inception (2010) 720p WEB-DL H.264 AAC.mp4"
```

Expected output:
- ✅ Metadata fetched from TMDB
- ✅ Images downloaded successfully
- ✅ Images validated

## Troubleshooting

### Issue: "TMDB API key not configured"

**Solution:**
1. Run the configuration script:
   ```bash
   python scripts/configure_tmdb_api.py <your_api_key>
   ```
2. Restart the application
3. Verify the config file exists and contains the key

### Issue: "API key invalid"

**Solution:**
1. Verify the API key is correct
2. Check if the key has expired
3. Regenerate the key at https://www.themoviedb.org/settings/api

### Issue: "Rate limit exceeded"

**Solution:**
- TMDB has rate limits for free API keys
- Wait a few minutes and try again
- Consider upgrading to a paid plan for higher limits

## API Key Security

⚠️ **Important Security Notes:**

1. **Never commit API keys to version control**
   - Add `.renamearrr/config.json` to `.gitignore`
   - Use environment variables for CI/CD

2. **Keep your API key private**
   - Don't share it publicly
   - Don't include it in screenshots or logs

3. **Rotate keys if compromised**
   - Generate a new key at themoviedb.org
   - Update the configuration

## Additional APIs

### TheTVDB API Key (Optional)

For TV series metadata:
```bash
# Edit config.json
{
  "thetvdb_api_key": "your_thetvdb_api_key"
}
```

Get your key at: https://thetvdb.com/dashboard/account/apikey

## Next Steps

1. ✅ TMDB API key configured
2. ✅ Test workflow verified
3. ✅ Images downloading successfully

You can now:
- Fetch metadata for movies and TV shows
- Download posters and fanart automatically
- Generate NFO files with complete metadata

---

**Last Updated:** 2025-12-19  
**Status:** ✅ Fully Configured and Working

