'use client';
import AdminLayout from '@/layout/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type AnalysisResult = {
  id: string;
  url: string;
  status: string;
  performance?: number;
  accessibility?: number;
  bestPractices?: number;
  seo?: number;
  createdAt: string;
  updatedAt: string;
};

export default function AnalysisPage() {
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(8);
  const [previewData, setPreviewData] = useState<{ isOpen: boolean; data: AnalysisResult | null }>({
    isOpen: false,
    data: null,
  });
  const [generatingPDF, setGeneratingPDF] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/analysis');
        const data = await res.json();
        if (data.success) setAnalyses(data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const previewPDF = (analysis: AnalysisResult) => setPreviewData({ isOpen: true, data: analysis });
  const closePreview = () => setPreviewData({ isOpen: false, data: null });

  // صفحه‌بندی
  const totalPages = Math.ceil(analyses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentAnalyses = analyses.slice(startIndex, startIndex + itemsPerPage);

  const getPercentageScore = (score: number | undefined): number | null => {
    if (score === undefined || score === null) return null;
    if (score >= 0 && score <= 1) return Math.round(score * 100);
    if (score >= 0 && score <= 100) return Math.round(score);
    return null;
  };

  const getScoreColor = (score: number | undefined) => {
    const percentage = getPercentageScore(score);
    if (percentage === null) return 'bg-gray-100 text-gray-600';
    if (percentage >= 90) return 'bg-green-100 text-green-800';
    if (percentage >= 70) return 'bg-blue-100 text-blue-800';
    if (percentage >= 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('fa-IR');

  const MetricBadge = ({ score, label }: { score?: number; label: string }) => {
    const percentage = getPercentageScore(score);
    return (
      <div className="flex flex-col items-center space-y-1">
        <div className={`px-3 py-2 rounded-lg font-bold text-center min-w-16 ${getScoreColor(score)}`}>
          {percentage !== null ? percentage : '-'}
        </div>
        <span className="text-xs text-gray-600">{label}</span>
      </div>
    );
  };

  const Pagination = () => {
    const pageNumbers = [];
    const maxPageNumbers = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPageNumbers / 2));
    let endPage = Math.min(totalPages, startPage + maxPageNumbers - 1);
    if (endPage - startPage + 1 < maxPageNumbers) {
      startPage = Math.max(1, endPage - maxPageNumbers + 1);
    }
    for (let i = startPage; i <= endPage; i++) pageNumbers.push(i);

    return (
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
        <div className="text-sm text-gray-700">
          نمایش {startIndex + 1} تا {Math.min(startIndex + itemsPerPage, analyses.length)} از {analyses.length} نتیجه
        </div>
        <div className="flex space-x-1 rtl:space-x-reverse">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              currentPage === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            قبلی
          </button>
          {pageNumbers.map((n) => (
            <button
              key={n}
              onClick={() => setCurrentPage(n)}
              className={`px-3 py-1 rounded-md text-sm font-medium ${
                currentPage === n ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              currentPage === totalPages
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            بعدی
          </button>
        </div>
      </div>
    );
  };

  // تابع برای تولید PDF با طراحی زیبا
  const generateBeautifulPDF = async (analysis: AnalysisResult) => {
    setGeneratingPDF(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      // صفحه اول - کاور
      pdf.setFillColor(79, 70, 229);
      pdf.rect(0, 0, 210, 297, 'F');
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(32);
      pdf.text('گزارش تحلیل وبسایت', 105, 100, { align: 'center' });
      
      pdf.setFontSize(18);
      pdf.text(analysis.url, 105, 130, { align: 'center', maxWidth: 180 });
      
      pdf.setFontSize(14);
      pdf.text(`تاریخ تولید: ${new Date().toLocaleDateString('fa-IR')}`, 105, 160, { align: 'center' });
      
      pdf.addPage();

      // صفحه دوم - خلاصه اجرایی
      pdf.setFillColor(248, 250, 252);
      pdf.rect(0, 0, 210, 297, 'F');
      
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(20);
      pdf.text('خلاصه اجرایی', 20, 30);
      
      pdf.setDrawColor(79, 70, 229);
      pdf.setLineWidth(1);
      pdf.line(20, 35, 190, 35);
      
      // اطلاعات کلی
      pdf.setFontSize(12);
      pdf.text(`آدرس وبسایت: ${analysis.url}`, 20, 60);
      pdf.text(`وضعیت تحلیل: ${analysis.status === 'completed' ? 'تکمیل شده' : analysis.status}`, 20, 75);
      pdf.text(`تاریخ تحلیل: ${formatDate(analysis.updatedAt)}`, 20, 90);
      
      // متریک‌ها
      pdf.setFontSize(16);
      pdf.text('نتایج متریک‌ها', 20, 120);
      
      const metrics = [
        { label: 'کارایی', value: analysis.performance, color: [34, 197, 94] },
        { label: 'دسترسی', value: analysis.accessibility, color: [59, 130, 246] }, // خطای اصلاح شده - : اضافه شد
        { label: 'بهترین روش‌ها', value: analysis.bestPractices, color: [234, 179, 8] },
        { label: 'سئو', value: analysis.seo, color: [239, 68, 68] }
      ];
      
      let yPos = 140;
      metrics.forEach(metric => {
        const score = metric.value ? (metric.value <= 1 ? metric.value * 100 : metric.value) : 0;
        
        // نوار پیشرفت
        pdf.setFillColor(229, 231, 235);
        pdf.rect(20, yPos, 150, 10, 'F');
        
        pdf.setFillColor(metric.color[0], metric.color[1], metric.color[2]);
        pdf.rect(20, yPos, (150 * score) / 100, 10, 'F');
        
        // متن
        pdf.setTextColor(0, 0, 0);
        pdf.text(metric.label, 20, yPos - 5);
        pdf.text(`${Math.round(score)}%`, 175, yPos - 5, { align: 'right' });
        
        yPos += 25;
      });

      // صفحه سوم - تحلیل دقیق
      pdf.addPage();
      
      pdf.setFontSize(20);
      pdf.text('تحلیل دقیق نتایج', 20, 30);
      pdf.line(20, 35, 190, 35);
      
      pdf.setFontSize(12);
      const analysisText = [
        'تحلیل عملکرد وبسایت نشان‌دهنده موارد زیر است:',
        '',
        analysis.performance && analysis.performance >= 0.8 ? 
          '✓ عملکرد عالی: وبسایت از سرعت بارگذاری مطلوبی برخوردار است' :
          '✗ نیاز به بهبود: سرعت وبسایت نیاز به بهینه‌سازی دارد',
        '',
        analysis.accessibility && analysis.accessibility >= 0.8 ?
          '✓ دسترسی‌پذیری مناسب: وبسایت برای کاربران مختلف قابل دسترسی است' :
          '✗ نیاز به بهبود: قابلیت دسترسی نیاز به ارتقا دارد',
        '',
        analysis.seo && analysis.seo >= 0.7 ?
          '✓ سئو مناسب: وبسایت برای موتورهای جستجو بهینه است' :
          '✗ نیاز به بهبود فوری: بهینه‌سازی سئو ضروری است'
      ];
      
      let textYPos = 60;
      analysisText.forEach(line => {
        pdf.text(line, 20, textYPos, { maxWidth: 170 });
        textYPos += 8;
      });

      // ذخیره فایل
      pdf.save(`analysis-report-${analysis.id}.pdf`);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('خطا در تولید PDF. لطفا دوباره تلاش کنید.');
    } finally {
      setGeneratingPDF(false);
    }
  };

  // تابع جایگزین برای PDF با html2canvas
  const generatePDFWithCanvas = async (analysis: AnalysisResult) => {
    setGeneratingPDF(true);
    try {
      // ایجاد المان موقت برای رندر
      const tempDiv = document.createElement('div');
      tempDiv.style.width = '794px'; // A4 width in pixels
      tempDiv.style.padding = '20px';
      tempDiv.style.backgroundColor = 'white';
      tempDiv.style.direction = 'rtl';
      tempDiv.innerHTML = generatePDFHTMLContent(analysis);
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      document.body.removeChild(tempDiv);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`website-analysis-${analysis.id}.pdf`);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      // Fallback to basic PDF
      generateBeautifulPDF(analysis);
    } finally {
      setGeneratingPDF(false);
    }
  };

  // تابع تولید محتوای HTML برای PDF
  const generatePDFHTMLContent = (analysis: AnalysisResult) => {
    const formatScore = (score?: number) => {
      if (!score) return '-';
      return (score <= 1 ? Math.round(score * 100) : Math.round(score)).toString();
    };

    const getScoreColor = (score?: number) => {
      if (!score) return '#6b7280';
      const percentage = score <= 1 ? score * 100 : score;
      if (percentage >= 90) return '#10b981';
      if (percentage >= 70) return '#3b82f6';
      if (percentage >= 50) return '#f59e0b';
      return '#ef4444';
    };

    return `
      <div style="font-family: 'Vazirmatn', 'Segoe UI', Tahoma, sans-serif; color: #1f2937;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #4f46e5, #7c3aed); color: white; padding: 40px 30px; border-radius: 15px; text-align: center; margin-bottom: 30px;">
          <h1 style="margin: 0 0 15px 0; font-size: 32px; font-weight: bold;">گزارش تحلیل وبسایت</h1>
          <p style="margin: 0; font-size: 18px; opacity: 0.9;">${analysis.url}</p>
          <p style="margin: 15px 0 0 0; font-size: 14px;">تاریخ تولید: ${new Date().toLocaleDateString('fa-IR')}</p>
        </div>

        <!-- Metrics -->
        <div style="margin-bottom: 30px;">
          <h2 style="color: #374151; border-right: 4px solid #4f46e5; padding-right: 15px; margin-bottom: 25px;">نتایج متریک‌ها</h2>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
            ${['performance', 'accessibility', 'bestPractices', 'seo'].map(metric => {
              const score = analysis[metric as keyof AnalysisResult] as number | undefined;
              const labels = {
                performance: 'کارایی',
                accessibility: 'دسترسی',
                bestPractices: 'بهترین روش‌ ها',
                seo: 'سئو'
              };
              const color = getScoreColor(score);
              
              return `
                <div style="background: white; border: 2px solid #f3f4f6; border-radius: 15px; padding: 25px; text-align: center; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                  <div style="font-size: 42px; font-weight: bold; color: ${color}; margin-bottom: 10px;">
                    ${formatScore(score)}
                  </div>
                  <div style="font-size: 18px; color: #374151; font-weight: 600;">${labels[metric as keyof typeof labels]}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Analysis -->
        <div style="background: #f8fafc; border-radius: 15px; padding: 30px; margin-bottom: 30px;">
          <h2 style="color: #374151; margin-bottom: 20px;">تحلیل نتایج</h2>
          <div style="color: #4b5563; line-height: 1.8;">
            <p>بر اساس تحلیل انجام شده، وضعیت وبسایت به شرح زیر است:</p>
            <ul style="padding-right: 20px;">
              <li>عملکرد: ${analysis.performance && analysis.performance >= 0.8 ? 'عالی' : 'نیاز به بهبود'}</li>
              <li>دسترسی: ${analysis.accessibility && analysis.accessibility >= 0.8 ? 'مطلوب' : 'نیاز به ارتقا'}</li>
              <li>سئو: ${analysis.seo && analysis.seo >= 0.7 ? 'مناسب' : 'نیاز به توجه فوری'}</li>
            </ul>
          </div>
        </div>

        <!-- Footer -->
        <div style="text-align: center; color: #6b7280; font-size: 12px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p>این گزارش به صورت خودکار توسط سیستم تحلیل وبسایت تولید شده است</p>
        </div>
      </div>
    `;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center min-h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <span className="mr-3">در حال بارگذاری...</span>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">نتایج آنالیز وبسایت‌ ها</h1>
        </div>

        {analyses.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">هنوز هیچ آنالیزی انجام نشده است</h3>
            <p className="text-gray-500">نتایج آنالیز وبسایت‌ ها در اینجا نمایش داده خواهد شد.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 border">
                  <tr>
                    <th className="px-6 py-3 text-centerfont-semibold text-gray-500 uppercase border-r">عملیات</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r">لینک وبسایت</th>
                    <th className="px-6 py-3 text-center font-semibold text-gray-500 uppercase border-r">وضعیت</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r">عملکرد</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r">دسترسی</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r"> بهترین روش ها</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r">سئو</th>
                    <th className="px-6 py-3 text-center  font-semibold text-gray-500 uppercase border-r">آخرین بروزرسانی</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentAnalyses.map((a) => ( 
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors duration-150 border">
                      <td className="px-6 py-4 whitespace-nowrap text-center ">
                        <div className="flex space-x-2 rtl:space-x-reverse justify-center">
                          <button
                            onClick={() => generatePDFWithCanvas(a)}
                            disabled={generatingPDF}
                            className="bg-blue-600 hover:bg-blue-800 text-white p-2 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                            title="دانلود PDF"
                          >
                            {generatingPDF ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                ></path>
                              </svg>
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center border-r">
                        <div className="text-sm font-medium text-gray-900 truncate max-w-xs " title={a.url}>
                          {a.url}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center border-r">
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(a.status)}`}>
                          {a.status === 'completed'
                            ? 'تکمیل شده'
                            : a.status === 'processing'
                            ? 'در حال پردازش'
                            : a.status === 'failed'
                            ? 'ناموفق'
                            : a.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap border-r">
                        <MetricBadge score={a.performance} label="Performance" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap border-r">
                        <MetricBadge score={a.accessibility} label="Accessibility" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap border-r">
                        <MetricBadge score={a.bestPractices} label="Best Practices" />
                      </td> 
                      <td className="px-6 py-4 whitespace-nowrap border-r">
                        <MetricBadge score={a.seo} label="SEO" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center border-r">
                        {formatDate(a.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination />
          </div>
        )}

        {previewData.isOpen && <PDFPreview data={previewData.data} onClose={closePreview} onDownload={generatePDFWithCanvas} />}
      </div>
    </AdminLayout>
  );
}

// کامپوننت پیش‌نمایش PDF
function PDFPreview({ data, onClose, onDownload }: { data: AnalysisResult | null; onClose: () => void; onDownload: (data: AnalysisResult) => void }) {
  if (!data) return null;

  const formatScore = (s?: number) => {
    if (!s) return '-';
    const v = s >= 0 && s <= 1 ? Math.round(s * 100) : Math.round(s);
    return v;
  };

  const getScoreColor = (s?: number) => {
    if (!s) return 'text-gray-500';
    const v = s >= 0 && s <= 1 ? s * 100 : s;
    if (v >= 90) return 'text-green-600';
    if (v >= 70) return 'text-blue-600';
    if (v >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const handleDownload = () => {
    onDownload(data);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center border-b border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-800">پیش‌ نمایش گزارش آنالیز</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-6 text-white mb-6">
            <h3 className="font-bold text-xl mb-2">گزارش تحلیل وبسایت</h3>
            <p className="opacity-90">{data.url}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">اطلاعات کلی</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">وضعیت:</span>
                  <span className={`font-medium ${
                    data.status === 'completed' ? 'text-green-600' :
                    data.status === 'processing' ? 'text-blue-600' : 'text-red-600'
                  }`}>
                    {data.status === 'completed' ? 'تکمیل شده' : 
                     data.status === 'processing' ? 'در حال پردازش' : 
                     data.status === 'failed' ? 'ناموفق' : data.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">تاریخ:</span>
                  <span className="text-gray-800">{new Date(data.updatedAt).toLocaleDateString('fa-IR')}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">خلاصه امتیازات</h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'کارایی', key: 'performance' },
                  { label: 'دسترسی', key: 'accessibility' },
                  { label: 'روش‌ها', key: 'bestPractices' },
                  { label: 'سئو', key: 'seo' },
                ].map(({ label, key }) => (
                  <div key={key} className="text-center">
                    <div className={`text-lg font-bold ${getScoreColor(data[key as keyof AnalysisResult] as number)}`}>
                      {formatScore(data[key as keyof AnalysisResult] as number)}
                    </div>
                    <div className="text-xs text-gray-600">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-yellow-600 ml-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <p className="text-yellow-800 text-sm">
                گزارش PDF با طراحی حرفه‌ای و قابل چاپ تولید خواهد شد.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 p-6 flex justify-end gap-3">
          <button 
            onClick={onClose} 
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            انصراف
          </button>
          <button 
            onClick={handleDownload}
            className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-colors flex items-center shadow-lg"
          >
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            دانلود PDF
          </button>
        </div>
      </div>
    </div>
  );
}