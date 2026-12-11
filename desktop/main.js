// ميدان نجيّة — نسخة الكمبيوتر (ويندوز)
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
function make() {
  Menu.setApplicationMenu(null);
  const w = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 450, backgroundColor: '#1f8a83', title: 'ميدان نجيّة',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { backgroundThrottling: false, contextIsolation: true }
  });
  w.loadFile(path.join(__dirname, 'app', 'index.html'));
  // F11 شاشة كاملة
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
}
app.whenReady().then(make);
app.on('window-all-closed', () => app.quit());
