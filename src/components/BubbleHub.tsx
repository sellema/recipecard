import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Wrench, Settings, Sparkles, Database, Layers, ShieldCheck, Heart } from 'lucide-react';

interface BubbleHubProps {
  currentTab: 'hub' | 'recipes' | 'equipment' | 'settings' | 'quality';
  setCurrentTab: (tab: 'hub' | 'recipes' | 'equipment' | 'settings' | 'quality') => void;
  recipesCount: number;
  equipmentCount: number;
  logsCount: number;
  isDarkMode: boolean;
}

export default function BubbleHub({
  currentTab,
  setCurrentTab,
  recipesCount,
  equipmentCount,
  logsCount,
  isDarkMode
}: BubbleHubProps) {

  // Decorative floating background bubbles with random positions, sizes and custom drift speeds
  const bgBubbles = useMemo(() => {
    return Array.from({ length: 18 }).map((_, i) => {
      const size = Math.floor(Math.random() * 80) + 40; // 40px to 120px
      const colors = isDarkMode 
        ? [
            'bg-yellow-500/10 border-yellow-500/10',
            'bg-[#103055]/30 border-[#1e4675]/20',
            'bg-teal-500/5 border-teal-500/10',
            'bg-orange-500/5 border-orange-500/10'
          ]
        : [
            'bg-yellow-400/10 border-yellow-400/20',
            'bg-slate-200/40 border-slate-300/30',
            'bg-teal-500/10 border-teal-500/15',
            'bg-orange-400/10 border-orange-400/15'
          ];
      const colorClass = colors[i % colors.length];
      
      return {
        id: i,
        size,
        colorClass,
        initialX: Math.random() * 100, // percentage 1-100
        initialY: Math.random() * 100, // percentage 1-100
        driftX: (Math.random() * 60) - 30, // drift amount
        driftY: (Math.random() * 60) - 30,
        duration: Math.random() * 12 + 10 // 10 to 22 seconds
      };
    });
  }, [isDarkMode]);

  // Bubble Main Navigation Items definition
  const navHubItems = [
    {
      id: 'recipes' as const,
      titleAr: 'كروت وصفات المشروبات',
      titleEn: 'Recipes & Prep Cards',
      description: 'تنظيم ومضاعفة وصياغة كروت تحضير البار والمشروبات وتصديرها كملفات طباعة A4.',
      stat: `${recipesCount} وصفة نشطة`,
      icon: BookOpen,
      themeColorClass: 'from-[#F4D000] to-yellow-600 dark:from-[#F4D000] dark:to-amber-500',
      shadowColor: 'rgba(244, 208, 0, 0.3)',
      badge: 'الرئيسية ☕',
      textColor: 'text-[#061B34] dark:text-[#061B34]'
    },
    {
      id: 'equipment' as const,
      titleAr: 'صيانة وتشغيل الأجهزة',
      titleEn: 'Equipment & Maintenance',
      description: 'دليل تشغيل أجهزة الإسبريسو وطواحين البار، مع تتبع ومحاكاة المشكلات التقنية وصيانة الفترات.',
      stat: `${equipmentCount} أجهزة تتبع · ${logsCount} تقرير`,
      icon: Wrench,
      themeColorClass: 'from-blue-600 to-cyan-500 dark:from-blue-500 dark:to-cyan-400',
      shadowColor: 'rgba(59, 130, 246, 0.3)',
      badge: 'التشغيل 🛠️',
      textColor: 'text-white'
    },
    {
      id: 'quality' as const,
      titleAr: 'الامتثال ومراقبة الجودة',
      titleEn: 'QC & Secure Compliance',
      description: 'نظام التفتيش الفني لسلامة كروت التحضير وفحص الفروع المصرح بها ومنع لقطات الشاشة لحماية سرية الماركة.',
      stat: 'بوابة المفتشين المعتمدة 🛡️',
      icon: ShieldCheck,
      themeColorClass: 'from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-500',
      shadowColor: 'rgba(245, 158, 11, 0.3)',
      badge: 'الأمان 🔒',
      textColor: 'text-white'
    },
    {
      id: 'settings' as const,
      titleAr: 'إعدادات المنصة الذكية',
      titleEn: 'System Configurations',
      description: 'تخصيص هوية فروع قهوة ڤولتا، ومعايرة أبعاد طباعة الكروت والربط التلقائي لقاعدة الكلاود.',
      stat: 'معايرة كاملة & تخصيص',
      icon: Settings,
      themeColorClass: 'from-emerald-600 to-teal-500 dark:from-emerald-500 dark:to-teal-400',
      shadowColor: 'rgba(16, 185, 129, 0.3)',
      badge: 'التحكم ⚙️',
      textColor: 'text-white'
    }
  ];

  return (
    <div className="relative w-full min-h-[82vh] flex flex-col items-center justify-center p-4 md:p-8 overflow-hidden select-none font-cairo">
      
      {/* 1. Drift Background Animating Bubbles */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {bgBubbles.map((b) => (
          <motion.div
            key={b.id}
            initial={{ 
              x: `${b.initialX}vw`, 
              y: `${b.initialY}vh`, 
              opacity: 0.15 
            }}
            animate={{
              x: [
                `${b.initialX}vw`, 
                `${b.initialX + b.driftX}vw`, 
                `${b.initialX}vw`
              ],
              y: [
                `${b.initialY}vh`, 
                `${b.initialY + b.driftY}vh`, 
                `${b.initialY}vh`
              ],
              opacity: [0.15, 0.45, 0.15],
              scale: [1, 1.15, 1]
            }}
            transition={{
              duration: b.duration,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            style={{
              width: b.size,
              height: b.size,
            }}
            className={`absolute rounded-full border ${b.colorClass} shadow-xs backdrop-blur-[2px]`}
          />
        ))}
      </div>

      {/* 2. Central Ecosystem Header */}
      <div className="relative z-10 text-center mb-10 max-w-xl space-y-3">
        {/* Animated Brand Nucleus Logo Bubble */}
        <motion.div
          animate={{
            scale: [1, 1.06, 1],
            rotate: [0, 5, -5, 0],
            boxShadow: [
              "0 0 20px rgba(244, 208, 0, 0.2)",
              "0 0 45px rgba(244, 208, 0, 0.45)",
              "0 0 20px rgba(244, 208, 0, 0.2)"
            ]
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="w-18 h-18 mx-auto rounded-full bg-gradient-to-tr from-[#061B34] to-[#103055] dark:from-[#F4D000] dark:to-yellow-400 p-[3px] border border-[#F4D000]/40 flex items-center justify-center cursor-pointer"
          onClick={() => setCurrentTab('hub')}
        >
          <div className="w-full h-full rounded-full bg-[#061B34] flex flex-col items-center justify-center relative overflow-hidden">
            <motion.div 
              animate={{ y: [0, -2, 0] }}
              transition={{ repeat: Infinity, duration: 2.2 }}
            >
              <Sparkles className="w-8 h-8 text-[#F4D000] drop-shadow-[0_0_6px_rgba(244,208,0,0.8)]" />
            </motion.div>
          </div>
        </motion.div>

        <div className="space-y-1">
          <h1 className={`text-2xl md:text-3xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
            منصة <span className="text-[#F4D000] dark:text-[#F4D000]">ڤولتا الذكية</span> للإدارة والتشغيل
          </h1>
          <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} max-w-md mx-auto leading-relaxed`}>
            بوابة رقمية تفاعلية موحدة تهدف لمزامنة وأتمتة كروت تشغيل المشروبات وسلامة الأجهزة عبر منظومة سحابية واحدة.
          </p>
        </div>
      </div>

      {/* 3. Bubbly Nav Hub Grid */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-4">
        {navHubItems.map((item, idx) => {
          const Icon = item.icon;
          
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: idx * 0.15 }}
              whileHover={{ 
                scale: 1.05, 
                y: -6,
                boxShadow: `0 20px 40px ${item.shadowColor}`
              }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setCurrentTab(item.id)}
              className={`relative rounded-3xl p-6 flex flex-col justify-between text-right cursor-pointer border transition-all h-[15.5rem] overflow-hidden ${
                isDarkMode 
                  ? 'bg-gradient-to-b from-[#091b30]/90 to-[#051426]/95 border-[#1e4675] hover:border-[#F4D000]/40' 
                  : 'bg-white border-slate-200 hover:border-[#F4D000]'
              }`}
            >
              {/* Dynamic slow pulsing bubble/accent in the corner inside the card */}
              <div className="absolute -top-12 -left-12 w-28 h-28 rounded-full bg-gradient-to-tr opacity-10 blur-xl pointer-events-none group-hover:opacity-20" />

              <div className="space-y-3.5 relative z-10">
                {/* Header Row: Floating badge and icon circle bubble */}
                <div className="flex justify-between items-center flex-row-reverse">
                  {/* Icon Circle Bubble container */}
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{
                      duration: 3 + idx,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className={`w-12 h-12 rounded-full bg-gradient-to-tr ${item.themeColorClass} p-0.5 flex items-center justify-center shadow-lg`}
                  >
                    <Icon className={`w-5 h-5 ${item.textColor}`} />
                  </motion.div>

                  <span className={`text-[10px] px-3 py-1 rounded-full font-black uppercase text-xs ${
                    isDarkMode ? 'bg-[#0f2d4f] text-[#F4D000]' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {item.badge}
                  </span>
                </div>

                {/* Narrative content block */}
                <div className="space-y-1">
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                    {item.titleAr}
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 block tracking-wide">
                    {item.titleEn}
                  </span>
                  <p className={`text-[11px] leading-relaxed line-clamp-3 ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Bottom statistic bar styled as a mini-pill bubble */}
              <div className={`mt-auto p-2.5 rounded-2xl flex items-center justify-center text-xs font-black relative z-10 border ${
                isDarkMode 
                  ? 'bg-[#0c1e33]/80 border-[#1e4675] text-[#F4D000]' 
                  : 'bg-slate-50 border-slate-200 text-[#061B34]'
              }`}>
                <span className="text-center">{item.stat}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 4. Brand trust bar and smart info bubble */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="relative z-10 mt-12 flex items-center gap-2 text-[10.5px] font-bold text-slate-400 border border-slate-200/50 dark:border-slate-800/80 rounded-full px-5 py-2 bg-slate-100/50 dark:bg-[#07192e]/40 backdrop-blur-xs flex-row bg-opacity-70"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span className="flex-row-reverse flex gap-1">
          بوابة الإدارة الذكية · تم تحديث الحفظ لـ 
          <strong className="text-orange-400">فروع ڤولتا</strong> 
        </span>
        <span className="text-slate-300">|</span>
        <div className="flex items-center gap-1">
          <Heart className="w-3.5 h-3.5 text-red-500 inline-block fill-current" />
          <span>كفاءة تشغيلية كاملة</span>
        </div>
      </motion.div>

    </div>
  );
}
