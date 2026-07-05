import * as XLSX from 'xlsx';

export interface EquipmentExcel {
  id: string;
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

/**
 * Normalizes field match lookups
 */
function getFieldValue(row: any, keys: string[]): string {
  for (const k of Object.keys(row)) {
    const normalizedK = k.toLowerCase().replace(/[\s_\-]/g, '');
    for (const target of keys) {
      const normalizedTarget = target.toLowerCase().replace(/[\s_\-]/g, '');
      if (normalizedK === normalizedTarget) {
        return String(row[k] || '').trim();
      }
    }
  }
  return '';
}

export function parseEquipmentWorkbook(workbook: XLSX.WorkBook): EquipmentExcel[] {
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet);

  const equipments: EquipmentExcel[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const row: any = rawRows[i];

    const id = getFieldValue(row, ['id', 'كود الجهاز', 'كود الجهاز (ID)', 'الرمز', 'الكود', 'كود']);
    const nameAr = getFieldValue(row, ['nameAr', 'الاسم بالعربية', 'الاسم عربي', 'اسم عربي', 'الاسم بالعربي']);
    const nameEn = getFieldValue(row, ['nameEn', 'الاسم بالإنجليزية', 'الاسم انجليزي', 'اسم انجليزي', 'الاسم بالانجليزي']);
    
    // Skip if there's no arabic name or English name
    if (!nameAr && !nameEn) continue;

    const categoryRaw = getFieldValue(row, ['category', 'التصنيف', 'الفئة', 'القسم']).toLowerCase();
    let category: 'espresso' | 'grinder' | 'water' | 'cooling' = 'espresso';
    if (categoryRaw.includes('grind') || categoryRaw.includes('مطحن')) {
      category = 'grinder';
    } else if (categoryRaw.includes('water') || categoryRaw.includes('ماء') || categoryRaw.includes('تصفية')) {
      category = 'water';
    } else if (categoryRaw.includes('cool') || categoryRaw.includes('تبريد') || categoryRaw.includes('ثلج')) {
      category = 'cooling';
    }

    const iconRaw = getFieldValue(row, ['icon', 'الأيقونة', 'الايقونة', 'شعار']).toLowerCase();
    let icon = 'coffee';
    if (iconRaw.includes('setting') || iconRaw.includes('ترس')) {
      icon = 'settings';
    } else if (iconRaw.includes('wrench') || iconRaw.includes('صيانة') || iconRaw.includes('مفتاح')) {
      icon = 'wrench';
    } else if (iconRaw.includes('power') || iconRaw.includes('تشغيل') || iconRaw.includes('طاقة')) {
      icon = 'power';
    }

    const model = getFieldValue(row, ['model', 'الموديل', 'نوع الآلة', 'طراز الأدوات', 'الطراز']);

    // Startup steps (1 to 5)
    const startupSteps: { step: number; textAr: string; textEn: string }[] = [];
    let startStepCounter = 1;
    for (let sIdx = 1; sIdx <= 5; sIdx++) {
      const textAr = getFieldValue(row, [`خطوة التشغيل ${sIdx} - عربي`, `خطوة التشغيل ${sIdx}-عربي`, `startup_step_${sIdx}_ar`]);
      const textEn = getFieldValue(row, [`خطوة التشغيل ${sIdx} - إنجليزي`, `خطوة التشغيل ${sIdx}-إنجليزي`, `startup_step_${sIdx}_en`]);
      if (textAr || textEn) {
        startupSteps.push({
          step: startStepCounter++,
          textAr: textAr || textEn || '',
          textEn: textEn || textAr || ''
        });
      }
    }

    // Cleaning steps (1 to 5)
    const cleaningSteps: { step: number; textAr: string; textEn: string; duration: string; chemical?: string }[] = [];
    let cleanStepCounter = 1;
    for (let cIdx = 1; cIdx <= 5; cIdx++) {
      const textAr = getFieldValue(row, [`خطوة التنظيف ${cIdx} - عربي`, `خطوة التنظيف ${cIdx}-عربي`, `cleaning_step_${cIdx}_ar`]);
      const textEn = getFieldValue(row, [`خطوة التنظيف ${cIdx} - إنجليزي`, `خطوة التنظيف ${cIdx}-إنجليزي`, `cleaning_step_${cIdx}_en`]);
      const duration = getFieldValue(row, [`خطوة التنظيف ${cIdx} - المدة`, `خطوة التنظيف ${cIdx}-المدة`, `cleaning_step_${cIdx}_duration`]) || 'دقيقة';
      const chemical = getFieldValue(row, [`خطوة التنظيف ${cIdx} - نوع المنظف`, `خطوة التنظيف ${cIdx}-نوع المنظف`, `cleaning_step_${cIdx}_chemical`]);
      if (textAr || textEn) {
        cleaningSteps.push({
          step: cleanStepCounter++,
          textAr: textAr || textEn || '',
          textEn: textEn || textAr || '',
          duration,
          chemical: chemical || undefined
        });
      }
    }

    // Maintenance logs/tasks (1 to 5 for each category)
    const daily: string[] = [];
    for (let mIdx = 1; mIdx <= 5; mIdx++) {
      const task = getFieldValue(row, [`صيانة يومية ${mIdx}`, `صيانة_يومية_${mIdx}`]);
      if (task) daily.push(task);
    }
    const weekly: string[] = [];
    for (let mIdx = 1; mIdx <= 5; mIdx++) {
      const task = getFieldValue(row, [`صيانة أسبوعية ${mIdx}`, `صيانة_أسبوعية_${mIdx}`]);
      if (task) weekly.push(task);
    }
    const monthly: string[] = [];
    for (let mIdx = 1; mIdx <= 5; mIdx++) {
      const task = getFieldValue(row, [`صيانة شهرية ${mIdx}`, `صيانة_شهرية_${mIdx}`]);
      if (task) monthly.push(task);
    }
    const semiAnnual: string[] = [];
    for (let mIdx = 1; mIdx <= 5; mIdx++) {
      const task = getFieldValue(row, [`صيانة نصف سنوية ${mIdx}`, `صيانة_نصف_سنوية_${mIdx}`]);
      if (task) semiAnnual.push(task);
    }

    // Troubleshooting (1 to 3)
    const troubleshooting: { symptom: string; cause: string; solution: string }[] = [];
    for (let tIdx = 1; tIdx <= 3; tIdx++) {
      const symptom = getFieldValue(row, [`المشكلة ${tIdx}`, `سيمبتوم ${tIdx}`, `symptom_${tIdx}`]);
      const cause = getFieldValue(row, [`السبب ${tIdx}`, `cause_${tIdx}`]);
      const solution = getFieldValue(row, [`الحل المقترح ${tIdx}`, `solution_${tIdx}`]);
      if (symptom) {
        troubleshooting.push({
          symptom,
          cause: cause || 'غير محدد',
          solution: solution || 'يرجى مراجعة فني الصيانة'
        });
      }
    }

    equipments.push({
      id: id || `eq-${Date.now()}-${i}`,
      nameAr: nameAr || 'آلة جديدة',
      nameEn: nameEn || 'New Equipment',
      category,
      icon,
      model: model || 'N/A',
      startupSteps,
      cleaningSteps,
      maintenanceIntervals: {
        dailyCount: daily.length,
        daily,
        weekly,
        monthly,
        semiAnnual
      },
      troubleshooting
    });
  }

  return equipments;
}

export function parseEquipmentExcelFile(file: File): Promise<EquipmentExcel[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const parsed = parseEquipmentWorkbook(workbook);
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

export function downloadEquipmentExcelTemplate(sampleEquipments: EquipmentExcel[]): void {
  // Define layout headers
  const headers = [
    'كود الجهاز', 'الاسم بالعربية', 'الاسم بالإنجليزية', 'التصنيف', 'الأيقونة', 'الموديل'
  ];

  // Startup tasks
  for (let i = 1; i <= 5; i++) {
    headers.push(`خطوة التشغيل ${i} - عربي`);
    headers.push(`خطوة التشغيل ${i} - إنجليزي`);
  }

  // Cleaning tasks
  for (let i = 1; i <= 5; i++) {
    headers.push(`خطوة التنظيف ${i} - عربي`);
    headers.push(`خطوة التنظيف ${i} - إنجليزي`);
    headers.push(`خطوة التنظيف ${i} - المدة`);
    headers.push(`خطوة التنظيف ${i} - نوع المنظف`);
  }

  // Maintenance intervals
  for (let i = 1; i <= 5; i++) headers.push(`صيانة يومية ${i}`);
  for (let i = 1; i <= 5; i++) headers.push(`صيانة أسبوعية ${i}`);
  for (let i = 1; i <= 5; i++) headers.push(`صيانة شهرية ${i}`);
  for (let i = 1; i <= 5; i++) headers.push(`صيانة نصف سنوية ${i}`);

  // Troubleshooting
  for (let i = 1; i <= 3; i++) {
    headers.push(`المشكلة ${i}`);
    headers.push(`السبب ${i}`);
    headers.push(`الحل المقترح ${i}`);
  }

  const dataRows = sampleEquipments.map(eq => {
    const row: any = {
      'كود الجهاز': eq.id,
      'الاسم بالعربية': eq.nameAr,
      'الاسم بالإنجليزية': eq.nameEn,
      'التصنيف': eq.category,
      'الأيقونة': eq.icon,
      'الموديل': eq.model,
    };

    // Fill startup steps
    for (let i = 0; i < 5; i++) {
      const step = eq.startupSteps[i];
      row[`خطوة التشغيل ${i + 1} - عربي`] = step ? step.textAr : '';
      row[`خطوة التشغيل ${i + 1} - إنجليزي`] = step ? step.textEn : '';
    }

    // Fill cleaning steps
    for (let i = 0; i < 5; i++) {
      const step = eq.cleaningSteps[i];
      row[`خطوة التنظيف ${i + 1} - عربي`] = step ? step.textAr : '';
      row[`خطوة التنظيف ${i + 1} - إنجليزي`] = step ? step.textEn : '';
      row[`خطوة التنظيف ${i + 1} - المدة`] = step ? step.duration : '';
      row[`خطوة التنظيف ${i + 1} - نوع المنظف`] = step ? (step.chemical || '') : '';
    }

    // Fill intervals
    for (let i = 0; i < 5; i++) {
      row[`صيانة يومية ${i + 1}`] = eq.maintenanceIntervals.daily[i] || '';
      row[`صيانة أسبوعية ${i + 1}`] = eq.maintenanceIntervals.weekly[i] || '';
      row[`صيانة شهرية ${i + 1}`] = eq.maintenanceIntervals.monthly[i] || '';
      row[`صيانة نصف سنوية ${i + 1}`] = eq.maintenanceIntervals.semiAnnual[i] || '';
    }

    // Fill troubleshooting
    for (let i = 0; i < 3; i++) {
      const item = eq.troubleshooting[i];
      row[`المشكلة ${i + 1}`] = item ? item.symptom : '';
      row[`السبب ${i + 1}`] = item ? item.cause : '';
      row[`الحل المقترح ${i + 1}`] = item ? item.solution : '';
    }

    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(dataRows, { header: headers });
  worksheet['!views'] = [{ RTL: true }];

  const colWidths = headers.map(header => ({
    wch: Math.max(header.length + 3, 14)
  }));
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'معدات وأجهزة ڤولتا');

  XLSX.writeFile(workbook, 'قالب_صيانة_وتشغيل_معدات_ڤولتا.xlsx');
}

/**
 * -------------------------------------------------------------
 * Maintenance Card / Maintenance Log Excel Import & Export
 * -------------------------------------------------------------
 */

export interface MaintenanceLogExcel {
  id: string;
  equipmentId: string;
  equipmentName: string;
  type: 'تنظيف يومي' | 'صيانة دورية' | 'إصلاح عطل' | 'تغيير قطع غيار';
  technician: string;
  notes: string;
  date: string;
}

export function parseMaintenanceLogWorkbook(workbook: XLSX.WorkBook, equipmentList: any[]): MaintenanceLogExcel[] {
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet);

  const parsedLogs: MaintenanceLogExcel[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const row: any = rawRows[i];

    const eqIdentifier = getFieldValue(row, ['كود الجهاز أو الاسم', 'كود الجهاز أو اسم الجهاز', 'الجهاز', 'اسم الجهاز', 'كود الجهاز', 'equipment', 'equipmentId', 'equipmentName']);
    const typeRaw = getFieldValue(row, ['نوع الإجراء', 'نوع الصيانة', 'نوع الإجراء المتبع', 'نوع الإجراء (تنظيف يومي / صيانة دورية / إصلاح عطل / تغيير قطع غيار)', 'type', 'logType']);
    const technician = getFieldValue(row, ['الفني المسؤول', 'اسم الفني', 'باريستا', 'technician', 'operator']);
    const notes = getFieldValue(row, ['ملاحظات وتفاصيل فنية', 'الملاحظات', 'التفاصيل', 'notes', 'description']);
    const dateRaw = getFieldValue(row, ['التاريخ', 'التاريخ (اختياري)', 'تاريخ', 'تاريخ الصيانة', 'date']);

    // Skip if basically empty
    if (!eqIdentifier && !notes && !technician) continue;

    // Resolve equipment
    let equipmentId = '';
    let equipmentName = eqIdentifier || 'جهاز غير محدد';

    const foundEq = equipmentList.find(e => 
      e.id.toLowerCase() === eqIdentifier.toLowerCase() || 
      e.nameAr.toLowerCase().includes(eqIdentifier.toLowerCase()) || 
      e.nameEn.toLowerCase().includes(eqIdentifier.toLowerCase())
    );

    if (foundEq) {
      equipmentId = foundEq.id;
      equipmentName = foundEq.nameAr;
    } else {
      // Create a fallback id based on name
      equipmentId = `eq-custom-${eqIdentifier.replace(/\s+/g, '-').toLowerCase()}`;
    }

    // Resolve type
    let type: 'تنظيف يومي' | 'صيانة دورية' | 'إصلاح عطل' | 'تغيير قطع غيار' = 'صيانة دورية';
    const typeLower = typeRaw.toLowerCase();
    if (typeLower.includes('تنظيف') || typeLower.includes('يومي') || typeLower.includes('clean') || typeLower.includes('daily')) {
      type = 'تنظيف يومي';
    } else if (typeLower.includes('إصلاح') || typeLower.includes('عطل') || typeLower.includes('طارئ') || typeLower.includes('repair') || typeLower.includes('trouble')) {
      type = 'إصلاح عطل';
    } else if (typeLower.includes('غيار') || typeLower.includes('قطع') || typeLower.includes('تبديل') || typeLower.includes('part')) {
      type = 'تغيير قطع غيار';
    }

    // Default Arabic formatted date if empty
    const date = dateRaw || new Date().toLocaleDateString('ar-SA', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    parsedLogs.push({
      id: `log-${Date.now()}-${i}`,
      equipmentId,
      equipmentName,
      type,
      technician: technician || 'فني صيانة مجهول',
      notes: notes || 'تمت أعمال الصيانة اللازمة بنجاح',
      date
    });
  }

  return parsedLogs;
}

export function parseMaintenanceLogFile(file: File, equipmentList: any[]): Promise<MaintenanceLogExcel[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const parsed = parseMaintenanceLogWorkbook(workbook, equipmentList);
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

export function downloadMaintenanceLogTemplate(currentLogs: any[], equipmentList: any[]): void {
  const headers = [
    'كود الجهاز أو الاسم',
    'نوع الإجراء (تنظيف يومي / صيانة دورية / إصلاح عطل / تغيير قطع غيار)',
    'الفني المسؤول',
    'ملاحظات وتفاصيل فنية',
    'التاريخ (اختياري)'
  ];

  let dataRows: any[] = [];
  if (currentLogs && currentLogs.length > 0) {
    dataRows = currentLogs.map(log => ({
      'كود الجهاز أو الاسم': log.equipmentId || log.equipmentName,
      'نوع الإجراء (تنظيف يومي / صيانة دورية / إصلاح عطل / تغيير قطع غيار)': log.type,
      'الفني المسؤول': log.technician,
      'ملاحظات وتفاصيل فنية': log.notes,
      'التاريخ (اختياري)': log.date
    }));
  } else {
    // Generate helpful samples with existing equipment
    dataRows = equipmentList.map(eq => ({
      'كود الجهاز أو الاسم': eq.id,
      'نوع الإجراء (تنظيف يومي / صيانة دورية / إصلاح عطل / تغيير قطع غيار)': 'صيانة دورية',
      'الفني المسؤول': 'فني صيانة ڤولتا المعتمد',
      'ملاحظات وتفاصيل فنية': `إجراء الفحص الدوري الشامل لـ ${eq.nameAr} والتأكد من الضغط والمكونات الداخلية.`,
      'التاريخ (اختياري)': new Date().toLocaleDateString('ar-SA')
    }));
  }

  const worksheet = XLSX.utils.json_to_sheet(dataRows, { header: headers });
  worksheet['!views'] = [{ RTL: true }];

  // Column widths
  const colWidths = headers.map(header => ({
    wch: Math.max(header.length + 3, 24)
  }));
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'كروت الصيانة');

  // Second Sheet: Reference list of available equipment in the system
  const eqHeaders = ['كود الجهاز (للاستخدام بالعمود الأول)', 'اسم الجهاز بالكامل', 'الموديل والسلسلة', 'فئة الجهاز'];
  const eqRows = equipmentList.map(eq => ({
    'كود الجهاز (للاستخدام بالعمود الأول)': eq.id,
    'اسم الجهاز بالكامل': eq.nameAr,
    'الموديل والسلسلة': eq.model,
    'فئة الجهاز': eq.category === 'espresso' ? 'ماكينة إسبريسو' :
                 eq.category === 'grinder' ? 'مطحنة إسبريسو' :
                 eq.category === 'water' ? 'فلتر ومحطة تحلية' : 'جهاز تبريد وتثليج'
  }));

  const eqWorksheet = XLSX.utils.json_to_sheet(eqRows, { header: eqHeaders });
  eqWorksheet['!views'] = [{ RTL: true }];
  eqWorksheet['!cols'] = eqHeaders.map(h => ({ wch: Math.max(h.length + 3, 20) }));
  XLSX.utils.book_append_sheet(workbook, eqWorksheet, 'دليل الأجهزة المتاحة');

  XLSX.writeFile(workbook, 'قالب_كروت_صيانة_الأجهزة_ڤولتا.xlsx');
}

