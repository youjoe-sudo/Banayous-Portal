import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Info, Calendar, Bell, Award, Trophy, Star, Sparkles, Users, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { motion } from 'motion/react';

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
    <div className="flex flex-col min-h-[calc(100vh-200px)] relative overflow-hidden bg-white">
      {/* تأثيرات خلفية رايقة */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-100/30 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-violet-100/30 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* الـ Hero Section */}
      <section className="py-20 md:py-28 text-center relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100/80 text-indigo-700 text-xs font-bold mb-6 shadow-sm backdrop-blur-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
            <span>المنصة جاهزة بحلتها الجديدة بالكامل</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-4xl md:text-6xl font-black tracking-tight text-slate-900 mb-6 leading-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 bg-clip-text text-transparent"
          >
            بوابة <span className="text-transparent bg-clip-text bg-gradient-to-l from-indigo-600 to-violet-600">مدرسة بنايوس</span> الذكية
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="max-w-2xl mx-auto text-base md:text-lg text-slate-600 mb-12 leading-relaxed font-medium"
          >
            دي المنصة الرسمية المعتمدة عشان تعرف نتيجتك فوراً، وتتابع لوحة الشرف وأحدث الإعلانات المدرسية أول بأول وبأعلى درجة من السرية والسرعة.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="flex flex-col sm:flex-row justify-center gap-4"
          >
            <Link to="/results">
              <Button size="lg" className="w-full sm:w-auto gap-3 h-14 px-10 text-base font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl shadow-lg shadow-indigo-200 hover:shadow-xl hover:shadow-indigo-300 hover:scale-[1.02] active:scale-98 transition-all duration-300">
                <Search className="h-5 w-5" />
                هات النتيجة بتاعتي
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* لوحة الأوائل */}
      {topStudents.length > 0 && (
        <section className="py-24 border-t border-slate-100 bg-gradient-to-b from-transparent via-slate-50/50 to-transparent">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <div className="inline-flex p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 mb-4 shadow-inner">
                <Trophy className="w-8 h-8 animate-bounce" />
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
                لوحة الأوائل والمتفوقين
              </h2>
              <p className="text-slate-500 font-medium text-sm sm:text-base">
                فخر مدرسة بنايوس: دول اللي شرفونا ورفعوا راسنا بمجهودهم وتميزهم السنة دي
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {topStudents.map((student, index) => (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.5 }}
                  viewport={{ once: true }}
                  className="relative group"
                >
                  <div className="h-full bg-white rounded-3xl p-6 shadow-xl shadow-slate-100/70 border border-slate-200/60 hover:border-amber-300/80 transition-all duration-300 hover:shadow-xl hover:shadow-amber-100/40 hover:-translate-y-1.5 flex flex-col items-center text-center relative overflow-hidden">
                    {index < 3 && (
                      <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500"></div>
                    )}

                    {index < 3 && (
                      <div className="absolute top-4 left-4 z-20">
                        <div className={`p-1.5 rounded-xl shadow-md border ${
                          index === 0 ? 'bg-amber-50 border-amber-200 text-amber-600' : 
                          index === 1 ? 'bg-slate-50 border-slate-200 text-slate-500' : 
                          'bg-orange-50 border-orange-200 text-orange-600'
                        }`}>
                          <Star className="w-4 h-4 fill-current" />
                        </div>
                      </div>
                    )}
                    
                    <div className="relative w-28 h-28 mb-5 mt-2">
                      <div className={`absolute inset-0 rounded-full bg-gradient-to-tr opacity-20 group-hover:opacity-40 transition-opacity ${
                        index === 0 ? 'from-amber-500 to-yellow-300' : 'from-indigo-500 to-violet-300'
                      } animate-spin-slow`}></div>
                      <div className="absolute inset-1 rounded-full bg-white p-1 shadow-inner">
                        <div className="w-full h-full rounded-full overflow-hidden bg-slate-50 border border-slate-100">
                          {student.photo_url ? (
                            <img 
                              src={student.photo_url} 
                              alt={student.name} 
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <Users className="w-10 h-10 opacity-35" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mb-1.5 group-hover:text-indigo-950 transition-colors">{student.name}</h3>
                    
                    <p className="text-indigo-600 font-bold text-xs mb-3 px-3 py-1 bg-indigo-50 border border-indigo-100/50 rounded-xl inline-block">
                      {student.grade}
                    </p>

                    {student.score && (
                      <div className="flex items-center gap-1.5 text-amber-600 font-extrabold text-sm mb-4 bg-amber-50/50 border border-amber-100/40 px-2.5 py-0.5 rounded-lg">
                        <Award className="w-4 h-4" />
                        <span>{student.score}</span>
                      </div>
                    )}
                    
                    <div className="mt-auto w-full pt-4 border-t border-slate-100 flex justify-between items-center px-1">
                       <span className="text-slate-400 text-xs font-bold">المركز</span>
                       <span className={`font-black text-2xl italic tracking-tighter bg-clip-text text-transparent bg-gradient-to-r ${
                         index === 0 ? 'from-amber-600 to-yellow-500' : 'from-slate-800 to-indigo-950'
                       }`}>#{student.rank}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* التنبيهات والإعلانات */}
      {announcements.length > 0 && (
        <section className="py-12 bg-white relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-b from-indigo-50/60 to-slate-50/40 border border-indigo-100/80 p-6 md:p-8 rounded-3xl shadow-xl shadow-slate-100/30 backdrop-blur-md">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-indigo-950 font-extrabold text-base sm:text-lg flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-600 text-white rounded-xl shadow-sm shadow-indigo-200">
                    <Bell className="w-4 h-4 animate-swing" />
                  </div>
                  مستجدات وتنبيهات مهمة
                </h4>
                <Link to="/announcements" className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:gap-1.5 transition-all">
                  <span>كل الإعلانات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-4">
                {announcements.map((announcement) => (
                  <div key={announcement.id} className="group bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm hover:shadow-md hover:border-indigo-200/80 transition-all duration-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="max-w-3xl">
                      <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-sm sm:text-base">{announcement.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed line-clamp-2">{announcement.content}</p>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl shrink-0 self-end sm:self-auto shadow-inner" dir="ltr">
                      {new Date(announcement.created_at).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* مميزات المنصة */}
      <section className="py-24 border-t border-slate-100 bg-slate-50/40 flex-grow relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/70 hover:shadow-xl hover:border-indigo-100 hover:-translate-y-1 transition-all duration-300">
              <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-6 shadow-sm">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2.5">استعلام ذكي وآمن</h3>
              <p className="text-slate-500 leading-relaxed text-xs sm:text-sm font-medium">
                بتقدر تبحث برقم الجلوس والاسم مع بعض، والنظام بيتأكد منهم بذكاء عشان يضمن خصوصية بياناتك ومحدش يشوف نتيجتك غيرك.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/70 hover:shadow-xl hover:border-indigo-100 hover:-translate-y-1 transition-all duration-300">
              <div className="w-12 h-12 bg-violet-50 border border-violet-100 text-violet-600 rounded-xl flex items-center justify-center mb-6 shadow-sm">
                <Info className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2.5">فصل المواد الجانبية</h3>
              <p className="text-slate-500 leading-relaxed text-xs sm:text-sm font-medium">
                السيستم بيفهم لوحده الفرق بين المواد الأساسية والمواد اللي برة المجموع، بيطلعلك نجاحك العام وبيديك تنبيه لطيف للمواد الجانبية.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/70 hover:shadow-xl hover:border-indigo-100 hover:-translate-y-1 transition-all duration-300">
              <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-6 shadow-sm">
                <Calendar className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2.5">كل حاجة في مكان واحد</h3>
              <p className="text-slate-500 leading-relaxed text-xs sm:text-sm font-medium">
                مش هتلف كتير؛ جداول الامتحانات، الإعلانات الإدارية، ولوحة الشرف كلها مجمعة قدامك في شاشة واحدة مريحة وسهلة في الاستخدام.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}