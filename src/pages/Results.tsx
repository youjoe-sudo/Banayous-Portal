import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { Search, Loader2, CheckCircle2, AlertTriangle, Info, Printer, Shield } from 'lucide-react';

export function Results() {
  const [seatNumber, setSeatNumber] = React.useState('');
  const [studentName, setStudentName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [resultsList, setResultsList] = React.useState<any[]>([]);
  const [templates, setTemplates] = React.useState<any[]>([]);
  const [error, setError] = React.useState('');

  // جلب قوالب المواد لمعرفة الدرجات وحالة النجاح والرسوب
  React.useEffect(() => {
    const fetchTemplates = async () => {
      if (!supabaseConfigured) return;
      try {
        const { data } = await supabase
          .from('subject_templates')
          .select('*')
          .order('order_index', { ascending: true });
        if (data) setTemplates(data);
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
      setError('يرجى إدخال رقم الجلوس أو اسم الطالب.');
      return;
    }

    setLoading(true);
    setError('');
    setResultsList([]);

    try {
      let query = supabase.from('results').select('*');
      if (seatNumber.trim()) query = query.eq('seat_number', seatNumber.trim());
      if (studentName.trim()) query = query.ilike('student_name', `%${studentName.trim()}%`);

      const { data, error: dbError } = await query;
      if (dbError) throw dbError;
      
      if (!data || data.length === 0) {
        setError('عذراً، لم يتم العثور على أي نتيجة مطابقة للبيانات المدخلة.');
      } else {
        setResultsList(data);
      }
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء جلب البيانات.');
    } finally {
      setLoading(false);
    }
  };

  const getSubjectStatus = (subjectName: string, score: any) => {
    const tmpl = templates.find(t => t.name.trim() === subjectName.trim());
    if (!tmpl) return { isPassed: true, passingScore: 0, isAdded: true, maxScore: null, passingPct: 50 };
    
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

  // فتح صفحة الطباعة في تابة جديدة وتمرير البيانات عبر الـ sessionStorage
  const openPrintPage = (result: any) => {
    const token = Math.random().toString(36).substring(2, 15);
    const printData = { result, templates };
    sessionStorage.setItem(`print_token_${token}`, JSON.stringify(printData));
    window.open(`/print-result?token=${token}`, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10" dir="rtl">
      {/* الهيدر والترحيب */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-2 h-8 bg-gradient-to-b from-indigo-600 to-violet-600 rounded-full"></div>
          <h2 className="text-2xl font-black text-slate-900">بوابة استعلام نتائج الطلاب</h2>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-start gap-3">
          <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
          <p className="text-slate-600 text-xs sm:text-sm font-medium">
            يمكنك فحص النتائج باستخدام رقم الجلوس أو اسم الطالب. لطباعة شهادة رسمية ملمومة في صفحة واحدة، اضغط على زر <strong>توليد ورقة طباعة معتمدة</strong> بعد ظهور النتيجة.
          </p>
        </div>
      </div>

      {/* نموذج البحث */}
      <Card className="mb-8 border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="pt-6 bg-white">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">رقم الجلوس</label>
              <Input
                value={seatNumber}
                onChange={(e) => setSeatNumber(e.target.value)}
                placeholder="مثال: 10234"
                dir="ltr"
                className="text-right h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">اسم الطالب بالكامل</label>
              <Input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="أدخل اسم الطالب للبحث..."
                className="h-11 rounded-xl"
              />
            </div>
            <div className="md:col-span-2">
              <Button 
                type="submit" 
                disabled={loading} 
                className="w-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-xl shadow-md transition-all"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>جاري جلب سجلات النتيجة...</span>
                  </div>
                ) : (
                  <span>عرض شهادة النتيجة التفصيلية</span>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* عرض الخطأ إن وجد */}
      {error && (
        <div className="p-4 bg-rose-50 text-rose-800 rounded-xl border border-rose-100 text-center text-sm font-bold mb-6">
          {error}
        </div>
      )}

      {/* قائمة النتائج التفصيلية */}
      {resultsList.length > 0 && (
        <div className="space-y-8">
          {resultsList.map((result, idx) => {
            const subjectsList = Object.entries(result.subjects || {});
            
            // تقسيم المواد 
            const addedSubjects: Array<[string, any]> = [];
            const nonAddedSubjects: Array<[string, any]> = [];
            const failingRequiredSubjects: string[] = [];
            const failingOptionalSubjects: string[] = [];

            subjectsList.forEach(([subject, score]) => {
              const check = getSubjectStatus(subject, score);
              if (!check.isPassed) {
                if (check.isAdded) {
                  failingRequiredSubjects.push(subject);
                } else {
                  failingOptionalSubjects.push(subject);
                }
              }

              if (check.isAdded) {
                addedSubjects.push([subject, score]);
              } else {
                nonAddedSubjects.push([subject, score]);
              }
            });

            const isPassedOverall = failingRequiredSubjects.length === 0;

            return (
              <Card key={result.id || idx} className="overflow-hidden border border-slate-200 shadow-xl rounded-2xl bg-white">
                {/* هيدر الكارت */}
                <div className="bg-slate-900 p-6 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-bold">{result.student_name}</h2>
                    <p className="text-xs text-slate-400 mt-1">رقم الجلوس: {result.seat_number} | العام الدراسي: {result.academic_year || 'غير محدد'}</p>
                  </div>
                  <Button
                    onClick={() => openPrintPage(result)}
                    className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 h-10 rounded-xl transition-all shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    <span>توليد ورقة طباعة معتمدة (A4)</span>
                  </Button>
                </div>

                {/* صف المؤشرات الرقمية السريعة */}
                <CardContent className="p-0">
                  <div className="grid grid-cols-3 gap-1 text-center bg-slate-50/80 p-5 border-b border-slate-200 text-xs font-bold">
                    <div>
                      <p className="text-slate-500 mb-1">المجموع الكلي للمواد</p>
                      <p className="text-slate-900 text-lg font-black">{result.total_score}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 mb-1">النسبة المئوية</p>
                      <p className="text-indigo-600 text-lg font-black">{result.percentage}%</p>
                    </div>
                    <div className="flex flex-col justify-center items-center">
                      <p className="text-slate-500 mb-1">الحالة العامة</p>
                      {isPassedOverall ? (
                        <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-0.5 rounded-full text-xs font-bold">ناجح</span>
                      ) : (
                        <span className="text-rose-700 bg-rose-50 border border-rose-200 px-3 py-0.5 rounded-full text-xs font-bold">له دور ثان</span>
                      )}
                    </div>
                  </div>

                  {/* تفاصيل درجات المواد */}
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-1.5 h-5 bg-indigo-600 rounded-full"></div>
                      <h3 className="font-bold text-sm text-slate-800">بيان درجات المواد الدراسيّة بالتفصيل:</h3>
                    </div>

                    {/* تنبيه بالمواد الأساسية المسببة للرسوب */}
                    {!isPassedOverall && (
                      <div className="mb-6 p-4 bg-rose-50 text-rose-900 rounded-xl border border-rose-100 text-xs">
                        <p className="font-bold mb-1 flex items-center gap-1"><AlertTriangle className="w-4 h-4 text-rose-600" /> تنبيه بالمواد الأساسية التي لم يحقق بها الطالب حد النجاح الأدنى:</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {failingRequiredSubjects.map(subj => (
                            <span key={subj} className="bg-rose-200 text-rose-950 px-2 py-0.5 rounded font-bold">{subj}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* جدول المواد التي تضاف للمجموع */}
                    {addedSubjects.length > 0 && (
                      <div className="mb-6">
                        <h4 className="font-bold text-slate-700 mb-2 text-sm">● المواد الأساسية (تضاف للمجموع)</h4>
                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                          <table className="w-full text-xs sm:text-sm text-right">
                            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                              <tr>
                                <th className="p-3 font-bold">اسم المادة</th>
                                <th className="p-3 font-bold text-center">درجة الطالب</th>
                                <th className="p-3 font-bold text-center">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {addedSubjects.map(([subject, score]) => {
                                const subInfo = getSubjectStatus(subject, score);
                                return (
                                  <tr key={subject} className={`hover:bg-slate-50/50 transition-colors ${!subInfo.isPassed ? 'bg-rose-50/20' : ''}`}>
                                    <td className="p-3">
                                      <div className="flex flex-col">
                                        <span className="font-bold text-slate-900">{subject}</span>
                                        {subInfo.maxScore !== null && (
                                          <span className="text-slate-400 text-[10px]">الدرجة العظمى: {subInfo.maxScore} (النجاح من {subInfo.passingPct}%)</span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-3 text-center font-black text-slate-900 text-base">
                                      {score === null || score === undefined || score === '' ? <span className="text-slate-400 font-normal">غير متوفر</span> : String(score)}
                                    </td>
                                    <td className="p-3 text-center">
                                      {subInfo.isPassed ? (
                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">ناجح</span>
                                      ) : (
                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800 border border-rose-200">راسب</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* جدول الأنشطة والمواد التي لا تضاف للمجموع */}
                    {nonAddedSubjects.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-700 mb-2 text-sm">● الأنشطة والمواد التي (لا تضاف للمجموع)</h4>
                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                          <table className="w-full text-xs sm:text-sm text-right">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                              <tr>
                                <th className="p-3 font-bold">المادة / النشاط</th>
                                <th className="p-3 font-bold text-center">الدرجة</th>
                                <th className="p-3 font-bold text-center">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {nonAddedSubjects.map(([subject, score]) => {
                                const subInfo = getSubjectStatus(subject, score);
                                return (
                                  <tr key={subject} className={`hover:bg-slate-50/50 transition-colors ${!subInfo.isPassed ? 'bg-rose-50/20' : ''}`}>
                                    <td className="p-3">
                                      <div className="flex flex-col">
                                        <span className="font-bold text-slate-700">{subject}</span>
                                        {subInfo.maxScore !== null && (
                                          <span className="text-slate-400 text-[10px]">الدرجة العظمى: {subInfo.maxScore}</span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-3 text-center font-bold text-slate-700 text-sm">
                                      {score === null || score === undefined || score === '' ? <span className="text-slate-400 font-normal">غير متوفر</span> : String(score)}
                                    </td>
                                    <td className="p-3 text-center">
                                      {subInfo.isPassed ? (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">اجتاز</span>
                                      ) : (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-50 text-rose-600 border border-rose-100">لم يجتز</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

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