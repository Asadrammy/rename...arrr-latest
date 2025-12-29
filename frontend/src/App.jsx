import React, { useState, useEffect } from 'react';
import { Search, Check, Eye, HelpCircle, Settings, CheckCircle, XCircle, FolderOpen, FileText, ArrowRight, BookOpen, Film, Play } from 'lucide-react';
import FileSelector from './components/FileSelector';
import FileList from './components/FileList';
import TwoPaneFileList from './components/TwoPaneFileList';
import FileFilter from './components/FileFilter';
import MetadataPanel from './components/MetadataPanel';
import SettingsDialog from './components/SettingsDialog';
import FormatBuilder from './components/FormatBuilder';
import ThemeSelector from './components/ThemeSelector';
import LoadingSpinner from './components/LoadingSpinner';
import LicenseDisplay from './components/LicenseDisplay';
import LibraryManager from './components/LibraryManager';
import TopNavigation from './components/TopNavigation';
import PresetSelector from './components/PresetSelector';
// Toolbar removed - integrated into navbar
import EpisodesBrowser from './components/EpisodesBrowser';
import SubtitlesManager from './components/SubtitlesManager';
import SFVChecker from './components/SFVChecker';
import ListView from './components/ListView';
import RecentFilesDialog, { saveRecentFiles } from './components/RecentFilesDialog';
import BatchOperationsDialog from './components/BatchOperationsDialog';
import IMDbSearchDialog from './components/IMDbSearchDialog';
import ChecklistDialog from './components/ChecklistDialog';
import WatchFolderDialog from './components/WatchFolderDialog';
import HelpDialog from './components/HelpDialog';
// TMM-style components
import TMMHeader from './components/TMMHeader';
import TMMSidebar from './components/TMMSidebar';
import TMMListView from './components/TMMListView';
import TMMDetailsPanel from './components/TMMDetailsPanel';
import TMMSearchDialog from './components/TMMSearchDialog';
import RenameOnlyView from './components/RenameOnlyView';
import { initTheme } from './utils/theme';
import './App.css';
import logo from './logo.jpg';

const API_BASE_URL = 'http://127.0.0.1:8000';

function App() {
  const [status, setStatus] = useState('Connecting...');
  const [config, setConfig] = useState(null);
  const [error, setError] = useState(null);
  const [files, setFiles] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFormatBuilder, setShowFormatBuilder] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [customFormat, setCustomFormat] = useState(null);
  const [customSyntax, setCustomSyntax] = useState(null);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [activeTab, setActiveTab] = useState('rename'); // 'rename' or 'library'
  const [activeNavView, setActiveNavView] = useState('rename'); // 'rename', 'episodes', 'subtitles', 'sfv', 'filter', 'list'
  const [selectedPreset, setSelectedPreset] = useState('series'); // 'series', 'animes', 'movies', 'ebook', 'audiobooks'
  const [useTwoPaneLayout, setUseTwoPaneLayout] = useState(true); // Use two-pane layout
  const [viewMode, setViewMode] = useState('manager'); // 'manager' or 'simple'
  const [managerSection, setManagerSection] = useState('movies'); // 'movies', 'tv', 'settings', 'info', 'rename-only'
  const [libraryPath, setLibraryPath] = useState('');
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryStatusMessage, setLibraryStatusMessage] = useState('Enter the path to your existing media library and click "Load Library".');
  const [showRecentFiles, setShowRecentFiles] = useState(false);
  const [showBatchOperations, setShowBatchOperations] = useState(false);
  const [previewResults, setPreviewResults] = useState(null);
  const [showIMDbSearch, setShowIMDbSearch] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [showWatchFolder, setShowWatchFolder] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showManagerSearch, setShowManagerSearch] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');

  useEffect(() => {
    // Initialize theme
    initTheme();
    
    // Check API health
    fetch(`${API_BASE_URL}/api/health`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setStatus('Connected');
        setError(null);
        console.log('API Status:', data);
      })
      .catch(err => {
        setStatus('Disconnected');
        setError(`Cannot connect to backend: ${err.message}. Make sure the backend is running on ${API_BASE_URL}`);
        console.error('API Error:', err);
      });

    // Load config
    fetch(`${API_BASE_URL}/api/config`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setConfig(data);
      })
      .catch(err => {
        console.error('Config Error:', err);
      });
  }, []);

  const handleFilesSelected = (selectedFiles) => {
    console.log('handleFilesSelected: Received files:', selectedFiles);
    const newFiles = selectedFiles.map(file => ({
      ...file,
      status: 'pending',
      original_name: file.original_name || file.name || file.file_name || 'Unknown'
    }));
    console.log('handleFilesSelected: Processed files:', newFiles);
    setFiles(newFiles);
    setFilteredFiles(newFiles);
    // Set selectedIndex to first file if files are loaded
    setSelectedIndex(newFiles.length > 0 ? 0 : null);
    // Save to recent files
    console.log('handleFilesSelected: Saving to recent files...');
    saveRecentFiles(newFiles);
  };

  const handleIdentify = async () => {
    if (files.length === 0) {
      alert('Please select files first');
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(`Identifying ${files.length} file(s)...`);
    
    // Extract file paths with their indices, checking both 'path' and 'file_path' properties
    // Create a mapping of valid file indices to their paths
    const validFileData = files
      .map((f, index) => ({
        index,
        path: f.path || f.file_path || null
      }))
      .filter(item => item.path !== null && item.path !== undefined && item.path !== '');
    
    // Check if we have valid paths
    if (validFileData.length === 0) {
      setIsProcessing(false);
      setProcessingMessage('');
      alert('No valid file paths found. Please ensure files have valid paths.');
      return;
    }
    
    // Warn if some files were filtered out
    if (validFileData.length < files.length) {
      const missingCount = files.length - validFileData.length;
      console.warn(`${missingCount} file(s) were skipped because they don't have valid paths`);
    }
    
    // Extract just the paths for the API call
    const filePaths = validFileData.map(item => item.path);
    
    // Debug logging
    console.log('Identifying files:', filePaths);
    console.log('Files data:', files);
    console.log('Valid file indices:', validFileData.map(item => item.index));

    try {
      const response = await fetch(`${API_BASE_URL}/api/files/identify/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(filePaths),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const results = await response.json();
      console.log('Identification results:', results);
      console.log('Full result details:', JSON.stringify(results, null, 2));
      
      // Create a map of file index to result
      const resultMap = new Map();
      validFileData.forEach((item, resultIndex) => {
        resultMap.set(item.index, results[resultIndex]);
      });
      
      // Update files with identification results
      const updatedFiles = files.map((file, index) => {
        const result = resultMap.get(index);
        
        // If this file wasn't in the valid files list, mark it as error
        if (result === undefined) {
          return {
            ...file,
            status: 'error',
            error: 'No valid file path found'
          };
        }
        
        if (result && result.error) {
          console.log(`File ${index} error:`, result.error);
          return {
            ...file,
            status: 'error',
            error: result.error
          };
        }
        // Ensure file_path is preserved - it's required by generate_new_name
        const updated = {
          ...file,
          ...result,
          status: 'identified',
          // Preserve original_name from file, checking multiple possible properties
          original_name: file.original_name || file.name || file.file_name || result.file_name || 'Unknown',
          file_path: result.file_path || file.path || file.file_path, // Critical: preserve file_path
          file_name: result.file_name || file.file_name || file.name,
          // Ensure parsed_info is preserved
          parsed_info: result.parsed_info || file.parsed_info,
          // Ensure media_type is preserved
          media_type: result.media_type || file.media_type
        };
        console.log(`File ${index} updated:`, updated);
        console.log(`File ${index} file_path:`, updated.file_path);
        return updated;
      });
      console.log('Updated files:', updatedFiles);
      setFiles(updatedFiles);
      setFilteredFiles(updatedFiles);
      
      // Show success message
      const successCount = updatedFiles.filter(f => f.status === 'identified').length;
      if (successCount > 0) {
        console.log(`✅ Successfully identified ${successCount} file(s)!`);
      }
    } catch (err) {
      console.error('Error identifying files:', err);
      alert(`Error identifying files: ${err.message}\n\nCheck the browser console (F12) for more details.`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Map preset IDs to media types
  const getMediaTypeFromPreset = (preset) => {
    const presetMap = {
      'series': 'series',
      'animes': 'anime',
      'movies': 'movie',
      'ebook': 'ebook',
      'audiobooks': 'audiobook'
    };
    return presetMap[preset] || 'series';
  };

  const handleGenerateNames = async () => {
    const identifiedFiles = files.filter(f => f.status === 'identified');
    if (identifiedFiles.length === 0) {
      alert('Please identify files first');
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(`Generating names for ${identifiedFiles.length} file(s)...`);

    // Get media type from selected preset (overrides detected media type)
    const presetMediaType = getMediaTypeFromPreset(selectedPreset);
    console.log(`Using preset: ${selectedPreset} -> media_type: ${presetMediaType}`);

    try {
      const promises = identifiedFiles.map(file => {
        // Ensure file_path is in file_info - it's required by the backend
        // The backend's generate_new_name method accesses file_info['file_path'] directly
        const filePath = file.file_path || file.path;
        
        if (!filePath) {
          console.error('No file_path found for file:', file);
          throw new Error(`Missing file_path for file: ${file.name}`);
        }
        
        // Use preset media type to override detected type
        // The preset selection indicates how the user wants to treat these files
        // For example, selecting "Animes" means treat all files as anime
        let finalMediaType = presetMediaType;
        
        // However, preserve detected type for movies/series if it makes sense
        // (e.g., don't force a movie format on a TV series episode)
        if (selectedPreset === 'movies' && file.media_type === 'series') {
          // If preset is movies but file is clearly a series, keep it as series
          finalMediaType = 'series';
        } else if (selectedPreset === 'series' && file.media_type === 'movie') {
          // If preset is series but file is clearly a movie, keep it as movie
          finalMediaType = 'movie';
        } else {
          // Otherwise, use the preset media type
          finalMediaType = presetMediaType;
        }
        
        // Build file_info object with all required fields
        const fileInfo = {
          // Core identification fields
          file_path: filePath, // CRITICAL: Must be file_path, not path
          file_name: file.file_name || file.name,
          file_extension: file.file_extension || (file.name ? '.' + file.name.split('.').pop() : ''),
          file_size: file.file_size || file.size || 0,
          file_hash: file.file_hash || '',
          
          // Media type - use preset-influenced type
          media_type: finalMediaType,
          
          // Parsed information (required for naming)
          parsed_info: file.parsed_info || {},
          
          // Additional metadata
          mediainfo: file.mediainfo || {},
          confidence: file.confidence || 0
        };
        
        console.log('Sending file_info for generate-name:', JSON.stringify(fileInfo, null, 2));
        console.log(`Using media_type: ${finalMediaType} (preset: ${selectedPreset}, detected: ${file.media_type})`);
        
        return fetch(`${API_BASE_URL}/api/files/generate-name`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            file_info: fileInfo,
            format_string: customFormat || null, // Use custom format if set
            media_type: finalMediaType, // Use preset-influenced media type
            naming_syntax: customSyntax || null
          }),
        }).then(async res => {
          if (!res.ok) {
            const errorText = await res.text();
            console.error('Generate name error response:', errorText);
            throw new Error(`HTTP ${res.status}: ${errorText}`);
          }
          return res.json();
        });
      });

      const results = await Promise.all(promises);
      
      console.log('Generate name results:', results);
      
      // Update files with new names
      let resultIndex = 0;
      const updatedFiles = files.map(file => {
        if (file.status === 'identified') {
          const newName = results[resultIndex++];
          console.log(`File ${resultIndex - 1} new name:`, newName);
          const updated = {
            ...file,
            new_name: newName.new_name,
            status: 'ready'
          };
          console.log(`Updated file:`, updated);
          return updated;
        }
        return file;
      });
      
      console.log('All updated files:', updatedFiles);
      setFiles(updatedFiles);
      setFilteredFiles(updatedFiles);
    } catch (err) {
      console.error('Error generating names:', err);
      alert(`Error generating names: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleLoadLibrary = async () => {
    if (!libraryPath.trim()) {
      alert('Please enter a library path before scanning.');
      return;
    }

    setLibraryLoading(true);
    setLibraryStatusMessage(`Scanning ${libraryPath}...`);

    try {
      const response = await fetch(`${API_BASE_URL}/api/library/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          directory: libraryPath.trim(),
          recursive: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      const results = await response.json();
      const normalized = (Array.isArray(results) ? results : []).map((file) => ({
        ...file,
        status: 'identified',
        original_name: file.file_name || file.original_name || file.name,
        parsed_info: file.parsed_info || file.metadata?.parsed_info || {},
      }));

      setFiles(normalized);
      setFilteredFiles(normalized);
      setSelectedIndex(normalized.length > 0 ? 0 : null);
      setLibraryStatusMessage(`Loaded ${normalized.length} files from ${libraryPath}`);
      // Save to recent files
      saveRecentFiles(normalized);
    } catch (err) {
      console.error('Error loading library:', err);
      setLibraryStatusMessage('Unable to load the library. Check the path and permissions.');
      alert(`Error loading library: ${err.message}`);
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleFormatSelected = (format, syntax) => {
    setCustomFormat(format);
    setCustomSyntax(syntax);
    setShowFormatBuilder(false);
    // Regenerate names with new format
    if (files.filter(f => f.status === 'identified').length > 0) {
      handleGenerateNames();
    }
  };

  // Handler for adding files (opens file dialog)
  const handleAddFiles = async () => {
    if (window.electronAPI && window.electronAPI.isElectron) {
      try {
        const result = await window.electronAPI.showOpenDialog({
          properties: ['openFile', 'multiSelections'],
          filters: [
            { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'ts', 'm2ts', 'mp3', 'flac', 'wav', 'aac', 'ogg', 'm4a', 'wma', 'opus', 'nfo', 'srt', 'ass', 'ssa'] },
            { name: 'All Files', extensions: ['*'] }
          ]
        });
        
        if (!result.canceled && result.filePaths.length > 0) {
          const newFiles = result.filePaths.map(filePath => {
            const fileName = filePath.split(/[/\\]/).pop();
            return {
              name: fileName,
              path: filePath,
              size: 0,
              status: 'pending',
              original_name: fileName
            };
          });
          handleFilesSelected([...files, ...newFiles]);
        }
      } catch (err) {
        console.error('Error opening file dialog:', err);
        alert(`Error opening file dialog: ${err.message}`);
      }
    } else {
      // Fallback for web browsers
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.multiple = true;
      fileInput.accept = '.mkv,.mp4,.avi,.mov,.m4v,.mp3,.flac,.wav,.nfo,.srt,.ass,.ssa';
      fileInput.onchange = async (e) => {
        const selectedFiles = Array.from(e.target.files).map(f => ({
          name: f.name,
          path: f.path || f.webkitRelativePath || f.name,
          size: f.size,
          status: 'pending',
          original_name: f.name
        }));
        handleFilesSelected([...files, ...selectedFiles]);
      };
      fileInput.click();
    }
  };

  // Handler for removing selected file
  const handleRemoveFile = () => {
    if (selectedIndex === null || selectedIndex < 0 || selectedIndex >= files.length) {
      alert('Please select a file to remove');
      return;
    }
    const newFiles = files.filter((_, index) => index !== selectedIndex);
    setFiles(newFiles);
    setFilteredFiles(newFiles);
    // Adjust selected index
    if (newFiles.length > 0) {
      setSelectedIndex(Math.min(selectedIndex, newFiles.length - 1));
    } else {
      setSelectedIndex(null);
    }
  };

  // Handler for moving file up
  const handleMoveFileUp = () => {
    if (selectedIndex === null || selectedIndex <= 0) {
      return; // Can't move up if no selection or already at top
    }
    const newFiles = [...files];
    [newFiles[selectedIndex - 1], newFiles[selectedIndex]] = [newFiles[selectedIndex], newFiles[selectedIndex - 1]];
    setFiles(newFiles);
    setFilteredFiles(newFiles);
    setSelectedIndex(selectedIndex - 1);
  };

  // Handler for moving file down
  const handleMoveFileDown = () => {
    if (selectedIndex === null || selectedIndex >= files.length - 1) {
      return; // Can't move down if no selection or already at bottom
    }
    const newFiles = [...files];
    [newFiles[selectedIndex], newFiles[selectedIndex + 1]] = [newFiles[selectedIndex + 1], newFiles[selectedIndex]];
    setFiles(newFiles);
    setFilteredFiles(newFiles);
    setSelectedIndex(selectedIndex + 1);
  };

  // Quick test function - loads test files and runs through workflow
  const handleQuickTest = async () => {
    try {
      setIsProcessing(true);
      setProcessingMessage('Loading test files...');
      
      // Try to get the project root path - use a relative path from backend
      // The backend should be able to resolve test-files relative to its location
      const response = await fetch(`${API_BASE_URL}/api/library/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          library_path: 'test-files',
          recursive: true,
          media_types: ['movie', 'series', 'anime']
        })
      });
      
      if (!response.ok) {
        // Try absolute path if relative doesn't work
        const errorText = await response.text();
        throw new Error(`Could not scan test-files: ${errorText}`);
      }
      
      const scanResult = await response.json();
      const testFiles = scanResult.files || [];
      
      if (testFiles.length === 0) {
        setIsProcessing(false);
        setProcessingMessage('');
        alert('No test files found. Please ensure test-files directory exists with media files in the project root.');
        return;
      }
      
      // Normalize file structure
      const normalizedFiles = testFiles.map(file => ({
        ...file,
        path: file.file_path || file.path,
        file_path: file.file_path || file.path,
        name: file.file_name || file.name,
        status: 'pending',
        original_name: file.file_name || file.name
      }));
      
      // Load the files
      handleFilesSelected(normalizedFiles);
      
      // Auto-identify after a short delay
      setTimeout(async () => {
        setProcessingMessage('Identifying files...');
        await handleIdentify();
        
        // Auto-generate names after identification
        setTimeout(async () => {
          setProcessingMessage('Generating names...');
          await handleGenerateNames();
          setIsProcessing(false);
          setProcessingMessage('');
          alert(`Quick test completed! ${normalizedFiles.length} file(s) loaded, identified, and names generated.`);
        }, 1000);
      }, 500);
    } catch (err) {
      console.error('Quick test error:', err);
      setIsProcessing(false);
      setProcessingMessage('');
      alert(`Quick test failed: ${err.message}\n\nMake sure the backend is running and test-files directory exists in the project root.`);
    }
  };

  // Handler for Load button (loads files from library path)
  const handleLoadFiles = () => {
    if (!libraryPath.trim()) {
      alert('Please enter a library path first');
      return;
    }
    handleLoadLibrary();
  };

  // Handler for Fetch Data button (fetches metadata for selected file)
  const handleFetchData = async () => {
    if (selectedIndex === null || selectedIndex < 0 || selectedIndex >= files.length) {
      alert('Please select a file to fetch metadata for');
      return;
    }

    const file = files[selectedIndex];
    const filePath = file.file_path || file.path;
    
    if (!filePath) {
      alert('Selected file does not have a valid path');
      return;
    }

    // Get file name using the same fallback chain as elsewhere
    const fileName = file.original_name || file.name || file.file_name || 'Unknown';
    
    setIsProcessing(true);
    setProcessingMessage(`Fetching metadata for ${fileName}...`);

    try {
      // The API expects file_path as a query parameter, not in the body
      const encodedPath = encodeURIComponent(filePath);
      const response = await fetch(`${API_BASE_URL}/api/metadata/fetch/file?file_path=${encodedPath}&use_cache=true`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      const result = await response.json();
      
      // The API returns { success: true, file_info: {...}, metadata: {...} }
      const metadata = result.metadata || result;
      const updatedFileInfo = result.file_info || {};
      
      // Update the file with metadata and any updated file info
      const updatedFiles = [...files];
      updatedFiles[selectedIndex] = {
        ...updatedFiles[selectedIndex],
        ...updatedFileInfo,
        metadata: metadata
      };
      setFiles(updatedFiles);
      setFilteredFiles(updatedFiles);
      
      alert(`Metadata fetched successfully for ${fileName}`);
    } catch (err) {
      console.error('Error fetching metadata:', err);
      alert(`Error fetching metadata: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleRename = async (dryRun = true) => {
    const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
    if (readyFiles.length === 0) {
      if (dryRun) {
        setPreviewResults({
          error: 'No files ready to rename. Please identify and generate names first.'
        });
      } else {
        alert('No files ready to rename');
      }
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(dryRun ? `Previewing rename for ${readyFiles.length} file(s)...` : `Renaming ${readyFiles.length} file(s)...`);

    try {
      const operations = readyFiles.map(file => ({
        original_path: file.file_path,
        new_name: file.new_name,
        target_dir: null
      }));

      const response = await fetch(`${API_BASE_URL}/api/files/rename/batch?dry_run=${dryRun}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(operations),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const responseData = await response.json();
      // Handle both old format (array) and new format (object with results and summary)
      const results = responseData.results || responseData;
      const summary = responseData.summary || null;
      
      console.log('Rename results:', results);
      console.log('Summary:', summary);

      if (dryRun) {
        const successful = summary ? summary.successful : results.filter(r => r.success).length;
        const failed = summary ? summary.failed : results.filter(r => !r.success).length;
        // Store preview results to display in UI instead of alert
        setPreviewResults({
          successful,
          failed,
          total: readyFiles.length,
          results: results
        });
      } else {
        const successful = summary ? summary.successful : results.filter(r => r.success).length;
        const failed = summary ? summary.failed : results.filter(r => !r.success).length;
        if (failed > 0) {
          alert(`Renamed ${successful} files successfully. ${failed} files failed.`);
        } else {
          alert(`Successfully renamed ${successful} files.`);
        }
        // Clear files after successful rename
        setFiles([]);
        setPreviewResults(null);
      }
    } catch (err) {
      console.error('Error renaming files:', err);
      alert(`Error renaming files: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Batch operation handlers
  const handleBatchIdentify = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    if (pendingFiles.length === 0) {
      return;
    }
    await handleIdentify();
  };

  const handleBatchGenerateNames = async () => {
    const identifiedFiles = files.filter(f => f.status === 'identified');
    if (identifiedFiles.length === 0) {
      return;
    }
    await handleGenerateNames();
  };

  const handleBatchRename = async () => {
    const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
    if (readyFiles.length === 0) {
      return;
    }
    await handleRename(false);
  };

  const handleBatchFetchMetadata = async () => {
    const targetFiles = files.filter(f => f.status === 'identified' || f.status === 'ready');
    if (targetFiles.length === 0) {
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(`Fetching metadata for ${targetFiles.length} file(s)...`);

    try {
      // Build file_infos array from target files
      const fileInfos = targetFiles.map(file => ({
        file_path: file.file_path || file.path,
        file_name: file.file_name || file.name,
        file_extension: file.file_extension || (file.name ? '.' + file.name.split('.').pop() : ''),
        file_size: file.file_size || file.size || 0,
        file_hash: file.file_hash || '',
        media_type: file.media_type,
        parsed_info: file.parsed_info || {},
        mediainfo: file.mediainfo || {},
        confidence: file.confidence || 0
      }));

      const response = await fetch(`${API_BASE_URL}/api/metadata/fetch/batch?use_cache=true`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fileInfos),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const results = await response.json();
      // Update files with metadata
      const updatedFiles = files.map(file => {
        const filePath = file.file_path || file.path;
        const result = results.find(r => {
          const resultPath = r.file_info?.file_path || r.file_path;
          return resultPath === filePath;
        });
        if (result && result.metadata) {
          return {
            ...file,
            metadata: result.metadata
          };
        }
        return file;
      });
      setFiles(updatedFiles);
      setFilteredFiles(updatedFiles);
    } catch (err) {
      console.error('Error fetching metadata:', err);
      alert(`Error fetching metadata: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleBatchDownloadImages = async () => {
    const targetFiles = files.filter(f => f.status === 'identified' || f.status === 'ready');
    if (targetFiles.length === 0) {
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(`Downloading images for ${targetFiles.length} file(s)...`);

    try {
      // For each file, download images using the organize endpoint
      const promises = targetFiles.map(async (file) => {
        const filePath = file.file_path || file.path;
        if (!filePath) return null;

        // Need metadata to download images - if not available, fetch it first
        let metadata = file.metadata;
        if (!metadata) {
          try {
            // Fetch metadata first
            const encodedPath = encodeURIComponent(filePath);
            const metadataResponse = await fetch(`${API_BASE_URL}/api/metadata/fetch/file?file_path=${encodedPath}&use_cache=true`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
            });
            if (metadataResponse.ok) {
              const metadataResult = await metadataResponse.json();
              metadata = metadataResult.metadata || metadataResult;
            }
          } catch (err) {
            console.warn(`Could not fetch metadata for ${filePath}:`, err);
          }
        }

        if (!metadata) {
          console.warn(`No metadata available for ${filePath}, skipping image download`);
          return null;
        }

        try {
          const response = await fetch(`${API_BASE_URL}/api/images/organize`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              metadata: metadata,
              media_path: filePath,
              image_types: ['poster', 'fanart', 'banner']
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
          }

          return await response.json();
        } catch (err) {
          console.error(`Error downloading images for ${filePath}:`, err);
          return null;
        }
      });

      await Promise.all(promises);
    } catch (err) {
      console.error('Error downloading images:', err);
      alert(`Error downloading images: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleBatchGenerateNFO = async () => {
    const targetFiles = files.filter(f => f.status === 'identified' || f.status === 'ready');
    if (targetFiles.length === 0) {
      return;
    }

    setIsProcessing(true);
    setProcessingMessage(`Generating NFO files for ${targetFiles.length} file(s)...`);

    try {
      const promises = targetFiles.map(async (file) => {
        const filePath = file.file_path || file.path;
        if (!filePath) return null;

        // Need metadata to generate NFO - if not available, fetch it first
        let metadata = file.metadata;
        if (!metadata) {
          try {
            // Fetch metadata first
            const encodedPath = encodeURIComponent(filePath);
            const metadataResponse = await fetch(`${API_BASE_URL}/api/metadata/fetch/file?file_path=${encodedPath}&use_cache=true`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
            });
            if (metadataResponse.ok) {
              const metadataResult = await metadataResponse.json();
              metadata = metadataResult.metadata || metadataResult;
            }
          } catch (err) {
            console.warn(`Could not fetch metadata for ${filePath}:`, err);
          }
        }

        if (!metadata) {
          console.warn(`No metadata available for ${filePath}, skipping NFO generation`);
          return null;
        }

        try {
          // Use /generate endpoint which expects metadata, output_path, and format
          // NFO file goes next to media file (same name, .nfo extension)
          // Simply replace the file extension with .nfo
          const nfoPath = filePath.replace(/\.[^/.]+$/, '') + '.nfo';
          
          const response = await fetch(`${API_BASE_URL}/api/nfo/generate`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              metadata: metadata,
              output_path: nfoPath,
              format: 'kodi'
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
          }

          return await response.json();
        } catch (err) {
          console.error(`Error generating NFO for ${filePath}:`, err);
          return null;
        }
      });

      await Promise.all(promises);
    } catch (err) {
      console.error('Error generating NFO files:', err);
      alert(`Error generating NFO files: ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  // Manager-style layout
  const useManagerLayout = viewMode === 'manager';

  return (
    <div className="app">
      {useManagerLayout ? (
        <>
          <TMMHeader
            version="5.2.4"
            isLocked={false}
            hasNotifications={false}
            activeSection={managerSection}
            onSectionChange={(section) => {
              if (section === 'film-collection') {
                setManagerSection('movies');
              } else {
                setManagerSection(section);
              }
            }}
            onUpdateSources={(action) => {
              console.log('Update sources:', action);
              if (action === 'all') {
                if (libraryPath.trim()) {
                  handleLoadLibrary();
                } else {
                  alert('Please enter a library path first');
                }
              } else if (action === 'selected' && selectedIndex !== null) {
                // Update selected movie
                handleFetchData();
              } else if (action === 'find-missing') {
                // Find missing movies
                alert('Find missing movies - to be implemented');
              } else if (action === 'create-offline') {
                // Create new offline movie
                alert('Create offline movie - to be implemented');
              } else if (action === 'add-source') {
                // Add new data source
                alert('Add data source - to be implemented');
              }
            }}
            onSearchScrape={(action) => {
              console.log('Search & scrape:', action);
              if (action === 'selected' && selectedIndex !== null) {
                const file = files[selectedIndex];
                const title = file?.parsed_info?.title || file?.name || '';
                setSearchInitialQuery(title);
                setShowManagerSearch(true);
              } else if (action === 'force-match' && selectedIndex !== null) {
                const file = files[selectedIndex];
                const title = file?.parsed_info?.title || file?.name || '';
                setSearchInitialQuery(title);
                setShowManagerSearch(true);
              } else if (action === 'scrape-metadata') {
                handleBatchFetchMetadata();
              } else if (action === 'unscraped') {
                // Search & scrape all unscraped files
                const unscrapedFiles = files.filter(f => !f.metadata);
                if (unscrapedFiles.length > 0) {
                  handleBatchFetchMetadata();
                } else {
                  alert('All files already have metadata');
                }
              }
            }}
            onEdit={(action) => {
              console.log('Edit action:', action);
              if (action === 'edit-movie' && selectedIndex !== null) {
                // Open edit dialog or inline edit
                alert('Edit movie functionality - to be implemented');
              } else if (action === 'bulk-edit') {
                alert('Bulk editing - to be implemented');
              } else if (action === 'lock' && selectedIndex !== null) {
                // Lock movie (prevent changes)
                const updatedFiles = [...files];
                updatedFiles[selectedIndex] = { ...updatedFiles[selectedIndex], locked: true };
                setFiles(updatedFiles);
                setFilteredFiles(updatedFiles);
              } else if (action === 'unlock' && selectedIndex !== null) {
                // Unlock movie
                const updatedFiles = [...files];
                updatedFiles[selectedIndex] = { ...updatedFiles[selectedIndex], locked: false };
                setFiles(updatedFiles);
                setFilteredFiles(updatedFiles);
              } else if (action === 'watched-flag') {
                // Toggle watched flag for selected files
                if (selectedIndex !== null) {
                  const updatedFiles = [...files];
                  updatedFiles[selectedIndex] = { 
                    ...updatedFiles[selectedIndex], 
                    watched: !updatedFiles[selectedIndex].watched 
                  };
                  setFiles(updatedFiles);
                  setFilteredFiles(updatedFiles);
                }
              } else if (action === 'fetch-ratings') {
                // Fetch ratings for selected files
                handleBatchFetchMetadata();
              } else if (action === 'rewrite-nfo') {
                // Rewrite NFO files
                handleBatchGenerateNFO();
              } else if (action === 'read-nfo') {
                // Read data from NFO files
                alert('Read NFO functionality - to be implemented');
              } else if (action === 'update-media-info') {
                // Update media information
                if (selectedIndex !== null) {
                  handleIdentify();
                }
              }
            }}
            onRenameCleanup={(action) => {
              console.log('Rename & cleanup:', action);
              if (action === 'rename-selected') {
                const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
                if (readyFiles.length > 0) {
                  handleRename(false);
                } else {
                  alert('No files ready to rename. Please identify and generate names first.');
                }
              } else if (action === 'rename-dry-run') {
                handleRename(true);
              } else if (action === 'undo-rename') {
                // Undo last rename
                alert('Undo rename functionality - to be implemented');
              } else if (action === 'cleanup-unwanted') {
                // Clean up unwanted files
                alert('Cleanup unwanted files - to be implemented');
              } else if (action === 'clear-image-cache') {
                // Clear image cache
                alert('Clear image cache - to be implemented');
              }
            }}
            onSettings={() => setShowSettings(true)}
            onPreferences={() => setShowSettings(true)}
            onInfo={() => setShowHelp(true)}
          />
          <div className="tmm-main-container">
            <TMMSidebar
              activeSection={managerSection}
              onSectionChange={(section) => {
                if (section === 'settings' || section === 'preferences') {
                  setShowSettings(true);
                  // Keep current section active in sidebar
                } else if (section === 'info') {
                  setShowHelp(true);
                  // Keep current section active in sidebar
                } else if (section === 'film-collection') {
                  // Film collection behaves like movies
                  setManagerSection('movies');
                } else if (section === 'spacer') {
                  // Ignore spacer clicks
                  return;
                } else {
                  setManagerSection(section);
                }
              }}
            />
            <div className="tmm-content-area">
              {managerSection === 'movies' && (
                <div className="tmm-split-view">
                  <TMMListView
                    files={files}
                    selectedIndex={selectedIndex}
                    onFileSelect={setSelectedIndex}
                    searchPlaceholder="Search..."
                    onSearchScrape={(action, file, index) => {
                      if (action === 'selected') {
                        const title = file?.parsed_info?.title || file?.name || '';
                        setSearchInitialQuery(title);
                        setShowManagerSearch(true);
                      }
                    }}
                    onEdit={(action, file, index) => {
                      if (action === 'edit-movie') {
                        alert('Edit movie - to be implemented');
                      }
                    }}
                    onRename={() => handleRename(false)}
                    onUpdateSource={(action, file, index) => {
                      handleFetchData();
                    }}
                    mediaType="movie"
                  />
                  <TMMDetailsPanel
                    fileInfo={selectedIndex !== null ? files[selectedIndex] : null}
                    metadata={selectedIndex !== null ? files[selectedIndex]?.metadata : null}
                    onDownloadImages={async (fileInfo, imageTypes) => {
                      try {
                        const response = await fetch(`${API_BASE_URL}/api/images/organize`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            metadata: fileInfo.metadata || {},
                            media_path: fileInfo.file_path,
                            image_types: imageTypes
                          })
                        });
                        if (response.ok) {
                          const result = await response.json();
                          // Update file with new metadata
                          const updatedFiles = [...files];
                          const fileIndex = files.findIndex(f => f.file_path === fileInfo.file_path);
                          if (fileIndex !== -1) {
                            updatedFiles[fileIndex] = {
                              ...updatedFiles[fileIndex],
                              metadata: {
                                ...updatedFiles[fileIndex].metadata,
                                ...result
                              }
                            };
                            setFiles(updatedFiles);
                            setFilteredFiles(updatedFiles);
                          }
                        }
                      } catch (err) {
                        console.error('Error downloading images:', err);
                      }
                    }}
                    onPlay={(fileInfo) => {
                      if (fileInfo?.file_path && window.electronAPI?.shell?.openPath) {
                        window.electronAPI.shell.openPath(fileInfo.file_path);
                      }
                    }}
                  />
                </div>
              )}
              {managerSection === 'tv' && (
                <div className="tmm-split-view">
                  <TMMListView
                    files={files}
                    selectedIndex={selectedIndex}
                    onFileSelect={setSelectedIndex}
                    searchPlaceholder="Search TV shows..."
                    onSearchScrape={(action, file, index) => {
                      if (action === 'selected') {
                        const title = file?.parsed_info?.title || file?.name || '';
                        setSearchInitialQuery(title);
                        setShowManagerSearch(true);
                      }
                    }}
                    onEdit={(action, file, index) => {
                      if (action === 'edit-movie') {
                        alert('Edit TV show - to be implemented');
                      }
                    }}
                    onRename={() => handleRename(false)}
                    onUpdateSource={(action, file, index) => {
                      handleFetchData();
                    }}
                    mediaType="tv"
                  />
                  <TMMDetailsPanel
                    fileInfo={selectedIndex !== null ? files[selectedIndex] : null}
                    metadata={selectedIndex !== null ? files[selectedIndex]?.metadata : null}
                    onDownloadImages={async (fileInfo, imageTypes) => {
                      try {
                        const response = await fetch(`${API_BASE_URL}/api/images/organize`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            metadata: fileInfo.metadata || {},
                            media_path: fileInfo.file_path,
                            image_types: imageTypes
                          })
                        });
                        if (response.ok) {
                          const result = await response.json();
                          const updatedFiles = [...files];
                          const fileIndex = files.findIndex(f => f.file_path === fileInfo.file_path);
                          if (fileIndex !== -1) {
                            updatedFiles[fileIndex] = {
                              ...updatedFiles[fileIndex],
                              metadata: {
                                ...updatedFiles[fileIndex].metadata,
                                ...result
                              }
                            };
                            setFiles(updatedFiles);
                            setFilteredFiles(updatedFiles);
                          }
                        }
                      } catch (err) {
                        console.error('Error downloading images:', err);
                      }
                    }}
                    onPlay={(fileInfo) => {
                      if (fileInfo?.file_path && window.electronAPI?.shell?.openPath) {
                        window.electronAPI.shell.openPath(fileInfo.file_path);
                      }
                    }}
                  />
                </div>
              )}
              {managerSection === 'rename-only' && (
                <RenameOnlyView
                  files={files}
                  filteredFiles={filteredFiles}
                  selectedIndex={selectedIndex}
                  onFileClick={setSelectedIndex}
                  onMatch={() => {
                    if (files.length > 0 && files.filter(f => f.status !== 'identified').length > 0) {
                      handleIdentify();
                    } else if (files.filter(f => f.status === 'identified').length > 0) {
                      handleGenerateNames();
                    }
                  }}
                  onRename={() => {
                    const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
                    if (readyFiles.length > 0) {
                      handleRename(false);
                    }
                  }}
                  onAddFiles={handleAddFiles}
                  onRemoveFile={handleRemoveFile}
                  onMoveUp={handleMoveFileUp}
                  onMoveDown={handleMoveFileDown}
                  onLoad={handleLoadFiles}
                  onFetchData={handleFetchData}
                />
              )}
              {managerSection === 'settings' && (
                <div className="tmm-settings-placeholder">
                  <p>Settings dialog will open when clicking Settings icon</p>
                </div>
              )}
              {managerSection === 'info' && (
                <div className="tmm-info-placeholder">
                  <p>Help dialog will open when clicking Info icon</p>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <>
          <header className="app-header">
            <div className="header-content">
              <div className="app-brand">
                <img src={logo} alt="Rename...arrr logo" />
                <h1>Rename...arrr</h1>
              </div>
              <div className="header-toolbar">
            <button 
              className="toolbar-btn toolbar-btn-primary" 
              onClick={async () => {
                if (window.electronAPI && window.electronAPI.isElectron) {
                  try {
                    const result = await window.electronAPI.showOpenDialog({
                      properties: ['openFile', 'multiSelections'],
                      filters: [
                        { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'ts', 'm2ts', 'mp3', 'flac', 'wav', 'aac', 'ogg', 'm4a', 'wma', 'opus', 'nfo', 'srt', 'ass', 'ssa'] },
                        { name: 'All Files', extensions: ['*'] }
                      ]
                    });
                    
                    if (!result.canceled && result.filePaths.length > 0) {
                      const selectedFiles = result.filePaths.map(filePath => {
                        const fileName = filePath.split(/[/\\]/).pop();
                        return {
                          name: fileName,
                          path: filePath,
                          size: 0
                        };
                      });
                      handleFilesSelected(selectedFiles);
                    }
                  } catch (err) {
                    console.error('Error using Electron dialog:', err);
                    alert(`Error opening file dialog: ${err.message}`);
                  }
                } else {
                  const fileInput = document.createElement('input');
                  fileInput.type = 'file';
                  fileInput.multiple = true;
                  fileInput.accept = '.mkv,.mp4,.avi,.mov,.m4v,.mp3,.flac,.wav,.nfo,.srt,.ass,.ssa';
                  fileInput.onchange = async (e) => {
                    const selectedFiles = Array.from(e.target.files).map(f => ({
                      name: f.name,
                      path: f.path || f.webkitRelativePath || f.name,
                      size: f.size
                    }));
                    handleFilesSelected(selectedFiles);
                  };
                  fileInput.click();
                }
              }}
              title="Open Folder"
            >
              <FolderOpen className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn toolbar-btn-primary" 
              onClick={() => setShowRecentFiles(true)}
              title="Load Recent Files"
            >
              <FileText className="toolbar-icon" size={18} />
              <ArrowRight className="toolbar-icon" size={14} style={{ marginLeft: '2px' }} />
            </button>
            
            <button 
              className="toolbar-btn" 
              onClick={() => setShowBatchOperations(true)}
              title="Batch Operations"
            >
              <BookOpen className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn" 
              onClick={handleQuickTest}
              title="Quick Test - Load test files and run workflow"
            >
              <Play className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn" 
              onClick={() => {
                const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
                if (readyFiles.length > 0) {
                  handleRename(true);
                } else {
                  setPreviewResults({
                    error: 'No files ready for preview. Please identify and generate names first.'
                  });
                }
              }}
              title="Preview"
            >
              <Film className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn" 
              onClick={() => {
                // Check if a file is selected
                if (selectedIndex === null || !files[selectedIndex]) {
                  alert('Please select a file first, then use IMDb search to fetch and apply metadata to it.');
                  return;
                }
                // If a file is selected, use its title as initial query
                const initialQuery = files[selectedIndex]?.parsed_info?.title || '';
                setShowIMDbSearch(true);
              }}
              title="IMDb Search"
            >
              <Search className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn" 
              onClick={() => setShowChecklist(true)}
              title="Checklist"
            >
              <Check className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn toolbar-btn-primary toolbar-btn-auto-tag" 
              onClick={() => {
                if (files.length > 0) {
                  handleIdentify();
                } else {
                  alert('Please select files first');
                }
              }}
              title="Auto Tag"
            >
              <span className="toolbar-icon-text">AUTO TAG</span>
            </button>
            
            <button 
              className="toolbar-btn toolbar-btn-primary" 
              onClick={() => setShowWatchFolder(true)}
              title="Watch Folder"
            >
              <Eye className="toolbar-icon" size={18} />
            </button>
            
            <button 
              className="toolbar-btn toolbar-btn-help" 
              onClick={() => setShowHelp(true)}
              title="Help"
            >
              <HelpCircle className="toolbar-icon" size={18} />
            </button>
          </div>
          <div className="header-actions">
            <div className="view-mode-switcher">
              <button
                className={`view-mode-btn ${viewMode === 'manager' ? 'active' : ''}`}
                onClick={() => setViewMode('manager')}
                title="Manager View"
              >
                Manager
              </button>
              <button
                className={`view-mode-btn ${viewMode === 'simple' ? 'active' : ''}`}
                onClick={() => setViewMode('simple')}
                title="Simple View"
              >
                Simple
              </button>
            </div>
            <LicenseDisplay compact={true} />
            <div className={`status-badge ${status.includes('Connected') ? 'connected' : 'disconnected'}`}>
              {status.includes('Connected') ? (
                <>
                  <CheckCircle size={14} />
                  <span>{status.replace('✓', '').trim()}</span>
                </>
              ) : (
                <>
                  <XCircle size={14} />
                  <span>{status.replace('✗', '').trim()}</span>
                </>
              )}
            </div>
            <ThemeSelector onThemeChange={(theme) => {
              // Theme change handled by ThemeSelector
            }} />
            <button
              className="settings-btn"
              onClick={() => setShowSettings(true)}
              title="Settings"
            >
              <Settings size={14} />
            </button>
          </div>
        </div>
      </header>
      
      <main className={`app-main ${viewMode === 'manager' ? 'with-top-nav' : ''}`}>
        {error && (
          <div className="error-box">
            <p>⚠️ {error}</p>
          </div>
        )}

        {isProcessing && processingMessage && (
          <div className="processing-overlay">
            <div className="processing-box">
              <LoadingSpinner size="large" text={processingMessage} />
            </div>
          </div>
        )}

        {previewResults && (
          <div className="preview-results-panel" style={{
            position: 'fixed',
            top: '80px',
            right: '20px',
            background: 'white',
            border: '2px solid #4CAF50',
            borderRadius: '8px',
            padding: '1rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            zIndex: 1000,
            maxWidth: '400px',
            maxHeight: '500px',
            overflow: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ margin: 0, color: '#333' }}>Preview Results</h3>
              <button 
                onClick={() => setPreviewResults(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  padding: '0',
                  width: '24px',
                  height: '24px',
                  lineHeight: '1'
                }}
                title="Close"
              >
                ×
              </button>
            </div>
            {previewResults.error ? (
              <div style={{ color: '#d32f2f', padding: '0.5rem 0' }}>
                {previewResults.error}
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '0.5rem' }}>
                  <div style={{ color: '#4CAF50', fontWeight: 'bold' }}>
                    ✓ {previewResults.successful} file(s) would be renamed successfully
                  </div>
                  {previewResults.failed > 0 && (
                    <div style={{ color: '#d32f2f', fontWeight: 'bold', marginTop: '0.25rem' }}>
                      ✗ {previewResults.failed} file(s) would fail
                    </div>
                  )}
                  <div style={{ color: '#666', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                    Total: {previewResults.total} file(s)
                  </div>
                </div>
                {previewResults.results && previewResults.results.length > 0 && (
                  <div style={{ marginTop: '0.5rem', borderTop: '1px solid #ddd', paddingTop: '0.5rem' }}>
                    <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '0.25rem' }}>Details:</div>
                    <div style={{ maxHeight: '200px', overflow: 'auto', fontSize: '0.8rem' }}>
                      {previewResults.results.map((result, idx) => (
                        <div 
                          key={idx} 
                          style={{ 
                            padding: '0.25rem 0',
                            borderBottom: '1px solid #f0f0f0',
                            color: result.success ? '#4CAF50' : '#d32f2f'
                          }}
                        >
                          {result.success ? '✓' : '✗'} {result.new_path ? result.new_path.split(/[/\\]/).pop() : 'Unknown'}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'library' ? (
          <div className="app-main-content">
            <div className="app-tabs">
              <button
                className={`tab-button ${activeTab === 'rename' ? 'active' : ''}`}
                onClick={() => setActiveTab('rename')}
              >
                File Renaming
              </button>
              <button
                className={`tab-button ${activeTab === 'library' ? 'active' : ''}`}
                onClick={() => setActiveTab('library')}
              >
                Library Manager
              </button>
            </div>
            <LibraryManager />
          </div>
        ) : (
        <>
          {viewMode === 'tmm' && (
            <div className="top-navigation-bar">
              <TopNavigation activeView={activeNavView} onViewChange={setActiveNavView} />
            </div>
          )}
          
          <div className={`app-main-content ${viewMode === 'manager' ? 'with-top-nav' : ''}`}>
          {activeNavView === 'rename' && (
            <>
              {viewMode === 'manager' && (
                <div className="library-path-bar">
                <div className="library-path-input-block">
                  <label htmlFor="libraryPathInput">MEDIA LIBRARY PATH</label>
                  <input
                    id="libraryPathInput"
                    type="text"
                    placeholder="e.g. D:\\Media\\Movies"
                    value={libraryPath}
                    onChange={(e) => setLibraryPath(e.target.value)}
                    className="library-path-input-field"
                  />
                </div>
                <div className="library-path-actions">
                  <button
                    className="btn btn-primary btn-small"
                    onClick={handleLoadLibrary}
                    disabled={libraryLoading}
                    title="Scan the media library and populate the grid"
                  >
                    {libraryLoading ? 'Scanning...' : 'Load Library'}
                  </button>
                  <p className="library-path-status">{libraryStatusMessage}</p>
                </div>
              </div>
              )}

              {viewMode === 'tmm' && (
                <div className="preset-container">
                <PresetSelector selectedPreset={selectedPreset} onPresetChange={setSelectedPreset} />
                <div style={{ flex: 1 }}></div>
                {files.length > 0 && (
                  <div style={{ padding: '0.5rem 1rem', display: 'flex', gap: '0.5rem' }}>
                    <button
                      className="btn btn-primary btn-small"
                      onClick={handleIdentify}
                      disabled={isProcessing || files.filter(f => f.status === 'identified').length > 0}
                      title="Identify Files"
                    >
                      {isProcessing ? 'Processing...' : files.filter(f => f.status === 'identified').length > 0 ? '✓ Identified' : 'Identify'}
                    </button>
                    <button
                      className="btn btn-secondary btn-small"
                      onClick={handleGenerateNames}
                      disabled={isProcessing || files.filter(f => f.status === 'identified').length === 0}
                      title="Generate Names"
                    >
                      Generate
                    </button>
                    <button
                      className="btn btn-info btn-small"
                      onClick={() => setShowFormatBuilder(true)}
                      disabled={isProcessing || files.filter(f => f.status === 'identified').length === 0}
                      title="Format Builder"
                    >
                      Format
                    </button>
                    {files.filter(f => f.status === 'ready').length > 0 && (
                      <button
                        className="btn btn-success btn-small"
                        onClick={() => handleRename(false)}
                        disabled={isProcessing}
                        title="Rename Files"
                      >
                        Rename
                      </button>
                    )}
                  </div>
                )}
              </div>
              )}

              {useTwoPaneLayout ? (
                <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                  <TwoPaneFileList
                    files={files}
                    filteredFiles={filteredFiles}
                    onFileClick={setSelectedIndex}
                    selectedIndex={selectedIndex}
                    onMatch={() => {
                      if (files.length > 0 && files.filter(f => f.status !== 'identified').length > 0) {
                        handleIdentify();
                      } else if (files.filter(f => f.status === 'identified').length > 0) {
                        handleGenerateNames();
                      }
                    }}
                    onRename={() => {
                      const readyFiles = files.filter(f => f.status === 'ready' && f.new_name);
                      if (readyFiles.length > 0) {
                        handleRename(false);
                      }
                    }}
                    onAddFiles={handleAddFiles}
                    onRemoveFile={handleRemoveFile}
                    onMoveUp={handleMoveFileUp}
                    onMoveDown={handleMoveFileDown}
                    onLoad={handleLoadFiles}
                    onFetchData={handleFetchData}
                  />
                </div>
              ) : (
                <div className="main-content">
                  <div className="left-panel">
                    <h2>Select Files</h2>
                    <FileSelector onFilesSelected={handleFilesSelected} />
                  </div>

                  <div className="middle-panel">
                    <h2>Files ({files.length})</h2>
                    {files.length > 0 && (
                      <FileFilter
                        files={files}
                        onFilterChange={setFilteredFiles}
                      />
                    )}
                    <FileList
                      files={files}
                      filteredFiles={filteredFiles}
                      onFileClick={setSelectedIndex}
                      selectedIndex={selectedIndex}
                    />
                  </div>

                  <div className="right-panel">
                    <MetadataPanel
                      fileInfo={selectedIndex !== null ? files[selectedIndex] : null}
                      onMetadataFetched={(metadata) => {
                        if (selectedIndex !== null) {
                          const updatedFiles = [...files];
                          updatedFiles[selectedIndex] = {
                            ...updatedFiles[selectedIndex],
                            metadata: metadata
                          };
                          setFiles(updatedFiles);
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {activeNavView === 'episodes' && viewMode === 'manager' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <EpisodesBrowser
                fileInfo={selectedIndex !== null && files[selectedIndex] ? files[selectedIndex] : null}
                metadata={selectedIndex !== null && files[selectedIndex] ? files[selectedIndex].metadata : null}
              />
            </div>
          )}

          {activeNavView === 'subtitles' && viewMode === 'tmm' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <SubtitlesManager
                files={files}
                selectedIndex={selectedIndex}
                onFileClick={setSelectedIndex}
              />
            </div>
          )}

          {activeNavView === 'sfv' && viewMode === 'tmm' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <SFVChecker files={files} />
            </div>
          )}

          {activeNavView === 'filter' && viewMode === 'tmm' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <h2 style={{ margin: '0 0 1rem 0', color: '#333' }}>File Filters</h2>
                {files.length > 0 ? (
                  <FileFilter
                    files={files}
                    onFilterChange={setFilteredFiles}
                  />
                ) : (
                  <p style={{ color: '#666' }}>Load files to use filters.</p>
                )}
              </div>
              {files.length > 0 && (
                <div style={{ flex: 1, minHeight: 0 }}>
                  <FileList
                    files={files}
                    filteredFiles={filteredFiles}
                    onFileClick={setSelectedIndex}
                    selectedIndex={selectedIndex}
                  />
                </div>
              )}
            </div>
          )}

          {activeNavView === 'list' && viewMode === 'tmm' && (
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <ListView
                files={files}
                filteredFiles={filteredFiles}
                onFileClick={setSelectedIndex}
                selectedIndex={selectedIndex}
              />
            </div>
          )}
          </div>
        </>
        )}
      </main>
        </>
      )}

      <SettingsDialog
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />

      <FormatBuilder
        isOpen={showFormatBuilder}
        onClose={() => setShowFormatBuilder(false)}
        onFormatSelected={handleFormatSelected}
        fileInfo={selectedIndex !== null ? files[selectedIndex] : (files.find(f => f.status === 'identified') || null)}
      />

      <RecentFilesDialog
        isOpen={showRecentFiles}
        onClose={() => setShowRecentFiles(false)}
        onLoadFiles={(loadedFiles) => {
          // Convert loaded files to the format expected by handleFilesSelected
          const formattedFiles = loadedFiles.map(file => ({
            name: file.name,
            path: file.path,
            size: 0,
            status: 'pending',
            original_name: file.original_name || file.name
          }));
          handleFilesSelected(formattedFiles);
        }}
      />

      <BatchOperationsDialog
        isOpen={showBatchOperations}
        onClose={() => setShowBatchOperations(false)}
        files={files}
        onBatchIdentify={handleBatchIdentify}
        onBatchGenerateNames={handleBatchGenerateNames}
        onBatchRename={handleBatchRename}
        onBatchFetchMetadata={handleBatchFetchMetadata}
        onBatchDownloadImages={handleBatchDownloadImages}
        onBatchGenerateNFO={handleBatchGenerateNFO}
      />

      <IMDbSearchDialog
        isOpen={showIMDbSearch}
        onClose={() => setShowIMDbSearch(false)}
        initialQuery={selectedIndex !== null && files[selectedIndex]?.parsed_info?.title 
          ? files[selectedIndex].parsed_info.title 
          : ''}
        onSelect={async (result) => {
          // When a result is selected, fetch full metadata and update the selected file
          if (selectedIndex !== null && files[selectedIndex]) {
            const file = files[selectedIndex];
            const filePath = file.file_path || file.path;
            
            if (filePath) {
              setIsProcessing(true);
              setProcessingMessage(`Fetching metadata for ${result.title}...`);
              
              try {
                // Fetch metadata using IMDb as preferred source
                const encodedPath = encodeURIComponent(filePath);
                const response = await fetch(
                  `${API_BASE_URL}/api/metadata/fetch/file?file_path=${encodedPath}&use_cache=false&preferred_sources=imdb`,
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    }
                  }
                );

                if (response.ok) {
                  const data = await response.json();
                  const updatedFiles = [...files];
                  updatedFiles[selectedIndex] = {
                    ...updatedFiles[selectedIndex],
                    metadata: data.metadata
                  };
                  setFiles(updatedFiles);
                  setFilteredFiles(updatedFiles);
                  alert(`Metadata fetched for ${result.title}`);
                } else {
                  throw new Error('Failed to fetch metadata');
                }
              } catch (err) {
                console.error('Error fetching metadata:', err);
                alert(`Error fetching metadata: ${err.message}`);
              } finally {
                setIsProcessing(false);
                setProcessingMessage('');
              }
            } else {
              alert('Please select a file first');
            }
          } else {
            alert('No file selected. Please select a file from the file list first, then try again.');
          }
        }}
      />

      <ChecklistDialog
        isOpen={showChecklist}
        onClose={() => setShowChecklist(false)}
        files={files}
      />

      <WatchFolderDialog
        isOpen={showWatchFolder}
        onClose={() => setShowWatchFolder(false)}
        onFilesDetected={(detectedFiles) => {
          // Add detected files to the main file list
          if (detectedFiles && detectedFiles.length > 0) {
            console.log('Adding detected files to file list:', detectedFiles);
            handleFilesSelected(detectedFiles);
            // Optionally close the dialog
            // setShowWatchFolder(false);
          }
        }}
      />

      <HelpDialog
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />

      <TMMSearchDialog
        isOpen={showManagerSearch}
        onClose={() => {
          setShowManagerSearch(false);
          setSearchInitialQuery('');
        }}
        initialQuery={searchInitialQuery}
        mediaType={managerSection === 'tv' ? 'tv' : 'movie'}
        onSelect={async (result) => {
          // When a search result is selected, fetch full metadata and apply it
          if (selectedIndex !== null && files[selectedIndex]) {
            const file = files[selectedIndex];
            const filePath = file.file_path || file.path;
            
            if (filePath) {
              setIsProcessing(true);
              setProcessingMessage(`Fetching metadata for ${result.title}...`);
              
              try {
                // Use the selected result to fetch metadata
                // First, try to fetch using the result's source and ID
                let metadata = null;
                
                // If we have TMDB ID, we can fetch directly
                if (result.id && result.source === 'tmdb') {
                  try {
                    const response = await fetch(
                      `${API_BASE_URL}/api/tmdb/${managerSection === 'tv' ? 'tv' : 'movie'}/${result.id}`
                    );
                    if (response.ok) {
                      const tmdbData = await response.json();
                      metadata = {
                        ...tmdbData,
                        tmdb_id: result.id,
                        poster_url: result.poster_url,
                        backdrop_url: result.backdrop_url
                      };
                    }
                  } catch (err) {
                    console.warn('Could not fetch from TMDB API:', err);
                  }
                }
                
                // If no metadata yet, use the standard fetch endpoint
                if (!metadata) {
                  const encodedPath = encodeURIComponent(filePath);
                  const preferredSource = result.source === 'tmdb' ? 'tmdb' : result.source === 'imdb' ? 'imdb' : null;
                  const response = await fetch(
                    `${API_BASE_URL}/api/metadata/fetch/file?file_path=${encodedPath}&use_cache=false${preferredSource ? `&preferred_sources=${preferredSource}` : ''}`,
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' }
                    }
                  );
                  
                  if (response.ok) {
                    const data = await response.json();
                    metadata = data.metadata || data;
                    
                    // Merge with search result data
                    metadata = {
                      ...metadata,
                      title: result.title,
                      original_title: result.original_title,
                      year: result.year,
                      poster_url: result.poster_url || metadata.poster_url,
                      backdrop_url: result.backdrop_url || metadata.backdrop_url,
                      overview: result.overview || metadata.overview,
                      vote_average: result.vote_average || metadata.vote_average,
                      [result.source === 'tmdb' ? 'tmdb_id' : 'imdb_id']: result.id
                    };
                  }
                }
                
                if (metadata) {
                  const updatedFiles = [...files];
                  updatedFiles[selectedIndex] = {
                    ...updatedFiles[selectedIndex],
                    metadata: metadata,
                    parsed_info: {
                      ...updatedFiles[selectedIndex].parsed_info,
                      title: result.title,
                      year: result.year
                    }
                  };
                  setFiles(updatedFiles);
                  setFilteredFiles(updatedFiles);
                  alert(`Metadata fetched and applied for ${result.title}`);
                } else {
                  throw new Error('Failed to fetch metadata');
                }
              } catch (err) {
                console.error('Error fetching metadata:', err);
                alert(`Error fetching metadata: ${err.message}`);
              } finally {
                setIsProcessing(false);
                setProcessingMessage('');
              }
            } else {
              alert('Please select a file first');
            }
          } else {
            alert('No file selected. Please select a file from the list first.');
          }
        }}
      />
    </div>
  );
}

export default App;

