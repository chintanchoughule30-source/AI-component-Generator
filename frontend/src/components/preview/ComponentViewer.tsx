'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { ComponentVersion } from '@/types';
import { Code, Eye, Copy, Download, GitCompare, Smartphone, Monitor, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import Editor, { DiffEditor } from '@monaco-editor/react';

interface ComponentViewerProps {
  component: ComponentVersion;
  sessionId: string;
  previousComponent?: ComponentVersion;
}

export default function ComponentViewer({ component, sessionId, previousComponent }: ComponentViewerProps) {
  const [activeTab, setActiveTab] = useState<'jsx' | 'css'>('jsx');
  const [localJsx, setLocalJsx] = useState(component.jsx || '');
  const [localCss, setLocalCss] = useState(component.css || '');
  const [isDiffMode, setIsDiffMode] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  // Sync state if component prop changes
  useState(() => {
    setLocalJsx(component.jsx || '');
    setLocalCss(component.css || '');
    setIsDiffMode(false);
  });

  const handleCopyCode = (code: string, type: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`${type} code copied to clipboard!`);
  };

  const handleDownload = (code: string, filename: string) => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filename} downloaded!`);
  };

  const handleFormatCode = async () => {
    const toastId = toast.loading('Formatting code...');
    try {
      const prettier = await import('prettier/standalone');
      const babelPlugin = await import('prettier/plugins/babel');
      const estreePlugin = await import('prettier/plugins/estree');
      const postcssPlugin = await import('prettier/plugins/postcss');

      if (activeTab === 'jsx') {
        const formatted = await prettier.format(localJsx, {
          parser: 'babel',
          plugins: [babelPlugin.default || babelPlugin, estreePlugin.default || estreePlugin],
          semi: true,
          singleQuote: true,
          printWidth: 100,
          tabWidth: 2,
        });
        setLocalJsx(formatted);
      } else {
        if (!localCss) {
          toast.dismiss(toastId);
          return;
        }
        const formatted = await prettier.format(localCss, {
          parser: 'css',
          plugins: [postcssPlugin.default || postcssPlugin],
          printWidth: 100,
          tabWidth: 2,
        });
        setLocalCss(formatted);
      }
      toast.success('Code formatted perfectly!', { id: toastId });
    } catch (err: any) {
      console.error(err);
      toast.error(`Format failed: ${err.message}`, { id: toastId });
    }
  };

  // Removed handleExportCodeSandbox

  const createPreviewContent = () => {
    const jsxCode = localJsx || '// No JSX code available';
    const cssCode = localCss || '';
    const componentName = component.componentName || 'Component';
    // Stringify the AI-generated mock props so we can pass them into the iframe
    const mockedPropsStr = JSON.stringify(component.props || {});

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Component Preview</title>
        <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
        <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
        <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 32px;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
            background-color: #0a0a1a;
            background-image:
              radial-gradient(ellipse at 20% 20%, rgba(99,102,241,0.12) 0%, transparent 50%),
              radial-gradient(ellipse at 80% 80%, rgba(16,185,129,0.08) 0%, transparent 50%),
              radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px);
            background-size: 100% 100%, 100% 100%, 20px 20px;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .preview-container {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 300px;
          }
          .error {
            color: #dc2626;
            background: #fef2f2;
            padding: 20px;
            border-radius: 12px;
            border: 2px solid #fecaca;
            font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', monospace;
            font-size: 14px;
            line-height: 1.5;
            max-width: 500px;
            text-align: left;
            white-space: pre-wrap;
            overflow-x: auto;
          }
          .error strong { display: block; margin-bottom: 8px; color: #991b1b; }
          ${cssCode}
        </style>
      </head>
      <body>
        <div id="root" class="preview-container"></div>
        <script type="text/javascript">
          window.onload = function() {
            try {
              const rootElement = document.getElementById('root');
              
              // 0. Auto-HEAL heavily corrupted historical JSON payloads natively:
              let rawString = \`${jsxCode.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`;
              const fences = String.fromCharCode(96).repeat(3);
              if (rawString.includes(fences + 'json') || rawString.trim().startsWith('{')) {
                try {
                  const match = rawString.match(/"jsx"\\s*:\\s*"(.*?)"(?:\\s*,|\\s*\\}$)/s);
                  if (match && match[1]) {
                    rawString = match[1].replace(/\\\\n/g, '\\n').replace(/\\\\"/g, '"');
                  }
                } catch(e) {}
              }
              
              const mdRegex = new RegExp(fences + '(?:jsx|tsx|javascript|js)\\\\n', 'g');
              const mdEndRegex = new RegExp(fences + '\\\\n?', 'g');
              rawString = rawString.replace(mdRegex, '').replace(mdEndRegex, '').trim();

              let code = rawString;
              const targetName = '${componentName}';
              
              // 1. Force Export or Wrap if AI forgot to include it
              if (!code.includes('export ')) {
                const match = code.match(/(?:function|const|let|var)\\s+([A-Z]\\w+)/);
                if (match) {
                  code += '\\n\\nexport default ' + match[1] + ';';
                } else {
                  // Raw JSX fallback: extract any imports and wrap the rest
                  let imports = '';
                  code = code.replace(/import\\s+.*?;?\\n/g, function(m) {
                    imports += m;
                    return '';
                  });
                  code = imports + '\\n\\nexport default function ' + targetName + '() {\\n  return (\\n    <React.Fragment>\\n' + code + '\\n    </React.Fragment>\\n  );\\n}';
                }
              }

              // 2. Define mock CommonJS environment
              window.exports = {};
              window.module = { exports: window.exports };
              
              // Universal sinkhole proxy for PropTypes to handle infinite chaining like PropTypes.shape().isRequired
              const ptProxy = new Proxy(function() { return ptProxy; }, { 
                get: function(target, prop) { 
                  if (prop === '__esModule') return true;
                  return ptProxy; 
                } 
              });
              
              // Fallback for when AI forgets to import PropTypes but still uses it
              window.PropTypes = ptProxy;
              
              window.require = function(moduleName) {
                if (moduleName === 'react') return window.React;
                if (moduleName === 'react-dom') return window.ReactDOM;
                
                // Polyfill 'prop-types' so the component doesn't crash if it defines prop validation
                if (moduleName === 'prop-types') return ptProxy;
                
                // Return a proxy dummy component for any unknown imports (e.g. lucide-react)
                return new Proxy({}, {
                  get: function(target, prop) {
                    if (prop === '__esModule') return true;
                    return function Dummy() {
                      return window.React.createElement(
                        'span', 
                        { style: { padding: '2px 4px', background: '#fee2e2', color: '#991b1b', border: '1px dashed #fca5a5', borderRadius: '4px', fontSize: '11px' } }, 
                        '[' + moduleName + (prop !== 'default' ? '.' + prop.toString() : '') + ']'
                      );
                    };
                  }
                });
              };
              
              let attempts = 0;
              const maxAttempts = 15;
              
              function handleAutoHeal(error) {
                if (error.name === 'ReferenceError' && error.message.includes(' is not defined')) {
                  attempts++;
                  if (attempts > maxAttempts) {
                    document.getElementById('root').innerHTML = '<div class="error"><strong>Preview Error (Unresolvable):</strong><br>' + error.message + '<br><br>The AI failed to include necessary imports. Download the code to fix manually.</div>';
                    return;
                  }
                  
                  const varName = error.message.split(' ')[0].replace(/['"]/g, '');
                  console.warn('Auto-healing undefined reference:', varName);
                  
                  // Inject a dummy component placeholder
                  const injection = \`\\nconst \${varName} = function(props) { 
                    return window.React.createElement(
                      "span", 
                      { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "2px 6px", background: "#f1f5f9", color: "#64748b", border: "1px dashed #cbd5e1", borderRadius: "4px", fontSize: "12px", margin: "0 2px" } }, 
                      "[\${varName}]"
                    );
                  };\\n\`;
                  
                  code = injection + code;
                  
                  // Reset exports so we don't pollute across evals
                  window.exports = {};
                  window.module = { exports: window.exports };
                  
                  // Retry execution
                  setTimeout(tryExecuteAndRender, 0);
                  return true;
                }
                return false;
              }

              // Expose to window for ErrorBoundary
              window.__handleAutoHeal = handleAutoHeal;

              function tryExecuteAndRender() {
                try {
                  const transpiledCode = Babel.transform(code, { 
                    presets: ['react', 'env'] 
                  }).code;
                  
                  eval(transpiledCode);
                  
                  const ComponentToRender = window.module.exports.default || 
                                          window.exports.default || 
                                          window.exports[targetName] || 
                                          window.exports.Component ||
                                          window[targetName];

                  if (ComponentToRender && typeof ComponentToRender === 'function') {
                    // Inject AI-generated mock props
                    const componentProps = ${mockedPropsStr};
                    
                    // Error Boundary to catch render-phase crashes
                    class ErrorBoundary extends React.Component {
                      constructor(props) {
                        super(props);
                        this.state = { hasError: false, error: null };
                      }
                      componentDidCatch(error) {
                        // If it's a ReferenceError, attempt to auto-heal it instead of showing the error
                        const healed = window.__handleAutoHeal(error);
                        if (!healed) {
                          this.setState({ hasError: true, error: error });
                        }
                      }
                      render() {
                        if (this.state.hasError) {
                          return React.createElement('div', { className: 'error' }, 
                            React.createElement('strong', null, 'Component Render Error:'),
                            this.state.error.message,
                            React.createElement('br'), React.createElement('br'),
                            React.createElement('span', { style: { fontSize: '12px', color: '#b91c1c' } }, 
                              'The AI generated invalid React code (e.g. accessing undefined data).'
                            )
                          );
                        }
                        return this.props.children;
                      }
                    }

                    // Render with ErrorBoundary and Props
                    ReactDOM.render(
                      React.createElement(ErrorBoundary, null, 
                        React.createElement(ComponentToRender, componentProps)
                      ), 
                      rootElement
                    );
                  } else {
                    const availableExports = Object.keys(window.exports).filter(function(k) { return k !== '__esModule'; }).join(', ');
                    rootElement.innerHTML = '<div class="error"><strong>Preview Notice:</strong><br>No renderable component found.<br><br>Available exports: ' + (availableExports || 'None') + '<br><br>Make sure your main component is exported.</div>';
                  }
                } catch (error) {
                  // AUTO-HEALER LOGIC (Execution Phase)
                  const healed = handleAutoHeal(error);
                  if (!healed) {
                    document.getElementById('root').innerHTML = '<div class="error"><strong>Preview Error:</strong><br>' + error.message + '</div>';
                  }
                }
              }
              
              // Kick off the first execution attempt
              tryExecuteAndRender();

            } catch (fatalError) {
              document.getElementById('root').innerHTML = '<div class="error"><strong>Fatal Execution Error:</strong><br>' + fatalError.message + '</div>';
            }
          };
        </script>
      </body>
      </html>
    `;
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Eye size={16} />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[96vw] w-full h-[90vh] bg-slate-950/85 backdrop-blur-3xl border-white/10 shadow-2xl p-0 overflow-hidden rounded-2xl flex flex-col">
        <DialogHeader className="px-6 py-5 border-b border-white/10 bg-slate-900/40 relative z-10 flex-none">
          <DialogTitle className="text-white text-xl font-medium tracking-tight">
            Component v{component.version}
            <span className="ml-3 text-xs px-2 py-1 bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20 font-medium">Ready</span>
          </DialogTitle>
          <p className="text-slate-400 text-sm mt-1.5 font-light">
            "{component.generationPrompt || 'Generated Component'}"
          </p>
        </DialogHeader>

        <div className="flex flex-col lg:flex-row flex-1 p-5 gap-6 overflow-hidden bg-gradient-to-b from-transparent to-slate-950/50 relative z-0">
          <div className="w-full lg:w-2/3 flex flex-col min-w-0 flex-1 lg:flex-none overflow-hidden">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'jsx' | 'css')} className="flex-1 flex flex-col h-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3 flex-none">
                <TabsList className="bg-slate-900/60 border border-white/5 p-1 rounded-lg shadow-inner h-auto self-start sm:self-auto">
                  <TabsTrigger value="jsx" className="text-slate-300 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-sm px-4 py-1.5 rounded-md transition-all font-medium text-xs">
                    <Code size={14} className="mr-2 opacity-70" /> JSX
                  </TabsTrigger>
                  <TabsTrigger value="css" className="text-slate-300 data-[state=active]:bg-slate-800 data-[state=active]:text-white data-[state=active]:shadow-sm px-4 py-1.5 rounded-md transition-all font-medium text-xs">
                    <Code size={14} className="mr-2 opacity-70" /> CSS
                  </TabsTrigger>
                </TabsList>
                <div className="flex bg-slate-900/60 p-1 rounded-lg border border-white/5 shadow-inner overflow-hidden shrink-0">
                  {previousComponent && (
                    <Button size="sm" variant="ghost" className={`h-8 px-2 sm:px-3 transition-all font-medium rounded-md shrink-0 ${isDiffMode ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`} onClick={() => setIsDiffMode(!isDiffMode)}>
                      <GitCompare size={14} className="sm:mr-1.5" /> <span className="hidden sm:inline text-xs">Diff</span>
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="h-8 px-2 sm:px-3 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-all font-medium rounded-md shrink-0" onClick={handleFormatCode}>
                    <Wand2 size={14} className="sm:mr-1.5" /> <span className="hidden sm:inline text-xs">Format</span>
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 px-2 sm:px-3 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-medium rounded-md shrink-0" onClick={() => handleCopyCode(activeTab === 'jsx' ? localJsx : localCss || '', activeTab.toUpperCase())}>
                    <Copy size={14} className="sm:mr-1.5" /> <span className="hidden sm:inline text-xs">Copy</span>
                  </Button>
                  <div className="w-px h-5 bg-white/10 mx-1 my-auto shrink-0 hidden sm:block"></div>
                  <Button size="sm" className="h-8 px-2 sm:px-4 bg-blue-600 text-white hover:bg-blue-500 transition-all font-medium shadow-[0_0_15px_rgba(37,99,235,0.2)] rounded-md shrink-0 sm:ml-1 border-0" onClick={() => handleDownload(activeTab === 'jsx' ? localJsx : localCss || '', 'component-v' + component.version + '.' + activeTab)}>
                    <Download size={14} className="sm:mr-1.5" /> <span className="hidden sm:inline text-xs">Download</span>
                  </Button>
                </div>
              </div>
              <TabsContent value="jsx" className="flex-1 m-0 h-full overflow-hidden">
                <div className="bg-[#0b0f19] rounded-xl border border-white/5 h-full flex flex-col pt-3 shadow-inner relative group">
                  <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
                  <div className="flex-1 overflow-hidden">
                    {isDiffMode && previousComponent ? (
                      <DiffEditor
                        height="100%"
                        language="javascript"
                        theme="vs-dark"
                        original={previousComponent.jsx || ''}
                        modified={localJsx}
                        options={{ readOnly: true, minimap: { enabled: false } }}
                      />
                    ) : (
                      <Editor
                        height="100%"
                        language="javascript"
                        theme="vs-dark"
                        value={localJsx}
                        onChange={(val) => setLocalJsx(val || '')}
                        options={{ minimap: { enabled: false }, formatOnPaste: true }}
                      />
                    )}
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="css" className="flex-1 m-0 h-full overflow-hidden">
                <div className="bg-[#0b0f19] rounded-xl border border-white/5 h-full flex flex-col pt-3 shadow-inner relative group">
                  <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
                  <div className="flex-1 overflow-hidden">
                    {isDiffMode && previousComponent ? (
                      <DiffEditor
                        height="100%"
                        language="css"
                        theme="vs-dark"
                        original={previousComponent.css || ''}
                        modified={localCss}
                        options={{ readOnly: true, minimap: { enabled: false } }}
                      />
                    ) : (
                      <Editor
                        height="100%"
                        language="css"
                        theme="vs-dark"
                        value={localCss}
                        onChange={(val) => setLocalCss(val || '')}
                        options={{ minimap: { enabled: false }, formatOnPaste: true }}
                      />
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* =====================================================
              FULLSCREEN PORTAL
              Uses createPortal → renders to document.body
              Completely escapes Dialog's CSS stacking context
          ===================================================== */}
          {isFullScreen && isMounted && createPortal(
            <div style={{
              position: 'fixed', inset: 0, zIndex: 99999,
              background: '#070714',
              display: 'flex', flexDirection: 'column'
            }}>
              {/* Fullscreen Toolbar */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 20px', flexShrink: 0,
                background: 'rgba(10,10,28,0.95)',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: '#34d399',
                    boxShadow: '0 0 8px rgba(52,211,153,0.9)',
                    flexShrink: 0, display: 'block'
                  }}></span>
                  <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>
                    Live Preview — Full Screen
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* Viewport Toggle */}
                  <div style={{
                    display: 'flex', borderRadius: 8, overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(255,255,255,0.04)'
                  }}>
                    <button
                      onClick={() => setPreviewMode('desktop')}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '6px 14px', fontSize: 12, fontWeight: 600,
                        border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                        background: previewMode === 'desktop' ? '#4f46e5' : 'transparent',
                        color: previewMode === 'desktop' ? '#fff' : '#64748b'
                      }}
                    >
                      <Monitor size={13} /> Desktop
                    </button>
                    <div style={{ width: 1, background: 'rgba(255,255,255,0.06)' }}></div>
                    <button
                      onClick={() => setPreviewMode('mobile')}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '6px 14px', fontSize: 12, fontWeight: 600,
                        border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                        background: previewMode === 'mobile' ? '#4f46e5' : 'transparent',
                        color: previewMode === 'mobile' ? '#fff' : '#64748b'
                      }}
                    >
                      <Smartphone size={13} /> Mobile
                    </button>
                  </div>

                  {/* Exit Button */}
                  <button
                    onClick={() => setIsFullScreen(false)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '6px 16px', fontSize: 12, fontWeight: 600,
                      border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8,
                      background: 'rgba(239,68,68,0.12)', color: '#f87171',
                      cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    <Eye size={13} /> Exit Full Screen
                  </button>
                </div>
              </div>

              {/* Fullscreen Canvas — fully scrollable */}
              <div style={{
                flex: 1, overflow: 'auto',
                background: 'radial-gradient(ellipse at 20% 20%, rgba(124,58,237,0.08) 0%, transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(6,182,212,0.06) 0%, transparent 50%), #070714',
                display: 'flex',
                justifyContent: 'center',
                alignItems: previewMode === 'mobile' ? 'center' : 'flex-start',
                padding: previewMode === 'mobile' ? '32px 0' : 0
              }}>
                <div 
                  className="relative overflow-hidden transition-all duration-500 ease-in-out"
                  style={{
                    width: '100%',
                    height: '100%',
                    maxWidth: previewMode === 'mobile' ? 390 : 3000,
                    maxHeight: previewMode === 'mobile' ? 844 : 3000,
                    minHeight: previewMode === 'desktop' ? '100vh' : undefined,
                    flexShrink: 0,
                    borderRadius: previewMode === 'mobile' ? 48 : 0,
                    border: previewMode === 'mobile' ? '12px solid rgba(30,27,75,0.9)' : 'none',
                    boxShadow: previewMode === 'mobile' ? '0 0 0 1px rgba(124,58,237,0.2), 0 24px 80px rgba(0,0,0,0.7)' : 'none',
                  }}
                >
                  {/* Notch (only visible on mobile scaling) */}
                  <div style={{
                    position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
                    width: 80, height: 24, background: '#0a0a1a',
                    borderBottomLeftRadius: 16, borderBottomRightRadius: 16, zIndex: 10,
                    opacity: previewMode === 'mobile' ? 1 : 0,
                    transition: 'opacity 0.3s ease-in-out'
                  }}></div>
                  <iframe
                    srcDoc={createPreviewContent()}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', transition: 'all 0.3s' }}
                    sandbox="allow-scripts allow-same-origin"
                    title="Preview Fullscreen Mode"
                  />
                </div>
              </div>
            </div>,
            document.body
          )}

          {/* =====================================================
              LIVE PREVIEW PANEL (right column)
          ===================================================== */}
          <div className="w-full lg:w-1/3 flex flex-col min-w-0 h-[400px] lg:h-full flex-none lg:flex-1 gap-3 overflow-hidden">

            {/* Preview Card */}
            <div className="flex flex-col flex-1 min-h-0 rounded-xl overflow-hidden border border-white/8 shadow-2xl" style={{background: 'rgba(8,8,24,0.95)'}}>

              {/* Row 1: Title */}
              <div className="flex items-center gap-2 px-3 py-2 flex-none" style={{borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(12,12,30,0.9)'}}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-none animate-pulse" style={{boxShadow: '0 0 6px rgba(52,211,153,0.9)'}}></span>
                <span className="text-white/75 font-semibold text-[11px] tracking-wider">LIVE PREVIEW</span>
                <span className="ml-auto text-[9px] text-slate-600 font-mono">{previewMode === 'mobile' ? '375px' : '100%'}</span>
              </div>

              {/* Row 2: Controls — viewport (icon only) + Full Screen (flex-1) */}
              <div className="flex items-center gap-2 px-2 py-1.5 flex-none" style={{borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(12,12,30,0.9)'}}>
                {/* Icon-only viewport toggle — keeps width minimal so Full Screen gets space */}
                <div className="flex rounded-md overflow-hidden flex-none" style={{border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.04)'}}>
                  <button
                    onClick={() => setPreviewMode('desktop')}
                    title="Desktop"
                    className="flex items-center justify-center transition-all duration-200"
                    style={{
                      width: 30, height: 26, border: 'none', cursor: 'pointer',
                      background: previewMode === 'desktop' ? '#4f46e5' : 'transparent',
                      color: previewMode === 'desktop' ? '#fff' : '#64748b'
                    }}
                  >
                    <Monitor size={12} strokeWidth={2} />
                  </button>
                  <div style={{width: 1, background: 'rgba(255,255,255,0.06)', alignSelf: 'stretch'}}></div>
                  <button
                    onClick={() => setPreviewMode('mobile')}
                    title="Mobile"
                    className="flex items-center justify-center transition-all duration-200"
                    style={{
                      width: 30, height: 26, border: 'none', cursor: 'pointer',
                      background: previewMode === 'mobile' ? '#4f46e5' : 'transparent',
                      color: previewMode === 'mobile' ? '#fff' : '#64748b'
                    }}
                  >
                    <Smartphone size={12} strokeWidth={2} />
                  </button>
                </div>

                {/* Full Screen — stretches to fill all remaining space */}
                <button
                  onClick={() => setIsFullScreen(true)}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-md text-white font-bold transition-all hover:brightness-110 active:scale-[0.97]"
                  style={{
                    height: 26, fontSize: 11,
                    background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                    boxShadow: '0 0 14px rgba(124,58,237,0.4)',
                    border: '1px solid rgba(167,139,250,0.2)'
                  }}
                >
                  <Eye size={11} strokeWidth={2.5} />
                  Full Screen
                </button>
              </div>

              {/* Preview Canvas — scrollable */}
              <div
                className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
                style={{
                  background: 'radial-gradient(ellipse at 25% 20%, rgba(124,58,237,0.08) 0%, transparent 55%), radial-gradient(ellipse at 75% 80%, rgba(6,182,212,0.05) 0%, transparent 55%), #07070f'
                }}
              >
                <div className="w-full min-h-full flex justify-center items-start py-5">
                  <div
                    className="relative overflow-hidden transition-all duration-500 ease-in-out"
                    style={{
                      width: '100%',
                      height: '100%',
                      maxWidth: previewMode === 'mobile' ? 300 : 3000,
                      maxHeight: previewMode === 'mobile' ? 600 : 3000,
                      minHeight: previewMode === 'desktop' ? '500px' : undefined,
                      borderRadius: previewMode === 'mobile' ? '2rem' : '0.5rem',
                      border: previewMode === 'mobile' ? '8px solid rgba(30,27,75,0.95)' : '1px solid transparent',
                      boxShadow: previewMode === 'mobile' 
                        ? '0 0 0 1px rgba(124,58,237,0.25), 0 20px 60px rgba(0,0,0,0.7), 0 0 30px rgba(124,58,237,0.1)' 
                        : 'none',
                      margin: previewMode === 'desktop' ? '0 12px' : '0'
                    }}
                  >
                    {/* Mobile Notch (Fades in/out) */}
                    <div 
                      className="absolute top-0 left-1/2 -translate-x-1/2 z-10 transition-opacity duration-300" 
                      style={{
                        width: 64, height: 16, background: '#0a0a1a', 
                        borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
                        opacity: previewMode === 'mobile' ? 1 : 0,
                        pointerEvents: 'none'
                      }}>
                    </div>
                    
                    <iframe
                      id="preview-iframe"
                      srcDoc={createPreviewContent()}
                      className="absolute inset-0 w-full h-full border-0 transition-opacity duration-300"
                      sandbox="allow-scripts allow-same-origin"
                      allowFullScreen
                      title="Preview Mode"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Component Specs Card */}
            <div className="flex-none rounded-xl p-4 border border-white/8 relative overflow-hidden" style={{background: 'rgba(8,8,24,0.9)'}}>
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full blur-2xl pointer-events-none" style={{background: 'rgba(124,58,237,0.08)'}}></div>
              <h4 className="text-[10px] font-bold text-slate-500 tracking-[0.12em] uppercase mb-3">Component Specs</h4>
              <div className="space-y-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-600 uppercase tracking-wider">Created</span>
                  <span className="text-slate-300 font-mono text-[10px]">{new Date(component.createdAt).toLocaleString()}</span>
                </div>
                <div className="h-px" style={{background: 'rgba(255,255,255,0.04)'}}></div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-slate-600 uppercase tracking-wider">Model Engine</span>
                  <span className="text-[10px] font-mono text-purple-300 truncate block w-full px-2 py-0.5 rounded" style={{background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.15)'}}>{component.metadata?.model || 'versatile'}</span>
                </div>
                <div className="h-px" style={{background: 'rgba(255,255,255,0.04)'}}></div>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-600 uppercase tracking-wider">Tokens Used</span>
                  <span className="text-emerald-400 font-mono text-[11px] font-bold">{component.metadata?.tokens || '—'}<span className="text-slate-700 text-[9px] ml-1">tkns</span></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
