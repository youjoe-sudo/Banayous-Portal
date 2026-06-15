import React from 'react';
import { useSearchParams } from 'react-router-dom';

export function PrintResult() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [printData, setPrintData] = React.useState<any>(null);

  React.useEffect(() => {
    if (token) {
      const dataStr = sessionStorage.getItem(`print_token_${token}`);
      if (dataStr) {
        const parsed = JSON.parse(dataStr);
        setPrintData(parsed);
        sessionStorage.removeItem(`print_token_${token}`);
      }
    }
  }, [token]);

  React.useEffect(() => {
    if (printData) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [printData]);

  if (!printData) {
    return <div className="p-10 text-center font-bold text-xs text-slate-500">جاري إعداد وثيقة الطباعة المعتمدة...</div>;
  }

  const { result, templates } = printData;
  const subjectsList = Object.entries(result.subjects || {});

  const getSubjectStatus = (subjectName: string, score: any) => {
    const tmpl = templates.find((t: any) => t.name.trim() === subjectName.trim());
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

  // تقسيم المواد إلى مضاف وغير مضاف للمجموع
  const addedSubjects: Array<[string, any]> = [];
  const nonAddedSubjects: Array<[string, any]> = [];
  const failingRequiredSubjects: string[] = [];

  subjectsList.forEach(([subject, score]) => {
    const check = getSubjectStatus(subject, score);
    if (!check.isPassed && check.isAdded) {
      failingRequiredSubjects.push(subject);
    }
    
    if (check.isAdded) {
      addedSubjects.push([subject, score]);
    } else {
      nonAddedSubjects.push([subject, score]);
    }
  });

  const isPassedOverall = failingRequiredSubjects.length === 0;

  return (
    <div 
      className="p-4 mx-auto bg-white font-sans text-slate-900 flex flex-col justify-between" 
      style={{ width: '210mm', minHeight: '292mm', direction: 'rtl', fontSize: '11px', boxSizing: 'border-box' }}
    >
      <div>
        {/* ستايل نووي لإخفاء شريط الموقع وإجبار الطباعة الطولية البورتريه */}
        <style>{`
          @media print {
            nav, header, footer, .sidebar, .navbar, #sidebar, #navbar, .no-print, [class*="Navbar"], [class*="Header"], [class*="Sidebar"] {
              display: none !important;
              height: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
              opacity: 0 !important;
              visibility: hidden !important;
            }
            
            html, body {
              background: #fff !important;
              margin: 0 !important;
              padding: 0 !important;
              width: 210mm !important;
              height: 297mm !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }

          @page {
            size: A4 portrait;
            margin: 8mm 10mm 8mm 10mm;
          }

          body {
            background: #fff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          tr { page-break-inside: avoid; page-break-after: auto; }
          table { page-break-inside: avoid; }
        `}</style>

        {/* الترويسة */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="text-right">
            <h1 className="text-xs font-black text-slate-900">وزارة التربية والتعليم والتعليم الفني</h1>
            <p className="text-[9px] font-bold text-slate-500 mt-0.5">نظام إدارة الكنترول وتقييم الطلاب الإلكتروني</p>
          </div>
          <div className="text-center border border-slate-400 bg-slate-50 px-3 py-1 rounded">
            <p className="text-[10px] font-black text-slate-800">بيان رسمي برصد درجات الطالب</p>
          </div>
        </div>

        {/* بيانات الطالب */}
        <div className="bg-slate-50 p-2.5 rounded border border-slate-300 mb-3 grid grid-cols-3 gap-2 text-[10px] font-bold">
          <div>اسم الطالب: <span className="font-black text-slate-900 text-xs">{result.student_name}</span></div>
          <div className="text-center">رقم الجلوس: <span className="font-black text-slate-900 text-xs">{result.seat_number}</span></div>
          <div className="text-left">العام الدراسي: <span className="text-slate-800">{result.academic_year || '2026/2025'}</span></div>
        </div>

        {/* 1. جدول المواد التي تضاف للمجموع أولاً */}
        {addedSubjects.length > 0 && (
          <div className="mb-3">
            <div className="text-[9px] font-black text-slate-700 mb-1">● أولاً: المواد الدراسية الأساسية (التي تضاف للمجموع الكلي)</div>
            <table className="w-full border-collapse border border-slate-400 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-400">
                  <th className="border border-slate-400 p-1.5 text-right">المادة الدراسية</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">النهاية العظمى</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">درجة الطالب</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">حالة المادة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {addedSubjects.map(([subject, score]) => {
                  const subInfo = getSubjectStatus(subject, score);
                  return (
                    <tr key={subject} className={!subInfo.isPassed ? "bg-rose-50/60" : ""}>
                      <td className="border border-slate-400 p-1.5 font-bold text-slate-900">{subject}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-medium text-slate-600">{subInfo.maxScore ?? '---'}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-black text-sm text-slate-900">
                        {score === '' || score === null ? 'غائب' : String(score)}
                      </td>
                      <td className="border border-slate-400 p-1.5 text-center font-bold">
                        {subInfo.isPassed ? (
                          <span className="text-emerald-700">اجتاز</span>
                        ) : (
                          <span className="text-rose-700">دون الحد (ملحق)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. صف المجموع الكلي والنتيجة */}
        <div className="grid grid-cols-3 border border-slate-400 rounded text-center font-bold text-[10px] divide-x divide-x-reverse divide-slate-400 mb-4 bg-slate-50 shadow-sm">
          <div className="p-1.5">المجموع الكلي المضاف: <span className="text-xs font-black text-slate-900">{result.total_score}</span></div>
          <div className="p-1.5">النسبة المئوية: <span className="text-xs font-black text-indigo-700">{result.percentage}%</span></div>
          <div className="p-1.5">حالة الطالب الكلية: <span className={`text-xs font-black ${isPassedOverall ? 'text-emerald-700' : 'text-rose-700'}`}>{isPassedOverall ? 'ناجح ومنتقل' : 'له دور ثان'}</span></div>
        </div>

        {/* 3. جدول المواد التي لا تضاف للمجموع ثانياً */}
        {nonAddedSubjects.length > 0 && (
          <div className="mb-4">
            <div className="text-[9px] font-black text-slate-700 mb-1">● ثانياً: الأنشطة والمواد التي لا تضاف للمجموع الكلي</div>
            <table className="w-full border-collapse border border-slate-400 text-[10px]">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-400">
                  <th className="border border-slate-400 p-1.5 text-right">المادة / النشاط</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">النهاية العظمى</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">درجة الطالب</th>
                  <th className="border border-slate-400 p-1.5 text-center w-28">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {nonAddedSubjects.map(([subject, score]) => {
                  const subInfo = getSubjectStatus(subject, score);
                  return (
                    <tr key={subject} className={!subInfo.isPassed ? "bg-rose-50/60" : ""}>
                      <td className="border border-slate-400 p-1.5 font-bold text-slate-600">{subject}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-medium text-slate-500">{subInfo.maxScore ?? '---'}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-bold text-slate-700">
                        {score === '' || score === null ? 'غائب' : String(score)}
                      </td>
                      <td className="border border-slate-400 p-1.5 text-center font-bold">
                        {subInfo.isPassed ? (
                          <span className="text-emerald-600 text-[9px]">اجتاز</span>
                        ) : (
                          <span className="text-rose-600 text-[9px]">لم يجتز</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isPassedOverall && (
          <div className="p-2 border border-rose-300 bg-rose-50/40 rounded text-[9px] text-rose-900 mb-4 font-medium">
            ⚠️ <strong>تنبيه إداري:</strong> يلتزم الطالب بمراجعة جهة الإدارة وتحديد موعد اختبارات الملحق للمواد غير المجتازة.
          </div>
        )}
      </div>

      {/* التوقيعات المعدلة: يمين ويسار وبخط Katibeh */}
      <div className="flex justify-between items-center text-center text-[11px] font-bold text-slate-700 mt-auto pt-4 border-t border-dashed border-slate-300 px-10 mb-2">
        <div className="w-1/3">
          <p className="mb-2 text-slate-600">رئيس الكنترول</p>
          <p 
            className="text-2xl text-slate-900 -rotate-1 font-normal" 
            style={{ fontFamily: "'Katibeh', serif" }}
          >
            أ/ أحمد اسماعيل
          </p>
        </div>
        
        <div className="w-1/3">
          <p className="mb-2 text-slate-600">مدير المدرسة</p>
          <p 
            className="text-2xl text-slate-900 -rotate-1 font-normal" 
            style={{ fontFamily: "'Katibeh', serif" }}
          >
            أ/ حامد مصطفى
          </p>
        </div>
      </div>
    </div>
  );
}