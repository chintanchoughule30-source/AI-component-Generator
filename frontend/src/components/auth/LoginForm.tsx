'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthActions } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { MeshGradient } from '@/components/ui/premium-ui';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const { loginUser } = useAuthActions();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await loginUser(formData.email, formData.password);
      
      if (result.success) {
        toast.success('Welcome back!');
        router.push('/dashboard');
      } else {
        toast.error(result.message || 'Login failed');
      }
    } catch (err) {
      toast.error('An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <>
      <MeshGradient />
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          <Card className="w-full bg-slate-900/40 backdrop-blur-xl border-white/10 shadow-2xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-3xl font-bold text-center text-white tracking-tight">
                Welcome back
              </CardTitle>
              <CardDescription className="text-center text-slate-400">
                Sign in to your account to continue
              </CardDescription>
            </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-300">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={isLoading}
                className="bg-slate-950/50 border-white/10 text-white placeholder:text-slate-600 focus-visible:ring-blue-500 h-11"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={isLoading}
                className="bg-slate-950/50 border-white/10 text-white placeholder:text-slate-600 focus-visible:ring-blue-500 h-11"
              />
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col space-y-4">
            <Button 
              type="submit" 
              className="w-full h-11 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 font-medium text-base transition-all" 
              disabled={isLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
            </Button>
            
            <p className="text-sm text-slate-400 text-center">
              Don&apos;t have an account?{' '}
              <Link 
                href="/auth/register" 
                className="text-blue-400 hover:text-blue-300 hover:underline font-medium transition-colors"
              >
                Sign up
              </Link>
            </p>
            
            {/* Demo Credentials Section */}
            <div className="bg-slate-950/40 backdrop-blur border border-white/5 rounded-xl p-4 space-y-3 w-full shadow-inner mt-4">
              <h4 className="text-sm font-medium text-slate-300 text-center flex items-center justify-center gap-2">
                <span>⚡</span> Demo Account for Testing
              </h4>
              <div className="text-xs text-slate-400 space-y-1 bg-slate-900/50 p-3 rounded-lg font-mono text-center border border-white/5">
                <p>
                  <span className="text-slate-500 font-sans">Email:</span> demo@gmail.com
                </p>
                <p>
                  <span className="text-slate-500 font-sans">Password:</span> demo@123
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs border-white/10 bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white"
                onClick={() => {
                  setFormData({
                    email: 'demo@gmail.com',
                    password: 'demo@123'
                  });
                }}
                disabled={isLoading}
              >
                Auto-fill Credentials
              </Button>
            </div>
          </CardFooter>
        </form>
          </Card>
        </motion.div>
      </div>
    </>
  );
}
