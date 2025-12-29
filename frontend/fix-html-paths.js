/**
 * Post-build script to fix absolute paths in index.html and JavaScript bundle for Electron
 * This ensures the app works when loaded from file:// protocol
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');
const htmlPath = path.join(distDir, 'index.html');
const assetsDir = path.join(distDir, 'assets');

// Fix HTML file
if (fs.existsSync(htmlPath)) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  
  // Replace absolute paths with relative paths
  html = html.replace(/src="\/assets\//g, 'src="./assets/');
  html = html.replace(/href="\/assets\//g, 'href="./assets/');
  
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ Fixed HTML paths for Electron');
} else {
  console.error('❌ index.html not found at:', htmlPath);
  process.exit(1);
}

// Fix JavaScript bundle files
if (fs.existsSync(assetsDir)) {
  const jsFiles = fs.readdirSync(assetsDir).filter(file => file.endsWith('.js'));
  
  jsFiles.forEach(file => {
    const jsPath = path.join(assetsDir, file);
    let jsContent = fs.readFileSync(jsPath, 'utf8');
    
    // Replace absolute asset paths with relative paths
    // This fixes paths like "/assets/logo.jpg" to "./assets/logo.jpg"
    jsContent = jsContent.replace(/="\/assets\//g, '="./assets/');
    jsContent = jsContent.replace(/:\s*"\/assets\//g, ': "./assets/');
    jsContent = jsContent.replace(/\/assets\//g, './assets/');
    
    fs.writeFileSync(jsPath, jsContent, 'utf8');
    console.log(`✅ Fixed paths in ${file}`);
  });
} else {
  console.warn('⚠️  Assets directory not found, skipping JS bundle fixes');
}

