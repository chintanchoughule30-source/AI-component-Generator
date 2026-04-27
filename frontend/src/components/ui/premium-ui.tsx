import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { Highlight, themes } from 'prism-react-renderer';

export function MeshGradient() {
  return (
    <div className="fixed inset-0 min-h-screen w-full -z-10 overflow-hidden bg-slate-950">
      {/* Deep blue/purple glowing orb */}
      <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-600/30 blur-[120px] animate-pulse" />
      {/* Indigo glowing orb */}
      <div className="absolute top-[20%] right-[0%] w-[40%] h-[40%] rounded-full bg-indigo-600/20 blur-[100px]" />
      {/* Purple glowing orb */}
      <div className="absolute -bottom-[20%] left-[20%] w-[60%] h-[60%] rounded-full bg-purple-600/20 blur-[120px]" />
      
      {/* Subtle grid pattern overlay for texture */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNikiLz48L3N2Zz4=')] opacity-50" />
    </div>
  );
}

export function GlassCard({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl ${className}`}>
      {children}
    </div>
  );
}

export function CodeSkeletonLoader() {
  return (
    <div className="flex flex-col gap-3 w-full p-4 bg-slate-900/50 backdrop-blur-md rounded-xl border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <motion.div 
          animate={{ opacity: [0.3, 1, 0.3] }} 
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
          className="h-3 w-3 rounded-full bg-blue-500" 
        />
        <span className="text-xs text-slate-400 font-mono tracking-wider">GENERATING_CODE_MOCKUP...</span>
      </div>
      
      {/* Code lines */}
      <motion.div 
        initial={{ width: 0 }} 
        animate={{ width: "80%" }} 
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-4 bg-slate-700/50 rounded"
      />
      
      <div className="pl-4 flex flex-col gap-2">
        <motion.div 
          initial={{ width: 0 }} 
          animate={{ width: "90%" }} 
          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
          className="h-4 bg-slate-700/50 rounded"
        />
        <motion.div 
          initial={{ width: 0 }} 
          animate={{ width: "60%" }} 
          transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          className="h-4 bg-slate-700/50 rounded"
        />
        <motion.div 
          initial={{ width: 0 }} 
          animate={{ width: "75%" }} 
          transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
          className="h-4 bg-slate-700/50 rounded"
        />
      </div>
      
      <motion.div 
        initial={{ width: 0 }} 
        animate={{ width: "40%" }} 
        transition={{ duration: 0.5, delay: 0.6, ease: "easeOut" }}
        className="h-4 bg-slate-700/50 rounded"
      />
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      components={{
        code({ node, className, children, ...props }: any) {
          const match = /language-(\w+)/.exec(className || '');
          const isInline = !match && !className?.includes('language-');
          const strChildren = String(children).replace(/\n$/, '');
          
          if (isInline) {
            return (
              <code className="bg-slate-800/80 px-1.5 py-0.5 rounded text-blue-300 font-mono text-xs" {...props}>
                {children}
              </code>
            );
          }
          
          const language = match ? match[1] : 'javascript';
          
          return (
            <div className="relative mt-4 mb-4 rounded-xl overflow-hidden shadow-2xl border border-white/10 group">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-white/10">
                <span className="text-xs font-mono text-slate-400">{language}</span>
                <button 
                  onClick={() => navigator.clipboard.writeText(strChildren)}
                  className="text-xs text-slate-500 hover:text-white transition-colors"
                >
                  Copy
                </button>
              </div>
              <Highlight
                theme={themes.vsDark}
                code={strChildren}
                language={language}
              >
                {({ className, style, tokens, getLineProps, getTokenProps }) => (
                  <pre 
                    className={`${className} p-4 text-xs font-mono overflow-x-auto`} 
                    style={{ ...style, backgroundColor: '#0f172a' }} // Tailwind slate-900
                  >
                    {tokens.map((line, i) => (
                      <div key={i} {...getLineProps({ line })}>
                        <span className="inline-block w-6 select-none opacity-30 text-right mr-4">{i + 1}</span>
                        {line.map((token, key) => (
                          <span key={key} {...getTokenProps({ token })} />
                        ))}
                      </div>
                    ))}
                  </pre>
                )}
              </Highlight>
            </div>
          );
        }
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
