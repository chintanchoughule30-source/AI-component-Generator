'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSessionStore } from '@/store';
import { sessionService } from '@/services/sessions';
import { aiService } from '@/services/ai';
import { Session, ChatMessage } from '@/types';
import { 
  ArrowLeft, 
  Send, 
  Bot, 
  User, 
  Code,
  Download,
  Eye,
  Loader2,
  ImageIcon,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import ComponentViewer from '@/components/preview/ComponentViewer';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { motion, AnimatePresence } from 'framer-motion';
import { CodeSkeletonLoader, MarkdownMessage } from '@/components/ui/premium-ui';

export default function SessionChatPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;
  const { currentSession, setCurrentSession } = useSessionStore();
  
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageAttachment, setImageAttachment] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadSession = async () => {
    try {
      setIsLoading(true);
      const response = await sessionService.getSession(sessionId);
      
      if (response.success && response.data) {
        setSession(response.data.session);
        setCurrentSession(response.data.session);
        setMessages(response.data.session.messages || []);
      } else {
        toast.error('Session not found');
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Failed to load session:', error);
      toast.error('Failed to load session');
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 20 * 1024 * 1024) {
        toast.error('Image is too large. Max 20MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageAttachment(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !imageAttachment) || isSending || isGenerating) return;

    const currentImage = imageAttachment;
    setImageAttachment(null);

    const userMessage: ChatMessage = {
      _id: Date.now().toString(),
      role: 'user',
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      metadata: currentImage ? { image: currentImage } : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsSending(true);

    try {
      // Send directly to AI chat service - it will handle message storage
      const chatResponse = await aiService.chat(userMessage.content, sessionId, session?.settings?.model || 'gemini-pro', currentImage || undefined);
      
      if (chatResponse.success && chatResponse.data) {
        const assistantMessage: ChatMessage = {
          _id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: chatResponse.data.message,
          timestamp: new Date().toISOString(),
        };

        setMessages(prev => [...prev, assistantMessage]);
        
        // Check if the message indicates component generation
        const shouldGenerateComponent = userMessage.content.toLowerCase().includes('generate') || 
                                      userMessage.content.toLowerCase().includes('create') ||
                                      userMessage.content.toLowerCase().includes('build');
        
        if (shouldGenerateComponent) {
          setIsGenerating(true);
          try {
            const componentResponse = await aiService.generateComponent({
              sessionId,
              prompt: userMessage.content,
              model: session?.settings?.model || 'gemini-pro',
              image: currentImage || undefined,
            });

            if (componentResponse.success && componentResponse.data) {
              const componentMessage: ChatMessage = {
                _id: (Date.now() + 2).toString(),
                role: 'assistant',
                content: `Component generated successfully! Created version ${componentResponse.data.version}.`,
                timestamp: new Date().toISOString(),
              };

              setMessages(prev => [...prev, componentMessage]);
              
              // Reload session to get updated components
              await loadSession();
              
              toast.success('Component generated successfully!');
            }
          } catch (componentError) {
            console.error('Component generation failed:', componentError);
            toast.error('Failed to generate component');
          } finally {
            setIsGenerating(false);
          }
        }
        
      } else {
        throw new Error(chatResponse.message || 'Failed to get AI response');
      }
    } catch (error: any) {
      console.error('Failed to send message:', error);
      
      // Handle rate limit errors
      if (error?.response?.status === 429) {
        toast.error('Groq Rate Limit: Maximum 30 requests per minute. Please wait a moment before trying again.');
      } else {
        toast.error(error.response?.data?.message || error.message || 'Failed to send message');
      }
      
      // Remove the user message on error
      setMessages(prev => prev.filter(msg => msg._id !== userMessage._id));
    } finally {
      setIsSending(false);
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" />
          <p className="text-slate-400">Loading chat...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-slate-400 mb-4">Session not found</p>
          <Button onClick={() => router.push('/dashboard')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-slate-700">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(`/dashboard/session/${sessionId}`)}
        >
          <ArrowLeft size={18} />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">
            {session.title || 'Untitled Session'}
          </h1>
          <p className="text-sm text-slate-400">
            {session.components?.length || 0} components generated
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push(`/dashboard/session/${sessionId}`)}
        >
          <Eye size={16} className="mr-2" />
          View Components
        </Button>
      </div>

      {/* Chat Messages and Components Sidebar using Resizable Panels */}
      <div className="flex-1 p-4 pb-0 h-full overflow-hidden">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={70} minSize={40} className="flex flex-col pr-2">
            <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 px-4 h-full">
                  <Bot className="h-14 w-14 text-blue-500 mx-auto mb-4 opacity-80" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    What would you like to build?
                  </h3>
                  <p className="text-sm text-slate-400 max-w-md mx-auto text-center mb-6">
                    Describe your component in detail, or select one of the quick start templates below.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl px-4">
                    {[
                      { icon: '🚀', title: 'Landing Page Hero', prompt: 'Create a modern landing page hero section with a bold headline, a gradient call-to-action button, and a placeholder for an illustration. Use a dark theme.' },
                      { icon: '🔐', title: 'Authentication Form', prompt: 'Design a sleek login and sign-up modal with email/password fields, social login buttons (Google/GitHub), and a "forgot password" link.' },
                      { icon: '📊', title: 'Analytics Dashboard', prompt: 'Build an admin dashboard overview with 3 summary stat cards (Revenue, Users, Traffic) and a larger blank placeholder area for a line chart.' },
                      { icon: '💳', title: 'SaaS Pricing Tiers', prompt: 'Create a responsive 3-tier pricing table (Basic, Pro, Enterprise). Highlight the "Pro" tier with a distinct border and ribbon. Include feature checkmarks.' }
                    ].map((template, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => {
                          setNewMessage(template.prompt);
                          setTimeout(() => { if (textareaRef.current) textareaRef.current.focus(); }, 10);
                        }}
                        className="bg-[#121226]/40 border border-white/5 hover:border-violet-500/40 hover:bg-[#121226]/80 px-4 py-4 rounded-[16px] cursor-pointer transition-all duration-300 hover:shadow-[0_8px_30px_rgba(139,92,246,0.15)] hover:-translate-y-0.5 group text-left"
                      >
                        <div className="text-xl mb-1 group-hover:scale-110 transition-transform origin-left">{template.icon}</div>
                        <h4 className="text-white font-medium mb-1 text-sm">{template.title}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2">{template.prompt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.div
                      key={message._id}
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className={`flex gap-3 ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Bot size={16} className="text-white" />
                          </div>
                        </div>
                      )}
                      
                      <div
                        className={`max-w-[75%] p-4 rounded-[20px] ${
                          message.role === 'user'
                            ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_8px_24px_rgba(37,99,235,0.25)] rounded-tr-[4px] border border-blue-500/30'
                            : 'bg-[#121226]/90 backdrop-blur-xl text-slate-100 border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)] rounded-tl-[4px]'
                        }`}
                      >
                        <div className="text-[15px] leading-relaxed font-medium whitespace-pre-wrap tracking-wide">
                          {message.metadata?.image && (
                            <div className="mb-3">
                              <img src={message.metadata.image} alt="User Upload" className="max-w-[200px] rounded-lg border border-white/10 shadow-md" />
                            </div>
                          )}
                          <MarkdownMessage content={message.content} />
                        </div>
                        <div className="text-xs opacity-50 mt-2">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </div>
                      </div>

                      {message.role === 'user' && (
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-slate-700/80 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center shadow-lg">
                            <User size={16} className="text-white" />
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
              
              {(isSending || isGenerating) && (
                <div className="flex gap-3 justify-start">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <Bot size={16} className="text-white" />
                    </div>
                  </div>
                  <div className="w-full max-w-[70%]">
                    {isGenerating ? (
                      <CodeSkeletonLoader />
                    ) : (
                      <div className="bg-[#121226]/90 backdrop-blur-xl text-slate-100 border border-white/[0.08] p-4 rounded-[20px] rounded-tl-[4px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] w-fit">
                        <div className="flex items-center gap-2">
                          <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                          >
                            <Loader2 className="h-4 w-4 text-blue-400" />
                          </motion.div>
                          <span className="text-sm text-slate-300">
                            Thinking...
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
                  <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Message Input */}
          <div className="pt-4 flex flex-col gap-2 pb-4">
            {imageAttachment && (
              <div className="relative w-24 h-24 rounded-lg border border-white/10 overflow-hidden group ml-12 shadow-lg">
                <img src={imageAttachment} alt="Attachment" className="object-cover w-full h-full" />
                <button 
                  onClick={() => setImageAttachment(null)}
                  className="absolute top-1 right-1 bg-black/60 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={12} className="text-white" />
                </button>
              </div>
            )}
            <div className="flex gap-2 items-end">
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleImageUpload} 
              />
              <Button 
                variant="outline"
                size="icon"
                className="mb-1 flex-shrink-0 bg-slate-800/80 backdrop-blur-sm border-white/10 text-slate-300 hover:text-white"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSending || isGenerating}
              >
                <ImageIcon size={18} />
              </Button>
              <Textarea
                ref={textareaRef}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Describe the component you want to create (or attach a screenshot)..."
                className="flex-1 min-h-[60px] max-h-[120px] bg-slate-800/80 backdrop-blur-xl border border-white/10 !text-slate-100 placeholder:text-slate-500 font-medium resize-none shadow-inner rounded-xl"
                disabled={isSending || isGenerating}
              />
              <Button
                onClick={handleSendMessage}
                disabled={(!newMessage.trim() && !imageAttachment) || isSending || isGenerating}
                className="self-end mb-1 bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-500/20"
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
        </Panel>

        <PanelResizeHandle className="w-1.5 bg-white/5 hover:bg-blue-500/50 active:bg-blue-500 rounded-full transition-colors cursor-col-resize mx-2 h-[calc(100%-2rem)] self-center" />

        {/* Components Sidebar */}
        <Panel defaultSize={30} minSize={25} className="h-full pl-2">
          <Card className="bg-slate-900/40 backdrop-blur-xl border-white/10 shadow-2xl h-full flex flex-col mb-4">
            <CardHeader className="border-b border-white/5 pb-3">
              <CardTitle className="flex items-center gap-2 text-white text-sm">
                <Code size={16} />
                Generated Components ({session.components?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
              <ScrollArea className="h-full w-full p-4">
                <div className="space-y-3">
                  {session.components && session.components.length > 0 ? (
                    session.components.map((component, index) => (
                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        key={component._id || index}
                        className="p-3 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 transition-colors border border-white/10 shadow-lg"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-white text-sm">
                            v{component.version}
                          </h4>
                          <div className="flex gap-1">
                            <ComponentViewer 
                              component={component} 
                              sessionId={sessionId} 
                              previousComponent={session.components?.find(c => c.version === component.version - 1)} 
                            />
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                const blob = new Blob([component.jsx], { type: 'text/plain' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `component-v${component.version}.jsx`;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                                URL.revokeObjectURL(url);
                                toast.success('Component downloaded!');
                              }}
                            >
                              <Download size={14} />
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-400 mb-2">
                          {component.generationPrompt?.substring(0, 100)}...
                        </p>
                        <div className="text-xs text-slate-500 font-mono">
                          {new Date(component.createdAt).toLocaleDateString()}
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-full pt-10">
                      <p className="text-slate-400 text-center text-sm opacity-50">
                        No components yet. <br/>Start chatting!
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </Panel>
      </PanelGroup>
    </div>
    </div>
  );
}
