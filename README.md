# 📁 File Converter & PDF Toolkit

A simple web application to **convert files**, **reduce file size**, and perform basic **PDF operations** like merging and splitting.  
The app follows a step-by-step flow and focuses on commonly used formats.

---

## ✨ Features

### 🖼 Image Tools
- Convert images (JPG, PNG, WEBP)
- Image → PDF conversion
- Resize images
- Compress images to a target size (example: 200KB)

### 📄 PDF Tools
- Merge multiple PDF files into one
- Split PDF into separate pages or ranges
- Compress PDF files

### ✅ General
- Drag & drop file upload
- Preview files before download
- Rename files before downloading
- Batch file processing
- Clean and responsive UI

---

## 🔄 How It Works

1. Select tool (Image or PDF)
2. Upload one or more files
3. Choose conversion/compression options
4. Enter target size if needed (e.g., 200KB)
5. Rename the output file
6. Download processed files

---

## 🛠 Tech Stack

**Frontend**
- React
- TypeScript
- Tailwind CSS

**Backend**
- Node.js
- Express
- Sharp (Image processing)
- pdf-lib / Ghostscript (PDF operations)

---

## ⚠️ Limitations

- Exact file size is not always guaranteed (especially for PDFs)
- PNG to JPG removes transparency
- Encrypted or password-protected PDFs are not supported
- Proprietary formats (PSD, AI, RAW) are not supported

---

## 🚀 Future Improvements
- PDF page reordering
- Watermark for PDFs
- Audio & video compression
- Offline support

---

## 📜 License
MIT License

---

## 🤝 Contributing
Contributions are welcome.  
Fork the repository and create a pull request.

---
