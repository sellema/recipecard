import React, { useState } from 'react';
import { 
  Settings, 
  Trash2, 
  Sliders, 
  Database, 
  Coffee, 
  Printer, 
  RotateCcw, 
  CheckCircle,
  AlertTriangle,
  Lock,
  Globe2,
  Brush,
  Zap,
  Leaf,
  Droplets,
  Flame,
  Sparkles,
  Plus,
  User
} from 'lucide-react';
import { motion } from 'motion/react';
import { BrandIdentity, QCUser } from '../types';
import { safeLocalStorage } from '../utils/safeStorage';

interface SettingsPageProps {
  isDarkMode: boolean;
  includeCropMarks: boolean;
  setIncludeCropMarks: (val: boolean) => void;
  recipesCount: number;
  equipmentCount: number;
  logsCount: number;
  brands: BrandIdentity[];
  setBrands: React.Dispatch<React.SetStateAction<BrandIdentity[]>>;
  activeBrandId: string;
  setActiveBrandId: (id: string) => void;
  onRestoreDefaultsAll: () => void;
  qcUsers: QCUser[];
  onUpdateQcUsers: (users: QCUser[]) => void;
}

export default function SettingsPage({
  isDarkMode,
  includeCropMarks,
  setIncludeCropMarks,
  recipesCount,
  equipmentCount,
  logsCount,
  brands,
  setBrands,
  activeBrandId,
  setActiveBrandId,
  onRestoreDefaultsAll,
  qcUsers,
  onUpdateQcUsers
}: SettingsPageProps) {
  // Config state keys that can save to localStorage immediately
  const [storeNameAr, setStoreNameAr] = useState(() => safeLocalStorage.getItem('volta_set_store_ar') || 'ڤولتا لافا');
  const [storeNameEn, setStoreNameEn] = useState(() => safeLocalStorage.getItem('volta_set_store_en') || 'VOLTA LAVA');
  const [currency, setCurrency] = useState(() => safeLocalStorage.getItem('volta_set_currency') || 'ر.س');
  const [paperSize, setPaperSize] = useState(() => safeLocalStorage.getItem('volta_set_paper') || 'A4');
  const [marginOffset, setMarginOffset] = useState(() => safeLocalStorage.getItem('volta_set_margin') || '0');
  
  const [feedback, setFeedback] = useState<string | null>(null);

  // Brand creation form states
  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [newBrandNameAr, setNewBrandNameAr] = useState('');
  const [newBrandNameEn, setNewBrandNameEn] = useState('');
  const [newBrandPrimary, setNewBrandPrimary] = useState('#F4D000');
  const [newBrandSecondary, setNewBrandSecondary] = useState('#061B34');
  const [newBrandTaglineAr, setNewBrandTaglineAr] = useState('');
  const [newBrandTaglineEn, setNewBrandTaglineEn] = useState('');
  const [newBrandLogo, setNewBrandLogo] = useState('Coffee');
  const [newBrandLogoImgSrc, setNewBrandLogoImgSrc] = useState(''); // Custom signature brand logo (Base64)
  const [newBrandBgStyle, setNewBrandBgStyle] = useState<'solid' | 'slate' | 'kraft' | 'marble' | 'grid' | 'leather'>('solid');
  const [newBrandLanguage, setNewBrandLanguage] = useState<'ar' | 'en'>('ar');
  const [newBrandDirection, setNewBrandDirection] = useState<'rtl' | 'ltr'>('rtl');
  const [newBrandCloudWorkspaceId, setNewBrandCloudWorkspaceId] = useState('');

  // QC Users creation form states
  const [isAddingQcUser, setIsAddingQcUser] = useState(false);
  const [newQcUsername, setNewQcUsername] = useState('');
  const [newQcDisplayName, setNewQcDisplayName] = useState('');
  const [newQcPassword, setNewQcPassword] = useState('123');

  const handleAddQcUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQcUsername.trim() || !newQcDisplayName.trim()) {
      alert('الرجاء إدخال اسم المستخدم والاسم التعريفي.');
      return;
    }

    const cleanUsername = newQcUsername.trim().toLowerCase();

    // Check duplicate
    if (qcUsers.some(u => u.username === cleanUsername)) {
      alert('اسم المستخدم هذا مسجل مسبقاً لمراقب آخر.');
      return;
    }

    const newUser: QCUser = {
      id: 'qc-' + Date.now().toString(),
      username: cleanUsername,
      displayName: newQcDisplayName.trim(),
      password: newQcPassword || '123',
      allowedBrandIds: [] // starts with no permissions
    };

    onUpdateQcUsers([...qcUsers, newUser]);
    setNewQcUsername('');
    setNewQcDisplayName('');
    setNewQcPassword('123');
    setIsAddingQcUser(false);
    triggerFeedback('تمت إضافة كادر مراقبة الجودة الجديد بنجاح! 🔑🛡️');
  };

  const handleToggleUserBrandPermission = (userId: string, brandId: string) => {
    const updated = qcUsers.map(u => {
      if (u.id !== userId) return u;
      
      let allowed = [...u.allowedBrandIds];
      
      // If "all" was selected, remove it and just set the specific ones, or vice versa.
      if (brandId === 'all') {
        if (allowed.includes('all')) {
          allowed = [];
        } else {
          allowed = ['all'];
        }
      } else {
        // If it was "all", remove "all" first
        allowed = allowed.filter(x => x !== 'all');
        if (allowed.includes(brandId)) {
          allowed = allowed.filter(x => x !== brandId);
        } else {
          allowed.push(brandId);
        }
      }

      return {
        ...u,
        allowedBrandIds: allowed
      };
    });

    onUpdateQcUsers(updated);
    triggerFeedback('تم تفعيل / تعطيل صلاحية الفرع للمراقب بنجاح 🛡️');
  };

  const handleDeleteQcUser = (userId: string) => {
    // Prevent delete of some key operators or general protection
    const u = qcUsers.find(x => x.id === userId);
    if (!u) return;

    if (u.username === 'admin') {
      alert('لا يمكنك إزالة المشرف العام الأساسي لقيم النظام.');
      return;
    }

    if (confirm(`هل تريد بالتأكيد إزالة حساب الرقابة لـ (${u.displayName}) من النظام؟`)) {
      const filtered = qcUsers.filter(x => x.id !== userId);
      onUpdateQcUsers(filtered);
      triggerFeedback('تمت إزالة حساب المراقب بنجاح 🗑️');
    }
  };

  // AI Assistant states
  const [aiCuisineType, setAiCuisineType] = useState('مطعم برجر وبخار فاخر');
  const [aiUserPrompt, setAiUserPrompt] = useState('صمم ألوان فخمة متناسقة وعبارات تسويقية للمطبخ العصري');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isAiCustomizerOpen, setIsAiCustomizerOpen] = useState(false);

  const saveConfig = (key: string, value: string, setterFn: (v: string) => void) => {
    safeLocalStorage.setItem(key, value);
    setterFn(value);
    triggerFeedback('تم حفظ التغيير بنجاح! 💾');
  };

  const triggerFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleClearCache = () => {
    if (confirm("تحذير: سيقوم ذلك بمسح كافة الوصفات والمعدات والمخزون المحلي المحفوظ في المتصفح! هل أنت متأكد من المتابعة؟")) {
      safeLocalStorage.clear();
      triggerFeedback('تم مسح ذاكرة التخزين المؤقتة المحلية للمتصفح بالكامل. يرجى تحديث الصفحة.');
      window.location.reload();
    }
  };

  const handleAddNewBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandNameAr.trim() || !newBrandNameEn.trim()) {
      alert("الرجاء ملء اسم المحل بالعربية والإنجليزية.");
      return;
    }
    const newBrand: BrandIdentity = {
      id: 'brand-' + Date.now().toString(),
      nameAr: newBrandNameAr.trim(),
      nameEn: newBrandNameEn.trim(),
      primaryColor: newBrandPrimary,
      secondaryColor: newBrandSecondary,
      taglineAr: newBrandTaglineAr.trim() || 'مذاق فريد ومميز',
      taglineEn: newBrandTaglineEn.trim() || 'PREMIUM BRAND SELECTION',
      logoSymbol: newBrandLogo,
      isCustom: true,
      logoImgSrc: newBrandLogoImgSrc || undefined,
      backgroundStyle: newBrandBgStyle,
      defaultLanguage: newBrandLanguage,
      textDirection: newBrandDirection,
      logoWidth: 40,
      logoHeight: 40,
      logoScale: 100,
      cloudWorkspaceId: newBrandCloudWorkspaceId.trim() || undefined
    };
    setBrands(prev => [...prev, newBrand]);
    // Immediately set as active
    setActiveBrandId(newBrand.id);
    
    // Reset Form
    setNewBrandNameAr('');
    setNewBrandNameEn('');
    setNewBrandTaglineAr('');
    setNewBrandTaglineEn('');
    setNewBrandLogo('Coffee');
    setNewBrandLogoImgSrc('');
    setNewBrandBgStyle('solid');
    setNewBrandLanguage('ar');
    setNewBrandDirection('rtl');
    setNewBrandCloudWorkspaceId('');
    setIsAddingBrand(false);
    triggerFeedback('تهانينا! تم إنشاء وتفعيل الهوية البصرية للفرع الجديد بنجاح 🎨🌟');
  };

  const handleUpdateActiveBrandField = (field: keyof BrandIdentity, value: any) => {
    setBrands(prev => prev.map(b => b.id === activeBrandId ? { ...b, [field]: value } : b));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, isForNewBrand: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          try {
            // Remove white and near-white pixels dynamically to convert solid white background to transparent!
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imgData.data;
            for (let i = 0; i < data.length; i += 4) {
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              // If it's pure white or very close to white, make it transparent
              if (r > 240 && g > 240 && b > 240) {
                data[i + 3] = 0; // Alpha = 0
              } else if (r > 220 && g > 220 && b > 220) {
                // Soft gradient feathering for anti-aliasing around logo edges
                const maxVal = Math.max(r, g, b);
                const alphaFactor = (255 - maxVal) / (255 - 220);
                data[i + 3] = Math.floor(data[i + 3] * alphaFactor);
              }
            }
            ctx.putImageData(imgData, 0, 0);

            const pngBase64 = canvas.toDataURL('image/png');
            if (isForNewBrand) {
              setNewBrandLogoImgSrc(pngBase64);
              triggerFeedback('تم تحميل شعار الهوية الجديدة وإزالة الخلفية البيضاء بنجاح لصيغة PNG شفافة! 📸✨');
            } else {
              handleUpdateActiveBrandField('logoImgSrc', pngBase64);
              triggerFeedback('تم تحديث شعار الهوية النشطة وإزالة الخلفية البيضاء بنجاح لصيغة PNG شفافة! 📸✨');
            }
          } catch (err) {
            if (isForNewBrand) {
              setNewBrandLogoImgSrc(base64);
              triggerFeedback('تم تحميل شعار الهوية الجديدة بنجاح! 📸');
            } else {
              handleUpdateActiveBrandField('logoImgSrc', base64);
              triggerFeedback('تم تحديث شعار الهوية التجارية النشطة حالياً! 📸');
            }
          }
        } else {
          if (isForNewBrand) {
            setNewBrandLogoImgSrc(base64);
          } else {
            handleUpdateActiveBrandField('logoImgSrc', base64);
          }
        }
      };
      img.onerror = () => {
        if (isForNewBrand) {
          setNewBrandLogoImgSrc(base64);
        } else {
          handleUpdateActiveBrandField('logoImgSrc', base64);
        }
      };
      img.src = base64;
    };
    reader.readAsDataURL(file);
  };

  const runAiBrandConfiguration = async (isForNewBrand: boolean) => {
    setIsAiLoading(true);
    const activeBrand = brands.find(b => b.id === activeBrandId) || brands[0];
    const logoToAnalyze = isForNewBrand ? newBrandLogoImgSrc : activeBrand.logoImgSrc;

    try {
      const res = await fetch('/api/gemini/assist-brand', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: aiUserPrompt,
          logoImgSrc: logoToAnalyze || undefined,
          cuisineType: aiCuisineType
        })
      });

      if (!res.ok) {
        throw new Error('استشاري الذكاء الاصطناعي مشغول حالياً، يرجى المحاولة لاحقاً.');
      }

      const data = await res.json();

      if (isForNewBrand) {
        if (data.nameAr) setNewBrandNameAr(data.nameAr);
        if (data.nameEn) setNewBrandNameEn(data.nameEn);
        if (data.taglineAr) setNewBrandTaglineAr(data.taglineAr);
        if (data.taglineEn) setNewBrandTaglineEn(data.taglineEn);
        if (data.primaryColor) setNewBrandPrimary(data.primaryColor);
        if (data.secondaryColor) setNewBrandSecondary(data.secondaryColor);
        if (data.backgroundStyle) setNewBrandBgStyle(data.backgroundStyle as any);
      } else {
        if (data.nameAr) handleUpdateActiveBrandField('nameAr', data.nameAr);
        if (data.nameEn) handleUpdateActiveBrandField('nameEn', data.nameEn);
        if (data.taglineAr) handleUpdateActiveBrandField('taglineAr', data.taglineAr);
        if (data.taglineEn) handleUpdateActiveBrandField('taglineEn', data.taglineEn);
        if (data.primaryColor) handleUpdateActiveBrandField('primaryColor', data.primaryColor);
        if (data.secondaryColor) handleUpdateActiveBrandField('secondaryColor', data.secondaryColor);
        if (data.backgroundStyle) handleUpdateActiveBrandField('backgroundStyle', data.backgroundStyle);
      }

      setIsAiCustomizerOpen(false);
      triggerFeedback('رائع! قام مساعد الذكاء الاصطناعي بتشخيص اللوجو وترتيب الهوية البصرية فوراً 🧠🎨✨');
    } catch (error: any) {
      alert(error.message || 'فشل تشغيل مساعد التصميم');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleDeleteBrand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (id === activeBrandId) {
      alert("لا يمكنك حذف الهوية البصرية التي تعمل عليها حالياً. قم بتغيير الهوية النشطة أولاً.");
      return;
    }
    if (confirm("هل تريد بالتأكيد حذف هذه الهوية التجارية من المتصفح؟")) {
      setBrands(prev => prev.filter(b => b.id !== id));
      triggerFeedback("تم حذف الهوية البصرية بنجاح 🗑️");
    }
  };

  const renderBrandIcon = (symbol: string, primaryColor: string) => {
    const iconProps = { className: "w-5 h-5 shrink-0", style: { color: primaryColor } };
    switch (symbol) {
      case 'Zap': return <Zap {...iconProps} />;
      case 'Leaf': return <Leaf {...iconProps} />;
      case 'Droplets': return <Droplets {...iconProps} />;
      case 'Flame': return <Flame {...iconProps} />;
      case 'Sparkles': return <Sparkles {...iconProps} />;
      case 'Coffee':
      default: return <Coffee {...iconProps} />;
    }
  };

  return (
    <div dir="rtl" className="max-w-4xl mx-auto p-4 md:p-8 font-cairo text-right space-y-8 min-h-[80vh]">
      
      {/* Title Header */}
      <div className="flex justify-between items-center border-b pb-4 border-slate-200 dark:border-slate-800 flex-row-reverse">
        <div className="flex items-center gap-3 flex-row-reverse">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-[#F4D000] to-yellow-500 text-[#061B34] shadow-sm">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className={`text-xl md:text-2xl font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
              لوحة التحكم والإعدادات المتقدمة
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              قم بمعايرة خصائص تطبيق ومقاهي ڤولتا، وإدارة الهويات البصرية المتعددة للطباعة والتحضير الفوري.
            </p>
          </div>
        </div>
      </div>

      {/* Floating feedback notification */}
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="p-3.5 rounded-xl text-center text-xs font-black bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 shadow-sm"
        >
          {feedback}
        </motion.div>
      )}

      {/* ================= FULL WIDTH: MULTI-STORE VISUAL IDENTITIES MANAGER ================= */}
      <div className={`p-6 rounded-3xl border space-y-6 ${
        isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="flex items-center justify-between border-b pb-3 border-inherit flex-row-reverse">
          <div className="flex items-center gap-2 flex-row-reverse">
            <Brush className="w-5 h-5 text-orange-500" />
            <h2 className={`font-black text-sm md:text-base ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
              مدير الهويات البصرية لفروع ومطاعم المجموعات 🎨
            </h2>
          </div>
          <button
            onClick={() => setIsAddingBrand(!isAddingBrand)}
            className="flex items-center gap-1.5 py-1 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-black transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فرع / هوية بصرية جديدة</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed max-w-2xl">
          أصبح بإمكانك نقل وتبديل هوية الموقع بالكامل (الاسم والشعار واللوجو الفعلي وصور الخلفيات والألوان) بلمسة واحدة. سيتم معالجة كافة القوائم، بطاقات كروت الوصفات، والرموز بالفرن، والتحويلات للطباعة فوريًا بناءً على ألوان الهوية التي اخترتها.
        </p>

        {/* Selected / Current working brand preview bar & LIVE CUSTOMIZER */}
        {(() => {
          const activeBrand = brands.find(b => b.id === activeBrandId) || brands[0];
          if (!activeBrand) return null;
          
          return (
            <div className="space-y-4">
              <div 
                className="p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 border"
                style={{ 
                  backgroundColor: `${activeBrand.secondaryColor}1a`, 
                  borderColor: activeBrand.primaryColor 
                }}
              >
                <div className="flex items-center gap-3 text-right" dir="rtl">
                  {activeBrand.logoImgSrc ? (
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-500/20 bg-white p-1 flex items-center justify-center shrink-0">
                      <img src={activeBrand.logoImgSrc} alt="" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                    </div>
                  ) : (
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center animate-pulse shrink-0"
                      style={{ backgroundColor: activeBrand.primaryColor }}
                    >
                      {renderBrandIcon(activeBrand.logoSymbol, activeBrand.secondaryColor)}
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">الهوية البصرية النشطة حالياً:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-black" style={{ color: activeBrand.primaryColor }}>
                        {activeBrand.nameAr}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">({activeBrand.nameEn || 'No EN Name'})</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-bold">الخلفية: {activeBrand.backgroundStyle || 'solid'}</span>
                  <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: activeBrand.primaryColor }} title="اللون الأساسي" />
                  <div className="w-3.5 h-3.5 rounded-full border border-slate-450" style={{ backgroundColor: activeBrand.secondaryColor }} title="اللون الثانوي" />
                  <span className="text-xs font-bold bg-[#10B981]/10 text-[#10B981] px-2.5 py-1 rounded-full border border-[#10B981]/20">
                    قيد التطبيق فوريًا 🚀
                  </span>
                </div>
              </div>

              {/* LIVE ACTIVE BRAND CUSTOMIZATION PANEL */}
              <div className="p-5 rounded-2xl bg-orange-500/5 border border-dashed border-orange-500/20 space-y-4">
                <div className="flex justify-between items-center text-xs font-black text-orange-500">
                  <span>تعديل مباشر لخصائص وشعار الهوية النشطة ({activeBrand.nameAr}):</span>
                  {/* AI trigger */}
                  <button 
                    type="button"
                    onClick={() => setIsAiCustomizerOpen(!isAiCustomizerOpen)}
                    className="py-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    🧠 مساعد التصميم الذكي لفرعي
                  </button>
                </div>

                {isAiCustomizerOpen && (
                  <div className="p-4 rounded-xl bg-purple-950/10 border border-purple-500/20 space-y-3">
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      🧠 <b>مستشار الهوية الفندقية:</b> تتيح لك هذه الميزة كتابة تخصص مطعمك، وسيقوم الذكاء الاصطناعي (Gemini) بتصميم طابع متجانس، وتوليد شعارات تجارية وتحديد لون ونقش خلفية البطاقة الأمثل تلقائياً!
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-2">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-bold block">تصنيف ونوع المطبخ (Cuisine classification):</span>
                        <input 
                          type="text" 
                          value={aiCuisineType}
                          onChange={(e) => setAiCuisineType(e.target.value)}
                          placeholder="مثال: مطعم ستيك لحوم مدخن على خشب الحطب"
                          className="w-full text-xs p-1.5 rounded border border-purple-500/30 bg-[#0c1e33] text-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-bold block">رؤيتك الإبداعية للتصميم:</span>
                        <input 
                          type="text" 
                          value={aiUserPrompt}
                          onChange={(e) => setAiUserPrompt(e.target.value)}
                          placeholder="ألوان دافئة، طراز ريفي عتيق"
                          className="w-full text-xs p-1.5 rounded border border-purple-500/30 bg-[#0c1e33] text-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isAiLoading}
                      onClick={() => runAiBrandConfiguration(false)}
                      className="w-full py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xs rounded-lg flex items-center justify-center gap-2 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50"
                    >
                      {isAiLoading ? 'جاري تحليل الشعار وصياغة الهوية بدقة... 🧞‍♂️' : 'تحليل الشعار وصياغة الهوية الذكية بالكامل فورا ✨'}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10.5px] text-slate-400 font-bold block">شعار الماركة الفعلي (Upload Brand Signature Logo):</span>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => handleLogoUpload(e, false)}
                      className="w-full text-[10.5px] text-slate-400 file:border-0 file:bg-orange-600 file:text-white file:px-2.5 file:py-1 file:rounded file:cursor-pointer hover:file:bg-orange-500 focus:outline-none cursor-pointer"
                    />
                    <p className="text-[9px] text-slate-400 leading-tight">يرفع هذا لوجو المطعم كصورة حقيقية لتوضع بالهامش العلوي بدلاً من رمز الأيقونة.</p>

                    {activeBrand.logoImgSrc && (
                      <div className="mt-3 p-2.5 rounded-lg bg-[#0c1e33] border border-orange-500/30 space-y-2 text-right">
                        <span className="text-[10px] font-black text-orange-400 block border-b border-orange-500/10 pb-1">⚙️ ضبط مقاييس الشعار:</span>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[9px] text-slate-300">
                            <span>العرض: <b className="text-orange-400">{activeBrand.logoWidth || 40}px</b></span>
                          </div>
                          <input 
                            type="range"
                            min="20"
                            max="180"
                            value={activeBrand.logoWidth || 40}
                            onChange={(e) => handleUpdateActiveBrandField('logoWidth', parseInt(e.target.value))}
                            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[9px] text-slate-300">
                            <span>الارتفاع: <b className="text-orange-400">{activeBrand.logoHeight || 40}px</b></span>
                          </div>
                          <input 
                            type="range"
                            min="20"
                            max="180"
                            value={activeBrand.logoHeight || 40}
                            onChange={(e) => handleUpdateActiveBrandField('logoHeight', parseInt(e.target.value))}
                            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[9px] text-slate-300">
                            <span>مقياس التكبير: <b className="text-orange-400">{activeBrand.logoScale || 100}%</b></span>
                          </div>
                          <input 
                            type="range"
                            min="50"
                            max="200"
                            value={activeBrand.logoScale || 100}
                            onChange={(e) => handleUpdateActiveBrandField('logoScale', parseInt(e.target.value))}
                            className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10.5px] text-slate-400 font-bold block">تصميم نقش خلفية البطاقة (Background Style Texture):</span>
                    <select
                      value={activeBrand.backgroundStyle || 'solid'}
                      onChange={(e) => handleUpdateActiveBrandField('backgroundStyle', e.target.value)}
                      className={`w-full p-2 rounded-xl text-xs font-bold border ${isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-250 text-[#061B34]'}`}
                    >
                      <option value="solid">لون مصمت أساسي (Solid deep background)</option>
                      <option value="slate">جرانيت كربوني داكن (Carbon dark slate)</option>
                      <option value="kraft">ورق الكرافت الريستورانت (Organic unbleached kraft paper)</option>
                      <option value="marble">الرخام الإمبراطوري الأنيق (Imperial light white marble)</option>
                      <option value="grid">شبكة ميشلان التقنية (Fine culinary blueprints grid)</option>
                      <option value="leather">الجلد الفاخر المعتق (Luxurious deep aged split leather)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10.5px] text-slate-400 font-bold block">ألوان الهوية النشطة (Colors):</span>
                    <div className="flex gap-2">
                      <div className="flex flex-col items-center gap-0.5 justify-center">
                        <span className="text-[8px] text-slate-400">الأساسي</span>
                        <input 
                          type="color" 
                          value={activeBrand.primaryColor} 
                          onChange={(e) => handleUpdateActiveBrandField('primaryColor', e.target.value)} 
                          className="w-8 h-6 bg-transparent rounded cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-col items-center gap-0.5 justify-center">
                        <span className="text-[8px] text-slate-400">التباين</span>
                        <input 
                          type="color" 
                          value={activeBrand.secondaryColor} 
                          onChange={(e) => handleUpdateActiveBrandField('secondaryColor', e.target.value)} 
                          className="w-8 h-6 bg-transparent rounded cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10.5px] text-slate-400 font-bold block">الاسم بالعربية:</span>
                    <input 
                      type="text" 
                      value={activeBrand.nameAr} 
                      onChange={(e) => handleUpdateActiveBrandField('nameAr', e.target.value)} 
                      className="w-full text-xs p-1.5 rounded border border-inherit bg-[#0c1e33] text-white font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10.5px] text-slate-400 font-bold block">الاسم بالإنجليزية:</span>
                    <input 
                      type="text" 
                      value={activeBrand.nameEn} 
                      onChange={(e) => handleUpdateActiveBrandField('nameEn', e.target.value)} 
                      className="w-full text-xs p-1.5 rounded border border-inherit bg-[#0c1e33] text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10.5px] text-slate-400 font-bold block">معرف سحابة المؤسسة المخصص (Cloud Workspace ID):</span>
                    <input 
                      type="text" 
                      value={activeBrand.cloudWorkspaceId || ''} 
                      onChange={(e) => handleUpdateActiveBrandField('cloudWorkspaceId', e.target.value.trim().replace(/\s+/g, '_'))} 
                      placeholder={activeBrand.id}
                      className="w-full text-xs p-1.5 rounded border border-inherit bg-[#0c1e33] text-white font-mono text-left"
                    />
                    <p className="text-[8.5px] text-slate-400 leading-tight">رمز فريد يُحدد مساحة التخزين السحابية المستقلة للمؤسسة على Firestore لربط أجهزة متعددة ببعضها (الافتراضي: {activeBrand.id}).</p>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10.5px] text-slate-400 font-bold block">شعار تسويقي بالعربية (Tagline):</span>
                    <input 
                      type="text" 
                      value={activeBrand.taglineAr} 
                      onChange={(e) => handleUpdateActiveBrandField('taglineAr', e.target.value)} 
                      className="w-full text-xs p-1.5 rounded border border-value bg-[#0c1e33] text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10.5px] text-slate-400 font-bold block">اللغة الافتراضية (Default Language):</span>
                    <select
                      value={activeBrand.defaultLanguage || 'ar'}
                      onChange={(e) => handleUpdateActiveBrandField('defaultLanguage', e.target.value)}
                      className="w-full p-1.5 rounded border border-inherit bg-[#0c1e33] text-white text-xs font-bold focus:outline-none"
                    >
                      <option value="ar">العربية (Arabic)</option>
                      <option value="en">الإنجليزية (English)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10.5px] text-slate-400 font-bold block">اتجاه النصوص (Text Direction):</span>
                    <select
                      value={activeBrand.textDirection || 'rtl'}
                      onChange={(e) => handleUpdateActiveBrandField('textDirection', e.target.value)}
                      className="w-full p-1.5 rounded border border-inherit bg-[#0c1e33] text-white text-xs font-bold focus:outline-none"
                    >
                      <option value="rtl">من اليمين لليسار (RTL)</option>
                      <option value="ltr">من اليسار لليمين (LTR)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Existing Brand cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          {brands.map((brand) => {
            const isActive = brand.id === activeBrandId;
            return (
              <div
                key={brand.id}
                onClick={() => {
                  setActiveBrandId(brand.id);
                  triggerFeedback(`تم تطبيق هوية ${brand.nameAr} بنجاح! 🎉`);
                }}
                className={`relative p-4 rounded-2xl border-2 transition-all duration-300 cursor-pointer flex flex-col justify-between hover:scale-[1.02] ${
                  isActive 
                    ? 'shadow-lg scale-[1.01]' 
                    : isDarkMode ? 'bg-[#06172a] border-[#1e4675] hover:border-slate-450' : 'bg-slate-50 border-slate-200 hover:border-gray-300'
                }`}
                style={{ borderColor: isActive ? brand.primaryColor : undefined }}
              >
                {/* Visual active badge in corner */}
                {isActive && (
                  <span 
                    className="absolute -top-2.5 -left-2.5 w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-md"
                    style={{ backgroundColor: brand.primaryColor }}
                  >
                    ✓
                  </span>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    {brand.logoImgSrc ? (
                      <div className="w-8 h-8 rounded border border-slate-700 bg-white p-0.5 flex items-center justify-center overflow-hidden">
                        <img src={brand.logoImgSrc} alt="" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: `${brand.primaryColor}1a` }}
                      >
                        {renderBrandIcon(brand.logoSymbol, brand.primaryColor)}
                      </div>
                    )}
                    {/* Swatch dots */}
                    <div className="flex gap-1">
                      <div className="w-2 h-2 rounded-full border border-slate-300" style={{ backgroundColor: brand.primaryColor }} />
                      <div className="w-2 h-2 rounded-full border border-slate-300" style={{ backgroundColor: brand.secondaryColor }} />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-black" style={{ color: isActive ? brand.primaryColor : (isDarkMode ? '#ffffff' : '#061B34') }}>
                      {brand.nameAr}
                    </h3>
                    <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest leading-none mt-0.5">{brand.nameEn}</p>
                    <p className="text-[9px] text-slate-400 mt-1 leading-tight line-clamp-1">{brand.taglineAr}</p>
                  </div>
                </div>

                {/* Card action panel */}
                <div className="mt-4 pt-2 border-t border-dashed border-slate-250 flex items-center justify-between">
                  <span className={`text-[8.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                    brand.isCustom 
                      ? 'bg-amber-500/10 text-amber-500' 
                      : 'bg-slate-500/10 text-slate-400'
                  }`}>
                    {brand.isCustom ? 'مخصصة' : 'مدمجة'}
                  </span>
                  
                  {brand.isCustom && (
                    <button
                      onClick={(e) => handleDeleteBrand(brand.id, e)}
                      className="p-1 text-slate-400 hover:text-red-500 rounded transition-all cursor-pointer"
                      title="حذف الهوية البصرية كاملة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable Creation Form */}
        {isAddingBrand && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            onSubmit={handleAddNewBrand}
            className="p-5 rounded-2xl bg-indigo-500/5 border border-dashed border-slate-300 dark:border-slate-700 space-y-4 pt-4"
          >
            <div className="flex justify-between items-center text-xs font-black text-indigo-500 border-b pb-1">
              <span>أضف هوية بصرية مخصصة لمطعم / مقهى جديد:</span>
              <button 
                type="button"
                onClick={() => setIsAiCustomizerOpen(!isAiCustomizerOpen)}
                className="py-1 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition-all cursor-pointer"
              >
                🧠 استشارة الذكاء الاصطناعي للهوية الجديدة
              </button>
            </div>

            {isAiCustomizerOpen && (
              <div className="p-4 rounded-xl bg-purple-900/10 border border-purple-500/20 space-y-3">
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  🧠 <b>مصمم المطاعم الذكي:</b> اكتب تصنيف مطبخ مطعمك بالأسفل وثيمك وسوف يقوم Gemini بإنشاء كامل هوية الفرع تلقائياً وصباغتها لملئ الاستمارة فوراً!
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-1">
                  <div className="space-y-1">
                     <span className="text-[10px] text-slate-400 font-bold">تصنيف ونوع المأكولات والمطعم:</span>
                     <input 
                       type="text" 
                       value={aiCuisineType}
                       onChange={(e) => setAiCuisineType(e.target.value)}
                       placeholder="مثال: مطعم مأكولات بحرية وسوشي ياباني فاخر"
                       className="w-full text-xs p-1.5 rounded border border-purple-500/30 bg-[#0c1e33] text-white"
                     />
                  </div>
                  <div className="space-y-1">
                     <span className="text-[10px] text-slate-400 font-bold">نمط وألوان التصميم المفضلة:</span>
                     <input 
                       type="text" 
                       value={aiUserPrompt}
                       onChange={(e) => setAiUserPrompt(e.target.value)}
                       placeholder="مثال: أزرق بحري مع ذهبي فاقع ملكي"
                       className="w-full text-xs p-1.5 rounded border border-purple-500/30 bg-[#0c1e33] text-white"
                     />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isAiLoading}
                  onClick={() => runAiBrandConfiguration(true)}
                  className="w-full py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xs rounded-lg flex items-center justify-center gap-2 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50"
                >
                  {isAiLoading ? 'جاري تحليل التصاميم وصياغتها بنعومة... 🚀' : 'تطبيق صيغة الذكاء الاصطناعي بالكامل وتعبئة الاستمارة 🪄'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">اسم المحل الجديد بالعربية:</label>
                <input
                  type="text"
                  required
                  value={newBrandNameAr}
                  onChange={(e) => setNewBrandNameAr(e.target.value)}
                  placeholder="مثال: واغيو كتس"
                  className={`w-full p-2 rounded-xl border text-xs text-right focus:outline-none focus:border-indigo-500 font-bold ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">اسم المحل بالإنجليزية (English Name):</label>
                <input
                  type="text"
                  required
                  value={newBrandNameEn}
                  onChange={(e) => setNewBrandNameEn(e.target.value)}
                  placeholder="e.g. WAGYU CUTS"
                  className={`w-full p-2 rounded-xl border text-xs text-left focus:outline-none focus:border-indigo-400 font-mono ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">شعار مكتوب بالعربية (Tagline):</label>
                <input
                  type="text"
                  value={newBrandTaglineAr}
                  onChange={(e) => setNewBrandTaglineAr(e.target.value)}
                  placeholder="مثال: شرائح نادرة مشوية بأخشاب الصنوبر"
                  className={`w-full p-2 rounded-xl border text-xs text-right focus:outline-none focus:border-indigo-500 font-medium ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">شعار مكتوب بالإنجليزية (English Tagline):</label>
                <input
                  type="text"
                  value={newBrandTaglineEn}
                  onChange={(e) => setNewBrandTaglineEn(e.target.value)}
                  placeholder="e.g. PRECISE SMOKED CUTS"
                  className={`w-full p-2 rounded-xl border text-xs text-left focus:outline-none focus:border-indigo-400 font-space ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">تحميل صورة شعار الماركة الفعلي (Signature Logo File):</label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => handleLogoUpload(e, true)}
                  className="w-full text-xs text-slate-400 focus:outline-none cursor-pointer"
                />
                {newBrandLogoImgSrc && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] text-emerald-500 font-black">✓ تم تحميل ملف اللوجو</span>
                    <img src={newBrandLogoImgSrc} alt="" className="h-6 w-8 object-contain bg-white rounded p-0.5" referrerPolicy="no-referrer" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block font-cairo">نقش وتصميم خلفية الكرت (Background Style):</label>
                <select
                  value={newBrandBgStyle}
                  onChange={(e) => setNewBrandBgStyle(e.target.value as any)}
                  className={`w-full p-2 rounded-xl text-xs font-bold border ${isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'}`}
                >
                  <option value="solid">ثيم لون البراند الرئيسي السادة</option>
                  <option value="slate">جرانيت كربوني داكن فاخر</option>
                  <option value="kraft">ورق الكرافت الريستورانت القديم</option>
                  <option value="marble">الرخام الأبيض الإمبراطوري المتكامل</option>
                  <option value="grid">مخطط طهي شبكي هندسي مريح</option>
                  <option value="leather">الجلد الفاخر المعتق للمشويات</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block font-cairo">اللغة الافتراضية للوصفات (Default Language):</label>
                <select
                  value={newBrandLanguage}
                  onChange={(e) => setNewBrandLanguage(e.target.value as 'ar' | 'en')}
                  className={`w-full p-2 rounded-xl text-xs font-bold border ${isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'}`}
                >
                  <option value="ar">العربية (Arabic)</option>
                  <option value="en">الإنجليزية (English)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block font-cairo">اتجاه النصوص الافتراضي (Default Text Direction):</label>
                <select
                  value={newBrandDirection}
                  onChange={(e) => setNewBrandDirection(e.target.value as 'rtl' | 'ltr')}
                  className={`w-full p-2 rounded-xl text-xs font-bold border ${isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'}`}
                >
                  <option value="rtl">من اليمين لليسار (RTL)</option>
                  <option value="ltr">من اليسار لليمين (LTR)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block font-cairo">معرف سحابي للمؤسسة (Cloud Workspace ID):</label>
                <input
                  type="text"
                  value={newBrandCloudWorkspaceId}
                  onChange={(e) => setNewBrandCloudWorkspaceId(e.target.value.trim().replace(/\s+/g, '_'))}
                  placeholder="مثال: brand_key_123"
                  className={`w-full p-2 rounded-xl border text-xs text-left font-mono focus:outline-none focus:border-indigo-500 ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                  }`}
                />
                <p className="text-[9px] text-slate-400 leading-tight">معرف سحابة مخصص للربط. إذا ترك فارغاً سيتم استخدام معرف النظام التلقائي.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">اللون الأساسي للبراند (Primary Accent):</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={newBrandPrimary}
                    onChange={(e) => setNewBrandPrimary(e.target.value)}
                    className="w-10 h-8 rounded border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={newBrandPrimary}
                    onChange={(e) => setNewBrandPrimary(e.target.value)}
                    className={`w-full p-2 rounded-xl border text-xs text-center font-mono ${
                      isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 block">اللون التبايني الخلفي (Secondary Deep Contrast):</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={newBrandSecondary}
                    onChange={(e) => setNewBrandSecondary(e.target.value)}
                    className="w-10 h-8 rounded border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={newBrandSecondary}
                    onChange={(e) => setNewBrandSecondary(e.target.value)}
                    className={`w-full p-2 rounded-xl border text-xs text-center font-mono ${
                      isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-400 block font-cairo">أو اختر رمز أيقونة افتراضية كبديل للشعار (Default Icon Fallback):</label>
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {['Coffee', 'Zap', 'Leaf', 'Droplets', 'Flame', 'Sparkles'].map((symbol) => {
                    const isSelected = newBrandLogo === symbol;
                    return (
                      <button
                        key={symbol}
                        type="button"
                        onClick={() => setNewBrandLogo(symbol)}
                        className={`flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl border transform transition-all text-xs font-bold cursor-pointer ${
                          isSelected 
                            ? 'bg-indigo-600 text-white border-indigo-500 scale-105' 
                            : isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 hover:bg-slate-100 text-[#061B34]'
                        }`}
                      >
                        {renderBrandIcon(symbol, isSelected ? '#ffffff' : '#4f46e5')}
                        <span>{symbol === 'Coffee' ? 'فنجان قهوة' : symbol === 'Zap' ? 'صاعقة' : symbol === 'Leaf' ? 'ورقة شريفه/ماتشا' : symbol === 'Droplets' ? 'أيس/قطرات' : symbol === 'Flame' ? 'شعلة النار' : 'نجوم لامعة'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingBrand(false)}
                className="py-1.5 px-4 bg-slate-300 hover:bg-slate-400 text-slate-800 rounded-xl text-xs font-black cursor-pointer transition-all"
              >
                إلغاء التراجع
              </button>
              <button
                type="submit"
                className="py-1.5 px-6 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white rounded-xl text-xs font-black cursor-pointer transition-all shadow-md"
              >
                صناعة وحفظ الهوية وتفعيلها فوريًا 🚀
              </button>
            </div>
          </motion.form>
        )}
      </div>

      {/* Two columns grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* SECTION A: BRANDING CONFIG */}
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
        }`}>
          <h2 className="text-sm font-black text-orange-500 flex items-center gap-2 flex-row-reverse border-b pb-2 border-inherit">
            <Coffee className="w-4 h-4 text-[#F4D000]" />
            خيارات العلامة التجارية والهوية
          </h2>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} block`}>
                اسم المقهى بالعربية:
              </label>
              <input
                type="text"
                value={storeNameAr}
                onChange={(e) => saveConfig('volta_set_store_ar', e.target.value, setStoreNameAr)}
                className={`w-full p-2.5 rounded-xl border text-xs text-right focus:outline-none focus:border-[#F4D000] font-bold ${
                  isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} block`}>
                اسم المقهى بالإنجليزية (English):
              </label>
              <input
                type="text"
                value={storeNameEn}
                onChange={(e) => saveConfig('volta_set_store_en', e.target.value, setStoreNameEn)}
                className={`w-full p-2.5 rounded-xl border text-xs text-left focus:outline-none focus:border-[#F4D000] font-mono ${
                  isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} block`}>
                رمز العملة المحلي المستخدم:
              </label>
              <input
                type="text"
                value={currency}
                onChange={(e) => saveConfig('volta_set_currency', e.target.value, setCurrency)}
                className={`w-full p-2.5 rounded-xl border text-xs text-right focus:outline-none focus:border-[#F4D000] font-black ${
                  isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                }`}
                placeholder="ر.س"
              />
            </div>
          </div>
        </div>

        {/* SECTION B: PRINTER CALIBRATION */}
        <div className={`p-6 rounded-3xl border space-y-4 ${
          isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
        }`}>
          <h2 className="text-sm font-black text-blue-500 flex items-center gap-2 flex-row-reverse border-b pb-2 border-inherit">
            <Printer className="w-4 h-4 text-[#F4D000]" />
            معايرة الطباعة وتصدير الـ PDF
          </h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-row-reverse p-2 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 rounded-xl transition-all">
              <div>
                <label className={`text-xs font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'} cursor-pointer`} htmlFor="crop-marks-toggle">
                  تضمين علامات القص (Crop Marks):
                </label>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                  يضيف خطوط إرشادية حول الكرت لقص الأطراف بدقة بالمطبعة.
                </p>
              </div>
              <input
                type="checkbox"
                id="crop-marks-toggle"
                checked={includeCropMarks}
                onChange={(e) => {
                  setIncludeCropMarks(e.target.checked);
                  triggerFeedback(e.target.checked ? 'تم تفعيل علامات الهوامش والمطبعة!' : 'تم تعطيل علامات الهوامش.');
                }}
                className="w-4 h-4 accent-[#F4D000] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} block`}>
                حجم الورق القياسي المستخدم:
              </label>
              <select
                value={paperSize}
                onChange={(e) => saveConfig('volta_set_paper', e.target.value, setPaperSize)}
                className={`w-full p-2.5 rounded-xl border text-xs text-right focus:outline-none focus:border-[#F4D000] font-bold ${
                  isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                }`}
              >
                <option value="A4">A4 حجم ورقة متكامل (210mm x 297mm)</option>
                <option value="A3">A3 بوستر عريض للبار (297mm x 420mm)</option>
                <option value="A5">A5 كرت تحضير مصغر (148mm x 210mm)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-bold flex-row-reverse">
                <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>مستوى إزاحة الهوامش (Margin):</span>
                <span className="text-[#F4D000] font-mono">{marginOffset} px</span>
              </div>
              <input
                type="range"
                min="-20"
                max="20"
                value={marginOffset}
                onChange={(e) => saveConfig('volta_set_margin', e.target.value, setMarginOffset)}
                className="w-full accent-[#F4D000] h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* SECTION: QUALITY CONTROL INTERFACE & USER USAGE */}
        <div id="qc-users-permissions" className={`p-6 rounded-3xl border space-y-6 md:col-span-2 ${
          isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
        }`}>
          <div className="flex justify-between items-center flex-row-reverse border-b pb-3 border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 flex-row-reverse">
              <Lock className="w-5 h-5 text-amber-500" />
              <h2 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                إدارة أذونات وصلاحيات "مراقبة الجودة" 🔒
              </h2>
            </div>
            <button
              onClick={() => setIsAddingQcUser(!isAddingQcUser)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/15 text-[#F4D000] border border-[#F4D000]/15 text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <span>{isAddingQcUser ? 'إلغاء الإضافة' : 'إضافة مراقب جودة 👤+'}</span>
            </button>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            القسم المخصص لتخصيص كادر وأجهزة التفتيش الفني لسلامة الغذاء ومعايير جودة VOLTA. يمكنك إنشاء حسابات تجريبية للمراقبين، تحديد كلمات المرور، وتفعيل الهويات التجارية المحددة لكل مستخدم. 
            <strong> فقط الفروع ذات الصلاحيات المفعلة هي ما سيظهر للمراقب في حسابه!</strong>
          </p>

          {/* Form to Add New QC User */}
          {isAddingQcUser && (
            <motion.form 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              onSubmit={handleAddQcUser}
              className="p-4 rounded-2xl bg-amber-500/5 border border-[#F4D000]/20 space-y-3"
            >
              <h4 className="text-xs font-black text-[#F4D000] mb-2">تسجيل كادر رقابة جديد:</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold block">الاسم التعريفي للمراقب (مثال: مراقب فرع الغرب):</label>
                  <input
                    type="text"
                    required
                    placeholder="مراقب فرع ..."
                    value={newQcDisplayName}
                    onChange={(e) => setNewQcDisplayName(e.target.value)}
                    className={`w-full p-2 rounded-xl border text-xs text-right ${
                      isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold block">اسم المستخدم (بالأحرف الإنجليزية فقط):</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. qc_east"
                    value={newQcUsername}
                    onChange={(e) => setNewQcUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                    className={`w-full p-2 rounded-xl border text-xs text-right font-mono ${
                      isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold block">رمز المرور أو الـ PIN الآمن:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 123"
                    value={newQcPassword}
                    onChange={(e) => setNewQcPassword(e.target.value)}
                    className={`w-full p-2 rounded-xl border text-xs text-right font-mono ${
                      isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F4D000] text-[#061B34] rounded-xl text-xs font-black cursor-pointer shadow-md hover:bg-yellow-450 transition-all"
                >
                  حفظ وتسجيل المراقب في النظام 🔑
                </button>
              </div>
            </motion.form>
          )}

          {/* List of current QC Users and Checkboxes to switch allowed brands */}
          <div className="space-y-3.5">
            {qcUsers.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-4">لم يتم تهيئة مستخدمين للرقابة حالياً.</p>
            ) : (
              qcUsers.map((user) => {
                const isSuperAdmin = user.allowedBrandIds.includes('all');
                return (
                  <div 
                    key={user.id}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col space-y-4 ${
                      isDarkMode 
                        ? 'bg-[#051426]/75 border-slate-800 hover:border-slate-700' 
                        : 'bg-slate-50/50 border-slate-200 hover:border-slate-350'
                    }`}
                  >
                    
                    {/* User Profile Info Row */}
                    <div className="flex justify-between items-start flex-row-reverse flex-wrap gap-2">
                      <div className="flex items-center gap-2.5 flex-row-reverse">
                        <div className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-400 border border-slate-300/35">
                          <User className="w-5 h-5 text-amber-500" />
                        </div>
                        <div>
                          <h4 className={`text-xs font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                            {user.displayName} 
                            <span className="text-[10px] text-slate-400 font-mono font-normal mr-1.5">({user.username})</span>
                          </h4>
                          <span className="text-[10.5px] text-slate-450 block font-mono mt-0.5">
                            الرمز الأمني: (<strong>{user.password || '123'}</strong>)
                          </span>
                        </div>
                      </div>

                      {/* Delete button (cannot delete the initial system admin) */}
                      {user.username !== 'admin' && (
                        <button
                          onClick={() => handleDeleteQcUser(user.id)}
                          className="px-2.5 py-1 text-[9.5px] font-black text-red-500 hover:text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 rounded-lg cursor-pointer"
                        >
                          إزالة الحساب 🗑️
                        </button>
                      )}
                    </div>

                    {/* Permissions Config checkboxes */}
                    <div className="pt-2 border-t border-slate-200/10 space-y-1.5 text-right">
                      <span className="text-[10.5px] text-slate-450 font-black block">
                        صلاحيات الدقة والوصول إلى الفروع (Permissions):
                      </span>

                      <div className="flex items-center gap-3.5 flex-wrap flex-row-reverse justify-end pt-1">
                        {/* Admin privilege / ALL brands checkbox */}
                        <label className="flex items-center gap-1.5 font-bold text-xs text-slate-400 hover:text-slate-300 cursor-pointer flex-row-reverse select-none">
                          <input
                            type="checkbox"
                            checked={isSuperAdmin}
                            onChange={() => handleToggleUserBrandPermission(user.id, 'all')}
                            className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                          />
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                            isSuperAdmin ? 'bg-amber-500/10 text-[#F4D000]' : 'bg-slate-200 text-slate-450'
                          }`}>
                            مدير عام (كافة العلامات) ★
                          </span>
                        </label>

                        {/* Each Brand identity checkboxes */}
                        {brands.map((brand) => {
                          const isAllowed = isSuperAdmin || user.allowedBrandIds.includes(brand.id);
                          return (
                            <label 
                              key={brand.id}
                              className={`flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-350 cursor-pointer flex-row-reverse select-none ${
                                isSuperAdmin ? 'opacity-50 pointer-events-none' : ''
                              }`}
                            >
                              <input
                                type="checkbox"
                                disabled={isSuperAdmin}
                                checked={isAllowed}
                                onChange={() => handleToggleUserBrandPermission(user.id, brand.id)}
                                className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
                              />
                              <span 
                                className="px-2 py-0.5 rounded-full text-[9px] font-black"
                                style={{
                                  backgroundColor: isAllowed ? `${brand.primaryColor}15` : '#64748b15',
                                  color: isAllowed ? brand.primaryColor : '#94a3b8'
                                }}
                              >
                                {brand.nameAr}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* SECTION C: SYSTEM HEALTH & INTEGRITY */}
        <div className={`p-6 rounded-3xl border space-y-4 md:col-span-2 ${
          isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
        }`}>
          <h2 className="text-sm font-black text-emerald-500 flex items-center gap-2 flex-row-reverse border-b pb-2 border-inherit">
            <Database className="w-4 h-4 text-[#F4D000]" />
            كامل احصاءات وصحة تكامل النظام
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
            <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-center space-y-1">
              <span className="text-xl font-mono font-black text-[#F4D000]">{recipesCount}</span>
              <p className="text-[10px] text-slate-400 font-bold block">إجمالي كروت ومشروبات البار</p>
            </div>
            
            <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 text-center space-y-1">
              <span className="text-xl font-mono font-black text-blue-400">{equipmentCount}</span>
              <p className="text-[10px] text-slate-400 font-bold block">أجهزة ومعدات الفرع المضافة</p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-center space-y-1">
              <span className="text-xl font-mono font-black text-emerald-400">{logsCount}</span>
              <p className="text-[10px] text-slate-400 font-bold block">تقارير سجل الصيانة الفنية</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              onClick={onRestoreDefaultsAll}
              className="flex-1 py-2.8 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2.5 cursor-pointer shadow-xs transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تعيين واستعادة كافة المعايير الافتتاحية للمقهى 🔄
            </button>

            <button
              onClick={handleClearCache}
              className="py-2.8 px-4 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2.5 cursor-pointer shadow-xs transition-all"
            >
              <Trash2 className="w-4 h-4" />
              مسح الـ Cache وذاكرة التخزين للمتصفح 🗑️
            </button>
          </div>
        </div>

      </div>

      {/* FOOTER SECTION */}
      <div className="text-center text-[10.5px] text-slate-400 space-y-1 pt-4 border-t border-slate-200 dark:border-slate-800">
        <p className="font-bold flex items-center justify-center gap-1.5 flex-row-reverse text-[#F4D000]/80">
          <Lock className="w-4 h-4 text-[#F4D000]" /> جميع إعداداتك ومصادر بيانات المقهى مؤمنة ومحفوظة لمتصفحك المحلي بشكل مشفر.
        </p>
        <p className="font-mono">VOLTA SMART-CORE ECOSYSTEM v1.8.8 · PROUDLY DIGITISED FOR VOLTA FRY FOR COFFEE © 2026</p>
      </div>

    </div>
  );
}
