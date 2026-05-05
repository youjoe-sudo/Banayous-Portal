import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Lock, Mail, AlertCircle } from 'lucide-react';

export function Login() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات غير متصلة. يرجى إعداد Supabase.');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Email not confirmed') || error.message.includes('not verified') || error.message.includes('confirm')) {
          throw new Error('عذراً، لم تقم بتفعيل حسابك بعد. يرجى الذهاب إلى بريدك الإلكتروني والضغط على رابط التفعيل ثم المحاولة مرة أخرى.');
        }
        if (error.message.includes('Failed to fetch')) {
          throw new Error('فشل الاتصال بالخادم. يرجى التأكد من اتصالك بالإنترنت، أو التحقق من إعدادات Supabase ورابط الموقع.');
        }
        throw new Error('فشل تسجيل الدخول. تأكد من صحة البريد الإلكتروني أو كلمة المرور.');
      }
      
      if (data.user) {
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('فشل الاتصال بالخادم (Failed to fetch). تأكد من إعدادات روابط Supabase وصلاحيات CORS.');
      } else {
        setError(err.message || 'فشل تسجيل الدخول. تأكد من البيانات.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)] py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <Card className="w-full max-w-md shadow-xl border-0 ring-1 ring-slate-200">
        <CardHeader className="space-y-2 text-center pb-8 border-b border-slate-100 bg-white rounded-t-2xl pt-10 px-8">
          <div className="mx-auto bg-blue-100 w-16 h-16 rounded-2xl flex items-center justify-center mb-4">
            <Lock className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-slate-900">تسجيل الدخول</CardTitle>
          <p className="text-sm text-slate-500">للإدارة والمعلمين فقط</p>
        </CardHeader>
        <CardContent className="pt-8 px-8 pb-10 bg-white rounded-b-2xl">
          {!supabaseConfigured && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm flex gap-2 items-start">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">خطأ في الاتصال بقاعدة البيانات</p>
                <p>يرجى إعداد متغيرات البيئة الخاصة بـ Supabase في ملف .env.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl font-bold text-center">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 block" htmlFor="email">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-5 w-5" />
                </div>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pr-12"
                  placeholder="admin@school.edu"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 block" htmlFor="password">
                كلمة المرور
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5" />
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-12"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full text-lg mt-2"
              disabled={loading || !supabaseConfigured}
            >
              {loading ? 'جاري تسجيل الدخول...' : 'دخول للمنصة'}
            </Button>
            
            <div className="mt-6 pt-4 border-t border-slate-100 text-center text-sm font-medium text-slate-600">
              مستخدم جديد كطالب؟ <Link to="/signup" className="text-blue-600 hover:text-blue-800 transition-colors">إنشاء حساب جديد</Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
