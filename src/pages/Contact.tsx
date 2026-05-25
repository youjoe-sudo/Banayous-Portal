import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Send, MapPin, Phone, Mail } from 'lucide-react';

export function Contact() {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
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
      setError('قاعدة البيانات غير متصلة بالخادم الحكومي حالياً.');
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
      setError(err.message || 'حدث خطأ أثناء إرسال الخطاب الإلكتروني.');
    } finally {
      setLoading(false);
    }
  };

  return (
    // الخلفية أصبحت رمادي رسمي نظيف جداً
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-slate-50/50">
      
      {/* ترويسة الصفحة - SEO مخصص لمكتب التواصل بالشرقية */}
      <header className="text-center mb-12 border-b-2 border-emerald-800 pb-8">
        <h1 className="text-3xl font-extrabold text-emerald-900 mb-4 tracking-tight">
          مكتب خدمة المواطنين والتواصل الإلكتروني | إدارة الزقازيق التعليمية
        </h1>
        <p className="text-slate-700 font-medium max-w-2xl mx-auto">
          يسعدنا استقبال استفساراتكم وشكاوى أولياء الأمور والطلاب بقرية بنايوس ومحافظة الشرقية. يرجى ملء النموذج الرسمي أدناه.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-12 items-start">
        
        {/* عمود بيانات الاتصال الرسمية بخطوط حادة وألوان الهوية */}
        <div className="space-y-6">
          
          {/* كارت العنوان */}
          <div className="bg-white p-6 rounded-none shadow-none border border-slate-300 border-r-4 border-r-emerald-800 flex items-start gap-4">
            <div className="bg-slate-100 p-4 rounded-none shrink-0 border border-slate-200">
              <MapPin className="h-6 w-6 text-emerald-800" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-900 mb-1 text-base">المقر الرئيسي</h3>
              <p className="text-slate-700 text-sm">جمهورية مصر العربية، محافظة الشرقية، مركز الزقازيق، قرية بنايوس</p>
            </div>
          </div>
          
          {/* كارت الهاتف بلمسة أخضر ميري */}
          <div className="bg-white p-6 rounded-none shadow-none border border-slate-300 border-r-4 border-r-emerald-800 flex items-start gap-4">
            <div className="bg-slate-100 p-4 rounded-none shrink-0 border border-slate-200">
              <Phone className="h-6 w-6 text-emerald-800" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-900 mb-1 text-base">الخط الساخن والدعم الهاتفي</h3>
              <p className="text-slate-700 text-sm font-semibold" dir="ltr">+20 123 456 7890</p>
            </div>
          </div>

          {/* كارت البريد الإلكتروني الرسمي */}
          <div className="bg-white p-6 rounded-none shadow-none border border-slate-300 border-r-4 border-r-emerald-800 flex items-start gap-4">
            <div className="bg-slate-100 p-4 rounded-none shrink-0 border border-slate-200">
              <Mail className="h-6 w-6 text-emerald-800" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-900 mb-1 text-base">المراسلات الإلكترونية الرسمية</h3>
              <p className="text-slate-700 text-sm font-semibold" dir="ltr">contact@banayous-school.edu.eg</p>
            </div>
          </div>
        </div>

        {/* نموذج إرسال الرسائل (الفورم الحكومي) */}
        <section aria-label="نموذج المراسلة الإلكتروني">
          <Card className="shadow-none border border-slate-300 rounded-none bg-white">
            <CardHeader className="bg-slate-100/80 border-b border-slate-200">
              <CardTitle className="text-lg font-bold text-emerald-900">تقديم طلب استفسار أو شكوى</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* تنبيه النجاح باللون الأخضر الميري الصريح */}
                {success && (
                  <div className="p-4 bg-emerald-50 text-emerald-900 text-sm rounded-none border-r-4 border-emerald-700 font-bold">
                    تم تسجيل طلبك بنجاح ب دفاتر المنصة. سيتم مراجعته والرد فوراً.
                  </div>
                )}
                
                {/* تنبيه الخطأ بحواف حادة */}
                {error && (
                  <div className="p-4 bg-red-50 text-red-950 text-sm rounded-none border-r-4 border-red-600 font-bold">
                    {error}
                  </div>
                )}

                {/* حقل الاسم */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-800 block" htmlFor="name">
                    اسم مقدم الطلب ثنائي أو رباعي <span className="text-red-600">*</span>
                  </label>
                  <Input
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="اكتب اسمك الكامل هنا"
                    className="rounded-none border-slate-300 focus:border-emerald-700 focus:ring-emerald-700"
                  />
                </div>

                {/* حقل البريد الإلكتروني */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-800 block" htmlFor="email">
                    البريد الإلكتروني للمتابعة <span className="text-red-600">*</span>
                  </label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@mail.com"
                    dir="ltr"
                    className="text-right rounded-none border-slate-300 focus:border-emerald-700 focus:ring-emerald-700"
                  />
                </div>

                {/* حقل محتوى الرسالة */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-800 block" htmlFor="message">
                    نص الاستفسار أو الطلب بالتفصيل <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="message"
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="flex w-full rounded-none border border-slate-300 bg-white px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 min-h-[140px] resize-y transition-all"
                    placeholder="يرجى كتابة تفاصيل موضوعك هنا بوضوح..."
                  />
                </div>

                {/* زر الإرسال الحكومي الكبير بلون أخضر رسمي وسنبلة صفراء خفيفة في الـ hover */}
                <Button 
                  type="submit" 
                  className="w-full gap-2 mt-2 rounded-none bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-3 transition-colors shadow-none" 
                  disabled={loading || !supabaseConfigured}
                >
                  <Send className="w-5 h-5 text-amber-400" />
                  {loading ? 'جاري قيد الطلب بالمنظومة...' : 'إرسال المعاملة رسمياً'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}