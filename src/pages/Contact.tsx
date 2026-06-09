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
    // try to fetch logged in user to pre-fill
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
      setError('قاعدة البيانات غير متصلة.');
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
      setError(err.message || 'حدث خطأ أثناء إرسال الرسالة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">تواصل معنا</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          نحن هنا للإجابة على استفساراتكم. يرجى ملء النموذج أدناه وسيتم الرد عليكم في أقرب وقت.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12 items-start">
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-start gap-4">
            <div className="bg-blue-50 p-4 rounded-xl shrink-0">
              <MapPin className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">العنوان</h3>
              <p className="text-slate-600">محافظة الشرقية، مركز الزقازيق، قرية بنايوس</p>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-start gap-4">
            <div className="bg-emerald-50 p-4 rounded-xl shrink-0">
              <Phone className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">الهاتف</h3>
              <p className="text-slate-600" dir="ltr">+20 123 456 7890</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-start gap-4">
            <div className="bg-purple-50 p-4 rounded-xl shrink-0">
              <Mail className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">البريد الإلكتروني</h3>
              <p className="text-slate-600" dir="ltr">contact@banayous-school.edu.eg</p>
            </div>
          </div>
        </div>

        <Card className="shadow-lg border-0 ring-1 ring-slate-100">
          <CardHeader>
            <CardTitle>أرسل رسالة</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {success && (
                <div className="p-4 bg-emerald-50 text-emerald-800 text-sm rounded-xl border border-emerald-100 font-medium">
                  تم إرسال رسالتك بنجاح. شكراً لتواصلك معنا.
                </div>
              )}
              {error && (
                <div className="p-4 bg-red-50 text-red-800 text-sm rounded-xl border border-red-100 font-medium">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700" htmlFor="name">
                  الاسم الكامل
                </label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="محمد أحمد"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700" htmlFor="email">
                  البريد الإلكتروني
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@mail.com"
                  dir="ltr"
                  className="text-right"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700" htmlFor="message">
                  الرسالة
                </label>
                <textarea
                  id="message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[120px] resize-y transition-all"
                  placeholder="اكتب استفسارك هنا..."
                />
              </div>

              <Button type="submit" className="w-full gap-2 mt-2" disabled={loading || !supabaseConfigured}>
                <Send className="w-5 h-5" />
                {loading ? 'جاري الإرسال...' : 'إرسال الرسالة'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
