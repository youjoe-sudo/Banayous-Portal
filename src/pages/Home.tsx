import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Info, Calendar, Bell, Shield, Trophy, Award, Sparkles, Flame, GraduationCap, ChevronLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { supabase, supabaseConfigured } from '../lib/supabase';

export function Home() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [topStudents, setTopStudents] = useState<any[]>([]);

  useEffect(() => {
    if (supabaseConfigured) {
      supabase.from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3)
        .then(({ data }) => {
          if (data) setAnnouncements(data);
        });

      supabase.from('top_students')
        .select('*')
        .order('rank', { ascending: true })
        .then(({ data }) => {
          if (data) setTopStudents(data);
        });
    }
  }, []);

  return (
    <div className="flex flex-col min-h-[calc(100vh-200px)] bg-slate-50/40 font-sans antialiased">
      
      {/* Hero Section - الهوية البصرية الفخمة والمستقبلية */}
      <section className="bg-white border-b border-slate-200 py-12 md:py-20 text-center relative overflow-hidden px-4">
        {/* خلفية تقنية ناعمة جداً */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px]"></div>
        
        <div className="max-w-4xl mx-auto relative z-10 flex flex-col items-center">
          
          {/* شعار حصان الشرقية الجامح المعاد هندسته بالكامل بأسلوب الخطوط التقنية */}
          <div className="mb-6 relative">
            <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-2xl scale-150"></div>
            <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl flex items-center justify-center p-3.5 relative shadow-xl border border-slate-800">
              {/* رسمة هندسية حديثة لحصان الشرقية الجامع بالـ SVG */}
              <svg viewBox="0 0 100 100" className="w-full h-full text-indigo-400 fill-current">
                <path d="M78,35 C72,28 65,30 58,26 C54,23 52,15 45,12 C38,10 32,14 28,20 C24,26 26,34 32,38 C36,41 40,38 44,44 C48,50 42,56 38,62 C34,68 25,70 18,72 C28,76 40,74 48,68 C55,62 58,52 66,48 C72,44 76,42 82,45 C80,41 79,38 78,35 Z" />
                <path d="M22,82 Q50,76 78,82" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" fill="none" />
                <circle cx="46" cy="22" r="2.5" className="fill-indigo-300" />
              </svg>
            </div>
            <span className="inline-block text-[9px] font-black tracking-widest text-indigo-600 uppercase bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md mt-3 shadow-sm">
              محافظة الشرقية
            </span>
          </div>
          
          <h1 className="text-2xl md:text-5xl font-black text-slate-900 mb-4 leading-tight tracking-tight">
            بوابة الخدمات الإلكترونية المعتمدة <br className="hidden md:block"/>
            <span className="bg-gradient-to-r from-indigo-600 to-indigo-900 bg-clip-text text-transparent">لمدرسة بنايوس الثانوية المشتركة</span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-xs md:text-base text-slate-500 mb-8 leading-relaxed font-bold">
            المنصة المركزية الذكية التابعة لمدرسة بنايوس الثانوية المشتركة للاستعلام الفوري عن نتائج الامتحانات فور صدورها، ومتابعة آخر المستجدات والقرارات.
          </p>
          
          {/* زر الاستعلام الفخم المتناسق جداً مع الموبايل */}
          <div className="w-full max-w-sm sm:max-w-none flex justify-center">
            <Link to="/results" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto gap-2.5 h-12 md:h-14 px-8 text-xs md:text-sm font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-200 transition-all">
                <Search className="h-4 w-4 md:h-5 md:w-5 text-indigo-200" />
                الاستعلام عن نتائج الطلاب (برقم الجلوس)
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Top Students Section - لوحة الشرف الحديثة */}
      {topStudents.length > 0 && (
        <section className="py-12 md:py-16 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            
            <div className="text-center mb-10 md:mb-12">
              <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200/60 px-3 py-1 rounded-xl text-xs font-black mb-3">
                <Trophy className="w-3.5 h-3.5 text-amber-600" />
                لوحة الشرف
              </div>
              <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                دفتر الأوائل والمتفوقين بالمدرسة
              </h2>
              <p className="text-slate-500 font-bold text-[11px] md:text-xs mt-1">الطلاب الحاصلين على أعلى الدرجات والتقديرات للعام الحالي</p>
            </div>

            {/* شبكة عرض كروت الطلاب - متجاوبة بذكاء على الهاتف والتابلت */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {topStudents.map((student, index) => (
                <div
                  key={student.id}
                  className="relative bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center text-center shadow-sm hover:shadow-md transition-all border-t-4 border-t-indigo-600 overflow-hidden"
                >
                  {/* تيجان وميداليات المراكز الفاخرة */}
                  {index < 3 && (
                    <div className="absolute top-3 left-3 z-20">
                      <span className={`inline-flex items-center gap-1 p-1 rounded-lg text-[9px] font-black px-2 border ${
                        index === 0 ? 'bg-amber-50 border-amber-200 text-amber-800' : 
                        index === 1 ? 'bg-slate-50 border-slate-300 text-slate-700' : 
                        'bg-orange-50 border-orange-200 text-orange-800'
                      }`}>
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        مرتبة شرف #{index + 1}
                      </span>
                    </div>
                  )}
                  
                  {/* إطار الصورة الشخصية المستدير والحديث */}
                  <div className="relative w-24 h-24 md:w-28 md:h-28 mb-4 rounded-full p-1 border-2 border-dashed border-indigo-200 bg-slate-50">
                    <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center">
                      {student.photo_url ? (
                        <img 
                          src={student.photo_url} 
                          alt={`الطالب ${student.name}`} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GraduationCap className="w-10 h-10 text-slate-300" />
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm md:text-base font-black text-slate-900 mb-1 truncate max-w-full">{student.name}</h3>
                  
                  <p className="text-indigo-700 font-black text-[10px] mb-3 px-2.5 py-0.5 bg-indigo-50 rounded-md">
                    {student.grade}
                  </p>
                  
                  {student.score && (
                    <div className="flex items-center gap-1 text-[11px] font-black text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg shadow-sm">
                      <Award className="w-3.5 h-3.5 text-indigo-500" />
                      المجموع: <span className="font-mono text-xs">{student.score}</span>
                    </div>
                  )}
                  
                  <div className="mt-4 w-full pt-3 border-t border-slate-100 flex justify-between items-center px-1">
                    <span className="text-slate-400 text-[10px] font-bold">التصنيف</span>
                    <span className="text-slate-900 font-black text-xs flex items-center gap-0.5">
                      <Flame className="w-3.5 h-3.5 text-orange-500" />
                      المركز {student.rank}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Notifications/Announcements Section - القرارات والتنبيهات المحدثة */}
      {announcements.length > 0 && (
        <section className="py-10 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white border border-slate-200 p-5 md:p-6 rounded-2xl shadow-sm">
              <h4 className="text-slate-900 font-black text-sm md:text-base mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Bell className="w-4 h-4 text-indigo-600 animate-bounce" />
                آخر التعليمات والقرارات من إدارة المدرسة
              </h4>
              <div className="space-y-3">
                {announcements.map((announcement) => (
                  <div key={announcement.id} className="bg-slate-50/50 p-4 border border-slate-100 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3 hover:bg-slate-50 transition-colors">
                    <div className="space-y-0.5">
                      <h3 className="font-black text-slate-900 text-xs md:text-sm">{announcement.title}</h3>
                      <p className="text-[11px] md:text-xs text-slate-500 line-clamp-2 leading-relaxed font-bold">{announcement.content}</p>
                    </div>
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap self-end md:self-auto">
                      نُشر في: {new Date(announcement.created_at).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Features Section - موديولات واختصاصات المنصة الذكية بالعامية الشبابية */}
      <section className="py-12 md:py-16 bg-slate-50/30 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
            
            <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center mb-4 border border-indigo-100">
                <Search className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="text-sm md:text-base font-black text-slate-900 mb-1.5">هات نتيجتك في ثانية</h3>
              <p className="text-slate-500 text-xs leading-relaxed font-bold">
                اكتب رقم جلوسك وسيب الباقي علينا، شهادتك هتطلعلك متقسّمة ومظبوطة بالملي وبأعلى دقة، ومن أي موبايل أو كمبيوتر وفي أي وقت.
              </p>
            </div>

            <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center mb-4 border border-indigo-100">
                <Info className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="text-sm md:text-base font-black text-slate-900 mb-1.5">الأخبار الأكيدة من المصدر</h3>
              <p className="text-slate-500 text-xs leading-relaxed font-bold">
                فكك من إشاعات الفيس والجروبات؛ هنا هتلاقي القرارات الرسمية وجدولك والتعميمات اللي بتنزل من إدارة المدرسة أول بأول وبشكل مباشر.
              </p>
            </div>

            <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center mb-4 border border-indigo-100">
                <Calendar className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="text-sm md:text-base font-black text-slate-900 mb-1.5">جداول الامتحانات والمناهج</h3>
              <p className="text-slate-500 text-xs leading-relaxed font-bold">
                مش هتلف كتير علشان تعرف امتحانك امتى؛ بننزل هنا جداول امتحانات النقل والشهادات متظبطة وبجودة عالية علشان تجهز نفسك وترتب وقتك صح.
              </p>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}