"""
Plex NFO generator
"""

from pathlib import Path
from xml.etree import ElementTree as ET
from typing import Dict, Any

from nfo.base_generator import BaseNFOGenerator
from utils.logger import logger


class PlexNFOGenerator(BaseNFOGenerator):
    """Generates Plex-compatible NFO files"""
    
    def __init__(self):
        super().__init__("plex")
    
    def get_format_name(self) -> str:
        return "plex"
    
    def generate(self, metadata: Dict[str, Any], output_path: Path) -> bool:
        """Generate Plex NFO file"""
        try:
            media_type = metadata.get('media_type', 'movie').lower()
            
            if media_type == 'movie':
                return self._generate_movie_nfo(metadata, output_path)
            elif media_type in ('series', 'anime'):
                return self._generate_tvshow_nfo(metadata, output_path)
            else:
                return self._generate_movie_nfo(metadata, output_path)
            
        except Exception as e:
            logger.error(f"Error generating Plex NFO: {e}")
            return False
    
    def _generate_movie_nfo(self, metadata: Dict[str, Any], output_path: Path) -> bool:
        """Generate movie NFO"""
        try:
            root = ET.Element('movie')
            
            # Title
            title = ET.SubElement(root, 'title')
            title.text = self._safe_text(metadata.get('title'))
            
            # Original title
            if metadata.get('original_title'):
                originaltitle = ET.SubElement(root, 'originaltitle')
                originaltitle.text = self._safe_text(metadata.get('original_title'))
            
            # Sort title
            sorttitle = ET.SubElement(root, 'sorttitle')
            sorttitle.text = self._safe_text(metadata.get('title', ''))
            
            # Plot
            if metadata.get('plot'):
                plot = ET.SubElement(root, 'plot')
                plot.text = self._safe_text(metadata.get('plot'))
            
            # Year
            if metadata.get('year'):
                year = ET.SubElement(root, 'year')
                year.text = str(metadata.get('year'))
            
            # Released
            if metadata.get('premiered'):
                released = ET.SubElement(root, 'releasedate')
                released.text = self._format_date(metadata.get('premiered'))
            
            # Rating
            if metadata.get('rating'):
                rating = ET.SubElement(root, 'rating')
                rating.text = str(self._safe_float(metadata.get('rating')))
            
            # Genres
            if metadata.get('genres'):
                for genre in metadata.get('genres', []):
                    genre_elem = ET.SubElement(root, 'genre')
                    genre_elem.text = self._safe_text(genre)
            
            # Directors
            if metadata.get('directors'):
                for director in metadata.get('directors', []):
                    director_elem = ET.SubElement(root, 'director')
                    director_elem.text = self._safe_text(director)
            
            # Actors
            if metadata.get('actors'):
                for actor in metadata.get('actors', [])[:20]:
                    actor_elem = ET.SubElement(root, 'actor')
                    name = ET.SubElement(actor_elem, 'name')
                    name.text = self._safe_text(actor)
            
            # Studio
            if metadata.get('studio'):
                studio = ET.SubElement(root, 'studio')
                studio.text = self._safe_text(metadata.get('studio'))
            
            # Save to file
            tree = ET.ElementTree(root)
            try:
                ET.indent(tree, space='  ')
            except AttributeError:
                pass
            tree.write(output_path, encoding='utf-8', xml_declaration=True)
            
            logger.info(f"Generated Plex NFO: {output_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error generating Plex movie NFO: {e}")
            return False
    
    def _generate_tvshow_nfo(self, metadata: Dict[str, Any], output_path: Path) -> bool:
        """Generate TV show NFO"""
        try:
            root = ET.Element('tvshow')
            
            # Title
            title = ET.SubElement(root, 'title')
            title.text = self._safe_text(metadata.get('title'))
            
            # Original title
            if metadata.get('original_title'):
                originaltitle = ET.SubElement(root, 'originaltitle')
                originaltitle.text = self._safe_text(metadata.get('original_title'))
            
            # Sort title
            sorttitle = ET.SubElement(root, 'sorttitle')
            sorttitle.text = self._safe_text(metadata.get('title', ''))
            
            # Plot
            if metadata.get('plot'):
                plot = ET.SubElement(root, 'plot')
                plot.text = self._safe_text(metadata.get('plot'))
            
            # Year
            if metadata.get('year'):
                year = ET.SubElement(root, 'year')
                year.text = str(metadata.get('year'))
            
            # Premiered
            if metadata.get('premiered'):
                premiered = ET.SubElement(root, 'premiered')
                premiered.text = self._format_date(metadata.get('premiered'))
            
            # Rating
            if metadata.get('rating'):
                rating = ET.SubElement(root, 'rating')
                rating.text = str(self._safe_float(metadata.get('rating')))
            
            # Genres
            if metadata.get('genres'):
                for genre in metadata.get('genres', []):
                    genre_elem = ET.SubElement(root, 'genre')
                    genre_elem.text = self._safe_text(genre)
            
            # Studio
            if metadata.get('studio'):
                studio = ET.SubElement(root, 'studio')
                studio.text = self._safe_text(metadata.get('studio'))
            
            # Save to file
            tree = ET.ElementTree(root)
            try:
                ET.indent(tree, space='  ')
            except AttributeError:
                pass
            tree.write(output_path, encoding='utf-8', xml_declaration=True)
            
            logger.info(f"Generated Plex TV show NFO: {output_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error generating Plex TV show NFO: {e}")
            return False

