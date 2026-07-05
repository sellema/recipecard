import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  Settings, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  Info, 
  AlertTriangle, 
  FileText, 
  Printer, 
  ShieldCheck, 
  Flame, 
  Clock, 
  Play, 
  Sparkles,
  ChevronLeft,
  Search,
  BookOpen,
  Power,
  RotateCcw,
  Coffee,
  Calendar,
  Check,
  Smartphone,
  FileDown,
  Upload,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  parseEquipmentExcelFile, 
  downloadEquipmentExcelTemplate,
  parseMaintenanceLogFile,
  downloadMaintenanceLogTemplate 
} from '../utils/equipmentExcelParser';
import { safeLocalStorage } from '../utils/safeStorage';
import { captureElementToDataUrl, dataURLToArrayBuffer } from '../utils/pdfGenerator';
import { saveAs } from 'file-saver';

export interface Equipment {
  id: string;
  brandId?: string;
  nameAr: string;
  nameEn: string;
  icon: string;
  category: 'espresso' | 'grinder' | 'water' | 'cooling';
  model: string;
  startupSteps: { step: number; textAr: string; textEn: string }[];
  cleaningSteps: { step: number; textAr: string; textEn: string; duration: string; chemical?: string }[];
  maintenanceIntervals: {
    dailyCount: number;
    daily: string[];
    weekly: string[];
    monthly: string[];
    semiAnnual: string[];
  };
  troubleshooting: { symptom: string; cause: string; solution: string }[];
}

export interface MaintenanceLog {
  id: string;
  brandId?: string;
  equipmentId: string;
  equipmentName: string;
  type: 'تنظيف يومي' | 'صيانة دورية' | 'إصلاح عطل' | 'تغيير قطع غيار';
  technician: string;
  notes: string;
  date: string;
}

export const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: 'eq-espresso',
    nameAr: 'ماكينة إسبريسو فولتـا لافـا',
    nameEn: 'VOLTA Lava Professional Espresso Machine',
    icon: 'coffee',
    category: 'espresso',
    model: 'La Marzocco Linea PB / KB90 Custom',
    startupSteps: [
      { step: 1, textAr: 'تشغيل مفتاح الطاقة الرئيسي والانتظار 20-30 دقيقة لوصول الضغط إلى 1.5 بار ومستشعرات الحرارة إلى 93.5°م.', textEn: 'Turn on main power switch. Wait 20-30m for steam pressure to reach 1.5 bar and brew temp 93.5°C.' },
      { step: 2, textAr: 'تفريغ مياه برأس المجموعة (Flush) لمدة 5 ثوانٍ لتعديل حرارة الموزع الداخلي وتنظيف بقايا التحميص السابقة.', textEn: 'Flush group heads for 5s to stabilize temperature and purge residual state.' },
      { step: 3, textAr: 'التحقق من ضغط المضخة أثناء الاستخلاص الفعلي ليثبت بدقة بين 8.5 إلى 9 بار وضغط الغلاية البخارية.', textEn: 'Verify extraction pump pressure holds constant at 8.5 to 9 bar.' },
      { step: 4, textAr: 'تنظيف عصا التبخير وتجربة جودة وضغط دفع البخار الجاف قبل الشروع في أول كوب للعميل.', textEn: 'Purge & inspect steam wand dry-push quality before making any service cups.' }
    ],
    cleaningSteps: [
      { step: 1, textAr: 'شطف أولي لفلتر بورتافلتر ورأس المجموعة بفرشاة مخصصة لإزالة رواسب طحنات البن.', textEn: 'Brush brew gasket and shower screen to dislodge coffee residues.', duration: 'دقيقة' },
      { step: 2, textAr: 'وضع البورتافلتر الأعمى (Blind Filter) وإضافة 3 جرام من مسحوق التنظيف الاحترافي Cafiza.', textEn: 'Insert blind basket with 3g Cafiza cleaning powder.', duration: '30 ثانية', chemical: 'مسحوق Cafiza' },
      { step: 3, textAr: 'تشغيل دورات التنظيف العكسي التلقائي (Backflush Cycle) لـ 5 مرات متتالية (10 ثوانٍ تشغيل و 10 ثوانٍ إيقاف).', textEn: 'Run automatic backflush cycles (5x: 10s on, 10s off) to clear internal groups.', duration: '3 دقائق', chemical: 'Cafiza' },
      { step: 4, textAr: 'إزالة البتر المفتوح وتوصيل البورتافلتر الأعمى وتشغيل 5 دورات شطف إضافية بالماء النقي فقط لإزالة بقايا الصابون.', textEn: 'Remove chemical, flush path with fresh water blindly 5 more times.', duration: 'دقيقتان' },
      { step: 5, textAr: 'فك سلة البورتافلتر ونقعها مع فوهة البورتافلتر في محلول ماء ساخن مع مسحوق التنظيف طوال الليل.', textEn: 'Soak portafilter baskets and metal ends in hot Cafiza bath overnight.', duration: 'طوال الليل', chemical: 'محلول مائي ساخن' }
    ],
    maintenanceIntervals: {
      dailyCount: 5,
      daily: [
        'تنظيف عكسي كيميائي لمجموعات الاستخلاص بقوة Cafiza.',
        'مسح وتلميع عصا التبخير من تكتلات الحليب وخيوط المسام المغمورة.',
        'تفريغ وتنظيف صينية التصريف السفلية من السوائل المترهلة.'
      ],
      weekly: [
        'فك ونقع فوهات التبخير (Wand Tips) بالكامل ليلاً وتطهيرها.',
        'إزالة دش المجموعات (Shower Screens) بإنعامل وتنظيف الموزع النحاسي.',
        'تنظيف خراطيم التصريف السفلية بالماء الساخن لمنع الانسداد الكربوني.'
      ],
      monthly: [
        'فحص واختبار حشيات رأس المجموعة (Gaskets) واستبدالها إذا تيبست.',
        'التحقق من معدلات تدفق مياه المجموعات النقي (Water Flow Rate).',
        'معايرة مستويات ضغط مضخة الإدخال الدوارة للتأكد من الثبات.'
      ],
      semiAnnual: [
        'استبدال حشيات وشاشات رأس المجموعة بالكامل (Group Gaskets & Screens).',
        'اختبار وفحص صمامات الأمان الحيوية وصمامات مانع الارتجاع والضغط.',
        'معايرة وتجديد فلاتر تنقية المياه المتصلة بالماكينة لحماية الغلاية.'
      ]
    },
    troubleshooting: [
      { symptom: 'ضعف ضغط الاستخلاص (أقل من 7 بار)', cause: 'انسداد فلتر مضخة المياه الرئيسي أو خلل في قيمة ضبط منظم ضغط المضخة الدوارة.', solution: 'التحقق من ضغط إدخال المياه من الموزع، وتعديل برغي الضغط الميكانيكي بالمضخة لليمين لزيادة التدفق.' },
      { symptom: 'تسريب مياه حول ذراع البورتافلتر أثناء الصب', cause: 'تلف أو تيبس حشية رأس المجموعات المطاطية (Group Head Gasket) أو تراكم مفرط لزيوت البن القديمة.', solution: 'قم بتنظيف المنطقة بفرشاة قاسية، وإذا استمر التسريب، تجب إزالة الحشية القديمة بمفك مدبب وتركيب حشية سيليكونية جديدة ذات سمك 8.5 أو 9 ملم.' },
      { symptom: 'البخار رطب ويخرج برفق أو متقطع ويسير مياه', cause: 'غلاية البخار ممتلئة بالماء بشكل زائد عن الحد بسبب تلف مجس استشعار منسوب المياه (Water Probe).', solution: 'إيقاف الماكينة وتفريغ البخار، وتحريك ذراع مجس المنسوب للأسفل قليلاً واستدعاء فني الصيانة لتنظيف نسبة الترسبات الكلسية المتراكمة على حساس المياه.' }
    ]
  },
  {
    id: 'eq-grinder',
    nameAr: 'مطحنة إسبريسو فولتـا للتعديل الميكروي',
    nameEn: 'VOLTA Micro-Step Espresso Grinder',
    icon: 'settings',
    category: 'grinder',
    model: 'Mahlkönig E65S / Peak On-Demand',
    startupSteps: [
      { step: 1, textAr: 'فحص خزان البن (Hopper) والتأكد من خلوه تماماً من الرطوبة أو الأجسام الغريبة قبل تعبئة حبوب البن المحمصة.', textEn: 'Inspect hopper. Ensure absolute dryness and absence of debris before adding beans.' },
      { step: 2, textAr: 'فتح بوابة خزان البن المنزلقة (Slide Gate) لتمكين تغذية تروس الطحن بالحبوب بانسيابية.', textEn: 'Open slide gate completely to ensure smooth gravity bean flow.' },
      { step: 3, textAr: 'طحن جرعة تجريبية مهدرة تزن 15 جراماً (Purge) للتخلص من بقايا البن المطحون مسبقاً داخل الحجرة.', textEn: 'Purge a 15g shot to clear stale coffee grounds remaining in the chamber.' },
      { step: 4, textAr: 'قياس جرعة مزدوجة على الميزان الحساس والتثبت من أن معايرة الوقت تطابق ±0.1 جرام من الوزن المطلوب.', textEn: 'Calibrate timer setting to verify dosing accuracy within ±0.1g.' }
    ],
    cleaningSteps: [
      { step: 1, textAr: 'إغلاق بوابة الخزان وسحب خزان البن، وتفريغ الحبوب وتفريغ المتبقي بطحن شحنة فارغة.', textEn: 'Close hopper gate, remove hopper, and grind out any remaining beans inside.', duration: 'دقيقتان' },
      { step: 2, textAr: 'إضافة 40 جراماً من حبيبات التطهير الطبيعية Grindz الاحترافية في فتحة السحب العلوية للتروس.', textEn: 'Add 40g Grindz natural cleaning tablets directly into the grinder throat.', duration: '30 ثانية', chemical: 'حبوب Grindz العضوية' },
      { step: 3, textAr: 'تشغيل المطحنة على درجة خشونة متوسطة لطحن أقراص التنظيف بالكامل لامتصاص الزيوت والتراكمات الكربوكسيلية.', textEn: 'Grind through all cleaning tablets on dynamic medium-coarse sweep.', duration: 'دقيقة', chemical: 'Grindz' },
      { step: 4, textAr: 'تعبئة الخزان بالبن المحمص الفعلي وطحن جرعتين تجريبيتين للتخلص من أي آثار بيضاء أو غبار ناتج عن أقراص التنظيف.', textEn: 'Load real beans, grind 2 double shots and discard to secure flavor purity.', duration: 'دقيقتان' },
      { step: 5, textAr: 'مسح خزان البن البلاستيكي بقطعة قماش ناعمة ومطهر لطيف لإزالة تراكم زيوت البن المتأكسدة والصفراء.', textEn: 'Clean internal surfaces of the hopper with microfiber cloth and mild soap.', duration: '5 دقائق' }
    ],
    maintenanceIntervals: {
      dailyCount: 4,
      daily: [
        'مسح فوهة مخرج البن المطحون (Chute) لمنع تكتل ذرات البن اللزجة وإعاقة تيار الهواء.',
        'إفراغ صينية سقوط البقايا السفلية ومسح الهيكل الخارجي الشريطي للمطحنة بطلاء جاف.',
        'تنظيف وتطهير خزان البن البلاستيكي لئلا يكتسب رائحة تزنخ الزيوت العالقة.'
      ],
      weekly: [
        'استخدام مكنسة شفط بن ركيزة لإزالة الدقائق الدقيقة المتجمعة بالموزع.',
        'إجراء دورة تنظيف التروس والسكاكين ميكانيكياً باستخدام حبيبات Grindz.',
        'التحقق من ثبات التعديل الميكروي (Micro-adjustment dial resistance).'
      ],
      monthly: [
        'فك الترس العلوي للمطحنة بعناية وتنظيف الأخاديد يدوياً بفرشاة سلكية نحاسية مخصصة.',
        'فحص مانع التكتل والساكن التلقائي (Clump Crusher Silicone) واستبداله إذا تآكل.',
        'تنظيف جدران ممر ومجرى الطحن الداخلي بالكامل من الشحوم المستديمة.'
      ],
      semiAnnual: [
        'تقييم حِدة شفرات وحواف التروس (Flat/Conical Burrs) ومعاينة معدلات التآكل المسنن.',
        'معايرة التروس (Burrs Alignment Test) كهربائياً وميكانيكياً للحصول على طحن متجانس.',
        'استبدال سكاكين الطحن بالكامل فور إنتاجية طحن تتخطى 500-600 كرتونة بن مستخلص.'
      ]
    },
    troubleshooting: [
      { symptom: 'المطحنة تصدر صوت أنين دون دوران التروس (حشر)', cause: 'انحشار جسيم صلب مثل حصى صغيرة، أو تراكم بندق دهني رطب تكتل وبست التروس الصلبة بالكامل.', solution: 'قم على الفور بإنزال قاطع الكهرباء لمنع تلف المحرك. اسحب الخزان، وفك الحجرة العلوية وسحب الترس العلوي لإخراج الجسيم الصلب وتنظيف التروس بفرشاة اليد بعناية.' },
      { symptom: 'تذبذب مفرط في أقطار الجرعات تارة ناقصة وتارة زائدة', cause: 'تراكم زيوت من البن الغامق على ملقط وموزع مخرج البن يسبب تشبث القهوة الطرية على هيئة كتل.', solution: 'تفك فوهة الشوت وتغسل بالصابون وتجفف تماماً. تأكد من أن مانع الشحنات الساكنة الفلزي خالٍ من الانحناء المفرط أو الشحوم الزيتية.' },
      { symptom: 'زمن الطحن للجرعة الواحدة يستغرق ضعف المدة القياسية لإنتاج 18 جرام', cause: 'تروس الطحن أصبحت مستهلكة ومستوية الحواف (Dull Burrs) مما يؤثر في استهلاكها الميكانيكي ومكوناتها الحرارية.', solution: 'استبدال طقم شفرات الطحن فوراً بطقم تروس يابانية أو إيطالية جديدة ومطابقة للمواصفات للحفاظ على النكهة ووقت التحضير.' }
    ]
  },
  {
    id: 'eq-water',
    nameAr: 'محطة فلاتر وتحلية المياه الأوسموزية',
    nameEn: 'VOLTA Reverse Osmosis & Filtration Station',
    icon: 'wrench',
    category: 'water',
    model: 'BWT Bestmax Premium Multi-Stage',
    startupSteps: [
      { step: 1, textAr: 'قراءة وضبط مؤشر الضغط الإدخالي للمحطة وضغط ركيزة الضخ العكسي (يجب ألا يقل عن 3 بار).', textEn: 'Read inlet pressure gauge. Ensure dynamic pressure is minimum 3 bar.' },
      { step: 2, textAr: 'فحص مؤشر قياس الأملاح الذائبة الكلية (TDS) قبل دفق المياه لماكينات الإسبريسو.', textEn: 'Measure TDS levels using the inline monitor (Target: 80-120 ppm).' },
      { step: 3, textAr: 'فحص خط مياه الصرف الخاص بالتصفية والتأكد من عدم وجود أي تهريب أو انسداد في المحابس الصامتة.', textEn: 'Inspect reject drain line. Confirm stable discharge without blockages.' },
      { step: 4, textAr: 'تذوق مياه صمام التقييم البشري للتثبت من غياب رائحة الكلور الشديدة أو العسورة الزائدة.', textEn: 'Taste filtered bypass output. Check for chlorine taste or bad scale feel.' }
    ],
    cleaningSteps: [
      { step: 1, textAr: 'إغلاق محبس إمداد المياه الرئيسي بالكامل وتنفيس الضغط بفتح صنبور خط الغسيل الفني.', textEn: 'Shut down main water intake supply valve. Open bleed tap to release inline pressure.', duration: '3 دقائق' },
      { step: 2, textAr: 'فك حوامل وفلاتر الخراطيش الكيميائية والميكانيكية السابقة بعناية باستخدام مفتاح الحوامل الضاغط.', textEn: 'Unscrew filter housings manually using standard filtration wrench.', duration: '5 دقائق' },
      { step: 3, textAr: 'تنظيف كؤوس الفلاتر البلاستيكية وغسلها بماء دافئ معقم وصابون طبيعي خالٍ من المعطرات الكيماوية.', textEn: 'Scrub internal surfaces of filter basins with warm sanitized soapy water.', duration: '7 دقائق' },
      { step: 4, textAr: 'استبدال شحنات الخوذ الكربونية القديمة ومرشحات القطن وحلقات منع السيرب المطاطية المشحمة بزيت الطعام.', textEn: 'Insert new sediment and carbon block cartridges. Lubricate O-rings meticulously.', duration: '5 دقائق' },
      { step: 5, textAr: 'إعادة تركيب الكؤوس وفتح محبس المياه ببطء شديد وتصريف أول 20 لتر ماء متجمع للتخلص من غسيل الكربون.', textEn: 'Tighten housings, open main inlet valve slowly, flush the first 20 liters away.', duration: '15 دقيقة' }
    ],
    maintenanceIntervals: {
      dailyCount: 3,
      daily: [
        'قراءة وتسجيل فحص الأملاح الذائبة TDS في سجل الجودة المكتبي.',
        'التحقق البصري من غياب أي قطرات مياه رشحية حول المفاصل والخراطيش.',
        'مراقبة كفاءة وضغط الخزان الضاغط للمياه للتأكد من منسوبه.'
      ],
      weekly: [
        'التحقق من نسب الكلور المحتملة باستخدام كواشف أوميجا الملونة المتصلة.',
        'مقارنة فارق الضغط الحركي بين ما قبل الفلاتر وما بعدها لتحديد درجة الانسداد.',
        'غسل وتنظيف صمام خلط الأملاح الذائبة (Bypass Switch).'
      ],
      monthly: [
        'استبدال فلتر الألياف القطنية (Sediment Filter) ذو مسامية 5 ميكرون.',
        'فحص ومعايرة منقيات عسر الكلور وألياف الكربون العضوية النشطة.',
        'تنعيم وصيانة صمامات التحكم بالمستوى ومفاتيح الانضغاط الآمنة.'
      ],
      semiAnnual: [
        'استبدال كبسولة غشاء التناضح العكسي (RO Membrane Element) بالكامل.',
        'تعقيم خطوط وخزانات المياه الضاغطة الممتدة بالكامل ضد البكتيريا الحرة.',
        'استبدال خراطيش إمداد المعادن المنشطة وصخور المغنيسيوم Bestmax للتألق النكهي.'
      ]
    },
    troubleshooting: [
      { symptom: 'رقم الأملاح TDS مرتفع جداً (يتجاوز 250 ppm)', cause: 'تلف أو تمزق غشاء التناضح العكسي (RO Membrane) أو بقاء صمام الخلط اليدوي مفتوحاً بالكامل.', solution: 'قم بإغلاق صمام الخلط التعديلي بالكامل وراقب القراءة. إذا استمر الارتفاع بشكل هائل، يتعين عليك فك خرطوشة الـ RO واستبدال الغشاء الداخلي المستهلك بآخر جديد 50-100 GPD.' },
      { symptom: 'انخفاض ناتج ضغط المياه المتدفقة إلى الأشرطة بشكل بطيء جداً', cause: 'انسداد شديد في الفلاتر القطنية الأولية الخمسة الميكرون لشدة تراكم الطين والصدأ من الخط الرئيسي.', solution: 'استبدل خراطيش الفلتر القطني والكربوني المبدئي على الفور بقطع تصفية جديدة لضمان ضخ سلس ومستمر لحماية الماكينات من الاحتراق الجاف.' },
      { symptom: 'رائحة أو نكهة المياه تحتوي على طعم مر أو يشبه الأتربة', cause: 'فلتر بعد الكربون الصقيل (Post-Carbon GAC Filter) استنفد قدرته على الامتصاص وإزالة الروائح النشطة.', solution: 'استبدل قلب الكربون النشط الممتد النهائي بنوعية كورية فاخرة معتمدة من NFS، وتجفيف خطوط التوصيل.' }
    ]
  },
  {
    id: 'eq-ice',
    nameAr: 'صانعة الثلج الكريستالي ومحطة التبريد',
    nameEn: 'VOLTA Crystal Ice Grader & Cooling Station',
    icon: 'wrench',
    category: 'cooling',
    model: 'Scotsman Gourmet Medium / Manitowoc',
    startupSteps: [
      { step: 1, textAr: 'التأكد من تشغيل مفتاح الكهرباء الرئيسي وعدم وجود أي مؤشر خطأ أو إنذار أحمر على لوحة الأيقونات العلوية.', textEn: 'Confirm power is ON. Ensure no error alarms or yellow alerts are flashing.' },
      { step: 2, textAr: 'فحص مخزن مكعبات الثلج وإزالة المغرفة البلاستيكية وتعقيمها بمطهّر Volta الكحولي المعتمد.', textEn: 'Inspect ice bin. Sanitize scoop with Volta approved sanitizer.' },
      { step: 3, textAr: 'التحقق من جريان وصب المياه بسلاسة فوق سطح التثليج وقنوات التوزيع الأفقية.', textEn: 'Check inside. Verify water distributes evenly over wire mesh grids.' },
      { step: 4, textAr: 'استبعاد أول دورة سقوط ثلج (Ice Harvest Cycle) بعد الانقطاع للتأكد من صفاء ونقاء مكعبات الثلج.', textEn: 'Discard the first harvest cycle of cubes to guarantee clean and clear ice crystals.' }
    ],
    cleaningSteps: [
      { step: 1, textAr: 'إفراغ خزان حفظ الثلج بالكامل تحت تبريد وإرسال الثلج المتبقي في صناديق عزل دافئة مؤقتة.', textEn: 'Empty all ice from the storage interior safely out of the cleaning space.', duration: '5 دقائق' },
      { step: 2, textAr: 'سكب 150 مل من محلول تنظيف صانعة الثلج المحايد ومضاد التكلسات في وعاء موزّع المياه الراجع.', textEn: 'Pour 150ml of Scotsman approved descaler solution in water tray.', duration: '2 دقيقة', chemical: 'سائل Scotsman Descaler' },
      { step: 3, textAr: 'تشغيل الماكينة على وضع الغسيل الذاتي (Wash Cycle) المخصص لحل الترسبات الكلسية والدهون طوال دورتها.', textEn: 'Turn selector switch on machine to "Wash" mode to cycle active chemical.', duration: '20 دقيقة', chemical: 'محلول Scotsman' },
      { step: 4, textAr: 'تصريف المحلول الكيميائي بالكامل ثم تعقيم الأسطح الداخلية بواسطة محلول الكلور والتعقيم المخفف بقطيفة دافئة.', textEn: 'Drain chemical, scrub internal bin surface with chlorine wash sanitizer.', duration: '10 دقائق', chemical: 'كلور تعقيم مخفف' },
      { step: 5, textAr: 'تشغيل 3 شحنات من الماء العذب النقي لغسل وتصريف البقايا بالكامل قبل تمكين إنتاج الثلج الطبيعي.', textEn: 'Run 3 dynamic fresh water rinse wash-harvest cycles to discard residue.', duration: '15 دقيقة' }
    ],
    maintenanceIntervals: {
      dailyCount: 3,
      daily: [
        'تطهير وتنظيف مقبض ومغسلة مغرفة الثلج (Ice Scoop) وتعليقها بمكانها المحدد.',
        'التأكد من استكمال إقفال الباب الانزلاقي لغرفة الثلج لحفظ حرارة الحفظ.',
        'فحص جريان وخرير مياه فتحة التصريف السفلية من الذوبان.'
      ],
      weekly: [
        'مسح حواف الباب الانزلاقي والجلد العازل الرغوي بمطهر بكتيري.',
        'تنظيف فلاتر الهواء المحيطة بالمكثف الخارجي بمسح الغبار الكثيف.',
        'التحقق من سماكة وشكل مكعب الثلج المفرغ لئلا يحتوي على تجاويف فارغة.'
      ],
      monthly: [
        'تعقيم عميق لمنظومة المياه العذبة ومجسات قياس منسوب الماء الراجع.',
        'غسل وتنظيف شبكة مكبر وموزع المياه المتدفقة لمنع خطوط الفتحات.',
        'تنظيف المكثف الفلزي (Condenser Coil) يدوياً ببطء بواسطة منفاخ هواء للتخلص من الفراء.'
      ],
      semiAnnual: [
        'غسيل لولبي كيميائي شامل للماكينة بواسطة الساخن والكلور للتخلص من الطحالب الصفراء والبكتيريا.',
        'معايرة وضبط مؤشرات صمام التمديد الحراري لقياس غاز التبريد R134a/R404a.',
        'فحص مسننات ومحرك دوران مروحة تبريد الضاغط لتقليل الضوضاء والجهد الحراري.'
      ]
    },
    troubleshooting: [
      { symptom: 'الماكينة تعمل ولكن لا يتم تكوين أو إسقاط أي مكعبات ثلج', cause: 'درجة حرارة المكثف الهوائي مرتفعة جداً لانسداد الفلتر الشبكي بالغبار، أو تعطل مضخة تدوير المياه الرافعة.', solution: 'قم بتنظيف فلتر الهواء الخارجي فوراً وراقب فتحات التهوية. تأكد من أن مضخة تدوير المياه تدفع تيار الماء للأعلى وإلا يجب تشحيم محركها أو تبديل مروحتها.' },
      { symptom: 'مكعبات الثلج تخرج صغيرة جداً أو رقيقة وتذوب بسرعة فائقة', cause: 'مستوى تدفق الماء في الحوض الداخلي الراجع منخفض للغاية بسبب انسداد مصيدة صمام إمداد المياه.', solution: 'فك ونظف شبكة صمام الملف اللولبي لخط إدخال المياه، وتأكد من أن صمام التوازن يمد الكمية الموصى بها لإتمام عملية التثليج المخططة.' },
      { symptom: 'الثلج له نكهة أو رائحة غير مرغوبة تشبه الاحتراق أو الرطوبة', cause: 'تراكم الطحالب اللزجة (Algae/Slime) في حوض ومجرى تصريف المياه الراجع لغياب التعقيم والكلورة الدورية.', solution: 'فصل الطاقة فوراً، وسكب محلول الكلور المخصص والتعقيم بحوض التوزيع، ومسح جوانب وفتحات التخزين الداخلية بقطعة مطهر Volta.' }
    ]
  }
];

import { BrandIdentity } from '../types';

export default function EquipmentHub({ 
  isDarkMode,
  equipmentList,
  setEquipmentList,
  logs,
  setLogs,
  brandId,
  brands
}: { 
  isDarkMode: boolean;
  equipmentList: Equipment[];
  setEquipmentList: React.Dispatch<React.SetStateAction<Equipment[]>>;
  logs: MaintenanceLog[];
  setLogs: React.Dispatch<React.SetStateAction<MaintenanceLog[]>>;
  brandId?: string;
  brands?: BrandIdentity[];
}) {
  const [activeEqId, setActiveEqId] = useState<string>(equipmentList[0]?.id || INITIAL_EQUIPMENT[0].id);

  // Auto-adjust activeEqId when equipmentList changes
  useEffect(() => {
    if (equipmentList && equipmentList.length > 0) {
      if (!equipmentList.some(e => e.id === activeEqId)) {
        setActiveEqId(equipmentList[0].id);
      }
    }
  }, [equipmentList, activeEqId]);

  // State controls for interactive troubleshooter and new logs form
  const [troubleSymptom, setTroubleSymptom] = useState<string>('');
  const [excelFeedback, setExcelFeedback] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<'classic' | 'light' | 'kraft' | 'royal'>('classic');
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPNG = async () => {
    try {
      setIsExporting(true);
      const element = document.getElementById(`sop-print-card-${activeEquipment.id}`);
      if (!element) return;
      
      const dataUrl = await captureElementToDataUrl(element, 2.5);
      const arrayBuffer = dataURLToArrayBuffer(dataUrl);
      const blob = new Blob([arrayBuffer], { type: 'image/png' });
      saveAs(blob, `VOLTA_SOP_${activeEquipment.id}.png`);
      setExcelFeedback("تم حفظ صورة ملصق الجهاز (PNG) بنجاح!");
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير الصورة: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      const element = document.getElementById(`sop-print-card-${activeEquipment.id}`);
      if (!element) return;
      
      const dataUrl = await captureElementToDataUrl(element, 2.0);
      const { default: jsPDF } = await import('jspdf');
      
      // Calculate aspect ratio
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const mmWidth = 210; // A4 Width
      const mmHeight = (height * mmWidth) / width;
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [mmWidth, mmHeight],
        compress: true
      });
      
      pdf.addImage(dataUrl, 'JPEG', 0, 0, mmWidth, mmHeight, undefined, 'FAST');
      pdf.save(`VOLTA_SOP_${activeEquipment.id}.pdf`);
      setExcelFeedback("تم حفظ مستند ملصق الجهاز (PDF) بنجاح!");
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير الـ PDF: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllPDF = async () => {
    try {
      setIsExporting(true);
      setExcelFeedback("جاري البدء في تصدير جميع المعدات في ملف مجمّع واحد...");
      
      const { default: jsPDF } = await import('jspdf');
      let pdf: any = null;
      const originalActiveId = activeEqId;
      
      for (let i = 0; i < equipmentList.length; i++) {
        const eq = equipmentList[i];
        setExcelFeedback(`جاري تصدير بطاقة الجهاز ${i + 1} من ${equipmentList.length}: ${eq.nameAr}...`);
        
        // Change active ID and wait for render
        setActiveEqId(eq.id);
        await new Promise(resolve => setTimeout(resolve, 350));
        
        const element = document.getElementById(`sop-print-card-${eq.id}`);
        if (!element) {
          console.warn(`Element sop-print-card-${eq.id} not found!`);
          continue;
        }
        
        const dataUrl = await captureElementToDataUrl(element, 2.0);
        
        // Calculate aspect ratio
        const width = element.offsetWidth;
        const height = element.offsetHeight;
        const mmWidth = 210; // A4 Width
        const mmHeight = (height * mmWidth) / width;
        
        if (!pdf) {
          pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: [mmWidth, mmHeight],
            compress: true
          });
        } else {
          pdf.addPage([mmWidth, mmHeight], 'portrait');
        }
        
        pdf.addImage(dataUrl, 'JPEG', 0, 0, mmWidth, mmHeight, undefined, 'FAST');
      }
      
      // Restore original active ID
      setActiveEqId(originalActiveId);
      
      if (pdf) {
        pdf.save(`VOLTA_ALL_EQUIPMENT_SOP_CATALOG.pdf`);
        setExcelFeedback("🎉 تم تصدير كتالوج المعدات المجمّع بنجاح!");
      } else {
        setExcelFeedback("خطأ: لم يتم العثور على أي معدات لتصديرها.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير الكتالوج المجمّع: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  // Clear feedback after 5 seconds
  useEffect(() => {
    if (excelFeedback) {
      const timer = setTimeout(() => setExcelFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [excelFeedback]);

  const handleDownloadTemplate = () => {
    downloadEquipmentExcelTemplate(equipmentList);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setExcelFeedback("جاري فحص وقراءة ملف الإكسل...");
      const parsed = await parseEquipmentExcelFile(file);
      if (parsed && parsed.length > 0) {
        setEquipmentList(parsed);
        setActiveEqId(parsed[0].id);
        setExcelFeedback(`تم تحديث قاعدة بيانات المعدات بنجاح! تم استيراد عدد ${parsed.length} جهاز.`);
      } else {
        setExcelFeedback("خطأ: لم يتم العثور على أي صفوف مطابقة للمعدات في الملف.");
      }
    } catch (err: any) {
      console.error(err);
      setExcelFeedback(`فشل تحميل ملف إكسل: ${err.message || err}`);
    }
  };

  const handleDownloadMaintenanceTemplate = () => {
    downloadMaintenanceLogTemplate(logs, equipmentList);
  };

  const handleMaintenanceExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setExcelFeedback("جاري فحص وقراءة كروت صيانة الأجهزة من ملف الإكسل...");
      const parsed = await parseMaintenanceLogFile(file, equipmentList);
      if (parsed && parsed.length > 0) {
        setExcelFeedback("✨ جاري مراجعة وتحسين كروت الصيانة بالذكاء الاصطناعي بالكامل لملائمتها فنيًا...");
        
        try {
          const response = await fetch("/api/gemini/review-maintenance", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ logs: parsed })
          });

          if (response.ok) {
            const reviewedLogs = await response.json();
            if (reviewedLogs && Array.isArray(reviewedLogs) && reviewedLogs.length > 0) {
              const taggedLogs = reviewedLogs.map((l: any) => ({ ...l, brandId }));
              setLogs(prev => [...taggedLogs, ...prev]);
              setExcelFeedback(`🧠 تمت مراجعة وتحسين عدد ${reviewedLogs.length} كارت صيانة بالذكاء الاصطناعي وتوثيقهم بنجاح!`);
              return;
            }
          }
          throw new Error("استجابة غير صالحة من خادم الذكاء الاصطناعي");
        } catch (aiErr) {
          console.warn("Gemini AI review failed, falling back to raw parsed logs:", aiErr);
          // Fallback to importing raw parsed Excel rows so the user still gets their data
          const taggedParsed = parsed.map((l: any) => ({ ...l, brandId }));
          setLogs(prev => [...taggedParsed, ...prev]);
          setExcelFeedback(`⚠️ تم استيراد عدد ${parsed.length} كارت صيانة بنجاح (دون تحسين الذكاء الاصطناعي بسبب تعذر الاتصال بالخادم).`);
        }
      } else {
        setExcelFeedback("خطأ: لم يتم العثور على أي كروت صيانة صالحة في ملف الإكسل.");
      }
    } catch (err: any) {
      console.error(err);
      setExcelFeedback(`فشل تحميل كروت صيانة الأجهزة: ${err.message || err}`);
    }
  };

  const handleRestoreDefaults = () => {
    if (confirm("هل أنت متأكد من إعادة تعيين قاعدة بيانات ومعدات ڤولتا الافتتاحية؟ سيقوم ذلك بمسح التغييرات الحالية واستعادة المعدات الأصلية.")) {
      setEquipmentList(INITIAL_EQUIPMENT);
      setActiveEqId(INITIAL_EQUIPMENT[0].id);
      setExcelFeedback("تم استعادة معايير معدات ڤولتا الافتراضية بنجاح!");
    }
  };

  const [matchedTrouble, setMatchedTrouble] = useState<{ symptom: string; cause: string; solution: string } | null>(null);
  
  // Log creation state
  const [showAddLogModal, setShowAddLogModal] = useState(false);
  const [newLogType, setNewLogType] = useState<'تنظيف يومي' | 'صيانة دورية' | 'إصلاح عطل' | 'تغيير قطع غيار'>('تنظيف يومي');
  const [newLogTechnician, setNewLogTechnician] = useState('');
  const [newLogNotes, setNewLogNotes] = useState('');

  // Interactive Checklist Tracking (saved in state per equipment)
  const [completedDailySteps, setCompletedDailySteps] = useState<Record<string, Record<number, boolean>>>({});

  const fallbackEquipment: Equipment = {
    id: 'fallback-eq',
    brandId: brandId || 'brand-volta',
    nameAr: 'جاري تحميل الأجهزة...',
    nameEn: 'Loading Equipment...',
    icon: 'Coffee',
    category: 'espresso',
    model: 'N/A',
    startupSteps: [],
    cleaningSteps: [],
    maintenanceIntervals: { dailyCount: 0, daily: [], weekly: [], monthly: [], semiAnnual: [] },
    troubleshooting: []
  };

  const activeEquipment = (equipmentList && equipmentList.length > 0)
    ? (equipmentList.find(e => e.id === activeEqId) || equipmentList[0])
    : fallbackEquipment;

  // Persist values
  useEffect(() => {
    safeLocalStorage.setItem('volta_equipment', JSON.stringify(equipmentList));
  }, [equipmentList]);

  useEffect(() => {
    safeLocalStorage.setItem('volta_maintenance_logs', JSON.stringify(logs));
  }, [logs]);

  // Handle Symptom Search
  const handleSymptomSearch = (text: string) => {
    setTroubleSymptom(text);
    if (!text.trim()) {
      setMatchedTrouble(null);
      return;
    }
    const match = activeEquipment.troubleshooting.find(t => 
      t.symptom.toLowerCase().includes(text.toLowerCase()) || 
      t.cause.toLowerCase().includes(text.toLowerCase()) ||
      t.solution.toLowerCase().includes(text.toLowerCase())
    );
    setMatchedTrouble(match || null);
  };

  const handleToggleCheckstep = (eqId: string, idx: number) => {
    setCompletedDailySteps(prev => {
      const eqSteps = { ...(prev[eqId] || {}) };
      eqSteps[idx] = !eqSteps[idx];
      return {
        ...prev,
        [eqId]: eqSteps
      };
    });
  };

  const currentEqCheckedCount = Object.values(completedDailySteps[activeEquipment.id] || {}).filter(Boolean).length;
  const currentEqTotalTaskCount = activeEquipment.maintenanceIntervals.daily.length;
  const checklistProgressPercent = currentEqTotalTaskCount > 0 
    ? Math.round((currentEqCheckedCount / currentEqTotalTaskCount) * 100) 
    : 0;

  // Add Log Entry
  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogTechnician.trim() || !newLogNotes.trim()) return;

    const newLog: MaintenanceLog = {
      id: `log-${Date.now()}`,
      brandId: brandId,
      equipmentId: activeEquipment.id,
      equipmentName: activeEquipment.nameAr,
      type: newLogType,
      technician: newLogTechnician,
      notes: newLogNotes,
      date: new Date().toLocaleDateString('ar-SA', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    setLogs(prev => [newLog, ...prev]);
    setNewLogTechnician('');
    setNewLogNotes('');
    setShowAddLogModal(false);
  };

  // Delete Log Entry
  const handleDeleteLog = (logId: string) => {
    setLogs(prev => prev.filter(l => l.id !== logId));
  };

  // Template specific styles mapping for the SOP and operating guides
  const containerClasses = {
    classic: 'bg-[#061B34] border-[#1e4675] text-white',
    light: 'bg-white border-slate-350 text-slate-900 shadow-md',
    kraft: 'bg-[#FAF0E6] border-[#c0af97] text-[#4d3319] shadow-md',
    royal: 'bg-[#0d211a] border-[#bf953f] text-[#f4ebd0] shadow-md',
  };

  const titleColors = {
    classic: 'text-[#F4D000]',
    light: 'text-[#061B34] dark:text-[#061B34]',
    kraft: 'text-[#8b4513]',
    royal: 'text-[#bf953f]',
  };

  const borderDashColors = {
    classic: 'border-[#F4D000]/40',
    light: 'border-slate-300',
    kraft: 'border-[#8b5a2b]/30',
    royal: 'border-[#bf953f]/40',
  };

  const headerBoxBgs = {
    classic: 'bg-[#08203c] border-[#F4D000]/30 text-[#F4D000]',
    light: 'bg-[#f1f5f9] border-[#061B34]/20 text-[#061B34]',
    kraft: 'bg-[#faf6ee] border-[#8b5a2b]/30 text-[#8b5a2b]',
    royal: 'bg-[#0e241c] border-[#bf953f]/30 text-[#bf953f]',
  };

  const subtitleColors = {
    classic: 'text-[#F4D055]',
    light: 'text-[#061B34] font-black',
    kraft: 'text-[#8b4513] font-bold',
    royal: 'text-[#bf953f] font-black',
  };

  const stepBoxClasses = {
    classic: 'bg-[#0d2642] border-[#1e4675]/40',
    light: 'bg-slate-50 border-slate-200 shadow-xs text-slate-800',
    kraft: 'bg-[#fcfaf7] border-[#d3c2a9] text-[#4e3621]',
    royal: 'bg-[#133126] border-[#bf953f]/25 text-[#f4ebd0]',
  };

  const dayStartStepBoxClasses = {
    classic: 'bg-[#0d2642] shadow-sm text-slate-100',
    light: 'bg-[#f1f5f9] shadow-sm text-slate-800',
    kraft: 'bg-[#f5ebd7] shadow-xs text-[#4e3621]',
    royal: 'bg-[#133126] shadow-xs text-[#f4ebd0]',
  };

  const stepNumBgClasses = {
    classic: 'bg-[#F4D000] text-[#061B34]',
    light: 'bg-[#061B34] text-white',
    kraft: 'bg-[#8B4513] text-white',
    royal: 'bg-[#bf953f] text-[#0d211a]',
  };

  const labelEnColors = {
    classic: 'text-slate-400',
    light: 'text-slate-500',
    kraft: 'text-[#7d6046]',
    royal: 'text-[#cfc4a9]',
  };

  const labelArColors = {
    classic: 'text-slate-100',
    light: 'text-[#061B34]',
    kraft: 'text-[#4e3621]',
    royal: 'text-[#f4ebd0]',
  };

  const checklistBgs = {
    classic: 'bg-[#081e35] border-slate-800',
    light: 'bg-[#f8fafc] border-slate-200',
    kraft: 'bg-[#fbf5eb] border-[#d3c2a9]',
    royal: 'bg-[#112d22] border-[#bf953f]/30',
  };

  const toggleCheckedClasses = {
    classic: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
    light: 'bg-emerald-50 border-emerald-300 text-emerald-850',
    kraft: 'bg-emerald-50 border-emerald-300 text-emerald-850',
    royal: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300',
  };

  const toggleUncheckedClasses = {
    classic: 'bg-[#051427] border-transparent text-slate-300 hover:border-slate-700',
    light: 'bg-white border-slate-250 text-slate-700 hover:border-slate-350',
    kraft: 'bg-[#FAF0E6]/80 border-[#d3c2a9] text-[#5c4033] hover:border-[#bfb096]',
    royal: 'bg-[#07130f] border-transparent text-[#e3d6b8] hover:border-[#bf953f]/30',
  };

  const checkboxTickColors = {
    classic: (checked: boolean) => checked ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-transparent',
    light: (checked: boolean) => checked ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-transparent',
    kraft: (checked: boolean) => checked ? 'bg-emerald-700 text-white' : 'bg-white border border-[#d3c2a9] text-transparent',
    royal: (checked: boolean) => checked ? 'bg-[#bf953f] text-[#0d211a]' : 'bg-[#07130f] border border-[#bf953f]/30 text-transparent',
  };

  const calendarLabelColors = {
    classic: {
      weekly: 'text-rose-400',
      monthly: 'text-emerald-400',
      semiAnnual: 'text-purple-400',
    },
    light: {
      weekly: 'text-rose-700 font-extrabold',
      monthly: 'text-emerald-700 font-extrabold',
      semiAnnual: 'text-purple-700 font-extrabold',
    },
    kraft: {
      weekly: 'text-red-800 font-bold',
      monthly: 'text-emerald-800 font-bold',
      semiAnnual: 'text-amber-900 font-bold',
    },
    royal: {
      weekly: 'text-rose-400 font-black',
      monthly: 'text-emerald-400 font-black',
      semiAnnual: 'text-purple-300 font-black',
    },
  };

  const calendarBulletColors = {
    classic: 'text-slate-300',
    light: 'text-slate-700',
    kraft: 'text-[#5c4033]',
    royal: 'text-[#e3d6b8]',
  };

  const handlePrintSOP = () => {
    window.print();
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* HEADER SECTION WITH HERO STYLING */}
      <div className={`p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between items-start gap-4 shadow-sm border ${
        isDarkMode 
          ? 'bg-gradient-to-br from-[#061B34] to-[#0c2f58] border-[#1e4675] text-white' 
          : 'bg-gradient-to-br from-[#061B34] via-[#0b294e] to-[#0c1f35] border-transparent text-white'
      }`}>
        {/* Decorative background overlay */}
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none bg-[radial-gradient(circle_at_30%_20%,_#F4D000_0%,_transparent_50%)]"></div>
        
        <div className="w-full flex flex-col md:flex-row justify-between items-start md:items-center gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 px-2.5 bg-[#F4D000]/10 border border-[#F4D000]/40 rounded-full text-[10.5px] font-black text-[#F4D000] tracking-wide uppercase font-mono animate-gold-pulse">
                SOP & MAINTENANCE ENGINE
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white font-cairo">
              دليل تشغيل وصيانة مـعدات فولتـا المتقدم 🛠️
            </h1>
            <p className="text-xs text-blue-200 font-sans max-w-2xl leading-relaxed">
              محطتك التفاعلية لإدارة صحة الأجهزة التشغيلية. تشمل الخطوات اليومية، الجداول الأمنية، التنظيف الكيميائي، سجل الصيانة السحابي، وحل المشكلات الفوري لضمان ثبات جودة الكوب اللامع.
            </p>
          </div>
          
          <button
            onClick={handlePrintSOP}
            className="no-print p-2.5 px-4 bg-[#F4D000] hover:bg-[#d8b800] text-[#061B34] shadow-md hover:shadow-lg rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 font-black" />
            طباعة ملصق SOP للآلة الحالية (A4)
          </button>
        </div>
      </div>

      {/* EXCEL NOTIFICATION BAR */}
      <AnimatePresence>
        {excelFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-3.5 rounded-2xl text-xs font-black text-center border font-cairo shadow-sm transition-all no-print ${
              excelFeedback.includes('خطأ') || excelFeedback.includes('فشل')
                ? 'bg-red-500/10 border-red-500/30 text-red-500'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
            }`}
          >
            {excelFeedback}
          </motion.div>
        )}
      </AnimatePresence>

      {/* TWO COLUMNS LAYOUT: EQUIPMENT SIDEBAR & DETAILED GUIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* RIGHT COLUMN (EQUIPMENT SELECTED TABS) - SPANS 4 */}
        <div className="lg:col-span-4 space-y-4 no-print">
          {/* EXCEL IMPORT / EXPORT MASTER BOX */}
          <div className={`p-4.5 rounded-2xl border space-y-4 ${
            isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
          }`}>
            <div className="flex justify-between items-center flex-row-reverse border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-black text-orange-500 flex items-center gap-1.5 flex-row-reverse">
                <FileDown className="w-4 h-4 text-[#F4D000]" /> إدارة وقاعدة بيانات المعدات
              </h3>
              <button 
                onClick={handleRestoreDefaults}
                className="text-slate-400 hover:text-red-500 transition-all text-[9.5px] font-black flex items-center gap-1 flex-row-reverse cursor-pointer"
                title="استعادة المعدات الافتراضية"
              >
                <RefreshCw className="w-3 h-3 text-[#F4D000]" /> استعادة الافتراضي
              </button>
            </div>

            <p className={`text-[10px] leading-relaxed text-right ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
              يمكنك تعديل وصيانة بيانات جميع الأجهزة، خطوات التشغيل والتنظيف، وجدول صيانة الآلات وحل مشكلاتها دفعة واحدة وبضغطة واحدة من خلال الإكسل.
            </p>

            {/* Drop & Upload Area */}
            <div className="space-y-1.5">
              <div className="relative">
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleExcelUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`p-4 rounded-xl border border-dashed text-center flex flex-col items-center justify-center transition-all ${
                  isDarkMode 
                    ? 'border-[#1e4675] bg-[#0c1e33] hover:bg-[#102742]' 
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}>
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] font-black">انقر هنا لرفع أو إسقاط ملف الإكسل</span>
                  <span className="text-[9px] text-slate-400 font-mono mt-0.5">لتحديث أو رفع قاعدة التشغيل الكلية</span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Download Template */}
            <button
              onClick={handleDownloadTemplate}
              className="w-full py-2.2 px-3 bg-[#F4D000] hover:bg-[#ebd017] transition-all text-[#061B34] font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileDown className="w-4 h-4 font-black" />
              تنزيل قالب إكسل لبيانات الأجهزة الحالي 📥
            </button>
          </div>

          <div className={`p-4.5 rounded-2xl border ${
            isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
          }`}>
            <h3 className={`text-xs font-black mb-3 text-right ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              📂 اختر معدّة أو آلة لفحص دليلها:
            </h3>

            <div className="space-y-2">
              {equipmentList.map((eq) => {
                const isActive = eq.id === activeEqId;

                return (
                  <button
                    key={eq.id}
                    onClick={() => {
                      setActiveEqId(eq.id);
                      setTroubleSymptom('');
                      setMatchedTrouble(null);
                    }}
                    className={`w-full p-3.5 rounded-xl text-right transition-all flex items-center justify-between gap-3 border ${
                      isActive 
                        ? 'bg-[#F4D000]/10 border-[#F4D000] shadow-sm' 
                        : isDarkMode 
                          ? 'bg-[#051121] hover:bg-[#07182e] border-slate-800' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-lg border ${
                        isActive 
                          ? 'bg-[#F4D000] text-[#061B34] border-[#F4D000]' 
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-transparent'
                      }`}>
                        {eq.category === 'espresso' && <Coffee className="w-5 h-5" />}
                        {eq.category === 'grinder' && <Settings className="w-5 h-5" />}
                        {eq.category === 'water' && <Wrench className="w-5 h-5" />}
                        {eq.category === 'cooling' && <Power className="w-5 h-5" />}
                      </div>

                      <div className="space-y-0.5 text-right">
                        <h4 className={`text-xs font-black ${
                          isActive 
                            ? 'text-white' 
                            : isDarkMode ? 'text-slate-200' : 'text-[#061B34]'
                        }`}>
                          {eq.nameAr}
                        </h4>
                        <p className={`text-[10px] font-mono leading-none ${
                          isActive ? 'text-[#F4D000]' : 'text-slate-400'
                        }`}>
                          {eq.model}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* DIGITAL MAINTENANCE LOGS LIST (LOCAL PERSISTEST CELL) */}
          <div className={`p-4.5 rounded-2xl border space-y-4 ${
            isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200'
          }`}>
            <div className="flex justify-between items-center flex-row-reverse border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-black text-orange-500 flex items-center gap-1.5 flex-row-reverse">
                <FileText className="w-3.5 h-3.5" /> سجلات الصيانة والتنظيف الموثقة
              </h3>
              <button 
                onClick={() => setShowAddLogModal(true)}
                className="p-1 px-2.5 bg-gradient-to-r from-[#F4D000] to-amber-500 text-[#061B34] font-black text-[9px] rounded-lg shadow-sm cursor-pointer"
              >
                + كتابة سجل جديد
              </button>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-[10px] italic space-y-0.5">
                  <p>لا توجد أي سجلات مدونة مؤخراً.</p>
                  <p className="text-[9px]">اضغط على الزر بالعلوي لتسجيل عملية صيانة.</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div 
                    key={log.id} 
                    className={`p-2.5 rounded-lg border text-right space-y-1.5 relative ${
                      isDarkMode ? 'bg-[#061427] border-slate-800' : 'bg-slate-50 border-slate-150'
                    }`}
                  >
                    <button 
                      onClick={() => handleDeleteLog(log.id)}
                      className="absolute top-2 left-2 text-slate-400 hover:text-red-500 transition cursor-pointer"
                      title="حذف هذا السجل"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    
                    <div className="flex flex-wrap gap-1 flex-row-reverse items-center justify-start">
                      <span className="px-1.5 py-0.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded text-[8px] font-black">
                        {log.type}
                      </span>
                      <span className="text-[9.5px] font-black text-slate-300 dark:text-slate-400">
                        {log.equipmentName}
                      </span>
                    </div>

                    <p className="text-[10px] text-slate-200 dark:text-slate-300 leading-relaxed font-sans">
                      {log.notes}
                    </p>

                    <div className="flex justify-between items-center font-mono text-[8px] text-slate-400 border-t pt-1 border-dashed border-slate-200 dark:border-slate-800">
                      <span>الفني: <span className="font-extrabold text-slate-300">{log.technician}</span></span>
                      <span>{log.date}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* NEW EXCEL MAINTENANCE LOGS CONTROL */}
            <div className="border-t border-dashed border-slate-200 dark:border-slate-800 pt-3.5 space-y-3 text-right">
              <span className="text-[10px] font-black text-orange-500 dark:text-[#F4D000] uppercase tracking-wider block">
                ⚙️ إدارة كروت صيانة الأجهزة بالإكسل
              </span>
              <p className="text-[9.5px] text-slate-400 leading-normal font-sans">
                يمكنك الآن تنزيل قالب إكسل جاهز بجميع الأجهزة النشطة في المقهى، وتعبئة بيانات كروت الصيانة والتنظيف المجدولة، ثم رفعه لتحديث سجلات الصيانة الموثقة دفعة واحدة.
              </p>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMaintenanceTemplate}
                  className="w-1/2 py-2 px-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#061B34] dark:text-[#F4D000] border border-slate-250 dark:border-slate-750 text-[10.5px] font-black rounded-xl transition cursor-pointer flex items-center justify-center gap-1"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  تنزيل قالب الكروت 📥
                </button>

                <div className="relative w-1/2">
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    onChange={handleMaintenanceExcelUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="p-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-[#061B34] font-black text-[10.5px] rounded-xl text-center flex items-center justify-center gap-1 cursor-pointer transition shadow-sm">
                    <Upload className="w-3.5 h-3.5" />
                    رفع كروت الصيانة 📤
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LEFT COLUMN (DETAILED GUIDANCE PAGES FOR PRINTING OR CHECKLOG) - SPANS 8 */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* TEMPLATE SELECTOR & EXPORT TOOLBAR */}
          <div className={`p-4 rounded-3xl border flex flex-col md:flex-row justify-between items-center gap-4 no-print ${
            isDarkMode ? 'bg-[#091b30] border-[#1e4675]' : 'bg-white border-slate-200 shadow-xs'
          }`}>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto text-right">
              <span className="text-xs font-black text-slate-400 shrink-0">🎨 قالب بطاقة التشغيل:</span>
              <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('classic')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                    selectedTemplate === 'classic'
                      ? 'bg-[#061B34] text-[#F4D000] border-[#F4D000]'
                      : isDarkMode ? 'bg-slate-900 text-slate-400 border-transparent hover:bg-slate-800' : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#061B34] border border-[#F4D000] shrink-0" />
                  داكن كلاسيك
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('light')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                    selectedTemplate === 'light'
                      ? 'bg-slate-200 text-[#061B34] border-slate-400'
                      : isDarkMode ? 'bg-slate-900 text-slate-400 border-transparent hover:bg-slate-800' : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-450 shrink-0" />
                  لافـا فاتح
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('kraft')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                    selectedTemplate === 'kraft'
                      ? 'bg-[#efe6d5] text-[#5c4033] border-[#cbbca3]'
                      : isDarkMode ? 'bg-slate-900 text-slate-400 border-transparent hover:bg-slate-800' : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#efe6d5] border border-[#cbbca3] shrink-0" />
                  كرَافت طبيعي
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('royal')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                    selectedTemplate === 'royal'
                      ? 'bg-[#0d211a] text-[#bf953f] border-[#bf953f]'
                      : isDarkMode ? 'bg-slate-900 text-slate-400 border-transparent hover:bg-slate-800' : 'bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0d211a] border border-[#bf953f] shrink-0" />
                  ملكي فاخر
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 justify-center w-full md:w-auto">
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportPNG}
                className="py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                {isExporting ? 'جاري التصدير...' : 'حفظ PNG 🖼️'}
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportPDF}
                className="py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                {isExporting ? 'جاري التصدير...' : 'حفظ PDF 📄'}
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportAllPDF}
                className="py-2 px-3.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-[#0d211a] hover:text-white rounded-xl font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                {isExporting ? 'جاري التصدير...' : 'تصدير كل الأجهزة 📚'}
              </button>
            </div>
          </div>
          
          {/* LARGE PRINT-READY DUAL BANNER CONTAINER */}
          {(() => {
            const startupCount = activeEquipment.startupSteps.length;
            const cleaningCount = activeEquipment.cleaningSteps.length;
            const totalSteps = startupCount + cleaningCount;

            // Highly robust auto-scaling metrics to guarantee a perfect single-page A4 fit
            // ENFORCING MINIMUM 14PX FONT SIZE AT ALL COSTS
            let containerPadding = 'p-[8mm]';
            let gapBetweenSections = 'space-y-3';
            let headingFontSize = 'text-[16.5px]';
            let subHeadingFontSize = 'text-[14.5px]';
            let stepCardPadding = 'py-2 px-3.5';
            let stepTextFontSize = 'text-[14.5px]';
            let badgeSize = 'w-7.5 h-7.5 min-w-[30px] max-w-[30px] min-h-[30px] max-h-[30px] text-[14px] leading-none flex items-center justify-center';
            let calendarPadding = 'p-3 px-4';
            let calendarTextFontSize = 'text-[14px]';
            let calendarTitleFontSize = 'text-[14px] font-black';
            let spaceYBlock = 'space-y-2';
            let spaceYSubBlock = 'space-y-1.5';
            let headerPadding = 'pb-2';
            let footerPadding = 'pt-1.5';

            if (totalSteps > 12) {
              // Ultra-compact scale for large content (e.g., 7+7 steps) - Minimum font is 14px
              containerPadding = 'p-[4mm]';
              gapBetweenSections = 'space-y-1.5';
              headingFontSize = 'text-[15px]';
              subHeadingFontSize = 'text-[14px]';
              stepCardPadding = 'py-1 px-2.5';
              stepTextFontSize = 'text-[14px]'; // Strict 14px minimum
              badgeSize = 'w-7 h-7 min-w-[28px] max-w-[28px] min-h-[28px] max-h-[28px] text-[14px] leading-none flex items-center justify-center';
              calendarPadding = 'p-2 px-3';
              calendarTextFontSize = 'text-[14px]'; // Strict 14px minimum
              calendarTitleFontSize = 'text-[14px] font-black';
              spaceYBlock = 'space-y-1.5';
              spaceYSubBlock = 'space-y-1';
              headerPadding = 'pb-1';
              footerPadding = 'pt-1';
            } else if (totalSteps > 8) {
              // Standard-compact scale for medium content (e.g., 5+5 steps)
              containerPadding = 'p-[5mm]';
              gapBetweenSections = 'space-y-2';
              headingFontSize = 'text-[15.5px]';
              subHeadingFontSize = 'text-[14px]';
              stepCardPadding = 'py-1.5 px-3';
              stepTextFontSize = 'text-[14px]'; // Strict 14px minimum
              badgeSize = 'w-7.5 h-7.5 min-w-[30px] max-w-[30px] min-h-[30px] max-h-[30px] text-[14px] leading-none flex items-center justify-center';
              calendarPadding = 'p-2.5 px-3.5';
              calendarTextFontSize = 'text-[14px]'; // Strict 14px minimum
              calendarTitleFontSize = 'text-[14px] font-black';
              spaceYBlock = 'space-y-2';
              spaceYSubBlock = 'space-y-1.5';
              headerPadding = 'pb-1.5';
              footerPadding = 'pt-1.5';
            }

            return (
              <div className="overflow-x-auto w-full flex justify-center py-2 no-print-wrapper print:p-0 print:m-0 print:overflow-visible">
                <div 
                  id={`sop-print-card-${activeEquipment.id}`}
                  dir="rtl"
                  style={{ 
                    fontFamily: 'Arial, sans-serif',
                    width: '210mm',
                    height: '297mm',
                    minWidth: '210mm',
                    minHeight: '297mm',
                    maxWidth: '210mm',
                    maxHeight: '297mm',
                    boxSizing: 'border-box'
                  }}
                  className={`rounded-3xl border print:border-none print:shadow-none print:rounded-none print:m-0 text-right transition-all font-arial flex flex-col justify-between overflow-hidden select-none ${containerPadding} ${containerClasses[selectedTemplate]}`}
                >
                  {/* Header branding block */}
                  <div className={`flex justify-between items-center flex-row-reverse border-b border-dashed ${headerPadding} ${borderDashColors[selectedTemplate]}`}>
                    <div className="space-y-0.5">
                      <h2 className={`text-xl md:text-2xl font-black leading-tight ${titleColors[selectedTemplate]}`}>
                        {activeEquipment.nameAr}
                      </h2>
                      <h3 className={`text-[12px] md:text-[13px] font-black tracking-widest opacity-85 font-mono text-right`}>
                        {activeEquipment.nameEn.toUpperCase()}
                      </h3>
                      <p className="text-[11px] font-mono opacity-90">
                        MODEL SPEC: <span className="font-extrabold">{activeEquipment.model}</span>
                      </p>
                    </div>

                    {(() => {
                      const currentBrand = brands?.find(b => b.id === brandId) || brands?.[0];
                      if (!currentBrand) return null;

                      const logoSrc = currentBrand.logoImgSrc;
                      const scaleVal = currentBrand.logoScale !== undefined ? currentBrand.logoScale / 100 : 1;
                      const logoW = (currentBrand.logoWidth || 40) * scaleVal;
                      const logoH = (currentBrand.logoHeight || 40) * scaleVal;

                      if (logoSrc) {
                        return (
                          <div className="flex items-center gap-2.5 select-none" dir="ltr">
                            <div className="flex flex-col text-right justify-center font-bold">
                              <span className={`text-[13px] md:text-[14px] font-black leading-none font-cairo ${titleColors[selectedTemplate]}`}>
                                {currentBrand.nameAr}
                              </span>
                              <span className="text-[10.5px] font-mono leading-none mt-1 tracking-wider uppercase opacity-80" style={{ color: currentBrand.primaryColor }}>
                                {currentBrand.nameEn}
                              </span>
                            </div>
                            <div 
                              className="shrink-0 rounded-xl overflow-hidden border border-slate-500/20 flex items-center justify-center bg-transparent p-1"
                              style={{ width: `${logoW}px`, height: `${logoH}px` }}
                            >
                              <img 
                                src={logoSrc} 
                                alt={currentBrand.nameEn} 
                                className="max-h-full max-w-full object-contain" 
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        );
                      }

                      // Fallback: stable dimensions instead of CSS transform scales to prevent html2canvas displacements
                      return (
                        <div 
                          className={`rounded-xl flex flex-col items-center justify-center text-center border ${headerBoxBgs[selectedTemplate]}`}
                          style={{ 
                            width: `${75 * scaleVal}px`, 
                            height: `${42 * scaleVal}px`,
                            padding: `${4 * scaleVal}px`
                          }}
                        >
                          <span className="font-black font-space leading-none uppercase" style={{ fontSize: `${12 * scaleVal}px` }}>
                            {currentBrand.nameEn.split(' ')[0]}
                          </span>
                          <span className="font-black uppercase tracking-wider mt-0.5 opacity-80" style={{ fontSize: `${8 * scaleVal}px` }}>
                            Care & Ops
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Main section wrapper with dynamic gaps */}
                  <div className={`flex-1 flex flex-col justify-between ${gapBetweenSections} my-1.5 overflow-hidden`}>
                    
                    {/* BLOCK 1: STARTUP INSTRUCTIONS (Day-Start SOP) */}
                    <div className={spaceYBlock}>
                      <h4 className={`${subHeadingFontSize} font-black pb-0.5 border-b flex items-center gap-1.5 justify-start ${borderDashColors[selectedTemplate]} ${subtitleColors[selectedTemplate]}`}>
                        <Power className="w-3.5 h-3.5 animate-pulse shrink-0" /> أولاً: تعليمات تشغيل الآلة اليومي (Day-Start SOP)
                      </h4>

                      <div className="grid grid-cols-2 gap-x-8 gap-y-2 px-5 items-stretch">
                        {activeEquipment.startupSteps.map((s, idx) => {
                          return (
                            <div 
                              key={s.step} 
                              className={`relative rounded-lg text-right flex items-center justify-start h-full ${stepCardPadding} ${dayStartStepBoxClasses[selectedTemplate]} col-span-1`}
                              style={{ paddingRight: '46px', paddingLeft: '14px' }}
                            >
                              {/* Step Number Badge - Absolutely positioned on the right edge, vertically centered, perfect circle */}
                              <div 
                                className={`absolute right-[-12px] top-1/2 -translate-y-1/2 ${badgeSize} rounded-full font-black font-mono flex items-center justify-center shrink-0 shadow-md ${stepNumBgClasses[selectedTemplate]}`}
                              >
                                <span className="step-number-text flex items-center justify-center" style={{ position: 'relative', top: '-1px', display: 'inline-flex', lineHeight: '1' }}>
                                  {s.step}
                                </span>
                              </div>
                              {/* Text aligned to right, vertically centered */}
                              <div className="flex-1 text-right min-w-0 pr-1 flex items-center justify-start h-full">
                                <p className={`${stepTextFontSize} leading-tight font-cairo font-black ${labelArColors[selectedTemplate]}`}>
                                  {s.textAr}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* BLOCK 2: CLEANING SOP */}
                    <div className={spaceYBlock}>
                      <div className="flex justify-between items-center">
                        <h4 className={`${subHeadingFontSize} font-black pb-0.5 border-b flex items-center gap-1.5 justify-start w-full ${borderDashColors[selectedTemplate]} ${subtitleColors[selectedTemplate]}`}>
                          <Flame className="w-3.5 h-3.5 shrink-0" /> ثانياً: خطوات التنظيف الذاتي والعميق الكيميائي (Cleaning SOP)
                        </h4>
                      </div>

                      <div className={`space-y-1.5 px-5`}>
                        {activeEquipment.cleaningSteps.map((c) => (
                          <div 
                            key={c.step} 
                            className={`relative rounded-lg border transition flex flex-col justify-center text-right ${stepCardPadding} ${stepBoxClasses[selectedTemplate]}`}
                            style={{ paddingRight: '46px', paddingLeft: '14px' }}
                          >
                            {/* Text & Note block, stacked vertically to prevent overlaps */}
                            <div className="space-y-1 text-right w-full flex flex-col justify-center">
                              {/* 1. Main Step Text */}
                              <p className={`${stepTextFontSize} font-cairo leading-tight font-bold ${labelArColors[selectedTemplate]}`}>
                                {c.textAr}
                              </p>
                              
                              {/* 2. Note/Chemical Label directly under the text with clear spacing */}
                              {c.chemical && (
                                <div className="flex justify-start pt-0.5">
                                  <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold inline-flex items-center gap-1 ${
                                    selectedTemplate === 'classic' ? 'bg-[#133c2e] text-[#4ade80] border border-[#4ade80]/30' :
                                    selectedTemplate === 'light' ? 'bg-[#f0fdf4] text-[#166534] border border-[#bbf7d0]' :
                                    selectedTemplate === 'kraft' ? 'bg-[#eefdf4] text-[#155e37] border border-[#bbf7d0]' :
                                    'bg-[#133c2e] text-[#4ade80] border border-[#4ade80]/30'
                                  }`}>
                                    <span className="text-[11px] leading-none">🧪</span>
                                    <span>{c.chemical}</span>
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Step Number Badge absolutely positioned at the extreme right edge, vertically centered */}
                            <div 
                              className={`absolute right-[-12px] top-1/2 -translate-y-1/2 ${badgeSize} rounded-full font-black font-mono flex items-center justify-center shrink-0 shadow-md ${stepNumBgClasses[selectedTemplate]}`}
                            >
                              <span className="step-number-text flex items-center justify-center" style={{ position: 'relative', top: '-1px', display: 'inline-flex', lineHeight: '1' }}>
                                {c.step}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* BLOCK 3: PREVENTATIVE CALENDAR & MEASURES */}
                    <div className={`${calendarPadding} rounded-xl border text-right space-y-2 shadow-sm ${checklistBgs[selectedTemplate]}`}>
                      <h5 className={`${calendarTitleFontSize} border-b pb-1 uppercase flex items-center gap-2 justify-start ${borderDashColors[selectedTemplate]} ${subtitleColors[selectedTemplate]}`}>
                        <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-400 animate-pulse" /> الفحوصات والتدابير الوقائية المجدولة (Preventative Calendar)
                      </h5>

                      <div className="grid grid-cols-3 gap-3">
                        {/* Column 1: Weekly */}
                        <div className="space-y-0.5">
                          <span className={`${calendarTextFontSize} font-black flex items-center gap-1 justify-start ${calendarLabelColors[selectedTemplate].weekly}`}>
                            <Calendar className="w-3 h-3 text-inherit shrink-0" />
                            <span>أسبوعيًا:</span>
                          </span>
                          <ul className={`list-none pr-0 space-y-0.5 ${calendarTextFontSize} font-bold ${calendarBulletColors[selectedTemplate]}`}>
                            {activeEquipment.maintenanceIntervals.weekly.map((w, i) => (
                              <li key={i} className="flex items-start gap-1 justify-start text-right">
                                <span className="text-amber-500 shrink-0 mt-0.5 text-[11px]">•</span>
                                <span className="leading-tight">{w}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Column 2: Monthly */}
                        <div className="space-y-0.5">
                          <span className={`${calendarTextFontSize} font-black flex items-center gap-1 justify-start ${calendarLabelColors[selectedTemplate].monthly}`}>
                            <Calendar className="w-3 h-3 text-inherit shrink-0" />
                            <span>شهريًا:</span>
                          </span>
                          <ul className={`list-none pr-0 space-y-0.5 ${calendarTextFontSize} font-bold ${calendarBulletColors[selectedTemplate]}`}>
                            {activeEquipment.maintenanceIntervals.monthly.map((m, i) => (
                              <li key={i} className="flex items-start gap-1 justify-start text-right">
                                <span className="text-amber-500 shrink-0 mt-0.5 text-[11px]">•</span>
                                <span className="leading-tight">{m}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Column 3: Semi-Annual */}
                        <div className="space-y-0.5">
                          <span className={`${calendarTextFontSize} font-black flex items-center gap-1 justify-start ${calendarLabelColors[selectedTemplate].semiAnnual}`}>
                            <Calendar className="w-3 h-3 text-inherit shrink-0" />
                            <span>كل 6 أشهر:</span>
                          </span>
                          <ul className={`list-none pr-0 space-y-0.5 ${calendarTextFontSize} font-bold ${calendarBulletColors[selectedTemplate]}`}>
                            {activeEquipment.maintenanceIntervals.semiAnnual.map((sa, i) => (
                              <li key={i} className="flex items-start gap-1 justify-start text-right">
                                <span className="text-amber-500 shrink-0 mt-0.5 text-[11px]">•</span>
                                <span className="leading-tight">{sa}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                  </div>
                  
                  {/* VOLTA COMPREHENSIVE FOOTER SIGNATURE */}
                  <div className={`border-t ${footerPadding} flex justify-between items-center text-[10.5px] md:text-[11px] ${borderDashColors[selectedTemplate]} opacity-80`}>
                    <span>VOLTA COFFEE & MORE - TECHNICAL OPERATION MANUAL</span>
                    <span>تاريخ مراجعة المستند: {new Date().toLocaleDateString('ar-SA')}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* INTERACTIVE TROUBLESHOOTER MATCHSTATION PANEL */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#091b30] border border-slate-200 dark:border-[#1e4675] space-y-4 text-right no-print">
            <div className="flex items-center gap-1.5 flex-row-reverse justify-start">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <h3 className="text-sm font-black text-[#061B34] dark:text-white font-cairo">
                المعالج الذكي لاستكشاف وحل الأعطال (Troubleshooter Guide)
              </h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              تعاني الآلة من مشكلة؟ اكتب العارض أو العرض بالأسفل وسيقوم دليل الصيانة للآلة باقتراح الأسباب والحلول المتاحة عاجلاً.
            </p>

            <div className="relative">
              <input
                type="text"
                placeholder="ابحث عن المشكلة... (مثال: تسريب مياه، الطحن، ضعف الضغط، الصوت)"
                value={troubleSymptom}
                onChange={(e) => handleSymptomSearch(e.target.value)}
                className={`w-full p-2.5 pr-9 pl-3 text-xs rounded-xl border focus:ring-1 focus:ring-orange-500 focus:outline-none ${
                  isDarkMode ? 'bg-[#050f1b] border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                }`}
              />
              <Search className="absolute right-3 top-3 w-4 h-4 text-slate-400" />
            </div>

            <AnimatePresence mode="wait">
              {matchedTrouble ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="p-4 rounded-xl bg-orange-500/5 dark:bg-orange-500/10 border border-orange-500/30 space-y-2.5 text-right"
                >
                  <div className="flex gap-1.5 items-center flex-row-reverse">
                    <AlertTriangle className="w-4 h-4 text-orange-400 animate-bounce" />
                    <span className="font-extrabold text-[12px] text-orange-500">
                      اسم العَرَض: {matchedTrouble.symptom}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <p className="leading-relaxed dark:text-slate-200 text-slate-800">
                      🔍 <span className="font-black text-rose-500 dark:text-rose-400">السبب المحتمل:</span> {matchedTrouble.cause}
                    </p>
                    <p className="leading-relaxed dark:text-slate-200 text-slate-800">
                      🛠️ <span className="font-black text-emerald-500 dark:text-emerald-400">طريقة الحل المقترحة:</span> {matchedTrouble.solution}
                    </p>
                  </div>
                </motion.div>
              ) : troubleSymptom.trim() ? (
                <motion.div
                  key="no-result"
                  className="p-3 text-center text-xs text-slate-400 border border-dashed rounded-xl"
                >
                  لا توجد نتائج مطابقة تماماً للبحث المكتوب. يرجى محاولة كتابة كلمة مرادفة مخصصة.
                </motion.div>
              ) : (
                <div className="text-[10px] text-slate-400 italic">
                  نصيحة الصيانة: تفكيك ونقع ذراع التبخير طوال الليل في ماء دافئ يساعد على إزالة بكتيريا الحليب بالكامل.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* NEW MAINTENANCE LOG MODAL */}
      <AnimatePresence>
        {showAddLogModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print" dir="rtl">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md p-6 rounded-2xl shadow-xl space-y-4 border text-right overflow-hidden ${
                isDarkMode ? 'bg-[#091b30] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
              }`}
            >
              <h3 className="text-sm font-black text-orange-500 border-b pb-2">
                ✍️ تسجيل عملية صيانة أو تنظيف جديدة
              </h3>

              <form onSubmit={handleAddLog} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400">الآلة أو الجهاز المالح:</label>
                  <input
                    type="text"
                    disabled
                    value={activeEquipment.nameAr}
                    className="w-full p-2 text-xs rounded border bg-slate-100 dark:bg-slate-800 text-slate-500 border-transparent font-black"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400">نوع الإجراء المتبع:</label>
                  <select
                    value={newLogType}
                    onChange={(e) => setNewLogType(e.target.value as any)}
                    className={`w-full p-2 text-xs rounded border font-bold focus:outline-none focus:ring-1 focus:ring-orange-500 ${
                      isDarkMode ? 'bg-[#051121] border-slate-700 text-white' : 'bg-slate-50 border-slate-250 text-slate-700'
                    }`}
                  >
                    <option value="تنظيف يومي">تنظيف يومي كيميائي/بار</option>
                    <option value="صيانة دورية">صيانة دورية مجدولة</option>
                    <option value="إصلاح عطل">إصلاح عطل طارئ</option>
                    <option value="تغيير قطع غيار">تغيير قطع غيار مستهلكة</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400">اسم الفني المسؤول أو الباريستا:</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: أحمد عبد الله (باريستا ممتاز)"
                    value={newLogTechnician}
                    onChange={(e) => setNewLogTechnician(e.target.value)}
                    className={`w-full p-2 text-xs rounded border focus:outline-none focus:ring-1 focus:ring-orange-500 ${
                      isDarkMode ? 'bg-[#051121] border-slate-700 text-white' : 'bg-slate-50 border-slate-250 text-slate-700'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400 font-cairo">ملاحظات العمل والتفاصيل الفنية:</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="اكتب ماذا فعلت بالضبط والملاحظات الطارئة..."
                    value={newLogNotes}
                    onChange={(e) => setNewLogNotes(e.target.value)}
                    className={`w-full p-2 text-xs rounded border text-right focus:outline-none focus:ring-1 focus:ring-orange-500 ${
                      isDarkMode ? 'bg-[#051121] border-slate-700 text-white' : 'bg-slate-50 border-slate-250 text-slate-700'
                    }`}
                  />
                </div>

                <div className="flex gap-2 font-black text-xs pt-2">
                  <button
                    type="submit"
                    className="py-2 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-lg cursor-pointer text-center w-full shadow-sm"
                  >
                    حفظ السجل وتوثيقه ✔
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddLogModal(false)}
                    className="py-2 px-4 bg-slate-350 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg cursor-pointer text-center w-full"
                  >
                    إلغاء ✖
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
