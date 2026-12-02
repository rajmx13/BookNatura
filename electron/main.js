const { app, BrowserWindow, Tray, Menu, nativeImage, shell, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const { spawn, exec } = require('child_process');

let mainWindow = null;
let tray = null;
let pyProcess = null;
let isQuitting = false;

const BACKEND_PORT = 8000;
const BACKEND_HOST = '127.0.0.1';

// Garante instancia unica
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function getBackendExecutable() {
  const isPackaged = app.isPackaged;
  if (isPackaged) {
    // No pacote final, fica em resources/backend/catalogador-api/catalogador-api.exe
    const packagedPath = path.join(process.resourcesPath, 'backend', 'catalogador-api', 'catalogador-api.exe');
    return packagedPath;
  }
  
  // Em desenvolvimento: verificar se o binario compilado existe
  const distPath = path.join(__dirname, '..', 'dist-backend', 'catalogador-api', 'catalogador-api.exe');
  const fs = require('fs');
  if (fs.existsSync(distPath)) {
    return distPath;
  }
  
  // Caso contrario, usa o venv python
  const venvPython = path.join(__dirname, '..', 'venv', 'Scripts', 'python.exe');
  return venvPython;
}

function startBackend() {
  const exePath = getBackendExecutable();
  console.log('[Electron] Iniciando backend usando:', exePath);

  // Definir pasta de dados persistente no AppData do usuario
  const userDataDir = path.join(app.getPath('userData'), 'CatalogadorData');
  const fs = require('fs');
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  // Copiar banco de dados inicial (seed) se ainda nao existir no AppData do usuario
  const targetDb = path.join(userDataDir, 'catalogador.db');
  if (!fs.existsSync(targetDb)) {
    const seedDb = app.isPackaged
      ? path.join(process.resourcesPath, 'seed-data', 'catalogador.db')
      : path.join(__dirname, '..', 'catalogador.db');
    if (fs.existsSync(seedDb)) {
      try {
        fs.copyFileSync(seedDb, targetDb);
        console.log('[Electron] Banco de dados inicial copiado com sucesso para:', targetDb);
      } catch (err) {
        console.error('[Electron] Erro ao copiar banco de dados inicial:', err);
      }
    }
  }

  // Copiar pasta de imagens inicial (seed) se ainda nao existir ou estiver vazia no AppData do usuario
  const targetStorage = path.join(userDataDir, 'storage');
  const targetProducts = path.join(targetStorage, 'products');
  if (!fs.existsSync(targetProducts) || fs.readdirSync(targetProducts).length === 0) {
    const seedStorage = app.isPackaged
      ? path.join(process.resourcesPath, 'seed-data', 'storage')
      : path.join(__dirname, '..', 'storage');
    if (fs.existsSync(seedStorage)) {
      try {
        const copyDirRecursive = (src, dest) => {
          if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
          const entries = fs.readdirSync(src, { withFileTypes: true });
          for (const entry of entries) {
            const srcPath = path.join(src, entry.name);
            const destPath = path.join(dest, entry.name);
            if (entry.isDirectory()) {
              copyDirRecursive(srcPath, destPath);
            } else {
              if (!fs.existsSync(destPath)) {
                fs.copyFileSync(srcPath, destPath);
              }
            }
          }
        };
        copyDirRecursive(seedStorage, targetStorage);
        console.log('[Electron] Pasta storage de imagens sincronizada para:', targetStorage);
      } catch (err) {
        console.error('[Electron] Erro ao copiar pasta storage inicial:', err);
      }
    }
  }

  const env = Object.assign({}, process.env, {
    PORT: String(BACKEND_PORT),
    HOST: BACKEND_HOST,
    CATALOGADOR_DATA_DIR: userDataDir,
    STORAGE_PATH: targetStorage,
    DATABASE_URL: `sqlite:///${targetDb.replace(/\\/g, '/')}`,
    PYTHONUNBUFFERED: '1'
  });

  if (exePath.endsWith('python.exe')) {
    const serverScript = path.join(__dirname, '..', 'backend', 'run_server.py');
    pyProcess = spawn(exePath, [serverScript], { env, cwd: path.join(__dirname, '..') });
  } else {
    pyProcess = spawn(exePath, [], { env, cwd: path.dirname(exePath) });
  }

  pyProcess.stdout.on('data', (data) => {
    console.log(`[Backend STDOUT] ${data}`);
  });

  pyProcess.stderr.on('data', (data) => {
    console.error(`[Backend STDERR] ${data}`);
  });

  pyProcess.on('close', (code) => {
    console.log(`[Backend] Processo encerrado com codigo ${code}`);
    pyProcess = null;
  });
}

function stopBackend() {
  if (pyProcess) {
    console.log('[Electron] Finalizando processo do backend...');
    try {
      if (process.platform === 'win32') {
        exec(`taskkill /PID ${pyProcess.pid} /T /F`);
      } else {
        pyProcess.kill('SIGINT');
      }
    } catch (e) {
      console.error('[Electron] Erro ao matar backend:', e);
    }
    pyProcess = null;
  }
  
  // Garantir que a porta 8000 seja liberada
  if (process.platform === 'win32') {
    exec('for /f "tokens=5" %a in (\'netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"\') do taskkill /F /PID %a');
  }
}

function checkBackendReady(retries = 30, interval = 800) {
  return new Promise((resolve) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get(`http://${BACKEND_HOST}:${BACKEND_PORT}/`, (res) => {
        if (res.statusCode === 200) {
          console.log('[Electron] Backend pronto e respondendo!');
          resolve(true);
        } else if (attempts < retries) {
          setTimeout(check, interval);
        } else {
          resolve(false);
        }
      });

      req.on('error', () => {
        if (attempts < retries) {
          setTimeout(check, interval);
        } else {
          resolve(false);
        }
      });
      req.end();
    };
    check();
  });
}

function createMainWindow() {
  const iconPath = path.join(__dirname, 'assets', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'Catalogador Inteligente de Produtos',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  mainWindow.loadFile(indexPath);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // Interceptar fechamento da janela: minimizar para o Tray
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (tray) {
        tray.displayBalloon({
          title: 'Catalogador Inteligente',
          content: 'A aplicação continua em execução na bandeja do sistema.'
        });
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const trayIconPath = path.join(__dirname, 'assets', 'tray-icon.ico');
  tray = new Tray(trayIconPath);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Abrir Catalogador',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Ocultar para a Bandeja',
      click: () => {
        if (mainWindow) {
          mainWindow.hide();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Status: Servidor Ativo (8000)',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Sair Completamente',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('Catalogador Inteligente de Produtos');
  tray.setContextMenu(contextMenu);

  // Clique simples ou duplo na bandeja abre a janela
  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
      }
    }
  });

  tray.on('click', () => {
    if (mainWindow && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  });
}

// IPC Handlers
ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('quit-app', () => {
  isQuitting = true;
  app.quit();
});

ipcMain.on('open-external', (_, url) => {
  shell.openExternal(url);
});

app.whenReady().then(async () => {
  createTray();
  startBackend();

  // Aguarda o backend inicializar antes de carregar a janela
  await checkBackendReady();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  stopBackend();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
