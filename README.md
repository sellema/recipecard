# VOLTA Recipe Card Generator

A professional, print-ready, high-fidelity offline web-application automation tool designed for **VOLTA Coffee & More**. This platform parses recipes from structured Excel spreadsheets and matches them with product photography folders to render beautiful A4 operating manuals and recipe cards instantly.

## Key Features

1. **Excel-to-Card Automation (.xlsx)**: Parses the recipe database sheet using SheetJS, mappings up to 15 ingredients and 10 preparation steps per recipe automatically.
2. **Double-Resolution Render (300 DPI)**: Captures cards using `html2canvas` at a high-res scale and bundles them with `pdf-lib` to produce extremely crisp, print-ready files.
3. **Smart Image Matching**: Automatically searches your uploaded folder using cascading lookup: `Image Column` ➔ `Recipe ID Code` ➔ `Product Name`. Fallbacks use a polished vector placeholder.
4. **Arabic Calligraphy Support**: Fully supports RTL multilingual rendering (English and Arabic names) natively in the browser's high-definition printing layout.
5. **Print-Ready Tools**: Toggleable professional crop marks and bleed margins, paired with interactive Zoom sliders for detailed previews.
6. **Multi-Format Exports**: 
   - Download current recipe as **High-Res PDF** or **PNG**.
   - Package all compiled cards into a single **Consolidated PDF Book** or individual PDFs within a **ZIP Archive**.
7. **Offline-First Resilience**: Runs 100% locally in your browser. All data stays secure and private inside your machine.

---

## Technical Architecture & File Directory

The project is structured under high-cohesion, modular patterns:

- `/src/types.ts`: Core type interfaces for `Recipe` and `Ingredient` contracts.
- `/src/data/sampleRecipes.ts`: Factory default menu catalog (Iced Volta Latte, Spanish Latte, V60).
- `/src/components/RecipeCardView.tsx`: Core typography and print CSS layout for A4 (`210mm x 297mm`).
- `/src/utils/excelParser.ts`: SheetJS sheet database parses with flexible lower-case column alignment. Includes Excel template download generator.
- `/src/utils/imageMatcher.ts`: Normalization routines to match foldered image files accurately.
- `/src/utils/pdfGenerator.ts`: pdf-lib and JSZip controllers for sequential batch-compilation in secondary frames.
- `/src/App.tsx`: Rich Navy/Yellow dashboard panel, category badges filtering, search state, and progress monitors.

---

## Excel Database Structure Reference

The spreadsheet columns are mapped with generous case-insensitivity:

| Column Name | Spec Type | Details |
| :--- | :--- | :--- |
| **Product Name** | Text (Required) | English name displayed in header (e.g., *Iced VOLTA Latte*) |
| **Arabic Name** | Text | Arabic translation for bilingual titles (RTL aligned) |
| **Recipe Code** | Text | Match key and unique alphanumeric identifier (e.g., *VL012*) |
| **Category** | Text | Mapped to filtering tags (e.g., *Signature Cold Coffee*) |
| **Image** | Link / Filename | Mapped to foldered file name (e.g., *iced_volta_latte.jpg*) |
| **Ingredient 1-15 Name** | Text | Column for each item name (e.g., *Ingredient 1 Name*) |
| **Ingredient 1-15 Qty** | Text | Column for unit quantities (e.g., *Ingredient 1 Qty* |
| **Step 1-10** | Text | Sequential barista instructions |
| **Storage 1-4** | Text | Quality standards and shelf-life instructions |
| **Serving 1-4** | Text | Glassware, garnishes, and serving presentation guidelines |
| **Version** | Version (e.g., `2.1`) | Versioning displayed in footer |
| **Last Updated** | Date (e.g., `2026-06-15`) | Revision dates |

---

## Quick Start Setup & Compilation

### Requirements
- **Node.js**: v18+
- Modern Browser with directory upload support (e.g., Chrome, Edge)

### local Execution
1. Install base dependencies:
   ```bash
   npm install
   ```
2. Feed dev server locally on port 3000:
   ```bash
   npm run dev
   ```
3. Compile a production static build into `/dist`:
   ```bash
   npm run build
   ```

Developed exclusively for **VOLTA Coffee & More** Operations.
