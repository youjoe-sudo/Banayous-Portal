import React from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { Search, Loader2, Shield, Printer, FileText, CheckCircle, XCircle, BookOpen, Layers, Award, Calendar, Hash } from 'lucide-react';

// دالة البلدوزر: لتنظيف النصوص من المسافات، السطور الجديدة، والهمزات تماماً لضمان التطابق المعتمد
const normalizeText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/[\r\n\t]/g, ' ')  // تحويل أي سطر جديد أو تاب إلى مسافة عادية (حل مشكلة كسر السطور في الشيت)
    .replace(/[أإآا]/g, 'ا')     // توحيد الألفات
    .replace(/[ةه]/g, 'ه')       // توحيد التاء المربوطة والهاء
    .replace(/[ىي]/g, 'ي')       // توحيد الياء
    .replace(/\s+/g, '')        // إزالة جميع المسافات تماماً لجعل الكلمة مصمتة ومضمونة المطابقة
    .trim();
};

export function Results() {
  const [seatNumber, setSeatNumber] = React.useState('');
  const [studentName, setStudentName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [resultsList, setResultsList] = React.useState<any[]>([]);
  const [nonIncludedSubjects, setNonIncludedSubjects] = React.useState<string[]>([]);
  const [error, setError] = React.useState('');
  const [searched, setSearched] = React.useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError('قاعدة البيانات غير متصلة بالخادم حالياً.');
      return;
    }
    if (!seatNumber.trim() && !studentName.trim()) {
      setError('يرجى إدخال رقم الجلوس أو اسم الطالب على الأقل للاستعلام.');
      return;
    }

    setLoading(true);
    setError('');
    setResultsList([]);
    setSearched(true);

    try {
      let resultQuery = supabase.from('results').select('*');
      if (seatNumber.trim()) {
        resultQuery = resultQuery.eq('seat_number', seatNumber.trim());
      }
      if (studentName.trim()) {
        resultQuery = resultQuery.ilike('student_name', `%${studentName.trim()}%`);
      }

      // جلب بيانات الطلاب وجدول المواد المستبعدة بالتوازي لسرعة الأداء
      const [resultResponse, subjectsResponse] = await Promise.all([
        resultQuery,
        supabase.from('subjects').select('name').eq('is_included', false)
      ]);

      if (resultResponse.error) throw resultResponse.error;
      
      if (subjectsResponse.data) {
        const namesArray = subjectsResponse.data.map(sub => sub.name);
        setNonIncludedSubjects(namesArray);
      }

      if (!resultResponse.data || resultResponse.data.length === 0) {
        setError('لم يتم العثور على أي نتائج تطابق البيانات المدخلة في دفاتر الإدارة.');
      } else {
        setResultsList(resultResponse.data);
      }
    } catch (err: any) {
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('فشل الاتصال بالخادم. يرجى التحقق من الشبكة وإعدادات CORS.');
      } else {
        setError(err.message || 'حدث خطأ غير متوقع أثناء استخراج النتيجة.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-slate-50/40 min-h-screen font-sans antialiased">
      
      {/* ستايل الطباعة الأسطوري - يحول الشهادة لتحفة مرسومة هندسياً على ورق A4 */}
      <style>{`
        @media print {
          body { 
            background: white !important; 
            color: black !important; 
            padding: 0 !important; 
            margin: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print { display: none !important; }
          
          /* حاوية الشهادة الرسمية للطباعة */
          .print-container { 
            border: 4px double #0f172a !important; 
            border-radius: 0px !important; 
            padding: 30px !important; 
            box-shadow: none !important;
            background: white !important;
            margin: 0 auto !important;
            width: 100% !important;
            max-width: 210mm !important; /* حجم الورقة القياسي A4 */
            min-height: 297mm !important;
            box-sizing: border-box !important;
          }

          /* الجداول أثناء الطباعة */
          .print-table {
            border: 2px solid #0f172a !important;
            border-collapse: collapse !important;
            width: 100% !important;
          }
          .print-table th {
            background-color: #0f172a !important;
            color: white !important;
            border: 1px solid #0f172a !important;
            padding: 10px !important;
            font-size: 13px !important;
            font-weight: bold !important;
          }
          .print-table td {
            border: 1px solid #475569 !important;
            padding: 10px !important;
            font-size: 13px !important;
            color: black !important;
            font-weight: bold !important;
          }
        }
      `}</style>

      {/* الـ Header الفخم المتناسق مع الهوية الحديثة */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 animate-pulse" />
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">بوابة الاستعلام عن نتائج الطلاب</h1>
          </div>
          <p className="text-slate-500 font-medium text-xs md:text-sm">النظام المركزي المعتمد لاستخراج بيانات درجات وشهادات الطلاب</p>
        </div>
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white px-5 py-3 rounded-2xl text-xs font-black flex items-center gap-2 shadow-md">
          <Shield className="w-4 h-4 text-indigo-400" />
          نظام التدقيق والفرز التلقائي v2.5
        </div>
      </div>

      {/* كرت البحث الفخم والسلس */}
      <Card className="mb-8 rounded-3xl border border-slate-200 shadow-sm bg-white no-print overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-indigo-500" /> رقم الجلوس الرسمي للطالب
              </label>
              <Input
                value={seatNumber}
                onChange={(e) => setSeatNumber(e.target.value)}
                placeholder="مثال: 45012"
                dir="ltr"
                className="text-right rounded-xl h-11 text-xs border-slate-200 font-bold focus:border-indigo-600 focus:ring-0"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-indigo-500" /> اسم الطالب رباعي كما هو مقيد
              </label>
              <Input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="أدخل الاسم الكامل للطالب..."
                className="rounded-xl h-11 text-xs border-slate-200 font-bold focus:border-indigo-600 focus:ring-0"
              />
            </div>
            <div className="md:col-span-2 mt-2">
              <Button type="submit" disabled={loading} className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl shadow-md shadow-indigo-100 transition-all gap-2 text-xs">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                بدء فحص السجلات واستخراج بيان الدرجات
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-900 rounded-2xl border border-rose-100 text-center text-xs font-black mb-8 no-print shadow-sm">
          🚨 {error}
        </div>
      )}

      {/* لوحة عرض الشهادات والطباعة الحية */}
      {resultsList.length > 0 && (
        <div className="space-y-12">
          {resultsList.map((result, index) => {
            const allSubjects = Object.entries(result.subjects || {});
            
            // تنظيف القائمة المجلوبة من قاعدة البيانات للمقارنة المصمتة
            const normalizedNonIncluded = nonIncludedSubjects.map(sub => normalizeText(sub));

            // الفرز الذكي والمعالج ضد السطور الجديدة والمسافات والهمزات بناءً على الـ DB الحية
            const includedSubjects = allSubjects.filter(([sub]) => !normalizedNonIncluded.includes(normalizeText(sub)));
            const excludedSubjects = allSubjects.filter(([sub]) => normalizedNonIncluded.includes(normalizeText(sub)));

            return (
              <Card key={result.id || index} className="print-container overflow-hidden border border-slate-200 rounded-3xl shadow-xl bg-white transition-all duration-300">
                
                {/* ترويسة بيان الدرجات الاحترافية المرسومة */}
                <div className="bg-slate-50/70 print:bg-transparent border-b border-b-slate-100 print:border-b-2 print:border-b-slate-900 p-6 md:p-8 text-slate-900 relative">
                  
                  {/* ترويسة تظهر دائمًا في العرض والطباعة بشكل مذهل وأنيق */}
                  <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-6 text-xs font-bold">
                    <div className="text-right space-y-1">
                      <p className="text-slate-500 print:text-black">وزارة التربية والتعليم والتعليم الفني</p>
                      <p className="text-slate-500 print:text-black">مديرية التربية والتعليم بمحافظة الشرقية</p>
                      <p className="text-slate-500 print:text-black">إدارة الزقازيق التعليمية</p>
                      <p className="font-black text-sm text-indigo-950 print:text-black">مدرسة بنايوس الثانوية المشتركة</p>
                    </div>
                    <div className="text-center border-2 border-slate-950 p-2.5 font-black text-xs bg-slate-900 text-white print:bg-slate-100 print:text-black tracking-wide rounded-xl print:rounded-none">
                      بيان درجات رسمي ومعتمد للطلاب
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md mb-1 inline-block no-print">
                        وثيقة رقمية معتمدة ومطابقة للجداول المركزية
                      </span>
                      <h2 className="text-xl md:text-2xl font-black text-slate-950 tracking-tight print:text-black print:text-xl print:mb-2">{result.student_name}</h2>
                      
                      {/* كرت موديولر يعرض بيانات الطالب كأنه مرسوم هندسياً */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:flex print:gap-8 text-xs text-slate-600 mt-3 font-bold">
                        <div className="bg-white print:bg-transparent border print:border-0 border-slate-200 p-2.5 rounded-xl flex items-center gap-2">
                          <Hash className="w-4 h-4 text-indigo-600 print:hidden" />
                          <span>رقم الجلوس: <span className="text-slate-950 font-black font-mono text-sm">{result.seat_number}</span></span>
                        </div>
                        <div className="bg-white print:bg-transparent border print:border-0 border-slate-200 p-2.5 rounded-xl flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-indigo-600 print:hidden" />
                          <span>العام الدراسي: <span className="text-slate-950 font-black">{result.academic_year || '2025 / 2026'}</span></span>
                        </div>
                        <div className="bg-white print:bg-transparent border print:border-0 border-slate-200 p-2.5 rounded-xl flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-indigo-600 print:hidden" />
                          <span>الفصل الدراسي: <span className="text-slate-950 font-black">{result.term}</span></span>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handlePrint}
                      type="button"
                      className="no-print bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl h-10 gap-2 px-5 shadow-sm shrink-0 transition-colors"
                    >
                      <Printer className="w-4 h-4 text-indigo-400" />
                      طباعة بيان الدرجات الفوري
                    </Button>
                  </div>
                </div>

                <CardContent className="p-0">
                  {/* شريط الإحصائيات والمجموع */}
                  <div className="grid grid-cols-2 md:grid-cols-3 border-b border-slate-100 bg-slate-50/30 print:bg-transparent print:my-6">
                    <div className="p-5 text-center border-l border-slate-100 print:border-l-2 print:border-l-slate-900">
                      <p className="text-[11px] font-black text-slate-400 print:text-black mb-1">المجموع الكلي للمواد الأساسية</p>
                      <p className="font-black text-2xl text-slate-900 font-mono">{result.total_score}</p>
                    </div>
                    <div className="p-5 text-center md:border-l border-slate-100 print:border-l-2 print:border-l-slate-900">
                      <p className="text-[11px] font-black text-slate-400 print:text-black mb-1">النسبة المئوية المحصّلة</p>
                      <p className="font-black text-2xl text-indigo-600 print:text-black font-mono" dir="ltr">{result.percentage}%</p>
                    </div>
                    <div className="p-5 col-span-2 md:col-span-1 text-center bg-indigo-50/20 print:bg-transparent flex flex-col justify-center items-center">
                      <p className="text-[11px] font-black text-indigo-950/60 print:text-black mb-0.5">حالة وتصنيف الطالب العام</p>
                      <p className="font-black text-sm text-indigo-950 print:text-black flex items-center gap-1 bg-white print:bg-transparent border border-indigo-100/80 print:border-0 px-3 py-1 rounded-xl">
                        <Award className="w-4 h-4 text-indigo-600 print:hidden shrink-0" />
                        ناجح وله حق الانتقال
                      </p>
                    </div>
                  </div>
                  
                  {/* الجدول الأول: المواد الدراسية الأساسية */}
                  <div className="p-6 md:p-8">
                    <div className="flex items-center gap-2 mb-4">
                      <FileText className="w-4 h-4 text-indigo-600 print:hidden" />
                      <h3 className="font-black text-sm text-slate-900 print:text-black">أولاً: المقررات والمواد الدراسية الأساسية (تضاف للمجموع الكلي)</h3>
                    </div>
                    
                    <div className="overflow-hidden border border-slate-200/80 rounded-2xl print:rounded-none shadow-sm print:shadow-none">
                      <table className="w-full text-sm text-right print-table">
                        <thead className="bg-slate-900 text-indigo-100 font-black text-xs print:bg-slate-900">
                          <tr>
                            <th className="px-6 py-3 border-l border-slate-800">اسم المادة الدراسية بالشهادة</th>
                            <th className="px-6 py-3 text-center">الدرجة المحصّلة للطالب</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-800 bg-white">
                          {includedSubjects.map(([subject, score]) => (
                            <tr key={subject} className="hover:bg-slate-50/40 transition-colors">
                              <td className="px-6 py-3.5 border-l border-slate-100 text-slate-900 font-black text-xs">{subject}</td>
                              <td className="px-6 py-3.5 text-center font-black text-slate-950 font-mono text-sm">{String(score)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* الجدول الثاني: مواد النجاح والرسوب المفصولة تلقائياً */}
                  <div className="p-6 md:p-8 pt-0">
                    <div className="flex items-center gap-2 mb-4">
                      <Shield className="w-4 h-4 text-amber-500 print:hidden" />
                      <h3 className="font-black text-sm text-slate-900 print:text-black">ثانياً: مواد النجاح والرسوب والمقررات الهامشية (مستبعدة تلقائياً من المجموع الكلي)</h3>
                    </div>
                    
                    <div className="overflow-hidden border border-slate-200/80 rounded-2xl print:rounded-none shadow-sm print:shadow-none">
                      <table className="w-full text-sm text-right print-table">
                        <thead className="bg-slate-100 text-slate-700 font-black text-xs border-b border-slate-200">
                          <tr>
                            <th className="px-6 py-3 border-l border-slate-200">اسم المقرر الفرعي</th>
                            <th className="px-6 py-3 text-center border-l border-slate-200">الدرجة المكتسبة</th>
                            <th className="px-6 py-3 text-left">الموقف النهائي للمادة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-800 bg-white">
                          {excludedSubjects.map(([subject, score]) => {
                            const numScore = Number(score) || 0;
                            const isPassed = numScore > 0 || String(score).includes('اجتاز') || String(score).includes('ناجح');

                            return (
                              <tr key={subject} className={`transition-colors ${isPassed ? "hover:bg-slate-50/40" : "bg-rose-50/30"}`}>
                                <td className="px-6 py-3.5 border-l border-slate-100 text-slate-900 font-black text-xs">
                                  {subject.replace(/[\r\n\t]/g, ' ')}
                                </td>
                                <td className="px-6 py-3.5 text-center border-l border-slate-100 font-black text-slate-950 font-mono text-sm">{String(score)}</td>
                                <td className="px-6 py-3.5 text-left">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black border ${
                                    isPassed ? 'bg-amber-50 border-amber-200 text-amber-800 print:text-black' : 'bg-rose-50 border-rose-200 text-rose-800 print:text-black'
                                  }`}>
                                    {isPassed ? 'مستوفي (اجتاز)' : 'دون المستوى (له دور ثانٍ)'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                          {excludedSubjects.length === 0 && (
                            <tr>
                              <td colSpan={3} className="px-6 py-6 text-center text-slate-400 font-bold text-xs italic bg-slate-50/50">
                                لم يتم العثور على أي مواد فرعية أو مستبعدة مسجلة لهذا الطالب في قاعدة بيانات الـ subjects.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* توقيعات الاعتماد الورقي الفخمة والمرسومة هندسياً أسفل الشهادة */}
                  <div className="grid grid-cols-3 gap-4 pt-12 pb-8 px-8 text-center text-xs font-black border-t border-slate-200 print:border-t-2 print:border-t-slate-950 mt-12">
                    <div className="space-y-6">
                      <p className="text-slate-700 print:text-black">شؤون الطلاب (المختص)</p>
                      <p className="text-slate-400 font-medium tracking-widest">...........................</p>
                    </div>
                    <div className="space-y-6">
                      <p className="text-slate-700 print:text-black">يعتمد، مدير المدرسة</p>
                      <p className="text-slate-400 font-medium tracking-widest">...........................</p>
                    </div>
                    <div className="space-y-6 flex flex-col items-center justify-between">
                      <p className="text-slate-700 print:text-black">خاتم شعار الدولة</p>
                      <div className="w-12 h-12 border-2 border-dashed border-slate-400 print:border-slate-950 rounded-full flex items-center justify-center text-[9px] text-slate-400 font-normal">
                        محل الختم
                      </div>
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