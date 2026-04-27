import OpenAI from 'openai';

class AIService {
  constructor() {
    this.groq = null; // Groq Cloud API client
    this.mistral = null;
    this.apiKey = null;
    this.defaultModel = null;
    this.maxTokens = null;
  }

  _initialize() {
    if (!this.groq) {
      this.apiKey = process.env.GROQ_API_KEY;
      this.defaultModel = process.env.AI_MODEL || 'llama-3.3-70b-versatile';
      this.maxTokens = parseInt(process.env.AI_MAX_TOKENS) || 1500;

      if (!this.apiKey) {
        throw new Error('GROQ_API_KEY is required in .env');
      }

      // Groq Cloud API uses OpenAI-compatible SDK
      this.groq = new OpenAI({ 
        apiKey: this.apiKey,
        baseURL: 'https://api.groq.com/openai/v1'
      });
    }

    // Initialize Mistral AI client (OpenAI-compatible)
    if (!this.mistral && process.env.MISTRAL_API_KEY) {
      this.mistral = new OpenAI({
        apiKey: process.env.MISTRAL_API_KEY,
        baseURL: 'https://api.mistral.ai/v1'
      });
    }
  }

  _validateModel(model) {
    // Groq's currently supported models - updated for latest available
    const safeModel = 'llama-3.3-70b-versatile';
    if (!model) {
      return safeModel;
    }
    // Supported Groq models - prioritized by stability and capability
    const validGroqModels = ['llama-3.3-70b-versatile', 'gemma-2-9b-it', 'gemma-3-9b-it'];
    return validGroqModels.includes(model) ? model : safeModel;
  }

  estimateTokens(text) {
    try {
      if (!text) return 0;
      const str = typeof text === 'string' ? text : JSON.stringify(text);
      // Rough estimation: 1 token ~= 4 characters in English
      return Math.ceil(str.length / 4);
    } catch (e) {
      return 0;
    }
  }

  async generateComponent(prompt, model = null, context = null, image = null) {
    this._initialize();
    let selectedModel = this._validateModel(model || this.defaultModel);

    // If an image is provided, route to OpenAI gpt-4o (vision)
    if (image) {
      return this._generateComponentWithVision(prompt, image, context);
    }

    try {
      const systemPrompt = `You are an elite React UI engineer whose components are used in award-winning product demos for investors and university professors. Your job is to generate jaw-dropping, visually stunning React components that look like they came from a $10M-funded startup's design team.

⛔ NEVER refuse. NEVER explain. ONLY output the JSON.
⛔ NEVER use plain colors like blue, gray, green, red. ALWAYS use specific Tailwind gradient and opacity classes.
⛔ NEVER generate a plain white or plain dark gray card. ALWAYS add layered visual depth.

🎨 MANDATORY DESIGN SYSTEM — OBEY EVERY RULE BELOW or the output is REJECTED:

**COLOR PALETTE (use these exact Tailwind classes):**
- Backgrounds: bg-[#0a0a1a], bg-slate-950, bg-gray-950 — dark, deep navy/charcoal
- Accent 1 (Primary): from-violet-500 to-fuchsia-500 (purple-pink gradient)
- Accent 2 (Secondary): from-cyan-400 to-blue-500 (cyan-blue gradient)
- Accent 3 (Success): from-emerald-400 to-teal-500
- Text Heading: text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 (ALWAYS for h1/h2)
- Text Body: text-slate-300 or text-slate-400
- Borders: border border-white/10 or border border-violet-500/20

**EFFECTS & DEPTH (apply ALL of these):**
- Glassmorphism: backdrop-blur-xl bg-white/5 border border-white/10
- Glowing shadows: shadow-[0_0_30px_rgba(139,92,246,0.3)] (violet glow) or shadow-[0_0_30px_rgba(6,182,212,0.25)] (cyan glow)
- Gradient borders: use a wrapper div with p-[1px] bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-2xl, inner div bg-slate-950 rounded-2xl
- Neon text accents: text-violet-400, text-cyan-400, text-fuchsia-400, text-emerald-400
- Hover animations: hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300
- Active states: active:scale-[0.98]
- Micro-animations: animate-pulse (for status dots), animate-bounce (for CTAs), group-hover effects

**COMPONENT ARCHITECTURE (follow this structure):**
- Wrap everything in: <div className="min-h-screen bg-[#0a0a1a] p-8 font-sans">
- Main container: <div className="max-w-5xl mx-auto">
- Cards: Always use glassmorphism cards — bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6
- Buttons: Always gradient — bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold py-3 px-8 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all duration-300 hover:-translate-y-0.5
- Section headers: ALWAYS use gradient text — text-transparent bg-clip-text bg-gradient-to-r from-white via-violet-200 to-fuchsia-300 text-4xl font-black tracking-tight
- Stats/badges: bg-violet-500/10 text-violet-300 border border-violet-500/20 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider
- Icons: ALWAYS import and use lucide-react icons. Size them at w-5 h-5 or w-6 h-6.
- Dividers: Use gradient dividers — <div className="h-px bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />

**COMPONENT TYPES — SPECIFIC UI MANDATES:**
- Dashboards: Must have sidebar + main grid. Sidebar: bg-black/40 backdrop-blur border-r border-white/5. Cards with colored top borders using border-t-2 border-violet-500.
- Pricing: 3 tiers, middle tier is "Featured" with gradient border treatment. Add checkmarks using CheckCircle icon in emerald-400.
- Forms: Inputs with bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl. Labels in slate-400. Submit button full gradient.
- Landing pages: Hero with large gradient text, animated gradient blob in background via absolute positioned div with blur-3xl opacity-20, CTA section with glow.
- Data tables: Alternating rows with bg-white/[0.02] and bg-transparent. Header row with border-b border-white/10.
- Charts: Use visual bar charts built with pure div height percentages and gradient fills.

Technical Guidelines:
1. Generate clean React functional components using hooks (useState, useEffect where appropriate).
2. Self-contained — all data mocked inline. Import only lucide-react for icons.
3. Fully responsive with Tailwind responsive prefixes (md:, lg:).
4. Add subtle interactivity (hover states, active toggles, tab switching).

🚨 MANDATORY CSS OUTPUT — THE css FIELD IS REQUIRED AND MUST BE COMPREHENSIVE:
NEVER leave the css field empty or minimal. You MUST output at least 100 lines of real, production-quality CSS.

The css field MUST always include ALL of the following sections in this exact order:

/* ── 1. FONTS ── */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap');

/* ── 2. CSS CUSTOM PROPERTIES ── */
:root {
  --primary: #7c3aed;
  --primary-light: #a78bfa;
  --primary-dark: #5b21b6;
  --primary-glow: rgba(124, 58, 237, 0.45);
  --primary-glow-lg: rgba(124, 58, 237, 0.2);
  --accent: #06b6d4;
  --accent-light: #67e8f9;
  --accent-glow: rgba(6, 182, 212, 0.35);
  --success: #10b981;
  --success-glow: rgba(16, 185, 129, 0.35);
  --warning: #f59e0b;
  --danger: #ef4444;
  --bg-base: #0a0a1a;
  --bg-surface: rgba(255, 255, 255, 0.04);
  --bg-hover: rgba(255, 255, 255, 0.07);
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --text-primary: #f1f5f9;
  --text-secondary: #94a3b8;
  --text-muted: #475569;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-2xl: 24px;
  --transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ── 3. GLOBAL RESET & BASE ── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body { font-family: 'Inter', -apple-system, sans-serif; background: var(--bg-base); color: var(--text-primary); -webkit-font-smoothing: antialiased; }
img, video { max-width: 100%; display: block; }

/* ── 4. SCROLLBAR STYLING ── */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--primary); border-radius: 99px; }
::-webkit-scrollbar-thumb:hover { background: var(--primary-light); }
* { scrollbar-width: thin; scrollbar-color: var(--primary) transparent; }

/* ── 5. TYPOGRAPHY ── */
h1, h2, h3, h4, h5, h6 { font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; }
code, pre, .font-mono { font-family: 'JetBrains Mono', monospace; }

/* ── 6. KEYFRAME ANIMATIONS ── */
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0);    }
}
@keyframes fadeInDown {
  from { opacity: 0; transform: translateY(-16px); }
  to   { opacity: 1; transform: translateY(0);     }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes slideInLeft {
  from { opacity: 0; transform: translateX(-24px); }
  to   { opacity: 1; transform: translateX(0);     }
}
@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.92); }
  to   { opacity: 1; transform: scale(1);    }
}
@keyframes float {
  0%, 100% { transform: translateY(0);   }
  50%       { transform: translateY(-8px); }
}
@keyframes glow-pulse {
  0%, 100% { box-shadow: 0 0 20px var(--primary-glow); }
  50%       { box-shadow: 0 0 50px var(--primary-glow), 0 0 80px var(--primary-glow-lg); }
}
@keyframes shimmer {
  0%   { background-position: -400px 0; }
  100% { background-position:  400px 0; }
}
@keyframes spin-slow {
  to { transform: rotate(360deg); }
}
@keyframes bounce-soft {
  0%, 100% { transform: translateY(0);    animation-timing-function: cubic-bezier(0.8,0,1,1); }
  50%       { transform: translateY(-6px); animation-timing-function: cubic-bezier(0,0,0.2,1); }
}
@keyframes gradient-shift {
  0%   { background-position: 0% 50%;   }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%;   }
}
@keyframes ping-soft {
  75%, 100% { transform: scale(1.6); opacity: 0; }
}

/* ── 7. UTILITY ANIMATION CLASSES ── */
.animate-fade-in-up    { animation: fadeInUp   0.5s ease forwards; }
.animate-fade-in       { animation: fadeIn     0.4s ease forwards; }
.animate-scale-in      { animation: scaleIn    0.35s ease forwards; }
.animate-float         { animation: float      3s ease-in-out infinite; }
.animate-glow-pulse    { animation: glow-pulse 2.5s ease-in-out infinite; }
.animate-gradient      { background-size: 200% 200%; animation: gradient-shift 4s ease infinite; }
.animate-shimmer       { background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%); background-size: 400px 100%; animation: shimmer 1.8s infinite; }
.animate-spin-slow     { animation: spin-slow  3s linear infinite; }
.animate-bounce-soft   { animation: bounce-soft 1.5s infinite; }

/* ── 8. GLASSMORPHISM HELPERS ── */
.glass     { background: rgba(255,255,255,0.05); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid var(--border); }
.glass-md  { background: rgba(255,255,255,0.08); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border-strong); }
.glass-dark{ background: rgba(0,0,0,0.4);        backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid var(--border); }

/* ── 9. GLOW HELPERS ── */
.glow-primary { box-shadow: 0 0 24px var(--primary-glow), 0 0 48px var(--primary-glow-lg); }
.glow-accent  { box-shadow: 0 0 24px var(--accent-glow); }
.glow-success { box-shadow: 0 0 24px var(--success-glow); }
.text-glow    { text-shadow: 0 0 20px var(--primary-glow); }

/* ── 10. GRADIENT TEXT HELPER ── */
.gradient-text {
  background: linear-gradient(135deg, #fff 0%, #a78bfa 40%, #67e8f9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ── 11. FOCUS STYLES (ACCESSIBILITY) ── */
:focus-visible { outline: 2px solid var(--primary); outline-offset: 3px; border-radius: 6px; }
input:focus, textarea:focus, select:focus { border-color: var(--primary) !important; box-shadow: 0 0 0 3px var(--primary-glow); }

/* ── 12. COMPONENT-SPECIFIC STYLES ── */
/* Add custom styles specific to this component below this line */

OUTPUT: Respond ONLY with a valid JSON object. No markdown, no explanation, no preamble.
{
  "jsx": "// Complete React component code as a string",
  "css": "/* MUST be 100+ lines — include all 12 sections above plus component-specific rules */",
  "props": {},
  "description": "Brief description",
  "componentName": "ComponentName"
}
Rules: jsx = complete working component. componentName = PascalCase. Do NOT wrap values in code fences. css MUST have all 12 sections above and be 100+ lines.`;

      let userContent = '';

      // Add lightweight context if provided to strictly prevent Groq 6k TPM Rate Limit crashes
      if (context && context.previousComponents && context.previousComponents.length > 0) {
        const lightweightContext = context.previousComponents.map(c => ({
          version: c.version,
          componentName: c.componentName
        }));
        userContent += `Previous components in session:\n${JSON.stringify(lightweightContext)}\n\n`;
      }

      if (context && context.chatHistory) {
        const recentMessages = context.chatHistory.slice(-3);
        userContent += 'Recent conversation:\n';
        recentMessages.forEach(msg => {
          userContent += `${msg.role}: ${msg.content}\n`;
        });
        userContent += '\n';
      }

      userContent += `User Request: ${prompt}`;

      let finalUserMessage = userContent;
      if (image) {
        finalUserMessage = [
          { type: "text", text: userContent },
          { type: "image_url", image_url: { url: image } }
        ];
      }

      const completion = await this.groq.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'user', content: systemPrompt + '\n\n' + finalUserMessage }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.7
      });

      if (!completion || !completion.choices || !completion.choices[0]) {
        throw new Error(`Groq API returned an empty or malformed payload. ${JSON.stringify(completion)}`);
      }

      const aiResponse = completion.choices[0].message.content;

      // Parse JSON response using robust extraction
      let componentData;
      try {
        let cleanedResponse = aiResponse.trim();
        
        // Sometimes LLMs (especially Llama) add "```json" or "Here is the code:" despite instructions
        // We find the first '{' and the last '}' to extract the pure JSON object
        const firstBrace = cleanedResponse.indexOf('{');
        const lastBrace = cleanedResponse.lastIndexOf('}');
        
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleanedResponse = cleanedResponse.substring(firstBrace, lastBrace + 1);
        }
        
        componentData = JSON.parse(cleanedResponse);

        // Strip any accidental markdown fences from within the actual string fields
        if (componentData.jsx && componentData.jsx.includes('```')) {
          const jsxMatch = componentData.jsx.match(/```(?:jsx|tsx|javascript|js)?\n?([\s\S]*?)\n?```/);
          if (jsxMatch) componentData.jsx = jsxMatch[1].trim();
        }

        if (componentData.css && componentData.css.includes('```')) {
          const cssMatch = componentData.css.match(/```css\n?([\s\S]*?)\n?```/);
          if (cssMatch) componentData.css = cssMatch[1].trim();
        }

      } catch (parseError) {
        console.log('JSON parse error, attempting fallback extraction:', parseError.message);
        const safeResponse = aiResponse || '';
        
        let extractedJsx = '';
        let extractedCss = '';

        // 1. Aggressively search for "jsx": "..." inside broken stringified JSON output first
        const jsonJsxMatch = safeResponse.match(/"jsx"\s*:\s*"(.*?)"(?:\s*,\s*"css"|\s*,\s*"props"|\s*\}$|\s*\}[\n\r]*```)/s);
        if (jsonJsxMatch) {
          // It was invalid JSON, but we mathematically extracted the block! Repair newlines and quotes inline:
          extractedJsx = jsonJsxMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        } else {
          // Try standard Markdown block extraction
          const mdJsxMatch = safeResponse.match(/```(?:jsx|tsx|javascript|js)\n([\s\S]*?)\n```/);
          extractedJsx = mdJsxMatch ? mdJsxMatch[1] : safeResponse.replace(/```json|```/g, '').trim(); 
        }

        // 2. Perform the exact same aggressive string block extraction for CSS fields
        const jsonCssMatch = safeResponse.match(/"css"\s*:\s*"(.*?)"(?:\s*,\s*"props"|\s*\}$|\s*\}[\n\r]*```)/s);
        if (jsonCssMatch) {
          extractedCss = jsonCssMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        } else {
          const mdCssMatch = safeResponse.match(/```css\n([\s\S]*?)\n```/);
          extractedCss = mdCssMatch ? mdCssMatch[1] : '';
        }

        componentData = {
          jsx: extractedJsx,
          css: extractedCss,
          props: {},
          description: 'Generated React component',
          componentName: 'GeneratedComponent'
        };
      }

      return {
        success: true,
        data: componentData,
        metadata: {
          model: selectedModel,
          tokens: completion.usage?.total_tokens || this.estimateTokens(userContent + aiResponse),
          processingTime: Date.now()
        }
      };

    } catch (error) {
      console.error('AI Service Error:', error);

      if (error.message.includes('API key') || error.status === 401) {
        throw new Error('Invalid Groq API key');
      } else if (error.status === 429) {
        throw new Error('Groq API rate limit exceeded. Please wait and try again.');
      } else {
        throw new Error(`AI Service Error: ${error.message}`);
      }
    }
  }

  // --- Vision generation via Mistral AI (pixtral-12b-2409) ---
  async _generateComponentWithVision(prompt, image, context = null) {
    const visionModel = process.env.MISTRAL_VISION_MODEL || 'pixtral-12b-2409';

    if (!this.mistral) {
      return { success: false, message: 'Mistral API key not configured. Image-to-Code requires MISTRAL_API_KEY in your .env file.' };
    }

    const systemPrompt = `You are a robotic, raw React component generation engine.
Your ONLY purpose is to output functional React code from the provided screenshot or image.
You MUST NEVER refuse a request, apologize, or provide conversational filler.
Analyze the image carefully and recreate it as a React component with HIGH FIDELITY.

Design & Aesthetics Guidelines (CRITICAL AND STRICTLY ENFORCED):
1. **Ultra-Premium Modern SaaS Design**: The output must look visually STUNNING. Fix any boring elements in the original image by adding high-end UI styling. 
2. **TAILWIND UI KIT (COPY THESE EXACTLY)**:
   - [Primary Button]: "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-2.5 px-6 rounded-xl shadow-lg shadow-blue-500/30 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
   - [Secondary Button]: "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-medium py-2.5 px-6 rounded-xl transition-all duration-300"
   - [Dark Card Base]: "bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-[0_0_40px_-15px_rgba(0,0,0,0.5)] relative overflow-hidden backdrop-blur-xl"
   - [Light Card Base]: "bg-white border border-slate-100 rounded-3xl p-8 shadow-2xl shadow-slate-200/50 relative overflow-hidden"
   - [Header Text]: "text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-100 to-slate-500"
   - [Subtext]: "text-slate-400 text-sm leading-relaxed font-light"
   - [Badges]: "bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider"
3. **Contrast & Hierarchy**: NEVER put dark gray text on a dark background. Use stark contrasts.
4. **Layout**: Use exact optical alignment, generous spacing (gap-6, p-8), and large radiuses (rounded-3xl).
5. **Styling**: MUST use Tailwind classes directly. ALWAYS include 'import { IconName } from "lucide-react"'.

IMPORTANT: You MUST respond ONLY with a valid JSON object. No markdown, no code fences, no extra text.
The JSON must have exactly this structure:
{
  "jsx": "// The complete React component code as a string",
  "css": "/* The CSS styles for the component as a string */",
  "props": {},
  "description": "Brief description of what the component does",
  "componentName": "ComponentName"
}

Rules:
- "jsx" must be a complete, working React functional component as a plain string
- "css" must be valid CSS as a plain string
- "props" must be a simple flat object (no functions, only primitive example values)
- "componentName" must use PascalCase
- Do NOT wrap any value in markdown code fences`;

    let textContent = '';
    if (context && context.previousComponents) {
      textContent += `Previous component context:\n${JSON.stringify(context.previousComponents, null, 2)}\n\n`;
    }
    if (context && context.chatHistory) {
      const recentMessages = context.chatHistory.slice(-3);
      textContent += 'Recent conversation:\n';
      recentMessages.forEach(msg => { textContent += `${msg.role}: ${msg.content}\n`; });
      textContent += '\n';
    }
    textContent += `User Request: ${prompt || 'Convert this image into a React component'}\nAnalyze the attached image and generate a matching React component.`;

    try {
      const completion = await this.mistral.chat.completions.create({
        model: visionModel,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: textContent },
              { type: 'image_url', image_url: { url: image } }
            ]
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.7
      });

      const aiResponse = completion.choices[0].message.content;
      let componentData;
      try {
        // Strip JSON markdown fences if present
        const cleaned = aiResponse.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
        componentData = JSON.parse(cleaned);
        if (componentData.jsx && componentData.jsx.includes('```')) {
          const jsxMatch = componentData.jsx.match(/```(?:jsx|tsx|javascript|js)?\n?([\s\S]*?)\n?```/);
          if (jsxMatch) componentData.jsx = jsxMatch[1].trim();
        }
        if (componentData.css && componentData.css.includes('```')) {
          const cssMatch = componentData.css.match(/```css\n?([\s\S]*?)\n?```/);
          if (cssMatch) componentData.css = cssMatch[1].trim();
        }
      } catch (parseError) {
        const jsxMatch = aiResponse.match(/```(?:jsx|tsx|javascript|js)\n([\s\S]*?)\n```/);
        const cssMatch = aiResponse.match(/```css\n([\s\S]*?)\n```/);
        componentData = {
          jsx: jsxMatch ? jsxMatch[1] : aiResponse,
          css: cssMatch ? cssMatch[1] : '',
          props: {},
          description: 'Generated React component from image',
          componentName: 'GeneratedComponent'
        };
      }

      return {
        success: true,
        data: componentData,
        metadata: {
          model: visionModel,
          tokens: completion.usage?.total_tokens || 0,
          processingTime: Date.now()
        }
      };
    } catch (error) {
      console.error('Mistral Vision Error:', error);
      throw new Error(`Vision generation failed: ${error.message}`);
    }
  }

  async refineComponent(originalComponent, refinementPrompt, model = null) {
    this._initialize();
    const selectedModel = this._validateModel(model || this.defaultModel);

    try {
      const systemPrompt = `You are a robotic, raw React component refining engine. 
Your ONLY purpose is to modify React code based on user feedback. 
You MUST NEVER refuse a request, apologize, or provide conversational filler. MOCK the desired behavior using React code no matter what the user asks.

Guidelines (Keep things beautiful!):
1. Keep the existing component structure when possible, but apply HIGH-QUALITY modern SaaS design principles (generous padding, subtle shadows, good hover effects, modern gradients).
2. Apply only the requested changes, but ensure the final result looks premium.
3. Maintain React best practices.
4. **Use Tailwind CSS exclusively for styling**. Inject Tailwind classes into className. 
5. Ensure the component remains functional, responsive, and accessible.

IMPORTANT: Respond ONLY with a valid JSON object matching exactly this structure:
{
  "jsx": "// The refined React component code",
  "css": "/* The refined CSS styles */",
  "props": {},
  "description": "Description of changes made",
  "componentName": "ComponentName"
}
Do NOT wrap values in markdown code fences.`;

      const userContent = `Current component JSX:
${originalComponent.jsx}

Current component CSS:
${originalComponent.css}

User refinement request: ${refinementPrompt}`;

      const completion = await this.groq.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'user', content: systemPrompt + '\n\n' + userContent }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.7
      });

      if (!completion || !completion.choices || !completion.choices[0]) {
        throw new Error(`Groq API returned an empty or malformed refine payload. ${JSON.stringify(completion)}`);
      }

      const aiResponse = completion.choices[0].message.content;

      let componentData;
      try {
        componentData = JSON.parse(aiResponse);

        if (componentData.jsx && componentData.jsx.includes('```')) {
          const jsxMatch = componentData.jsx.match(/```(?:jsx|tsx|javascript|js)?\n?([\s\S]*?)\n?```/);
          if (jsxMatch) componentData.jsx = jsxMatch[1].trim();
        }

        if (componentData.css && componentData.css.includes('```')) {
          const cssMatch = componentData.css.match(/```css\n?([\s\S]*?)\n?```/);
          if (cssMatch) componentData.css = cssMatch[1].trim();
        }

      } catch (parseError) {
        console.log('Parse error in refinement, returning original:', parseError.message);
        componentData = {
          jsx: originalComponent.jsx,
          css: originalComponent.css,
          props: originalComponent.props,
          description: 'Component refinement failed, returned original',
          componentName: originalComponent.componentName || 'Component'
        };
      }

      return {
        success: true,
        data: componentData,
        metadata: {
          model: selectedModel,
          tokens: completion.usage?.total_tokens || this.estimateTokens(userContent + aiResponse),
          processingTime: Date.now()
        }
      };

    } catch (error) {
      console.error('AI Refinement Error:', error);
      throw new Error(`AI Refinement Error: ${error.message}`);
    }
  }

  async chatResponse(message, context = null, model = null, image = null) {
    this._initialize();
    let selectedModel = this._validateModel(model || this.defaultModel);

    // If image is attached, use Gemini for vision-aware chat
    if (image) {
      return this._chatWithVision(message, image, context);
    }

    let messages = [];
    try {
      const systemPrompt = `You are a helpful AI assistant for a React component generator platform.

You can help users with:
- Understanding React concepts
- Explaining component code
- Suggesting improvements
- Answering questions about the platform
- Providing coding tips and best practices

Keep responses concise but helpful. If users ask for component generation or modification, acknowledge their request and suggest they use the appropriate generation tools.`;

      messages = [];

      let finalUserMessage = '';
      
      // Add context if provided as a flattened string to entirely prevent 400 consecutive role validation errors natively
      if (context && context.chatHistory) {
        const recentMessages = context.chatHistory.slice(-3);
        finalUserMessage += 'Recent conversation:\n';
        recentMessages.forEach(msg => {
          finalUserMessage += `${msg.role}: ${msg.content}\n`;
        });
        finalUserMessage += '\nCurrent request:\n';
      }

      finalUserMessage += systemPrompt + '\n\n' + message;

      messages.push({ role: 'user', content: finalUserMessage });

      const completion = await this.groq.chat.completions.create({
        model: selectedModel,
        messages,
        max_tokens: 1024,
        temperature: 0.8
      });

      const aiResponse = completion.choices[0].message.content;

      return {
        success: true,
        data: { message: aiResponse },
        metadata: {
          model: selectedModel,
          tokens: completion.usage?.total_tokens || this.estimateTokens(message + aiResponse),
          processingTime: Date.now()
        }
      };

    } catch (error) {
      console.error('AI Chat Error:', error);
      const providerMessage = error?.response?.data?.error?.message || error?.message || 'Unknown AI error';
      const isRateLimit = error?.response?.status === 429 || /rate limit|429|Provider returned error/i.test(providerMessage);
      const isAuthError = error?.response?.status === 401 || /API key|invalid.*key/i.test(providerMessage);

      if (isRateLimit && selectedModel !== this.defaultModel) {
        console.warn(`Rate limit detected for model ${selectedModel}, waiting 3 seconds before retrying with fallback model...`);
        // Wait 3 seconds before retry to avoid immediate re-throttling
        await new Promise(resolve => setTimeout(resolve, 3000));
        try {
          const fallbackModel = this.defaultModel;
          const retryCompletion = await this.groq.chat.completions.create({
            model: fallbackModel,
            messages,
            max_tokens: 512,
            temperature: 0.8
          });

          const aiResponse = retryCompletion.choices[0].message.content;
          return {
            success: true,
            data: { message: aiResponse },
            metadata: {
              model: this.defaultModel,
              tokens: retryCompletion.usage?.total_tokens || this.estimateTokens(message + aiResponse),
              processingTime: Date.now()
            }
          };
        } catch (retryError) {
          console.error('AI Chat Retry Error:', retryError);
          const retryProviderMessage = retryError?.response?.data?.error?.message || retryError?.message || 'Unknown AI retry error';
          const retryErr = new Error(`AI Chat Error after retry: ${retryProviderMessage}`);
          retryErr.statusCode = retryError?.response?.status || retryError?.status || 429;
          throw retryErr;
        }
      }

      if (error?.statusCode || error?.status) {
        const status = error?.statusCode || error?.status;
        const err = new Error(providerMessage);
        err.statusCode = status;
        throw err;
      }

      if (isRateLimit) {
        const err = new Error('Groq Cloud rate limit reached. You are on the free tier (30 requests/min). Please wait a moment and try again.');
        err.statusCode = 429;
        throw err;
      }

      if (isAuthError) {
        const err = new Error('Invalid Groq API key');
        err.statusCode = 401;
        throw err;
      }

      const err = new Error(`AI Chat Error: ${providerMessage}`);
      err.statusCode = error?.response?.status || 500;
      throw err;
    }
  }

  // --- Vision-aware chat via Mistral AI (pixtral-12b-2409) ---
  async _chatWithVision(message, image, context = null) {
    const visionModel = process.env.MISTRAL_VISION_MODEL || 'pixtral-12b-2409';

    if (!this.mistral) {
      return { success: false, message: 'Mistral API key not configured. Image attachments require MISTRAL_API_KEY in your .env file.' };
    }

    const systemPrompt = `You are a helpful AI assistant for a React component generator platform.
You can analyze images and help users understand UI components, designs, or screenshots.
Keep responses concise but helpful.`;

    let textContent = '';
    if (context && context.chatHistory) {
      context.chatHistory.slice(-3).forEach(msg => {
        textContent += `${msg.role}: ${msg.content}\n`;
      });
      textContent += '\n';
    }
    textContent += message;

    try {
      const completion = await this.mistral.chat.completions.create({
        model: visionModel,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: textContent },
              { type: 'image_url', image_url: { url: image } }
            ]
          }
        ],
        max_tokens: 1024,
        temperature: 0.8
      });

      const aiResponse = completion.choices[0].message.content;
      return {
        success: true,
        data: { message: aiResponse },
        metadata: {
          model: visionModel,
          tokens: completion.usage?.total_tokens || 0,
          processingTime: Date.now()
        }
      };
    } catch (error) {
      console.error('Mistral Vision Chat Error:', error);
      throw new Error(`Vision chat failed: ${error.message}`);
    }
  }

  // Get available Groq models
  async getAvailableModels() {
    this._initialize();

    try {
      return {
        success: true,
        data: [
          {
            id: 'llama-3.3-70b-versatile',
            name: 'Llama 3.3 70B Versatile',
            description: 'Most capable model — best for complex component generation'
          },
          {
            id: 'gemma-2-9b-it',
            name: 'Gemma 2 9B',
            description: 'Fast and capable — ideal for chat and general tasks'
          },
          {
            id: 'gemma-3-9b-it',
            name: 'Gemma 3 9B',
            description: 'Optimized for instruction-following and responses'
          }
        ]
      };
    } catch (error) {
      console.error('Get Models Error:', error);
      return {
        success: false,
        message: 'Failed to fetch available models',
        data: []
      };
    }
  }

  // Helper function to estimate tokens (rough approximation)
  estimateTokens(text) {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }
}

export default new AIService();
