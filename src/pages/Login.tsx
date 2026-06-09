import React from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Lock, Mail, AlertCircle, ShieldAlert, Loader2 } from 'lucide-react';

export function Login() {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات مش متصلة. اطلب من المطور يظبط إعدادات Supabase.');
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
          throw new Error('الحساب ده لسه متفعلش من الإيميل. يرجى الضغط على رابط التفعيل اللي اتبعتلك.');
        }
        if (error.message.includes('Failed to fetch')) {
          throw new Error('مش قادرين نوصل للسيرفر. اتأكد من النت أو إعدادات الـ CORS في Supabase.');
        }
        throw new Error('بيانات الدخول غلط. اتأكد من الإيميل أو الباسورد كدة تاني.');
      }
      
      if (data.user) {
        // التأكد من كارنية الحساب في جدول الـ profiles
        try {
          const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', data.user.id)
            .maybeSingle();

          if (!existingProfile) {
            let role = 'teacher'; // لو مش طالب يبقى مدرس كـ default، والأدمن أدمن
            if (data.user.email === 'admin@school.edu' || data.user.email?.startsWith('admin@')) {
              role = 'admin';
            }

            await supabase.from('profiles').upsert({
              id: data.user.id,
              email: data.user.email,
              full_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'مسؤول الإدارة',
              role: (data.user.user_metadata?.role || role) as any
            });
          }
        } catch (profileErr) {
          console.warn('Direct profile upsert fallback warning during login:', profileErr);
        }

        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'حصلت مشكلة وأنت بتسجل دخول، اراجع البيانات تاني.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)] py-12 px-4 sm:px-6 lg:px-8 bg-white relative overflow-hidden">
      {/* لمسات الديكور في الخلفية */}
      <div className="absolute top-1/4 left-1/3 w-72 h-72 bg-indigo-100/40 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/3 w-72 h-72 bg-violet-100/40 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <Card className="w-full max-w-md bg-white/80 backdrop-blur-md border border-slate-200/80 shadow-xl shadow-slate-100/80 rounded-3xl overflow-hidden relative z-10">
        <CardHeader className="space-y-2 text-center pb-6 border-b border-slate-100 bg-gradient-to-b from-slate-50/50 to-transparent pt-10 px-8">
          <div className="mx-auto bg-indigo-50 border border-indigo-100/50 w-16 h-16 rounded-2xl flex items-center justify-center mb-2 shadow-sm text-indigo-600">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-black tracking-tight text-slate-900">بوابة الإدارة والتحكم</CardTitle>
          <p className="text-xs font-bold text-indigo-600 px-2.5 py-1 bg-indigo-50/70 border border-indigo-100/50 rounded-lg inline-block mx-auto">
            خاصة بمدير المنصة والمشرفين فقط
          </p>
        </CardHeader>
        
        <CardContent className="pt-6 px-8 pb-8">
          {!supabaseConfigured && (
            <div className="mb-5 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-900 text-xs sm:text-sm flex gap-3 items-start text-right" dir="rtl">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-0.5">الربط مع الـ Database واقع</p>
                <p className="text-rose-700/90 font-medium">اتأكد من ملف الـ .env وحط متغيرات البيئة الخاصة بـ Supabase صح.</p>
              </div>
            </div>
          )}

          {/* نوت للمهندسين والأدمنز */}
          <div className="mb-6 p-4 bg-slate-50 border border-slate-200/60 rounded-2xl text-slate-600 text-xs text-right leading-relaxed" dir="rtl">
            <p className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              💡 تذكير سريع بخصوص الـ Confirm Email:
            </p>
            <p className="font-medium text-slate-500">
              لو الميزة دي شغالة في لوحة Supabase، الحسابات الجديدة مش هتدخل إلا لما تفعل الإيميل. عطل خيار <strong className="text-slate-800">Confirm email</strong> من قسم الـ Authentication في موقع Supabase عشان الحسابات تفتح معاك علطول وتنجز وقتك.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-4 text-xs sm:text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-2xl font-bold text-center leading-relaxed">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block" htmlFor="email">
                البريد الإلكتروني الإداري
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
                  className="pr-12 h-11 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-indigo-100 font-medium text-sm transition-all"
                  placeholder="admin@school.edu"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block" htmlFor="password">
                كلمة المرور المشفرة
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
                  className="pr-12 h-11 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-indigo-100 font-medium text-sm transition-all"
                  placeholder="••••••••"
                  dir="ltr"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 gap-2 mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-100 hover:shadow-lg transition-all duration-200 disabled:opacity-50" 
              disabled={loading || !supabaseConfigured}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التحقق والدخول...</span>
                </>
              ) : (
                <span>تسجيل دخول المسؤول</span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}