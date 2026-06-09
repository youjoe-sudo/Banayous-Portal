import React, { useEffect, useState } from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Bell, Calendar, Loader2, AlertCircle, ArrowLeft, Sparkles } from 'lucide-react';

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
      setError(err.message || 'فشل في تحميل الإعلانات. يرجى المحاولة لاحقاً.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[60vh] gap-4">
        <div className="relative flex items-center justify-center">
          <div className="absolute animate-ping h-12 w-12 rounded-full bg-indigo-400/30 opacity-75"></div>
          <Loader2 className="animate-spin h-10 w-10 text-indigo-600 relative z-10" />
        </div>
        <p className="text-sm font-semibold text-slate-500 animate-pulse">جاري جلب أحدث الأخبار...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative overflow-hidden">
      {/* عناصر جمالية في الخلفية لإعطاء طابع مودرن */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-100/40 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-violet-100/40 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* الهيدر الجديد بتصميم فخم */}
      <div className="text-center mb-16 relative">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold mb-4 shadow-sm backdrop-blur-sm">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
          <span>آخر التحديثات والمستجدات</span>
        </div>
        
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 bg-clip-text text-transparent">
          الإعلانات والتنبيهات العامة
        </h1>
        <p className="text-slate-600 max-w-xl mx-auto text-base sm:text-lg font-medium leading-relaxed">
          كن على اطلاع دائم بكل ما يخص مسيرتك التعليمية، مواعيد الامتحانات، والتنبيهات الفورية أولاً بأول.
        </p>
      </div>

      {error ? (
        <div className="p-5 bg-rose-50/80 backdrop-blur-sm text-rose-900 rounded-2xl mb-8 flex items-start gap-4 border border-rose-100 shadow-sm max-w-2xl mx-auto">
          <div className="p-2 bg-rose-100 rounded-xl text-rose-600 shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm mb-1">خطأ في تحميل البيانات</h4>
            <p className="text-xs text-rose-700/90 leading-relaxed">{error}</p>
          </div>
        </div>
      ) : announcements.length === 0 ? (
        <Card className="border border-slate-200/60 shadow-xl shadow-slate-100/50 bg-white/70 backdrop-blur-md text-center py-20 max-w-2xl mx-auto rounded-3xl">
          <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner">
            <Bell className="w-7 h-7 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">الوحـة هادئة حالياً</h3>
          <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed">
            لا توجد إعلانات نشطة في هذه اللحظة. فور نشر أي خبر أو تنبيه جديد ستجده يضيء هنا مباشرة!
          </p>
        </Card>
      ) : (
        <div className="grid gap-8 md:grid-cols-2">
          {announcements.map((announcement) => (
            <Card 
              key={announcement.id} 
              className="group bg-white border border-slate-200/70 shadow-md rounded-3xl overflow-hidden hover:-translate-y-1 hover:shadow-xl hover:ring-4 hover:ring-indigo-50 transition-all duration-300 flex flex-col"
            >
              <CardHeader className="p-6 pb-4 border-b border-slate-100 bg-gradient-to-b from-slate-50/50 to-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                      <Bell className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-lg font-bold text-slate-900 group-hover:text-indigo-950 transition-colors line-clamp-2">
                      {announcement.title}
                    </CardTitle>
                  </div>
                  
                  <div className="flex items-center gap-1.5 text-xs font-bold bg-slate-100 border border-slate-200/60 text-slate-600 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto shadow-sm" dir="ltr">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {new Date(announcement.created_at).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="p-6 pt-5 flex-grow flex flex-col justify-between">
                <p className="text-slate-600 font-medium text-sm sm:text-base leading-relaxed whitespace-pre-wrap mb-6">
                  {announcement.content}
                </p>
                
                <div className="flex items-center gap-1 text-xs font-bold text-indigo-600 group-hover:gap-2 transition-all mt-auto pt-2">
                  <span>تفاصيل الإعلان</span>
                  <ArrowLeft className="w-3.5 h-3.5 transform group-hover:-translate-x-0.5 transition-transform" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}