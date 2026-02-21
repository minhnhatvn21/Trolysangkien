import React, { useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FileText, RotateCcw, CheckCircle } from 'lucide-react';
import { SKKNInputData } from '../types';

interface SKKNResultProps {
  content: string;
  data: SKKNInputData;
  onReset: () => void;
}

const SKKNResult: React.FC<SKKNResultProps> = ({ content, data, onReset }) => {
  const contentRef = useRef<HTMLDivElement>(null);

  // Parse Markdown headers for Preview TOC
  const tocItems = content.split('\n')
    .filter(line => line.trim().startsWith('#'))
    .map(line => {
      const levelMatch = line.match(/^#+/);
      const level = levelMatch ? levelMatch[0].length : 1;
      const text = line.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
      return { level, text };
    });

  const handleDownload = () => {
    if (!contentRef.current) return;

    // 1. HTML Trang Bìa
    const coverHtml = `
      <div class="SectionCover" style="text-align: center; margin-bottom: 0;">
        <p style="font-size: 14pt; margin: 0; line-height: 1.5; font-family: 'Times New Roman', serif;">UBND ${data.thanh_pho ? data.thanh_pho.toUpperCase().replace('THÀNH PHỐ', '').replace('TỈNH', '').trim() : '...'}</p>
        <p style="font-size: 14pt; margin: 0; font-weight: bold; line-height: 1.5; font-family: 'Times New Roman', serif;">SỞ GIÁO DỤC VÀ ĐÀO TẠO</p>
        <p style="font-size: 14pt; margin: 0; font-weight: bold; line-height: 1.5; font-family: 'Times New Roman', serif;">TRƯỜNG ${data.don_vi_cong_tac ? data.don_vi_cong_tac.toUpperCase() : '...'}</p>
        <p style="margin-bottom: 60pt; margin-top: 0; line-height: 1.5; font-family: 'Times New Roman', serif;">******************</p>
        
        <p style="font-size: 26pt; font-weight: bold; margin-top: 40pt; margin-bottom: 20pt; line-height: 1.5; font-family: 'Times New Roman', serif;">SÁNG KIẾN</p>
        
        <div style="border: 3px double windowtext; padding: 20px; margin: 10px 20px;">
          <p style="font-size: 18pt; font-weight: bold; text-transform: uppercase; margin: 0; line-height: 1.5; font-family: 'Times New Roman', serif;">${data.ten_skkn}</p>
        </div>

        <br /><br /><br /><br /><br />
        
        <table align="center" style="width: 100%; font-size: 14pt; border: none; margin-bottom: 0; font-family: 'Times New Roman', serif;">
          <tr>
            <td style="text-align: left; font-weight: bold; width: 40%; border: none; padding: 5px;">Lĩnh vực/Môn:</td>
            <td style="text-align: left; border: none; padding: 5px;">${data.mon_hoc}</td>
          </tr>
          <tr>
            <td style="text-align: left; font-weight: bold; border: none; padding: 5px;">Tác giả:</td>
            <td style="text-align: left; border: none; padding: 5px;">${data.tac_gia}</td>
          </tr>
          <tr>
            <td style="text-align: left; font-weight: bold; border: none; padding: 5px;">Chức vụ:</td>
            <td style="text-align: left; border: none; padding: 5px;">${data.chuc_vu}</td>
          </tr>
        </table>

        <br /><br /><br /><br /><br /><br />
        
        <p style="font-size: 14pt; margin: 0; line-height: 1.5; font-family: 'Times New Roman', serif;">${data.thanh_pho.replace('Thành phố', '').replace('Tỉnh', '').trim()}, Năm học ${data.nam_hoc}</p>
      </div>
      
      <br clear=all style='mso-special-character:line-break;page-break-before:always'>
    `;

    // 2. HTML Mục lục (Word Field Code) - Level 1-2
    const tocHtml = `
      <div class="SectionTOC">
        <p style="text-align:center; font-size:16pt; font-weight:bold; margin-bottom: 12pt; margin-top: 0pt; line-height: 1.5; font-family: 'Times New Roman', serif;">MỤC LỤC</p>
        <p class=MsoToc1 style="margin: 0pt; line-height: 1.5; font-family: 'Times New Roman', serif;">
          <span style='mso-element:field-begin'></span> TOC \\o "1-2" \\h \\z \\u <span style='mso-element:field-end'></span>
        </p>
      </div>
      <br clear=all style='mso-special-character:line-break;page-break-before:always'>
    `;

    // 3. Nội dung chính - XỬ LÝ LỖI <br>
    let contentHtml = contentRef.current.innerHTML;
    // Thay thế các biến thể của thẻ br bị escape
    contentHtml = contentHtml.replace(/&lt;br&gt;/gi, '<br/>');
    contentHtml = contentHtml.replace(/&lt;br\/&gt;/gi, '<br/>');
    contentHtml = contentHtml.replace(/&lt;br \/&gt;/gi, '<br/>');

    const fullHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Sáng Kiến</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          /* THIẾT LẬP TRANG IN A4 CHUẨN */
          @page {
            size: 21cm 29.7cm;
            /* Lề: Trên 1.5cm, Dưới 1.5cm, Trái 2.5cm, Phải 1.5cm */
            margin: 1.5cm 1.5cm 1.5cm 2.5cm; 
            mso-page-orientation: portrait;
            mso-footer: f1;
          }
          
          body {
            font-family: 'Times New Roman', serif;
            font-size: 14pt !important;
            line-height: 1.5;
            color: #000000;
            text-align: justify;
          }
          
          /* RESET SPACING */
          p, div, span, li, td { 
            margin-top: 0pt; 
            margin-bottom: 0pt; 
            font-size: 14pt !important; 
            font-family: 'Times New Roman', serif;
            line-height: 1.5;
          }

          /* THỤT ĐẦU DÒNG ĐOẠN VĂN */
          p {
            text-indent: 1.27cm; /* Thụt đầu dòng chuẩn */
            margin-bottom: 6pt; /* Khoảng cách giữa các đoạn */
          }
          
          /* HEADING 1 - NGẮT TRANG */
          h1 { 
            font-size: 16pt !important; 
            font-weight: bold; 
            text-transform: uppercase; 
            text-align: center; 
            margin-top: 12pt; 
            margin-bottom: 12pt;
            page-break-before: always; 
            text-indent: 0;
            font-family: 'Times New Roman', serif;
          }

          /* HEADING 2 */
          h2 { 
            font-size: 14pt !important; 
            font-weight: bold; 
            margin-top: 12pt; 
            margin-bottom: 6pt; 
            text-indent: 0;
            font-family: 'Times New Roman', serif;
          }

          /* HEADING 3 */
          h3 { 
            font-size: 14pt !important; 
            font-weight: bold; 
            font-style: italic; 
            margin-top: 6pt; 
            margin-bottom: 0pt; 
            text-indent: 0;
            font-family: 'Times New Roman', serif;
          }
          
          /* TABLE */
          table {
            border-collapse: collapse;
            width: 100%;
            margin-top: 6pt;
            margin-bottom: 6pt;
            border: 1px solid windowtext;
          }
          th, td {
            border: 1px solid windowtext;
            padding: 5px;
            text-align: left;
            vertical-align: top;
            text-indent: 0; /* Không thụt đầu dòng trong bảng */
          }
          tr {
            page-break-inside: avoid;
          }
          
          /* FOOTER */
          div.f1 { margin-bottom: 0cm; }
          p.MsoFooter { margin: 0cm; text-align: center; font-size: 12pt !important; text-indent: 0; }
        </style>
      </head>
      <body>
        ${coverHtml}
        ${tocHtml}
        <div class="SectionContent">
          ${contentHtml}
        </div>
        
        <div style='mso-element:footer' id=f1>
          <p class=MsoFooter align=center style='text-align:center'>
            <span style='mso-field-code:" PAGE "'></span>
          </p>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    
    const element = document.createElement("a");
    element.href = url;
    element.download = `SangKien_${data.tac_gia.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
  };

  // Preview Style (mô phỏng A4)
  const paperPadding = "pt-[1.5cm] pr-[1.5cm] pb-[1.5cm] pl-[2.5cm]";

  return (
    <div className="flex flex-col h-full animate-in fade-in zoom-in-95 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 px-2 gap-4">
         <div>
           <h2 className="text-2xl font-bold text-emerald-900 flex items-center gap-2">
             <CheckCircle className="w-6 h-6 text-emerald-500" />
             Hoàn tất Sáng Kiến
           </h2>
           <p className="text-slate-500 text-sm">Đã xử lý xong. Tải file Word để có định dạng chuẩn nhất.</p>
         </div>
         
         <div className="flex gap-3">
            <button 
              onClick={handleDownload}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-full text-sm font-bold shadow-lg shadow-emerald-200 transition-all transform hover:-translate-y-0.5"
            >
              <FileText className="w-4 h-4" />
              Xuất File Word
            </button>
            
            <button 
              onClick={onReset}
              className="flex items-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-full text-sm font-semibold shadow-sm transition-all hover:border-slate-300"
            >
              <RotateCcw className="w-4 h-4" />
              Làm lại
            </button>
         </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-200/50 backdrop-blur-sm rounded-2xl p-4 md:p-8 custom-scrollbar border border-slate-200/50 shadow-inner flex flex-col items-center gap-8">
        
        {/* PREVIEW: NỘI DUNG */}
        <div className={`bg-white shadow-xl w-[210mm] min-h-[297mm] ${paperPadding} mx-auto rounded-sm shrink-0 relative`}>
             <div 
               ref={contentRef}
               className="prose max-w-none font-serif text-justify text-black"
             >
               <style>{`
                 /* CSS Preview */
                 .prose h1 { font-size: 16pt; font-weight: bold; text-align: center; text-transform: uppercase; margin-top: 12pt; margin-bottom: 12pt; font-family: "Times New Roman"; color: #000; line-height: 1.5; page-break-before: always; }
                 .prose h2 { font-size: 14pt; font-weight: bold; margin-top: 12pt; margin-bottom: 6pt; font-family: "Times New Roman"; color: #000; line-height: 1.5; }
                 .prose h3 { font-size: 14pt; font-weight: bold; font-style: italic; margin-top: 6pt; margin-bottom: 0; font-family: "Times New Roman"; color: #000; line-height: 1.5; }
                 .prose p { margin-top: 0; margin-bottom: 6pt; font-size: 14pt; line-height: 1.5; font-family: "Times New Roman"; color: #000; text-indent: 1.27cm; }
                 .prose ul, .prose ol { margin-top: 0; margin-bottom: 6pt; font-size: 14pt; font-family: "Times New Roman"; color: #000; line-height: 1.5; }
                 .prose table { width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 14pt; font-family: "Times New Roman"; }
                 .prose th, .prose td { border: 1px solid black; padding: 5px; line-height: 1.5; text-indent: 0; }
                 .prose th { background-color: #f3f4f6; text-align: center; font-weight: bold; }
               `}</style>
               
               <ReactMarkdown 
                 remarkPlugins={[remarkGfm]}
               >
                 {content}
               </ReactMarkdown>
             </div>
        </div>
      </div>
    </div>
  );
};

export default SKKNResult;