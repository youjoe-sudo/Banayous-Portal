import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Send, MapPin, Phone, Mail, Sparkles, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export function Contact() {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    // محاولة جلب بيانات المستخدم المسجل لملء الحقول تلقائياً
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        if (user.email) setEmail(user.email);
        setName(user.user_metadata?.full_name || '');
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات غير متصلة حالياً. يرجى مراجعة المسؤول.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const payload: any = { name, email, message };
      if (user) {
        payload.user_id = user.id;
        payload.account_email = user.email;
      }
      
      const { error: dbError } = await supabase.from('contact_messages').insert([payload]);

      if (dbError) throw dbError;

      setSuccess(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'حدث خطأ غير متوقع أثناء إرسال الرسالة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative overflow-hidden">
      {/* لمسات الديكور الخلفي للمنصة */}
      <div className="absolute top-10 right-10 w-80 h-80 bg-indigo-100/30 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-violet-100/30 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* هيدر الصفحة */}
      <div className="text-center mb-16 relative">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100/80 text-indigo-700 text-xs font-bold mb-4 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          <span>الدعم الفني والاستفسارات</span>
        </div>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 bg-clip-text text-transparent">
          تواصل مع إدارة المنصة
        </h1>
        <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base font-medium leading-relaxed">
          يسعدنا استقبال مقترحاتكم واستفساراتكم. قم بملء النموذج، وسيقوم الفريق الإداري بالرد عليك عبر بريدك الإلكتروني في أقرب وقت ممكن.
        </p>
      </div>

      <div className="grid md:grid-cols-12 gap-8 items-start relative z-10">
        {/* كروت قنوات الاتصال */}
        <div className="md:col-span-5 space-y-5">
          <div className="group bg-white p-5 rounded-2xl border border-slate-200/70 shadow-md shadow-slate-100/60 hover:shadow-xl hover:border-indigo-100 transition-all duration-300 flex items-start gap-4">
            <div className="bg-indigo-50 border border-indigo-100/60 p-3.5 rounded-xl text-indigo-600 shrink-0 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">المقر الرئيسي</h3>
              <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">جمهورية مصر العربية، محافظة الشرقية، مركز الزقازيق، قرية بنايوس</p>
            </div>
          </div>
          
          <div className="group bg-white p-5 rounded-2xl border border-slate-200/70 shadow-md shadow-slate-100/60 hover:shadow-xl hover:border-indigo-100 transition-all duration-300 flex items-start gap-4">
            <div className="bg-violet-50 border border-violet-100/60 p-3.5 rounded-xl text-violet-600 shrink-0 shadow-sm group-hover:bg-violet-600 group-hover:text-white transition-colors duration-300">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">الهاتف المباشر</h3>
              <p className="text-xs sm:text-sm text-slate-500 font-bold tracking-wide" dir="ltr">+20 123 456 7890</p>
            </div>
          </div>

          <div className="group bg-white p-5 rounded-2xl border border-slate-200/70 shadow-md shadow-slate-100/60 hover:shadow-xl hover:border-indigo-100 transition-all duration-300 flex items-start gap-4">
            <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl text-slate-600 shrink-0 shadow-sm group-hover:bg-slate-900 group-hover:text-white transition-colors duration-300">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm mb-1">البريد الإلكتروني الرسمي</h3>
              <p className="text-xs sm:text-sm text-slate-500 font-bold tracking-wide" dir="ltr">contact@banayous-school.edu.eg</p>
            </div>
          </div>
        </div>

        {/* نموذج المراسلة الفخم */}
        <Card className="md:col-span-7 bg-white/80 backdrop-blur-md border border-slate-200/80 shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
          <CardHeader className="bg-gradient-to-b from-slate-50/50 to-transparent border-b border-slate-100 p-6">
            <CardTitle className="text-xl font-extrabold text-slate-900">أرسل رسالة فورية</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {success && (
                <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-900 text-sm rounded-2xl flex items-center gap-3 font-medium animate-fadeIn">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  <p>تم إرسال رسالتك بنجاح وسرية تامة. شكراً لتواصلك معنا.</p>
                </div>
              )}
              {error && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-900 text-sm rounded-2xl flex items-center gap-3 font-medium animate-fadeIn">
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700" htmlFor="name">
                  الاسم الكامل لمرسل الرسالة
                </label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: محمد أحمد عبد الفتاح"
                  className="h-11 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-indigo-100 placeholder:text-slate-400 font-medium text-sm transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700" htmlFor="email">
                  عنوان البريد الإلكتروني للمتابعة
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="username@example.com"
                  dir="ltr"
                  className="h-11 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-indigo-100 placeholder:text-slate-400 font-medium text-sm transition-all text-right"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700" htmlFor="message">
                  نص الرسالة أو الاستفسار بالتفصيل
                </label>
                <textarea
                  id="message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 min-h-[140px] resize-y transition-all"
                  placeholder="اكتب هنا ما تود طرحه على إدارة المدرسة..."
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 gap-2 mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-100 hover:shadow-lg transition-all duration-200 disabled:opacity-50" 
                disabled={loading || !supabaseConfigured}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري تأمين وإرسال الرسالة...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>تأكيد وإرسال الرسالة</span>
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}