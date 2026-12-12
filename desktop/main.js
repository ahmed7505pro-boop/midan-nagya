// ميدان نجيّة — نسخة الكمبيوتر (ويندوز)
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
// استخدم كارت الشاشة حتى لو كروم شايفه قديم، والكارت القوي لو فيه اتنين
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('force_high_performance_gpu');
// أجهزة رامها قليلة: نقلل استهلاك الذاكرة
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=512');
app.commandLine.appendSwitch('disable-features', 'SpellCheck,Translate,MediaRouter');
function make() {
  Menu.setApplicationMenu(null);
  const w = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 450, backgroundColor: '#1f8a83', title: 'ميدان نجيّة',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { backgroundThrottling: false, contextIsolation: true, spellcheck: false }
  });
  w.loadFile(path.join(__dirname, 'app', 'index.html'));
  // F11 شاشة كاملة
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
}
app.whenReady().then(make);
app.on('window-all-closed', () => app.quit());
