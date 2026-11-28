#!/usr/bin/env node
/**
 * 🚀 Sakhi Full-Stack Unified Launcher
 * 
 * This script starts both Backend and Frontend servers simultaneously
 * with real-time color-coded logging and health monitoring.
 * 
 * Usage:
 *   node sakhi-start.js
 * 
 * Features:
 *   - Automatic dependency installation check
 *   - Database initialization and migration
 *   - Concurrent server startup
 *   - Health monitoring
 *   - Clean shutdown on Ctrl+C
 * 
 * Press Ctrl+C to stop all servers cleanly.
 */

const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const util = require('util');

const execPromise = util.promisify(exec);
const isWindows = os.platform() === 'win32';
const rootDir = __dirname;
const backendDir = path.join(rootDir, 'Backend');
const frontendDir = path.join(rootDir, 'Frontend');

// ANSI color codes
const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
  white: '\x1b[37m',
};

// Active process references
let backendProcess = null;
let frontendProcess = null;
let isShuttingDown = false;

/**
 * Formatted logging with color-coded labels
 */
function log(color, label, message) {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`${COLORS.dim}${timestamp}${COLORS.reset} ${color}${COLORS.bright}[${label}]${COLORS.reset} ${message}`);
}

function logError(label, message) {
  log(COLORS.red, label, `❌ ${message}`);
}

function logSuccess(label, message) {
  log(COLORS.green, label, `✅ ${message}`);
}

function logInfo(label, message) {
  log(COLORS.cyan, label, `ℹ️  ${message}`);
}

function logWarning(label, message) {
  log(COLORS.yellow, label, `⚠️  ${message}`);
}

/**
 * Print banner
 */
function printBanner() {
  console.clear();
  console.log(`
${COLORS.magenta}${COLORS.bright}╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║      ███████╗ █████╗ ██╗  ██╗██╗  ██╗██╗                   ║
║      ██╔════╝██╔══██╗██║ ██╔╝██║  ██║██║                   ║
║      ███████╗███████║█████╔╝ ███████║██║                   ║
║      ╚════██║██╔══██║██╔═██╗ ██╔══██║██║                   ║
║      ███████║██║  ██║██║  ██╗██║  ██║██║                   ║
║      ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝                   ║
║                                                              ║
║          Your Personal Health & Wellbeing Companion          ║
║                     Full-Stack Launcher                      ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝${COLORS.reset}
`);
}

/**
 * Check if a directory exists and has package.json
 */
function validateDirectory(dir, name) {
  if (!fs.existsSync(dir)) {
    logError('Setup', `${name} directory not found: ${dir}`);
    return false;
  }
  
  const packageJsonPath = path.join(dir, 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    logError('Setup', `package.json not found in ${name}: ${packageJsonPath}`);
    return false;
  }
  
  return true;
}

/**
 * Check if node_modules exists
 */
function hasNodeModules(dir) {
  return fs.existsSync(path.join(dir, 'node_modules'));
}

/**
 * Install dependencies
 */
async function installDependencies(dir, name) {
  logInfo(name, 'Installing dependencies...');
  
  return new Promise((resolve, reject) => {
    const npm = spawn(
      isWindows ? 'npm.cmd' : 'npm',
      ['install'],
      {
        cwd: dir,
        stdio: 'pipe',
        shell: isWindows,
      }
    );
    
    npm.stdout.on('data', (data) => {
      log(COLORS.blue, name, data.toString().trim());
    });
    
    npm.stderr.on('data', (data) => {
      const output = data.toString().trim();
      if (output && !output.includes('npm WARN')) {
        log(COLORS.yellow, name, output);
      }
    });
    
    npm.on('close', (code) => {
      if (code === 0) {
        logSuccess(name, 'Dependencies installed');
        resolve();
      } else {
        logError(name, `Dependency installation failed with code ${code}`);
        reject(new Error(`npm install failed with code ${code}`));
      }
    });
    
    npm.on('error', (error) => {
      logError(name, `Failed to run npm install: ${error.message}`);
      reject(error);
    });
  });
}

/**
 * Initialize database (Prisma generate + migrate)
 */
async function initializeDatabase() {
  logInfo('Database', 'Initializing database...');
  
  try {
    // Generate Prisma Client
    logInfo('Database', 'Generating Prisma client...');
    const generateCmd = spawn(
      isWindows ? 'npx.cmd' : 'npx',
      ['prisma', 'generate'],
      {
        cwd: backendDir,
        stdio: 'pipe',
        shell: isWindows,
      }
    );
    
    await new Promise((resolve, reject) => {
      generateCmd.on('close', (code) => {
        if (code === 0) {
          logSuccess('Database', 'Prisma client generated');
          resolve();
        } else {
          reject(new Error(`Prisma generate failed with code ${code}`));
        }
      });
      
      generateCmd.on('error', reject);
    });
    
    // Run migrations
    logInfo('Database', 'Running database migrations...');
    const migrateCmd = spawn(
      isWindows ? 'npx.cmd' : 'npx',
      ['prisma', 'migrate', 'deploy'],
      {
        cwd: backendDir,
        stdio: 'pipe',
        shell: isWindows,
      }
    );
    
    await new Promise((resolve, reject) => {
      migrateCmd.on('close', (code) => {
        if (code === 0) {
          logSuccess('Database', 'Database migrations completed');
          resolve();
        } else {
          logWarning('Database', 'Migration had issues but continuing...');
          resolve(); // Don't fail on migration issues in dev
        }
      });
      
      migrateCmd.on('error', reject);
    });
    
  } catch (error) {
    logWarning('Database', `Database initialization had issues: ${error.message}`);
    logInfo('Database', 'Continuing anyway - will retry on backend start');
  }
}

/**
 * Start Backend Server
 */
function startBackend() {
  return new Promise((resolve) => {
    logInfo('Backend', 'Starting backend server on port 3001...');
    
    backendProcess = spawn(
      isWindows ? 'npm.cmd' : 'npm',
      ['run', 'dev'],
      {
        cwd: backendDir,
        stdio: 'pipe',
        shell: isWindows,
        env: { ...process.env, FORCE_COLOR: '1' },
      }
    );
    
    let serverReady = false;
    
    backendProcess.stdout.on('data', (data) => {
      const lines = data.toString().trim().split('\n');
      lines.forEach((line) => {
        if (line) {
          log(COLORS.green, 'Backend', line);
          
          // Detect when server is ready
          if (line.includes('Server listening') || line.includes('port 3001')) {
            if (!serverReady) {
              serverReady = true;
              logSuccess('Backend', 'Server is ready on http://localhost:3001');
              resolve();
            }
          }
        }
      });
    });
    
    backendProcess.stderr.on('data', (data) => {
      const lines = data.toString().trim().split('\n');
      lines.forEach((line) => {
        if (line && !line.includes('ExperimentalWarning') && !line.includes('--trace-warnings')) {
          log(COLORS.yellow, 'Backend', line);
        }
      });
    });
    
    backendProcess.on('error', (error) => {
      logError('Backend', `Failed to start: ${error.message}`);
      resolve(); // Resolve anyway to continue
    });
    
    backendProcess.on('close', (code) => {
      if (!isShuttingDown) {
        logError('Backend', `Process exited with code ${code}`);
      }
    });
    
    // Fallback: resolve after 5 seconds even if no ready message
    setTimeout(() => {
      if (!serverReady) {
        logWarning('Backend', 'No ready signal received, assuming started');
        resolve();
      }
    }, 5000);
  });
}

/**
 * Start Frontend Server
 */
function startFrontend() {
  return new Promise((resolve) => {
    logInfo('Frontend', 'Starting frontend dev server on port 3000...');
    
    frontendProcess = spawn(
      isWindows ? 'npm.cmd' : 'npm',
      ['run', 'dev'],
      {
        cwd: frontendDir,
        stdio: 'pipe',
        shell: isWindows,
        env: { ...process.env, FORCE_COLOR: '1' },
      }
    );
    
    let serverReady = false;
    
    frontendProcess.stdout.on('data', (data) => {
      const lines = data.toString().trim().split('\n');
      lines.forEach((line) => {
        if (line) {
          log(COLORS.magenta, 'Frontend', line);
          
          // Detect when server is ready
          if (line.includes('Local:') || line.includes('localhost:3000') || line.includes('ready in')) {
            if (!serverReady) {
              serverReady = true;
              logSuccess('Frontend', 'Server is ready on http://localhost:3000');
              resolve();
            }
          }
        }
      });
    });
    
    frontendProcess.stderr.on('data', (data) => {
      const lines = data.toString().trim().split('\n');
      lines.forEach((line) => {
        if (line && !line.includes('ExperimentalWarning')) {
          log(COLORS.yellow, 'Frontend', line);
        }
      });
    });
    
    frontendProcess.on('error', (error) => {
      logError('Frontend', `Failed to start: ${error.message}`);
      resolve();
    });
    
    frontendProcess.on('close', (code) => {
      if (!isShuttingDown) {
        logError('Frontend', `Process exited with code ${code}`);
      }
    });
    
    // Fallback: resolve after 10 seconds
    setTimeout(() => {
      if (!serverReady) {
        logWarning('Frontend', 'No ready signal received, assuming started');
        resolve();
      }
    }, 10000);
  });
}

/**
 * Print access information
 */
function printAccessInfo() {
  console.log('\n');
  console.log(`${COLORS.cyan}${COLORS.bright}╔══════════════════════════════════════════════════════════════╗${COLORS.reset}`);
  console.log(`${COLORS.cyan}${COLORS.bright}║                 🎉 Sakhi is Running!                        ║${COLORS.reset}`);
  console.log(`${COLORS.cyan}${COLORS.bright}╚══════════════════════════════════════════════════════════════╝${COLORS.reset}`);
  console.log('');
  console.log(`${COLORS.bright}🌐 Access URLs:${COLORS.reset}`);
  console.log(`   ${COLORS.magenta}Frontend:${COLORS.reset}  ${COLORS.bright}http://localhost:3000${COLORS.reset}`);
  console.log(`   ${COLORS.green}Backend:${COLORS.reset}   ${COLORS.bright}http://localhost:3001${COLORS.reset}`);
  console.log(`   ${COLORS.blue}API:${COLORS.reset}       ${COLORS.bright}http://localhost:3001/api${COLORS.reset}`);
  console.log(`   ${COLORS.blue}Health:${COLORS.reset}    ${COLORS.bright}http://localhost:3001/api/health${COLORS.reset}`);
  console.log('');
  console.log(`${COLORS.bright}💾 Database:${COLORS.reset}`);
  console.log(`   ${COLORS.blue}Type:${COLORS.reset}      SQLite`);
  console.log(`   ${COLORS.blue}Location:${COLORS.reset}  Backend/prisma/dev.db`);
  console.log(`   ${COLORS.blue}Studio:${COLORS.reset}    Run 'npm run db:studio' in Backend folder`);
  console.log('');
  console.log(`${COLORS.bright}🔑 Features:${COLORS.reset}`);
  console.log(`   ${COLORS.green}✓${COLORS.reset} AI-powered chatbot (Gemini)`);
  console.log(`   ${COLORS.green}✓${COLORS.reset} Personal health assistant`);
  console.log(`   ${COLORS.green}✓${COLORS.reset} Mental health support`);
  console.log(`   ${COLORS.green}✓${COLORS.reset} Period tracking & insights`);
  console.log(`   ${COLORS.green}✓${COLORS.reset} Secure user authentication`);
  console.log('');
  console.log(`${COLORS.yellow}${COLORS.bright}⚡ Press Ctrl+C to stop all servers${COLORS.reset}`);
  console.log('');
}

/**
 * Graceful shutdown
 */
function killAll() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  console.log('\n');
  logInfo('Sakhi', 'Shutting down servers...');
  
  const killPromises = [];
  
  if (backendProcess && !backendProcess.killed) {
    killPromises.push(new Promise((resolve) => {
      backendProcess.once('close', () => {
        logSuccess('Backend', 'Stopped');
        resolve();
      });
      backendProcess.kill('SIGTERM');
      
      // Force kill after 3 seconds
      setTimeout(() => {
        if (!backendProcess.killed) {
          backendProcess.kill('SIGKILL');
          resolve();
        }
      }, 3000);
    }));
  }
  
  if (frontendProcess && !frontendProcess.killed) {
    killPromises.push(new Promise((resolve) => {
      frontendProcess.once('close', () => {
        logSuccess('Frontend', 'Stopped');
        resolve();
      });
      frontendProcess.kill('SIGTERM');
      
      // Force kill after 3 seconds
      setTimeout(() => {
        if (!frontendProcess.killed) {
          frontendProcess.kill('SIGKILL');
          resolve();
        }
      }, 3000);
    }));
  }
  
  Promise.all(killPromises).then(() => {
    console.log('');
    logSuccess('Sakhi', 'All servers stopped cleanly');
    console.log('');
    process.exit(0);
  });
}

/**
 * Main execution flow
 */
async function main() {
  try {
    printBanner();
    
    // Step 1: Validate directories
    logInfo('Setup', 'Validating project structure...');
    if (!validateDirectory(backendDir, 'Backend') || !validateDirectory(frontendDir, 'Frontend')) {
      logError('Setup', 'Project structure validation failed');
      process.exit(1);
    }
    logSuccess('Setup', 'Project structure validated');
    
    // Step 2: Check and install dependencies
    const backendNeedsInstall = !hasNodeModules(backendDir);
    const frontendNeedsInstall = !hasNodeModules(frontendDir);
    
    if (backendNeedsInstall || frontendNeedsInstall) {
      logInfo('Setup', 'Dependencies need to be installed');
      
      if (backendNeedsInstall) {
        await installDependencies(backendDir, 'Backend');
      } else {
        logSuccess('Backend', 'Dependencies already installed');
      }
      
      if (frontendNeedsInstall) {
        await installDependencies(frontendDir, 'Frontend');
      } else {
        logSuccess('Frontend', 'Dependencies already installed');
      }
    } else {
      logSuccess('Setup', 'All dependencies already installed');
    }
    
    // Step 3: Initialize database
    await initializeDatabase();
    
    // Step 4: Start Backend
    await startBackend();
    
    // Step 5: Wait a bit, then start Frontend
    await new Promise(resolve => setTimeout(resolve, 2000));
    await startFrontend();
    
    // Step 6: Wait for both to stabilize
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Step 7: Show access information
    printAccessInfo();
    
    // Setup graceful shutdown
    process.on('SIGINT', killAll);
    process.on('SIGTERM', killAll);
    process.on('exit', killAll);
    
  } catch (error) {
    logError('Setup', `Fatal error: ${error.message}`);
    console.error(error);
    killAll();
    process.exit(1);
  }
}

// Run the launcher
main();
