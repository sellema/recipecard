import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  CloudLightning, 
  CloudOff, 
  Download, 
  Upload, 
  CheckCircle2, 
  XCircle,
  Database,
  RefreshCw,
  AlertTriangle,
  Lock,
  Globe,
  Layers,
  Sparkles,
  Zap,
  Coffee,
  Flame,
  Leaf,
  Droplets
} from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, hasFirebaseConfig } from '../utils/firebase';
import { safeLocalStorage } from '../utils/safeStorage';
import { BrandIdentity } from '../types';

interface FirebaseSyncProps {
  recipes: any[];
  setRecipes: (recipes: any[] | ((prev: any[]) => any[])) => void;
  equipment: any[];
  setEquipment: (equipment: any[] | ((prev: any[]) => any[])) => void;
  logs: any[];
  setLogs: (logs: any[] | ((prev: any[]) => any[])) => void;
  isDarkMode: boolean;
  activeBrand: BrandIdentity;
}

export default function FirebaseSync({
  recipes,
  setRecipes,
  equipment,
  setEquipment,
  logs,
  setLogs,
  isDarkMode,
  activeBrand
}: FirebaseSyncProps) {
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cloudBackupInfo, setCloudBackupInfo] = useState<{ updatedAt: string; itemsCount: number } | null>(null);
  const [autoSync, setAutoSync] = useState<boolean>(() => {
    return safeLocalStorage.getItem(`volta_firebase_autosync_${activeBrand.id}`) === 'true';
  });

  // Calculate isolated tenant workspace key (cloud identifier)
  const workspaceId = activeBrand.cloudWorkspaceId || activeBrand.id;
  const dbDocKey = `workspace_${workspaceId}`;

  // Fetch meta info of this specific brand's last cloud backup on mount or workspace change
  useEffect(() => {
    if (!hasFirebaseConfig || !db) return;

    const fetchBackupMeta = async () => {
      try {
        const docRef = doc(db, 'volta_config', dbDocKey);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCloudBackupInfo({
            updatedAt: data.updatedAt || 'غير معروف',
            itemsCount: (data.recipes?.length || 0) + (data.equipment?.length || 0)
          });
        } else {
          setCloudBackupInfo(null);
        }
      } catch (err: any) {
        console.warn("Failed to fetch cloud meta info for brand:", err);
      }
    };

    fetchBackupMeta();
  }, [recipes, equipment, logs, activeBrand.id, dbDocKey]);

  // Handle Auto-Sync loop (specifically for the active brand's data changes)
  useEffect(() => {
    safeLocalStorage.setItem(`volta_firebase_autosync_${activeBrand.id}`, String(autoSync));
    if (!autoSync || !hasFirebaseConfig || !db) return;

    // Throttle auto sync to run on state updates but not constantly
    const timer = setTimeout(() => {
      saveToCloud(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, [recipes, equipment, logs, autoSync, activeBrand.id]);

  const saveToCloud = async (isSilent = false) => {
    if (!hasFirebaseConfig || !db) {
      if (!isSilent) {
        setSyncStatus('error');
        setErrorMessage('مدخلات فايرباز غير متصلة بشكل صحيح.');
      }
      return;
    }

    if (!isSilent) setSyncStatus('syncing');

    try {
      const nowString = new Date().toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      // Filter local data to back up ONLY what belongs to this specific brand
      const brandRecipes = recipes.filter(r => r.brandId === activeBrand.id);
      const brandEquipment = equipment.filter(e => e.brandId === activeBrand.id);
      const brandLogs = logs.filter(l => l.brandId === activeBrand.id);

      const docRef = doc(db, 'volta_config', dbDocKey);
      await setDoc(docRef, {
        brandId: activeBrand.id,
        brandName: activeBrand.nameAr,
        brandNameEn: activeBrand.nameEn,
        workspaceId,
        recipes: brandRecipes,
        equipment: brandEquipment,
        logs: brandLogs,
        updatedAt: nowString,
        clientMeta: `Remix Enterprise Multi-Tenant Core: ${activeBrand.nameAr}`
      });

      setCloudBackupInfo({
        updatedAt: nowString,
        itemsCount: brandRecipes.length + brandEquipment.length
      });

      if (!isSilent) {
        setSyncStatus('success');
        setTimeout(() => setSyncStatus('idle'), 4000);
      }
    } catch (err: any) {
      console.error(err);
      if (!isSilent) {
        setSyncStatus('error');
        setErrorMessage(err.message || String(err));
      }
    }
  };

  const loadFromCloud = async () => {
    if (!hasFirebaseConfig || !db) {
      setSyncStatus('error');
      setErrorMessage('متغيرات الاتصال السحابي غير متصلة.');
      return;
    }

    if (!confirm(`هل أنت متأكد من رغبتك في تحميل البيانات من سحابة مؤسسة (${activeBrand.nameAr})؟\nسيقوم ذلك باستبدال الوصفات والمعدات المحلية الخاصة بهذه الماركة بالكامل بالنسخة السحابية.`)) {
      return;
    }

    setSyncStatus('syncing');

    try {
      const docRef = doc(db, 'volta_config', dbDocKey);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        
        const cloudRecipes = data.recipes && Array.isArray(data.recipes) ? data.recipes : [];
        const cloudEquipment = data.equipment && Array.isArray(data.equipment) ? data.equipment : [];
        const cloudLogs = data.logs && Array.isArray(data.logs) ? data.logs : [];

        // Ensure recipes have correct brandId tagging
        const updatedCloudRecipes = cloudRecipes.map((r: any) => ({ ...r, brandId: activeBrand.id }));
        const updatedCloudEquipment = cloudEquipment.map((e: any) => ({ ...e, brandId: activeBrand.id }));
        const updatedCloudLogs = cloudLogs.map((l: any) => ({ ...l, brandId: activeBrand.id }));

        // Merge back into global lists: REMOVE existing local items for this brand and INSERT cloud items
        setRecipes((prev: any[]) => {
          const others = prev.filter(r => r.brandId !== activeBrand.id);
          return [...others, ...updatedCloudRecipes];
        });

        setEquipment((prev: any[]) => {
          const others = prev.filter(e => e.brandId !== activeBrand.id);
          return [...others, ...updatedCloudEquipment];
        });

        setLogs((prev: any[]) => {
          const others = prev.filter(l => l.brandId !== activeBrand.id);
          return [...others, ...updatedCloudLogs];
        });

        const dateStr = data.updatedAt || 'الآن';
        setCloudBackupInfo({
          updatedAt: dateStr,
          itemsCount: cloudRecipes.length + cloudEquipment.length
        });

        setSyncStatus('success');
        setTimeout(() => setSyncStatus('idle'), 4000);
      } else {
        setSyncStatus('error');
        setErrorMessage('لم يتم العثور على أي نسخ احتياطية سابقة لمؤسستك بالسحابة. قم بحفظ نسختك الأولى أولاً لإنشاء سحابتك الخاصة.');
      }
    } catch (err: any) {
      console.error(err);
      setSyncStatus('error');
      setErrorMessage(err.message || String(err));
    }
  };

  const renderBrandIcon = (symbol: string, primaryColor: string) => {
    const iconProps = { className: "w-4 h-4", style: { color: primaryColor } };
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

  // Get count of local items belonging to this brand
  const localRecipesCount = recipes.filter(r => r.brandId === activeBrand.id).length;
  const localEquipmentCount = equipment.filter(e => e.brandId === activeBrand.id).length;
  const localItemsCount = localRecipesCount + localEquipmentCount;

  return (
    <div dir="rtl" className={`p-4 rounded-2xl border font-cairo text-right w-full space-y-3.5 shadow-sm transition-all duration-300 ${
      isDarkMode ? 'bg-[#091b30] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
    }`}>
      {/* DB Connection Indicator Banner */}
      <div className="flex justify-between items-center gap-3 border-b pb-2 border-slate-100 dark:border-slate-800 flex-row-reverse">
        <div className="flex items-center gap-2 flex-row-reverse">
          <Database className="w-4 h-4" style={{ color: activeBrand.primaryColor }} />
          <div>
            <h3 className="text-xs font-black">
              سحابة الهوية المؤسسية للماركة ☁️
            </h3>
          </div>
        </div>

        {hasFirebaseConfig ? (
          <div className="flex items-center gap-1.5 flex-row-reverse">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
            </span>
            <span className="text-[9px] text-emerald-500 font-extrabold font-mono uppercase tracking-wider">
              سيرفر فروع المجموعات متصل
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-row-reverse">
            <span className="h-2 w-2 rounded-full bg-amber-400"></span>
            <span className="text-[9px] text-amber-500 font-bold font-mono">
              تخزين محلي فقط
            </span>
          </div>
        )}
      </div>

      {/* Dynamic Brand Identity Header Box within Synchronizer */}
      <div 
        className="p-3 rounded-xl border flex items-center justify-between gap-3 text-right"
        style={{ 
          backgroundColor: `${activeBrand.primaryColor}0a`,
          borderColor: `${activeBrand.primaryColor}25`
        }}
      >
        <div className="flex items-center gap-2.5 flex-row-reverse">
          {activeBrand.logoImgSrc ? (
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-500/10 bg-white p-0.5 flex items-center justify-center shrink-0">
              <img src={activeBrand.logoImgSrc} alt="" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div 
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${activeBrand.primaryColor}20` }}
            >
              {renderBrandIcon(activeBrand.logoSymbol, activeBrand.primaryColor)}
            </div>
          )}
          <div className="text-right">
            <span className="text-[11px] font-black" style={{ color: activeBrand.primaryColor }}>
              مجلد {activeBrand.nameAr} السحابي
            </span>
            <p className="text-[8.5px] text-slate-400 font-mono tracking-widest">{activeBrand.nameEn}</p>
          </div>
        </div>

        <div className="text-left font-mono text-[9px] text-slate-400 font-semibold bg-slate-500/10 px-2 py-0.5 rounded-md">
          {workspaceId}
        </div>
      </div>

      {hasFirebaseConfig ? (
        <div className="space-y-3">
          {/* Cloud Info & Local Meta Comparison */}
          <div className="grid grid-cols-2 gap-2 text-right">
            <div className="p-2 rounded-lg bg-slate-500/5 border border-slate-500/10">
              <span className="text-[8.5px] text-slate-400 block font-bold">البيانات المحلية الحالية:</span>
              <strong className="text-[12px] font-mono" style={{ color: activeBrand.primaryColor }}>{localItemsCount}</strong>
              <span className="text-[8px] text-slate-400 mr-1 block leading-none mt-0.5">({localRecipesCount} وصفة / {localEquipmentCount} معدة)</span>
            </div>
            <div className="p-2 rounded-lg bg-slate-500/5 border border-slate-500/10">
              <span className="text-[8.5px] text-slate-400 block font-bold">البيانات المحفوظة سحابياً:</span>
              {cloudBackupInfo ? (
                <>
                  <strong className="text-[12px] font-mono text-orange-400">{cloudBackupInfo.itemsCount}</strong>
                  <span className="text-[8px] text-orange-400 mr-1 block leading-none mt-0.5" title={cloudBackupInfo.updatedAt}>عنصراً متطابقاً</span>
                </>
              ) : (
                <>
                  <strong className="text-[12px] font-bold text-slate-500">لا يوجد</strong>
                  <span className="text-[8px] text-slate-500 block leading-none mt-0.5">اضغط حفظ لإنشاء مساحة</span>
                </>
              )}
            </div>
          </div>

          {cloudBackupInfo && (
            <p className="text-[9px] leading-tight text-slate-400 text-center">
              آخر مزامنة لمؤسستك: <span className="font-bold text-[#F4D000] font-mono">{cloudBackupInfo.updatedAt}</span>
            </p>
          )}

          {/* Sync Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => saveToCloud(false)}
              disabled={syncStatus === 'syncing'}
              className="py-1.8 px-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
              style={{ backgroundColor: activeBrand.primaryColor, color: activeBrand.secondaryColor }}
              title={`رفع ومزامنة بيانات ${activeBrand.nameAr} إلى السحاب`}
            >
              <Upload className="w-3.5 h-3.5" />
              حفظ الهوية للسحاب
            </button>
            <button
              onClick={loadFromCloud}
              disabled={syncStatus === 'syncing'}
              className="py-1.8 px-2.5 bg-[#061B34] hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-white rounded-lg text-[10.5px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title={`استرجاع وتعميم بيانات ${activeBrand.nameAr} من السحاب`}
            >
              <Download className="w-3.5 h-3.5" />
              تنزيل من السحاب
            </button>
          </div>

          {/* Auto Sync Checkbox Toggle */}
          <div className="flex items-center gap-2 justify-end flex-row-reverse pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="checkbox"
              id="firebase-auto-sync"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 cursor-pointer"
              style={{ accentColor: activeBrand.primaryColor }}
            />
            <label htmlFor="firebase-auto-sync" className="text-[10px] font-bold text-slate-400 dark:text-slate-300 cursor-pointer select-none">
              مزامنة تلقائية دورية عند تعديل بيانات {activeBrand.nameAr}
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-[10px] text-amber-500 leading-relaxed font-semibold">
            الهوية البصرية تعمل محلياً بشكل ممتاز. لتفعيل ربط السحابة المؤسسية لهذه العلامة، يرجى ملء متغيرات الـ Firestore في الإعدادات.
          </p>
        </div>
      )}

      {/* Sync Status Feedback Alert Block */}
      {syncStatus !== 'idle' && (
        <div className={`p-2 rounded-lg text-[10px] font-bold flex items-center gap-1.5 flex-row-reverse text-right mt-1.5 border ${
          syncStatus === 'syncing' 
            ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
            : syncStatus === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          {syncStatus === 'syncing' && (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              <span>جاري الاتصال بقنوات {activeBrand.nameAr} السحابية...</span>
            </>
          )}
          {syncStatus === 'success' && (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>اكتملت مزامنة سحابة {activeBrand.nameAr} بنجاح تام! 🛡️</span>
            </>
          )}
          {syncStatus === 'error' && (
            <>
              <XCircle className="w-3.5 h-3.5 text-red-400" />
              <span className="line-clamp-2">فشل فني: {errorMessage}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
