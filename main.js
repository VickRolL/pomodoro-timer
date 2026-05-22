const { app, BrowserWindow, Notification, ipcMain } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store({
  defaults: {
    tasks: [],
    todayPomodoros: 0,
    todayDate: '',
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15
  }
});

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 620,
    resizable: false,
    titleBarStyle: 'default',
    backgroundColor: '#f5f5f5',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// IPC: 获取存储数据
ipcMain.handle('store-get', (_, key) => store.get(key));

// IPC: 设置存储数据
ipcMain.handle('store-set', (_, key, value) => store.set(key, value));

// IPC: 发送系统通知
ipcMain.handle('send-notification', (_, { title, body }) => {
  if (Notification.isSupported()) {
    const notification = new Notification({ title, body, silent: false });
    notification.show();
    return true;
  }
  return false;
});
