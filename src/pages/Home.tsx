import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Info, Calendar, Bell } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { motion } from 'motion/react';
import { Award, Trophy, Star, ChevronLeft, ChevronRight, Users } from 'lucide-react';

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
    <div className="flex flex-col min-h-[calc(100vh-200px)]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200 py-16 md:py-24 text-center overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -ml-32 -mb-32"></div>
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-6 font-sans"
          >
            أهلاً بكم في <span className="text-blue-600">بوابة مدرسة بنايوس</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-2xl mx-auto text-lg md:text-xl text-slate-600 mb-10 leading-relaxed font-medium"
          >
            المنصة الرسمية للإستعلام عن نتائج الطلاب ومتابعة أهم التنبيهات والأخبار الخاصة بالمدرسة.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row justify-center gap-4"
          >
            <Link to="/results">
              <Button size="lg" className="w-full sm:w-auto gap-2 h-14 px-8 text-lg shadow-lg hover:shadow-blue-200 active:scale-95 transition-all">
                <Search className="h-6 w-6" />
                استعلام عن النتيجة
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Top Students (Honors) Section */}
      {topStudents.length > 0 && (
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4 flex items-center justify-center gap-3">
                <Trophy className="w-10 h-10 text-amber-500" />
                لوحة الأوائل والمتفوقين
              </h2>
              <div className="w-24 h-1.5 bg-amber-500 mx-auto rounded-full mb-6"></div>
              <p className="text-slate-600 font-medium">فخر مدرسة بنايوس: الطلاب الأكثر تميزاً وإبداعاً لهذا العام</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {topStudents.map((student, index) => (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="relative group"
                >
                  <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-100 hover:border-amber-200 transition-all hover:shadow-amber-100/50 flex flex-col items-center text-center">
                    {index < 3 && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                        <div className={`p-2 rounded-full shadow-lg ${
                          index === 0 ? 'bg-amber-400 text-amber-950' : 
                          index === 1 ? 'bg-slate-300 text-slate-800' : 
                          'bg-orange-300 text-orange-950'
                        }`}>
                          <Star className="w-5 h-5 fill-current" />
                        </div>
                      </div>
                    )}
                    
                    <div className="relative w-32 h-32 mb-6 group-hover:scale-105 transition-transform duration-500">
                      <div className={`absolute inset-0 rounded-full bg-gradient-to-tr ${
                        index === 0 ? 'from-amber-400 to-yellow-200' : 'from-blue-400 to-indigo-200'
                      } animate-spin-slow opacity-30`}></div>
                      <div className="absolute inset-1.5 rounded-full bg-white p-1">
                        <div className="w-full h-full rounded-full overflow-hidden bg-slate-100">
                          {student.photo_url ? (
                            <img 
                              src={student.photo_url} 
                              alt={student.name} 
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400 italic">
                               <Users className="w-12 h-12 opacity-20" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-slate-900 mb-1">{student.name}</h3>
                    <p className="text-blue-600 font-bold text-sm mb-2 px-3 py-1 bg-blue-50 rounded-full inline-block">
                      {student.grade}
                    </p>
                    {student.score && (
                      <div className="flex items-center gap-1.5 text-amber-600 font-bold mb-3">
                        <Award className="w-4 h-4" />
                        {student.score}
                      </div>
                    )}
                    
                    <div className="mt-auto w-full pt-4 border-t border-slate-100 flex justify-between items-center px-2">
                       <span className="text-slate-400 text-xs font-bold">الترتيب</span>
                       <span className="text-slate-900 font-black text-xl italic">#{student.rank}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Notifications/Announcements Section */}
      {announcements.length > 0 && (
        <section className="py-8 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl mb-8 shadow-sm">
              <h4 className="text-amber-800 font-bold text-sm mb-3 flex items-center gap-2">
                <Bell className="w-5 h-5 animate-pulse" />
                تنبيهات هامة
              </h4>
              <div className="space-y-3">
                {announcements.map((announcement) => (
                  <div key={announcement.id} className="bg-white p-4 rounded-xl border border-amber-100 flex justify-between items-center gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900">{announcement.title}</h3>
                      <p className="text-sm text-slate-600 mt-1">{announcement.content}</p>
                    </div>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full whitespace-nowrap">
                      {new Date(announcement.created_at).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Features Section */}
      <section className="py-16 bg-slate-50 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                <Search className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">نتائج سريعة ودقيقة</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                استعلم عن نتيجتك بسهولة باستخدام رقم الجلوس والاسم للحفاظ على سرية البيانات عبر نظام المشفر.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mb-6">
                <Info className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">أخبار وتنبيهات</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                تابع أحدث الأخبار والتنبيهات المدرسية للبقاء على اطلاع دائم بكل جديد موثق.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mb-6">
                <Calendar className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">تنظيم وجدولة</h3>
              <p className="text-slate-600 leading-relaxed text-sm">
                كل ما يخص العام الدراسي والجداول المدرسية متوفر في مكان واحد وبواجهة مبسطة.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
