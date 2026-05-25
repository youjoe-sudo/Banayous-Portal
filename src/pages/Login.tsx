import React from 'react';
import { useNavigate } from 'react-router-dom';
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
      setError('قاعدة البيانات غير متصلة بالخادم الحكومي حالياً.');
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
          throw new Error('عذراً، هذا الحساب الإداري غير مفعّل. يرجى مراجعة إدارة الدعم الفني بالمنصة لتفعيل الحساب عبر خادم SMTP أو الـ Dashboard.');
        }
        if (error.message.includes('Failed to fetch')) {
          throw new Error('فشل الاتصال بالخادم. يرجى التحقق من الشبكة الداخلية أو إعدادات جدار الحماية لقاعدة البيانات.');
        }
        throw new Error('فشل تسجيل الدخول. تأكد من صحة الاعتمادات الرسمية (البريد الإلكتروني أو كلمة المرور).');
      }
      
      if (data.user) {
        // خوارزمية التحقق الصارم: إنشاء بروفايل للإدارة والمعلمين فقط في حال عدم وجوده
        try {
          const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', data.user.id)
            .maybeSingle();

          if (!existingProfile) {
            // التحقق من الإيميل لتحديد الرتبة الإدارية (تم حذف صلاحية الطالب نهائياً)
            let role = 'teacher'; 
            if (data.user.email === 'admin@school.edu' || data.user.email?.startsWith('admin@')) {
              role = 'admin';
            }

            await supabase.from('profiles').upsert({
              id: data.user.id,
              email: data.user.email,
              full_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'عضو هيئة التدريس',
              role: (data.user.user_metadata?.role || role) as any
            });
          }
        } catch (profileErr) {
          console.warn('Direct profile upsert fallback warning during login:', profileErr);
        }

        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('فشل الاتصال بالخادم (Failed to fetch). تأكد من إعدادات روابط Supabase وصلاحيات CORS.');
      } else {
        setError(err.message || 'فشل تسجيل الدخول. تأكد من البيانات المعطاة.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)] py-12 px-4 sm:px-6 lg:px-8 bg-slate-50/50">
      <Card className="w-full max-w-md shadow-none border border-slate-300 rounded-none bg-white border-t-4 border-t-emerald-800">
        
        {/* ترويسة البوابة الأمنية */}
        <CardHeader className="space-y-2 text-center pb-6 border-b border-slate-200 bg-slate-50 rounded-none pt-8 px-8">
          <div className="mx-auto bg-emerald-900 w-16 h-16 rounded-none flex items-center justify-center mb-2 border border-amber-500 shadow-sm">
            <Lock className="h-8 w-8 text-amber-400" />
          </div>
          <CardTitle className="text-2xl font-black tracking-tight text-emerald-900">بوابة تسجيل الدخول الإدارية</CardTitle>
          <p className="text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200 px-3 py-1 inline-block mx-auto rounded-none">
            مخصصة حصرياً لأعضاء هيئة التدريس ومشرِفي النظام
          </p>
        </CardHeader>

        <CardContent className="pt-6 px-8 pb-8 bg-white rounded-none">
          
          {/* تنبيه اتصال قاعدة البيانات */}
          {!supabaseConfigured && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-none text-amber-950 text-xs flex gap-2 items-start text-right" dir="rtl">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">تنفيذ النظام متوقف حالياً</p>
                <p>يرجى تهيئة متغيرات بيئة خادم قاعدة البيانات في ملف الـ .env المخصص للمنظومة.</p>
              </div>
            </div>
          )}

          {/* التنبيه الأمني والإرشادي للمشرفين */}
          <div className="mb-6 p-4 bg-slate-50 border border-slate-300 rounded-none text-slate-800 text-[11px] text-right leading-relaxed" dir="rtl">
            <p className="font-bold text-emerald-900 mb-1 flex items-center gap-1.5">
              ⚖️ تعليمات الإدارة الرقمية (قفل التسجيل الذاتي):
            </p>
            <p className="mb-2">
              تم إلغاء التسجيل المباشر للطلاب لضمان نزاهة البيانات. يتم إصدار حسابات المعلمين والمشرفين يدوياً فقط من قِبل المدير المسؤول عبر لوحة تحكم <strong>Supabase (Authentication {'->'} Users)</strong>.
            </p>
            <p className="font-semibold text-slate-900">
              ⚙️ تهيئة الحسابات الجديدة:
            </p>
            <p>
              تأكد من إيقاف خيار <strong>Confirm email</strong> في Providers ليتثنى لك الولوج الفوري بالحساب الإداري بمجرد إنشائه على لوحة التحكم.
            </p>
          </div>

          {/* نموذج البيانات الصارم */}
          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-4 text-xs text-red-900 bg-red-50 border border-red-200 rounded-none font-bold text-center leading-relaxed">
                {error}
              </div>
            )}
            
            {/* حقل البريد الإلكتروني */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-800 block" htmlFor="email">
                البريد الإلكتروني الإداري <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pr-12 rounded-none border-slate-300 focus:border-emerald-700 focus:ring-emerald-700 placeholder:text-slate-300"
                  placeholder="admin@school.edu"
                />
              </div>
            </div>

            {/* حقل كلمة المرور */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-800 block" htmlFor="password">
                كلمة المرور السرية <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-12 rounded-none border-slate-300 focus:border-emerald-700 focus:ring-emerald-700 placeholder:text-slate-300"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* زر الدخول الميري الحاد */}
            <Button 
              type="submit" 
              className="w-full text-base font-bold h-12 mt-2 rounded-none bg-emerald-800 hover:bg-emerald-900 text-white border-b-4 border-emerald-950 transition-colors shadow-none"
              disabled={loading || !supabaseConfigured}
            >
              {loading ? 'جاري التحقق من الصلاحيات الإدارية...' : 'الولوج للوحة التحكم المعتمدة'}
            </Button>
            
          </form>
        </CardContent>
      </Card>
    </div>
  );
}