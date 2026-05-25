import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Bell, Calendar, Loader2, AlertCircle } from 'lucide-react';

export function Announcements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      setAnnouncements(data || []);
    } catch (err: any) {
      setError(err.message || 'فشل في تحميل الإعلانات الرسمية. يرجى المحاولة لاحقاً.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        {/* تغيير لون الـ Loader للأخضر الحكومي */}
        <Loader2 className="animate-spin h-8 w-8 text-emerald-700" />
      </div>
    );
  }

  return (
    // الخلفية أصبحت رمادي فاتح جداً شبيه بالورق الحكومي الرسمي
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-slate-50/50">
      
      {/* القسم العلوي: ترويسة رسمية للمديرية */}
      <header className="text-center mb-12 border-b-2 border-emerald-800 pb-8">
        <div className="mx-auto bg-emerald-800 w-16 h-16 rounded-none flex items-center justify-center mb-4 ring-4 ring-amber-500/30">
          {/* أيقونة الجرس باللون الأصفر السنبلي */}
          <Bell className="h-8 w-8 text-amber-400" />
        </div>
        {/* SEO: عنوان رئيسي صريح يحتوي على الكلمات المفتاحية للمحافظة */}
        <h1 className="text-3xl font-extrabold text-emerald-9050 text-emerald-900 mb-4 tracking-tight">
          لوحة الإعلانات والتنبيهات الرسمية | محافظة الشرقية
        </h1>
        <p className="text-slate-700 font-medium max-w-2xl mx-auto">
          القرارات الوزارية الصادرة، جداول الامتحانات، والتعميمات الصادرة عن مديرية التربية والتعليم بالشرقية.
        </p>
      </header>

      {error ? (
        <div className="p-4 bg-red-50 text-red-900 rounded-none border-r-4 border-red-600 mb-8 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
          <p className="font-bold">{error}</p>
        </div>
      ) : announcements.length === 0 ? (
        <Card className="border border-slate-300 rounded-none shadow-none bg-white text-center py-16">
          <Bell className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">لا توجد تعميمات أو إعلانات جارية حالياً</h3>
          <p className="text-slate-500">سيتم إدراج الخطابات الرسمية فور صدورها من إدارة المحافظة.</p>
        </Card>
      ) : (
        // عرض الإعلانات على شكل شبكة رسمية بحواف حادة
        <div className="grid gap-6 md:grid-cols-2">
          {announcements.map((announcement) => (
            // SEO: استخدام وسم article بدلاً من الـ div العادي ليقرأه جوجل كخبر مستقل
            <article key={announcement.id}>
              <Card className="shadow-none border border-slate-300 rounded-none bg-white hover:border-emerald-700 transition-all border-r-4 border-r-emerald-800">
                
                <CardHeader className="bg-slate-100/80 border-b border-slate-200 pb-4">
                  <div className="flex justify-between items-start gap-4">
                    {/* SEO & UI: عنوان فرعي قوي وحاد */}
                    <CardTitle className="text-lg font-bold text-emerald-900 line-clamp-2 leading-snug">
                      {announcement.title}
                    </CardTitle>
                    
                    {/* SEO: استخدام وسم time وإضافة خاصية dateTime لمساعدة زواحف جوجل */}
                    <time 
                      dateTime={announcement.created_at} 
                      className="flex items-center gap-1 text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-none shrink-0" 
                      dir="ltr"
                    >
                      <Calendar className="w-3 h-3 text-emerald-700" />
                      {new Date(announcement.created_at).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </time>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 bg-white">
                  {/* محتوى الخبر بأسلوب منسق للخطابات الرسمية */}
                  <p className="text-slate-800 leading-relaxed whitespace-pre-wrap font-normal text-sm md:text-base">
                    {announcement.content}
                  </p>
                </CardContent>

              </Card>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}