import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Search, Loader2, Shield, CheckCircle2, AlertTriangle, Info, Award } from 'lucide-react';

export function Results() {
  const [seatNumber, setSeatNumber] = React.useState('');
  const [studentName, setStudentName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [resultsList, setResultsList] = React.useState<any[]>([]);
  const [templates, setTemplates] = React.useState<any[]>([]);
  const [error, setError] = React.useState('');
  const [searched, setSearched] = React.useState(false);

  // Initialize and Fetch subject templates on mount to dynamically parse subjects state
  React.useEffect(() => {
    const fetchTemplates = async () => {
      if (!supabaseConfigured) return;
      try {
        const { data } = await supabase
          .from('subject_templates')
          .select('*')
          .order('order_index', { ascending: true });
        if (data) {
          setTemplates(data);
        }
      } catch (err) {
        console.error('Failed to load subject templates:', err);
      }
    };
    fetchTemplates();
  }, []);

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
        setError('لم يتم العثور على نتيجة للبيانات المدخلة بالاسم ورقم الجلوس.');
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

  // Helper function to dynamically check subject status
  const getSubjectStatus = (subjectName: string, score: any) => {
    const tmpl = templates.find(t => t.name.trim() === subjectName.trim());
    if (!tmpl) {
      return {
        isPassed: true,
        passingScore: 0,
        isAdded: true,
        maxScore: null,
        passingPct: 50
      };
    }
    
    const maxScore = tmpl.max_score;
    const passingPct = tmpl.passing_percentage ?? 50;
    const passingScore = Math.ceil((maxScore * passingPct) / 100);
    const scoreNum = Number(score);
    
    return {
      isPassed: isNaN(scoreNum) ? true : scoreNum >= passingScore,
      passingScore,
      isAdded: tmpl.is_added_to_total !== false,
      maxScore,
      passingPct
    };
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
            <Shield className="w-4 h-4 text-amber-600" />
            بيان وتفاصيل البحث بالاسم أو رقم الجلوس
          </h4>
          <p className="text-amber-700 text-xs leading-relaxed">
            يمكنك الآن البحث برقم الجلوس فقط أو بالاسم فقط، أو بكليهما لمطابقة وحساب النتيجة. يتم تلوين المواد باللون الأحمر وتنبيه الطالب في حال كانت درجاته أقل من النسبة المقررة للنجاح مئوياً (50% أو 60% كأبرز الأمثلة للمواد غير المضافة).
          </p>
        </div>
      </div>

      <Card className="mb-8 border border-slate-200 shadow-sm">
        <CardContent className="pt-6">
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
              <Button type="submit" disabled={loading} className="w-full gap-2 py-6 text-base font-bold bg-blue-600 hover:bg-blue-700 transition-colors">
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
          {resultsList.map((result, idx) => {
            // Compute real-time pass status for this result card 
            const subjectsList = Object.entries(result.subjects || {});
            const failingSubjects: string[] = [];
            
            subjectsList.forEach(([subject, score]) => {
              const check = getSubjectStatus(subject, score);
              if (!check.isPassed) {
                failingSubjects.push(subject);
              }
            });

            const isPassedOverall = failingSubjects.length === 0;

            return (
              <Card key={result.id || idx} className="overflow-hidden border border-slate-200 shadow-xl">
                <div className="bg-gradient-to-l from-blue-700 to-blue-600 p-8 text-white relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-2xl font-extrabold mb-3">{result.student_name}</h2>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-blue-100 text-sm font-medium">
                      <p>رقم الجلوس: <span className="text-white font-bold">{result.seat_number}</span></p>
                      <p>العام الدراسي: <span className="text-white font-bold">{result.academic_year || 'غير محدد'}</span></p>
                    </div>
                  </div>
                  <div className="absolute -left-8 -top-8 w-40 h-40 bg-blue-500/30 rounded-full blur-3xl"></div>
                </div>

                <CardContent className="p-0">
                  <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-x-reverse divide-y lg:divide-y-0 border-b border-slate-200 bg-slate-50/70">
                    <div className="p-6 text-center">
                      <p className="text-xs font-semibold text-slate-500 mb-1">الفصل الدراسي</p>
                      <p className="font-bold text-base text-slate-900">{result.term || 'الفصل الأول'}</p>
                    </div>
                    <div className="p-6 text-center">
                      <p className="text-xs font-semibold text-slate-500 mb-1">المجموع الكلي للمواد المضافة</p>
                      <p className="font-extrabold text-lg text-slate-900">{result.total_score}</p>
                    </div>
                    <div className="p-6 text-center">
                      <p className="text-xs font-semibold text-slate-500 mb-1">النسبة الكلية للمعدل</p>
                      <p className="font-extrabold text-xl text-blue-700" dir="ltr">{result.percentage}%</p>
                    </div>
                    <div className="p-6 text-center flex flex-col justify-center items-center">
                      <p className="text-xs font-semibold text-slate-500 mb-1">الحالة العامة للطالب</p>
                      {isPassedOverall ? (
                        <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full font-bold text-sm border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4" />
                          ناجح
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-rose-700 bg-rose-50 px-3 py-1 rounded-full font-bold text-sm border border-rose-200">
                          <AlertTriangle className="w-4 h-4 animate-pulse" />
                          راسـب (له دور ثان)
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                      <h3 className="font-bold text-lg text-slate-900">تفاصيل الدرجات وحالة النجاح لكل مادة</h3>
                    </div>

                    {!isPassedOverall && (
                      <div className="mb-6 p-4 bg-red-50 text-red-800 rounded-xl border border-red-100 flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-sm mb-1">تنبيه بالمواد التي لم يحقق بها الطالب حد النجاح الأدنى:</p>
                          <p>يتوجب على الطالب تقديم امتحان دور ثان في المواد التالية نتيجة الحصول على علامات دون حد النجاح الأدنى (50% أو 60% كأبرز الأمثلة المقررة):</p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {failingSubjects.map(subj => (
                              <span key={subj} className="bg-red-200 text-red-900 px-2 py-0.5 rounded-md font-bold">{subj}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr className="text-right">
                            <th className="p-4 font-bold border-b border-slate-200">اسم المادة الدراسي</th>
                            <th className="p-4 font-bold text-center border-b border-slate-200">درجة الطالب الكلية</th>
                            <th className="p-4 font-bold text-center border-b border-slate-200">الحالة التقريبية</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {subjectsList.map(([subject, score]) => {
                            const subInfo = getSubjectStatus(subject, score);
                            return (
                              <tr key={subject} className={`hover:bg-slate-50 transition-colors ${!subInfo.isPassed ? 'bg-rose-50/20' : ''}`}>
                                <td className="p-4 border-b border-slate-100">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-bold text-slate-800">{subject}</span>
                                    <div className="flex gap-2">
                                      {subInfo.maxScore !== null && (
                                        <span className="text-slate-400 text-xs">
                                          الدرجة العظمى: {subInfo.maxScore} (النجاح من {subInfo.passingPct}%)
                                        </span>
                                      )}
                                      {!subInfo.isAdded && (
                                        <span className="text-amber-600 text-[10px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-bold">
                                          لا تضاف للمجموع الكلي
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 text-center font-extrabold text-slate-900 border-b border-slate-100 text-base">
                                  {score === null || score === undefined || score === '' ? (
                                    <span className="text-slate-400 font-normal">غير متوفر</span>
                                  ) : (
                                    <span>{String(score)}</span>
                                  )}
                                </td>
                                <td className="p-4 text-center border-b border-slate-100">
                                  {subInfo.isPassed ? (
                                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                      ناجح
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-bold bg-red-100 text-red-800 border border-red-200 animate-pulse">
                                      راسـب (الحد الأدنى: {subInfo.passingScore})
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
