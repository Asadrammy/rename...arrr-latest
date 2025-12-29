/**
 * Simple i18n system for Rename...arrr
 * Supports language switching and translation
 */

// Translation dictionaries
const translations = {
  en: {
    // App
    'app.name': 'Rename...arrr',
    'app.loading': 'Loading Rename...arrr',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.loading': 'Loading...',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.confirm': 'Confirm',
    'common.yes': 'Yes',
    'common.no': 'No',
    
    // Settings
    'settings.title': 'Settings',
    'settings.general': 'General',
    'settings.preferences': 'Preferences',
    'settings.renaming': 'Renaming',
    'settings.metadata': 'Metadata',
    'settings.files': 'Files',
    'settings.license': 'License',
    'settings.about': 'About',
    
    // General Settings
    'settings.general.title': 'General Settings',
    'settings.general.language': 'Language',
    'settings.general.naming_syntax': 'Naming Syntax',
    'settings.general.create_nfo': 'Create NFO files automatically',
    'settings.general.download_images': 'Download images automatically',
    'settings.general.autostart': 'Start with Windows (Autostart)',
    'settings.general.minimize_to_tray': 'Minimize to system tray',
    'settings.preferences.title': 'Preferences',
    'settings.preferences.post_processing': 'Post Processing Options',
    'settings.preferences.match': 'Match Preferences',
    'settings.preferences.search': 'Search Engine Preferences',
    'settings.preferences.search_engine': 'Search Engine',
    'settings.preferences.languages': 'Languages',
    'settings.preferences.language_hint': 'Hold Ctrl (Cmd on Mac) to select multiple.',
    'settings.preferences.ratings': 'Ratings',
    'settings.preferences.cover_art': 'Cover Art Options',
    
    // File Operations
    'files.select': 'Select Files',
    'files.identify': 'Identify Files',
    'files.generate_names': 'Generate Names',
    'files.rename': 'Rename Files',
    'files.preview': 'Preview Rename (Dry Run)',
    
    // About
    'about.title': 'About Rename...arrr',
    'about.description': 'Rename...arrr is a powerful media file renaming and organization tool.',
    'about.contact': 'Contact',
    'about.contact_desc': 'For support, questions, or feedback:',
    'about.version': 'Version',
    
    // License
    'license.title': 'License & Usage',
    'license.free': 'Free Version',
    'license.licensed': 'Licensed Version',
    'license.unlimited': 'Unlimited',
    'license.renames_used': 'renames used this month',
    'license.tasks_used': 'tasks used this month',
  },
  
  es: {
    // App
    'app.name': 'Rename...arrr',
    'app.loading': 'Cargando Rename...arrr',
    
    // Common
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.close': 'Cerrar',
    'common.delete': 'Eliminar',
    'common.edit': 'Editar',
    'common.search': 'Buscar',
    'common.filter': 'Filtrar',
    'common.loading': 'Cargando...',
    'common.error': 'Error',
    'common.success': 'Éxito',
    'common.confirm': 'Confirmar',
    'common.yes': 'Sí',
    'common.no': 'No',
    
    // Settings
    'settings.title': 'Configuración',
    'settings.general': 'General',
    'settings.preferences': 'Preferencias',
    'settings.renaming': 'Renombrar',
    'settings.metadata': 'Metadatos',
    'settings.files': 'Archivos',
    'settings.license': 'Licencia',
    'settings.about': 'Acerca de',
    
    // General Settings
    'settings.general.title': 'Configuración General',
    'settings.general.language': 'Idioma',
    'settings.general.naming_syntax': 'Sintaxis de Nombres',
    'settings.general.create_nfo': 'Crear archivos NFO automáticamente',
    'settings.general.download_images': 'Descargar imágenes automáticamente',
    'settings.general.autostart': 'Iniciar con Windows (Inicio Automático)',
    'settings.general.minimize_to_tray': 'Minimizar a la bandeja del sistema',
    'settings.preferences.title': 'Preferencias',
    'settings.preferences.post_processing': 'Opciones de postprocesamiento',
    'settings.preferences.match': 'Preferencias de coincidencia',
    'settings.preferences.search': 'Preferencias del motor de búsqueda',
    'settings.preferences.search_engine': 'Motor de búsqueda',
    'settings.preferences.languages': 'Idiomas',
    'settings.preferences.language_hint': 'Mantén presionado Ctrl (Cmd en Mac) para seleccionar varios.',
    'settings.preferences.ratings': 'Calificaciones',
    'settings.preferences.cover_art': 'Opciones de portada',
    
    // File Operations
    'files.select': 'Seleccionar Archivos',
    'files.identify': 'Identificar Archivos',
    'files.generate_names': 'Generar Nombres',
    'files.rename': 'Renombrar Archivos',
    'files.preview': 'Vista Previa de Renombrado (Prueba)',
    
    // About
    'about.title': 'Acerca de Rename...arrr',
    'about.description': 'Rename...arrr es una herramienta potente para renombrar y organizar archivos multimedia.',
    'about.contact': 'Contacto',
    'about.contact_desc': 'Para soporte, preguntas o comentarios:',
    'about.version': 'Versión',
    
    // License
    'license.title': 'Licencia y Uso',
    'license.free': 'Versión Gratuita',
    'license.licensed': 'Versión Con Licencia',
    'license.unlimited': 'Ilimitado',
    'license.renames_used': 'renombrados usados este mes',
    'license.tasks_used': 'tareas usadas este mes',
  },
  
  fr: {
    // App
    'app.name': 'Rename...arrr',
    'app.loading': 'Chargement de Rename...arrr',
    
    // Common
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.close': 'Fermer',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.loading': 'Chargement...',
    'common.error': 'Erreur',
    'common.success': 'Succès',
    'common.confirm': 'Confirmer',
    'common.yes': 'Oui',
    'common.no': 'Non',
    
    // Settings
    'settings.title': 'Paramètres',
    'settings.general': 'Général',
    'settings.preferences': 'Préférences',
    'settings.renaming': 'Renommage',
    'settings.metadata': 'Métadonnées',
    'settings.files': 'Fichiers',
    'settings.license': 'Licence',
    'settings.about': 'À propos',
    
    // General Settings
    'settings.general.title': 'Paramètres Généraux',
    'settings.general.language': 'Langue',
    'settings.general.naming_syntax': 'Syntaxe de Nommage',
    'settings.general.create_nfo': 'Créer automatiquement les fichiers NFO',
    'settings.general.download_images': 'Télécharger automatiquement les images',
    'settings.general.autostart': 'Démarrer avec Windows (Démarrage Automatique)',
    'settings.general.minimize_to_tray': 'Réduire dans la barre d\'état système',
    'settings.preferences.title': 'Préférences',
    'settings.preferences.post_processing': 'Options de post-traitement',
    'settings.preferences.match': 'Préférences de correspondance',
    'settings.preferences.search': 'Préférences du moteur de recherche',
    'settings.preferences.search_engine': 'Moteur de recherche',
    'settings.preferences.languages': 'Langues',
    'settings.preferences.language_hint': 'Maintenez Ctrl (Cmd sur Mac) pour sélectionner plusieurs éléments.',
    'settings.preferences.ratings': 'Classements',
    'settings.preferences.cover_art': 'Options de couverture',
    
    // File Operations
    'files.select': 'Sélectionner les Fichiers',
    'files.identify': 'Identifier les Fichiers',
    'files.generate_names': 'Générer les Noms',
    'files.rename': 'Renommer les Fichiers',
    'files.preview': 'Aperçu du Renommage (Test)',
    
    // About
    'about.title': 'À propos de Rename...arrr',
    'about.description': 'Rename...arrr est un outil puissant de renommage et d\'organisation de fichiers multimédias.',
    'about.contact': 'Contact',
    'about.contact_desc': 'Pour le support, les questions ou les commentaires:',
    'about.version': 'Version',
    
    // License
    'license.title': 'Licence et Utilisation',
    'license.free': 'Version Gratuite',
    'license.licensed': 'Version Sous Licence',
    'license.unlimited': 'Illimité',
    'license.renames_used': 'renommages utilisés ce mois-ci',
    'license.tasks_used': 'tâches utilisées ce mois-ci',
  },
  
  de: {
    // App
    'app.name': 'Rename...arrr',
    'app.loading': 'Rename...arrr wird geladen',
    
    // Common
    'common.save': 'Speichern',
    'common.cancel': 'Abbrechen',
    'common.close': 'Schließen',
    'common.delete': 'Löschen',
    'common.edit': 'Bearbeiten',
    'common.search': 'Suchen',
    'common.filter': 'Filtern',
    'common.loading': 'Lädt...',
    'common.error': 'Fehler',
    'common.success': 'Erfolg',
    'common.confirm': 'Bestätigen',
    'common.yes': 'Ja',
    'common.no': 'Nein',
    
    // Settings
    'settings.title': 'Einstellungen',
    'settings.general': 'Allgemein',
    'settings.preferences': 'Präferenzen',
    'settings.renaming': 'Umbenennen',
    'settings.metadata': 'Metadaten',
    'settings.files': 'Dateien',
    'settings.license': 'Lizenz',
    'settings.about': 'Über',
    
    // General Settings
    'settings.general.title': 'Allgemeine Einstellungen',
    'settings.general.language': 'Sprache',
    'settings.general.naming_syntax': 'Benennungssyntax',
    'settings.general.create_nfo': 'NFO-Dateien automatisch erstellen',
    'settings.general.download_images': 'Bilder automatisch herunterladen',
    'settings.general.autostart': 'Mit Windows starten (Autostart)',
    'settings.general.minimize_to_tray': 'In Systemleiste minimieren',
    'settings.preferences.title': 'Präferenzen',
    'settings.preferences.post_processing': 'Nachbearbeitungsoptionen',
    'settings.preferences.match': 'Übereinstimmungseinstellungen',
    'settings.preferences.search': 'Suchmaschinen-Einstellungen',
    'settings.preferences.search_engine': 'Suchmaschine',
    'settings.preferences.languages': 'Sprachen',
    'settings.preferences.language_hint': 'Drücke Strg (Cmd auf Mac), um mehrere auszuwählen.',
    'settings.preferences.ratings': 'Bewertungen',
    'settings.preferences.cover_art': 'Cover-Optionen',
    
    // File Operations
    'files.select': 'Dateien Auswählen',
    'files.identify': 'Dateien Identifizieren',
    'files.generate_names': 'Namen Generieren',
    'files.rename': 'Dateien Umbenennen',
    'files.preview': 'Umbenennungsvorschau (Testlauf)',
    
    // About
    'about.title': 'Über Rename...arrr',
    'about.description': 'Rename...arrr ist ein leistungsstarkes Tool zum Umbenennen und Organisieren von Mediendateien.',
    'about.contact': 'Kontakt',
    'about.contact_desc': 'Für Support, Fragen oder Feedback:',
    'about.version': 'Version',
    
    // License
    'license.title': 'Lizenz & Nutzung',
    'license.free': 'Kostenlose Version',
    'license.licensed': 'Lizenzierte Version',
    'license.unlimited': 'Unbegrenzt',
    'license.renames_used': 'Umbenennungen diesen Monat verwendet',
    'license.tasks_used': 'Aufgaben diesen Monat verwendet',
  }
};

// Get current language from localStorage or default to 'en'
function getCurrentLanguage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return localStorage.getItem('renamearrr_language') || 'en';
  }
  return 'en';
}

// Set current language
function setCurrentLanguage(lang) {
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.setItem('renamearrr_language', lang);
  }
  // Trigger language change event
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('languageChange', { detail: { language: lang } }));
  }
}

// Translate function
function t(key, lang = null) {
  const currentLang = lang || getCurrentLanguage();
  const langTranslations = translations[currentLang] || translations['en'];
  
  // Fallback to English if key not found in current language
  return langTranslations[key] || translations['en'][key] || key;
}

// Export
export { t, getCurrentLanguage, setCurrentLanguage, translations };

