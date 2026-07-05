import * as XLSX from 'xlsx';
import { Recipe, Ingredient } from '../types';

/**
 * Flexible property mapper that finds standard excel fields by matching
 * lowercase names or space/underscore stripped versions.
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

export function parseExcelWorkbook(workbook: XLSX.WorkBook): Recipe[] {
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet);

  const recipes: Recipe[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const row: any = rawRows[i];

    // Extract basic fields
    const productName = getFieldValue(row, ['Product Name', 'ProductName', 'Name', 'Product', 'اسم المنتج', 'اسم المنتج بالانجليزي', 'الإسم بالإنجليزية', 'الاسم بالانجليزي']);
    const recipeCode = getFieldValue(row, ['Recipe Code', 'RecipeCode', 'Code', 'ID', 'كود الوصفة', 'رمز الوصفة', 'كود', 'الرمز', 'الكود']);
    
    // Skip row if there is no name or code to prevent trash data
    if (!productName && !recipeCode) continue;

    const arabicName = getFieldValue(row, ['Arabic Name', 'ArabicName', 'Arabic', 'الاسم بالعربي', 'الاسم العربية', 'اسم المنتج بالعربي', 'الإسم بالعربية']);
    const category = getFieldValue(row, ['Category', 'التصنيف', 'الفئة', 'القسم']);
    const imageName = getFieldValue(row, ['Image', 'ImageName', 'FileName', 'الصورة', 'اسم الصورة', 'صورة']);
    const version = getFieldValue(row, ['Version', 'رقم الإصدار', 'الإصدار', 'اصدار']) || '1.0';
    const lastUpdated = getFieldValue(row, ['Last Updated', 'LastUpdated', 'Date', 'تاريخ التحديث', 'التحديث', 'تاريخ']) || new Date().toISOString().split('T')[0];

    // Extract Ingredients (up to 20)
    const ingredients: Ingredient[] = [];
    for (let ingIdx = 1; ingIdx <= 20; ingIdx++) {
      const nameKey = `Ingredient ${ingIdx} Name`;
      const qtyKey = `Ingredient ${ingIdx} Qty`;

      const ingName = getFieldValue(row, [
        nameKey, 
        `Ingredient${ingIdx}Name`, 
        `Ing ${ingIdx} Name`, 
        `المكون ${ingIdx} الاسم`, 
        `المكون ${ingIdx}`, 
        `اسم المكون ${ingIdx}`
      ]);
      const ingQty = getFieldValue(row, [
        qtyKey, 
        `Ingredient${ingIdx}Qty`, 
        `Ingredient${ingIdx}Quantity`, 
        `Ing ${ingIdx} Qty`, 
        `المكون ${ingIdx} الكمية`, 
        `كمية المكون ${ingIdx}`, 
        `الكمية ${ingIdx}`
      ]);

      if (ingName) {
        ingredients.push({
          name: ingName,
          qty: ingQty || ''
        });
      }
    }

    // Extract Steps (up to 24)
    const steps: string[] = [];
    for (let stepIdx = 1; stepIdx <= 24; stepIdx++) {
      const stepValue = getFieldValue(row, [
        `Step ${stepIdx}`, 
        `Step${stepIdx}`, 
        `Instruction ${stepIdx}`, 
        `الخطوة ${stepIdx}`, 
        `خطوة ${stepIdx}`, 
        `طريقة التحضير ${stepIdx}`
      ]);
      if (stepValue) {
        steps.push(stepValue);
      }
    }

    // Extract Storage Instructions (up to 4)
    const storage: string[] = [];
    for (let storeIdx = 1; storeIdx <= 4; storeIdx++) {
      const storageValue = getFieldValue(row, [
        `Storage ${storeIdx}`, 
        `Storage${storeIdx}`, 
        `تعليمات التخزين ${storeIdx}`, 
        `تخزين ${storeIdx}`, 
        `التخزين ${storeIdx}`
      ]);
      if (storageValue) {
        storage.push(storageValue);
      }
    }

    // Extract Serving Instructions (up to 4)
    const serving: string[] = [];
    for (let serveIdx = 1; serveIdx <= 4; serveIdx++) {
      const servingValue = getFieldValue(row, [
        `Serving ${serveIdx}`, 
        `Serving${serveIdx}`, 
        `تعليمات التقديم ${serveIdx}`, 
        `التقديم ${serveIdx}`, 
        `طريقة التقديم ${serveIdx}`
      ]);
      if (servingValue) {
        serving.push(servingValue);
      }
    }

    recipes.push({
      id: recipeCode || `recipe-${i}`,
      productName: productName || 'Unnamed Recipe',
      arabicName: arabicName,
      recipeCode: recipeCode || `VL-${i + 100}`,
      category: category || 'General',
      imageName: imageName,
      ingredients,
      steps,
      storage,
      serving,
      version,
      lastUpdated
    });
  }

  return recipes;
}

/**
 * Parses anuploaded Excel (.xlsx) file into Recipe structures.
 */
export function parseExcelFile(file: File): Promise<Recipe[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const parsedRecipes = parseExcelWorkbook(workbook);
        resolve(parsedRecipes);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Generates an Excel Template sheet populate with current sample recipes
 * and triggers a client-side browser file download.
 */
export function downloadSampleExcel(sampleRecipes: Recipe[]): void {
  // Build headers in Arabic
  const headers = [
    'اسم المنتج بالتفصيل (الإنجليزي)', 'الاسم بالعربي', 'كود الوصفة', 'التصنيف', 'اسم الصورة'
  ];

  // Ingredients 1 to 20 in Arabic
  for (let i = 1; i <= 20; i++) {
    headers.push(`المكون ${i} الاسم`);
    headers.push(`المكون ${i} الكمية`);
  }

  // Steps 1 to 24 in Arabic
  for (let i = 1; i <= 24; i++) {
    headers.push(`الخطوة ${i}`);
  }

  // Storage 1 to 4 in Arabic
  for (let i = 1; i <= 4; i++) {
    headers.push(`تعليمات التخزين ${i}`);
  }

  // Serving 1 to 4 in Arabic
  for (let i = 1; i <= 4; i++) {
    headers.push(`تعليمات التقديم ${i}`);
  }

  headers.push('رقم الإصدار');
  headers.push('تاريخ التحديث');

  // Map recipes to rows matching exactly the headers
  const dataRows = sampleRecipes.map(recipe => {
    const row: any = {
      'اسم المنتج بالتفصيل (الإنجليزي)': recipe.productName,
      'الاسم بالعربي': recipe.arabicName || '',
      'كود الوصفة': recipe.recipeCode,
      'التصنيف': recipe.category || '',
      'اسم الصورة': recipe.imageName || '',
    };

    // Fill ingredients
    for (let i = 0; i < 20; i++) {
      const ing = recipe.ingredients[i];
      row[`المكون ${i + 1} الاسم`] = ing ? ing.name : '';
      row[`المكون ${i + 1} الكمية`] = ing ? ing.qty : '';
    }

    // Fill steps
    for (let i = 0; i < 24; i++) {
      row[`الخطوة ${i + 1}`] = recipe.steps[i] || '';
    }

    // Fill storage
    for (let i = 0; i < 4; i++) {
      row[`تعليمات التخزين ${i + 1}`] = recipe.storage[i] || '';
    }

    // Fill serving
    for (let i = 0; i < 4; i++) {
      row[`تعليمات التقديم ${i + 1}`] = recipe.serving[i] || '';
    }

    row['رقم الإصدار'] = recipe.version || '1.0';
    row['تاريخ التحديث'] = recipe.lastUpdated || '';

    return row;
  });

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(dataRows, { header: headers });

  // Right-to-Left sheet formatting layout so it opens beautifully in spreadsheet software
  worksheet['!views'] = [{ RTL: true }];

  // Auto-adjust column widths slightly for usability
  const colWidths = headers.map(header => ({
    wch: Math.max(header.length + 3, 14)
  }));
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'وصفات ڤولتا');

  // Write file
  XLSX.writeFile(workbook, 'قالب_قاعدة_بيانات_وصفات_ڤولتا.xlsx');
}
