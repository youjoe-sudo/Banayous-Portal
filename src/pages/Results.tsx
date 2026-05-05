import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Search, Loader2, Shield } from 'lucide-react';

export function Results() {
  const [seatNumber, setSeatNumber] = React.useState('');
  const [studentName, setStudentName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [resultsList, setResultsList] = React.useState<any[]>([]);
  const [error, setError] = React.useState('');
  const [searched, setSearched] = React.useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات غير متصلة.');
      return;
    }
    if (!seatNumber.trim() && !studentName.trim()) {
      setError('يرجى إدخال رقم الجلوس أو اسم الطالب على الأقل للبحث.');
      return;
    }

    setLoading(true);
    setError('');
    setResultsList([]);
    setSearched(true);

    try {
      let query = supabase.from('results').select('*');
      
      if (seatNumber.trim()) {
        query = query.eq('seat_number', seatNumber.trim());
      }
      if (studentName.trim()) {
        query = query.ilike('student_name', `%${studentName.trim()}%`);
      }

      const { data, error: dbError } = await query;

      if (dbError) {
        throw dbError;
      } else if (!data || data.length === 0) {
        setError('لم يتم العثور على نتيجة للبيانات المدخلة.');
      } else {
        setResultsList(data);
      }
    } catch (err: any) {
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('فشل الاتصال بالخادم (Failed to fetch). تأكد من إعدادات روابط Supabase وصلاحيات CORS من إعدادات المشروع.');
      } else {
        setError(err.message || 'حدث خطأ أثناء البحث.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-2 h-8 bg-blue-600 rounded-full"></div>
          <h2 className="text-2xl font-bold text-slate-900">استعلام عن نتيجة الطالب</h2>
        </div>
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl">
          <h4 className="text-amber-800 font-bold text-sm mb-2 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            البحث عن النتيجة
          </h4>
          <p className="text-amber-700 text-xs leading-relaxed">
            يمكنك الآن البحث برقم الجلوس فقط أو بالاسم فقط، أو بكليهما معاً للحصول على نتائج أدق.
          </p>
        </div>
      </div>

      <Card className="mb-8">
        <CardContent>
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">رقم الجلوس (اختياري)</label>
              <Input
                value={seatNumber}
                onChange={(e) => setSeatNumber(e.target.value)}
                placeholder="أدخل رقم الجلوس هنا..."
                dir="ltr"
                className="text-right"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">اسم الطالب (اختياري)</label>
              <Input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="أدخل الاسم أو جزء منه..."
              />
            </div>
            <div className="md:col-span-2 mt-2">
              <Button type="submit" disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                عرض النتيجة الآن
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-100 text-center font-bold mb-8">
          {error}
        </div>
      )}

      {resultsList.length > 0 && (
        <div className="space-y-8">
          {resultsList.map((result, index) => (
            <Card key={result.id || index} className="overflow-hidden border-0 ring-1 ring-blue-100 shadow-xl">
              <div className="bg-blue-600 p-8 text-white rounded-t-2xl relative overflow-hidden">
                <div className="relative z-10">
                  <h2 className="text-2xl font-bold mb-2">{result.student_name}</h2>
                  <div className="flex gap-4 text-blue-100 font-medium">
                    <p>رقم الجلوس: <span className="text-white font-bold">{result.seat_number}</span></p>
                    <p>العام الدراسي: <span className="text-white font-bold">{result.academic_year}</span></p>
                  </div>
                </div>
                <div className="absolute -left-8 -top-8 w-40 h-40 bg-blue-500/30 rounded-full blur-2xl"></div>
              </div>
              <CardContent className="p-0">
                <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-x-reverse divide-y lg:divide-y-0 border-b border-slate-100 bg-slate-50">
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-1">الفصل الدراسي</p>
                    <p className="font-bold text-lg text-slate-900">{result.term}</p>
                  </div>
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-1">المجموع الكلي</p>
                    <p className="font-bold text-lg text-slate-900">{result.total_score}</p>
                  </div>
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-1">النسبة المئوية</p>
                    <p className="font-bold text-xl text-blue-600" dir="ltr">{result.percentage}%</p>
                  </div>
                  <div className="p-6 text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-1">الحالة</p>
                    <p className="font-bold text-lg text-emerald-600">ناجح</p>
                  </div>
                </div>
                
                <div className="p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                    <h3 className="font-bold text-lg text-slate-900">تفاصيل الدرجات</h3>
                  </div>
                  
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr className="text-right">
                        <th className="p-4 font-semibold rounded-r-lg">المادة</th>
                        <th className="p-4 font-semibold rounded-l-lg">الدرجة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(result.subjects || {}).map(([subject, score]) => (
                        <tr key={subject} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-medium text-slate-700">{subject}</td>
                          <td className="p-4 font-bold text-slate-900">{String(score)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
