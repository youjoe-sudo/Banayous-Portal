import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Lock, Mail, User, AlertCircle } from 'lucide-react';

export function Signup() {
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [role, setRole] = React.useState('student');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [successMessage, setSuccessMessage] = React.useState('');
  const navigate = useNavigate();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات غير متصلة. يرجى إعداد Supabase.');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role,
          },
          emailRedirectTo: window.location.origin
        }
      });

      if (error) {
        if (error.message.includes('Failed to fetch')) {
          throw new Error('فشل الاتصال بالخادم. التحقق من إعدادات الموقع أو اتصال الانترنت.');
        }
        throw error;
      }
      
      if (data.user) {
        // احتياطي لضمان تسجيل بيانات المستخدم في جدول profiles حتى لو لم يتم تفعيل الـ Trigger في قاعدة البيانات بعد
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: data.user.email,
            full_name: fullName,
            role: role as any,
          });
        } catch (profileErr) {
          console.warn('Direct profile upsert fallback warning (relying on DB trigger):', profileErr);
        }
      }
      
      if (data.user && data.session) {
        navigate('/dashboard');
      } else if (data.user && !data.session) {
        setSuccessMessage('تم إنشاء حسابك بنجاح! لكي نضمن أقصى درجات الأمان، قمنا بإرسال رابط تأكيد إلى بريدك الإلكتروني. يرجى تفقده وتفعيل حسابك.');
      }
    } catch (err: any) {
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('فشل الاتصال بالخادم (Failed to fetch). تأكد من إعدادات روابط Supabase وصلاحيات CORS من إعدادات المشروع.');
      } else {
        setError(err.message || 'فشل إنشاء الحساب. تأكد من صحة البيانات.');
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
            <User className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-slate-900">إنشاء حساب طالب</CardTitle>
          <p className="text-sm text-slate-500">تمتع بكافة الخدمات الأكاديمية</p>
        </CardHeader>
        <CardContent className="pt-8 px-8 pb-10 bg-white rounded-b-2xl">
          {!supabaseConfigured && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm flex gap-2 items-start text-right" dir="rtl">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-1">خطأ في الاتصال بقاعدة البيانات</p>
                <p>يرجى إعداد متغيرات البيئة الخاصة بـ Supabase.</p>
              </div>
            </div>
          )}

          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs text-right leading-relaxed" dir="rtl">
            <p className="font-bold text-blue-950 mb-1 flex items-center gap-1.5">
              💡 لمُهندسي ومُشرفي لوحة التحكم (ملاحظة هامة):
            </p>
            <p className="mb-2">
              بشكل افتراضي، يطلب Supabase تفعيل الحساب عبر رابط البريد الإلكتروني. بدون تهيئة SMTP، لن تصلك أي إيميلات ولن تتمكن من تفعيل الحسابات الجديدة.
            </p>
            <p className="font-semibold text-blue-950">
              ✔️ لتجاوز الإيميل وجعل التسجيل فورياً وتلقائياً:
            </p>
            <ol className="list-decimal list-inside space-y-1 mt-1 text-blue-800 font-medium">
              <li>افتح صفحة مشروعك في <strong>Supabase Dashboard</strong>.</li>
              <li>اذهب إلى <strong>Authentication</strong> &gt; <strong>Providers</strong> &gt; <strong>Email</strong>.</li>
              <li>قم بـ <strong>إيقاف تفعيل خيار Confirm email</strong> ثم اضغط على حفظ (Save).</li>
              <li>الآن سيعمل هذا النموذج فوراً وسيدخل المستخدم تلقائياً دون الحاجة لأي رسائل بريد!</li>
            </ol>
          </div>

          {successMessage ? (
             <div className="text-center py-6">
               <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                 <Mail className="w-8 h-8" />
               </div>
               <h3 className="text-xl font-bold text-slate-900 mb-2">تأكيد البريد الإلكتروني</h3>
               <p className="text-slate-600 mb-6 leading-relaxed">
                 {successMessage}
               </p>
               <div className="p-4 bg-blue-50 text-blue-800 rounded-xl text-sm font-medium border border-blue-100 text-right mb-4">
                 <p className="font-bold mb-1">ملاحظة هامة جداً:</p>
                 <p>إذا قمت بالضغط على الرابط في الإيميل وظهر لك خطأ يخص <strong>localhost</strong>، فهذا يعني أنك بحاجة لدخول إعدادات Supabase وتحديث رابط الموقع (Site URL) وإضافة هذا الرابط (الخاص بالمنصة الحالية) إلى قائمة Redirect URLs في قسم Authentication.</p>
               </div>
               <div className="p-4 bg-amber-50 text-amber-800 rounded-xl text-sm font-medium border border-amber-100">
                 لن تتمكن من الدخول للمنصة حتى تقوم بالضغط على الرابط المرسل إلى بريدك وتفعيله.
               </div>
               <Button onClick={() => navigate('/login')} className="w-full mt-6" variant="outline">
                 العودة لصفحة تسجيل الدخول
               </Button>
             </div>
          ) : (
            <form onSubmit={handleSignup} className="space-y-6">
              {error && (
                <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl font-bold text-center">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 block" htmlFor="fullName">
                  الإسم الرباعي
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                    <User className="h-5 w-5" />
                  </div>
                  <Input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pr-12"
                    placeholder="أحمد محمد محمود علي"
                  />
                </div>
              </div>
              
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
                    placeholder="student@school.edu"
                    dir="ltr"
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
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-12"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 block" htmlFor="role">
                  نوع الحساب
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                >
                  <option value="student">طالب</option>
                  <option value="teacher">معلم</option>
                  <option value="admin">مدير</option>
                </select>
              </div>

              <Button 
                type="submit" 
                className="w-full text-lg mt-2"
                disabled={loading || !supabaseConfigured}
              >
                {loading ? 'جاري تسجيل الحساب...' : 'إنشاء حساب جديد'}
              </Button>

              <div className="mt-6 text-center text-sm font-medium text-slate-600">
                لديك حساب بالفعل؟ <Link to="/login" className="text-blue-600 hover:text-blue-800 transition-colors">سجل دخولك هنا</Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
