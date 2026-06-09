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
      setError(err.message || 'فشل في تحميل الإعلانات. يرجى المحاولة لاحقاً.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <div className="mx-auto bg-amber-100 w-16 h-16 rounded-2xl flex items-center justify-center mb-4">
          <Bell className="h-8 w-8 text-amber-600" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-4">الإعلانات والتنبيهات</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          تابع أحدث الأخبار، التنبيهات المهمة، ومواعيد الامتحانات.
        </p>
      </div>

      {error ? (
        <div className="p-4 bg-red-50 text-red-800 rounded-xl mb-8 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
          <p>{error}</p>
        </div>
      ) : announcements.length === 0 ? (
        <Card className="border-0 shadow-sm ring-1 ring-slate-100 bg-slate-50 text-center py-16">
          <Bell className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">لا توجد إعلانات حالياً</h3>
          <p className="text-slate-500">سيتم عرض التنبيهات والأخبار الجديدة هنا فور نشرها.</p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {announcements.map((announcement) => (
            <Card key={announcement.id} className="shadow-sm border-0 ring-1 ring-slate-200 hover:shadow-md transition-all">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl font-bold text-slate-900 line-clamp-1">
                    {announcement.title}
                  </CardTitle>
                  <span className="flex items-center gap-1 text-xs font-semibold bg-white border border-slate-200 text-slate-500 px-2 py-1 rounded-lg shrink-0 whitespace-nowrap" dir="ltr">
                    <Calendar className="w-3 h-3" />
                    {new Date(announcement.created_at).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {announcement.content}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
