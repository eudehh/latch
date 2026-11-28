const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')
const fs = require('fs')

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname)
const sdkRoot = path.resolve(__dirname, '../../sdk')
const sdkSource = path.join(sdkRoot, 'src')
const appModules = path.join(__dirname, 'node_modules')

config.watchFolders = [sdkRoot]
config.resolver.nodeModulesPaths = [appModules]
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@veto/sdk') {
    return { type: 'sourceFile', filePath: path.join(sdkSource, 'index.ts') }
  }
  if (moduleName === 'fs' && context.originModulePath.includes(`${path.sep}@anchor-lang${path.sep}core${path.sep}`)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'src/shims/nodeFilesystem.js') }
  }
  const fromSdk = context.originModulePath.startsWith(sdkSource + path.sep)
  if (fromSdk && moduleName.startsWith('.') && moduleName.endsWith('.js')) {
    const sourceFile = path.resolve(path.dirname(context.originModulePath), moduleName.replace(/\.js$/, '.ts'))
    if (fs.existsSync(sourceFile)) return { type: 'sourceFile', filePath: sourceFile }
  }
  // SDK files live outside the npm project; bare imports must use this app's dependency graph.
  const origin = fromSdk && !moduleName.startsWith('.') ? path.join(__dirname, 'index.js') : context.originModulePath
  return context.resolveRequest({ ...context, originModulePath: origin, disableHierarchicalLookup: fromSdk }, moduleName, platform)
}

// Cache transforms per project; the machine-wide Metro cache can serve stale transforms from other projects.
config.cacheStores = ({ FileStore }) => [
  new FileStore({ root: path.join(__dirname, 'node_modules', '.cache', 'metro') }),
]

module.exports = config
