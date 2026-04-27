# AI Component Generator

## Overview

The **AI Component Generator** is a groundbreaking full-stack web application engineered to address the modern web development challenges of time efficiency, styling consistency, and design-to-code translation. By leveraging cutting-edge artificial intelligence, this platform automates the creation of production-ready React UI components.

It functions as an intelligent coding partner that transforms natural language descriptions (and potentially images) into professionally-written React JSX code in seconds, incorporating modern web development best practices, accessibility standards, and responsive design natively.

## Features

- **Intelligent Component Generation:** Powered by advanced AI models (Groq LLaMA 3.3 70B, with fallbacks) to understand natural language prompts and output functional, styled React components.
- **Modern Tech Stack Integration:** Generates components utilizing React 19, Next.js 14+, Tailwind CSS v4, and Shadcn/ui components.
- **Session-Based Versioning:** Keep track of all iterations of components within a session, including chat history for context.
- **Production-Ready Export:** Generate ZIP files with the proper folder structure and `package.json` with required dependencies to seamlessly integrate the created components into your projects.
- **Enterprise-Grade Security:** Comprehensive user authentication (JWT), session management, and rate-limiting.
- **Professional UI/UX:** Built-in glassmorphism effects, gradient applications, responsive layouts, dark mode support, and micro-interactions.

## Technology Stack

**Frontend:**
- Next.js 14+ (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- Shadcn/ui
- Zustand
- Axios

**Backend:**
- Node.js & Express.js
- Groq Cloud API
- MongoDB & Mongoose
- Redis
- JWT & bcryptjs

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB instance (local or Atlas)
- Redis instance
- Groq API Key (and optionally Google Generative AI / OpenAI keys for fallbacks)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd "AI component generator/COMPO_GENERATOR_"
   ```

2. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies:**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Variables:**
   Create `.env` files in both `backend` and `frontend` directories based on their respective `.env.example` configurations. Include your API keys, database URLs, and JWT secrets.

5. **Start the Development Servers:**

   *Backend:*
   ```bash
   cd backend
   npm run dev
   ```

   *Frontend:*
   ```bash
   cd frontend
   npm run dev
   ```

## Author

- **CHINTAN**

## License

This project is licensed under the MIT License.
