'use client';
import AdminLayout from '@/layout/AdminLayout';
import { useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type AnalysisResult = {
  id: string;
  url: string;
  name: string;
  phoneNumber: string;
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
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // انتخاب یا لغو انتخاب یک ردیف
  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  // انتخاب یا لغو انتخاب همه ردیف‌ها
  const toggleSelectAll = () => {
    if (selectedIds.length === currentAnalyses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentAnalyses.map(a => a.id));
    }
  };

  // حذف یک ردیف
  const deleteAnalysis = async (id: string) => {
    if (!confirm('آیا از حذف این تحلیل مطمئن هستید؟')) return;
    setAnalyses(prev => prev.filter(a => a.id !== id));
    setSelectedIds(prev => prev.filter(sid => sid !== id));

    await fetch(`/api/analysis?analysisId=${id}`, { method: 'DELETE' });
  };

  // حذف دسته‌ای
  const deleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`آیا از حذف ${selectedIds.length} تحلیل انتخاب شده مطمئن هستید؟`)) return;

    setAnalyses(prev => prev.filter(a => !selectedIds.includes(a.id)));
    await fetch('/api/analysis', { 
      method: 'DELETE', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedIds })
    });
    setSelectedIds([]);
  };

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

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('fa-IR');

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
      case 'completed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const MetricBadge = ({ score, label }: { score?: number; label: string }) => {
    const percentage = getPercentageScore(score);
    return (
      <div className="flex flex-col items-center space-y-1">
        <div className={`px-3 py-2 rounded-lg font-bold text-center min-w-16 border ${getScoreColor(score)}`}>
          {percentage !== null ? percentage : '-'}
        </div>
        <span className="text-xs text-gray-600">{label}</span>
      </div>
    );
  };

  const previewPDF = (analysis: AnalysisResult) => generatePDFWithCanvas(analysis);

  // صفحه‌بندی
  const totalPages = Math.ceil(analyses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentAnalyses = analyses.slice(startIndex, startIndex + itemsPerPage);

  const Pagination = () => {
    const pageNumbers = [];
    const maxPageNumbers = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPageNumbers / 2));
    let endPage = Math.min(totalPages, startPage + maxPageNumbers - 1);
    if (endPage - startPage + 1 < maxPageNumbers) startPage = Math.max(1, endPage - maxPageNumbers + 1);
    for (let i = startPage; i <= endPage; i++) pageNumbers.push(i);

    return (
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
        <div className="text-sm text-gray-700">
          نمایش {startIndex + 1} تا {Math.min(startIndex + itemsPerPage, analyses.length)} از {analyses.length} نتیجه
        </div>
        <div className="flex space-x-2">
          <button onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} disabled={currentPage === 1} className={`px-3 py-1 rounded-md text-sm font-medium ${currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>قبلی</button>
          {pageNumbers.map(n => (
            <button key={n} onClick={() => setCurrentPage(n)} className={`px-3 py-1 rounded-md text-sm font-medium ${currentPage === n ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{n}</button>
          ))}
          <button onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages} className={`px-4 py-1 rounded-md text-sm font-medium ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>بعدی</button>
        </div>
      </div>
    );
  };

  // PDF با html2canvas
  const generatePDFWithCanvas = async (analysis: AnalysisResult) => {
    setGeneratingPDF(true);
    try {
      const tempDiv = document.createElement('div');
      tempDiv.style.width = '794px';
      tempDiv.style.padding = '20px';
      tempDiv.style.backgroundColor = 'white';
      tempDiv.style.direction = 'rtl';
      tempDiv.innerHTML = generatePDFHTMLContent(analysis);
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, { scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#ffffff' });
      document.body.removeChild(tempDiv);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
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
    } finally {
      setGeneratingPDF(false);
    }
  };

  const generatePDFHTMLContent = (analysis: AnalysisResult) => {
    const formatScore = (score?: number) => (score ? (score <= 1 ? Math.round(score * 100) : Math.round(score)) : '-');
    const getScoreColor = (score?: number) => {
      if (!score) return '#6b7280';
      const percentage = score <= 1 ? score * 100 : score;
      if (percentage >= 90) return '#10b981';
      if (percentage >= 70) return '#3b82f6';
      if (percentage >= 50) return '#f59e0b';
      return '#ef4444';
    };

    return `
      <div style="font-family: 'Vazirmatn', sans-serif; color: #1f2937;">
        <div style="background: linear-gradient(135deg, #4f46e5, #7c3aed); color: white; padding: 40px; border-radius: 15px; text-align: center; margin-bottom: 30px;">
          <h1 style="margin: 0 0 15px 0; font-size: 32px; font-weight: bold;">گزارش تحلیل وبسایت</h1>
          <p style="margin: 0; font-size: 18px; opacity: 0.9;">${analysis.url}</p>
          <p style="margin: 15px 0 0 0; font-size: 14px;">تاریخ تولید: ${new Date().toLocaleDateString('fa-IR')}</p>
        </div>

        <div style="background: #f3f4f6; border-radius: 15px; padding: 20px; margin-bottom: 20px;">
          <h3 style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">اطلاعات کاربر</h3>
          <p><strong>نام: </strong> ${analysis.name}</p>
          <p><strong>شماره تماس: </strong> ${analysis.phoneNumber}</p>
        </div>

        <div style="margin-bottom: 30px;">
          <h2 style="color: #374151; border-right: 4px solid #4f46e5; padding-right: 15px; margin-bottom: 25px;">نتایج متریک‌ها</h2>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
            ${['performance','accessibility','bestPractices','seo'].map(metric => {
              const score = analysis[metric as keyof AnalysisResult] as number | undefined;
              const labels: any = { performance: 'کارایی', accessibility: 'دسترسی', bestPractices: 'بهترین روش‌ها', seo: 'سئو' };
              const color = getScoreColor(score);
              return `<div style="background: white; border-radius: 15px; padding: 25px; text-align: center; border: 1px solid #e5e7eb;">
                <div style="font-size: 42px; font-weight: bold; color: ${color}; margin-bottom: 10px;">${formatScore(score)}</div>
                <div style="font-size: 18px; font-weight: 600;">${labels[metric]}</div>
              </div>`;
            }).join('')}
          </div>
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
      <div className="max-w-[95vw] mx-auto p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-8">نتایج آنالیز وبسایت‌ ها</h1>

        {analyses.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center border border-gray-200">
            <p className="text-gray-500">هنوز هیچ آنالیزی انجام نشده است.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
            {selectedIds.length > 0 && (
              <div className="mb-4 flex justify-end p-4 border-b border-gray-200">
                <button
                  onClick={deleteSelected}
                  className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg transition-colors duration-200 border border-red-800"
                >
                  حذف {selectedIds.length} مورد انتخاب شده
                </button>
              </div>
            )}

            <div className="overflow-x-auto w-full">
              <table className="min-w-full w-full border-collapse table-fixed">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="w-12 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.length === currentAnalyses.length && currentAnalyses.length > 0}
                        onChange={toggleSelectAll}
                        className="border border-gray-400 rounded"
                      />
                    </th>
                    <th className="w-28 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">دانلود PDF</th>
                    <th className="w-32 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">نام</th>
                    <th className="w-32 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">شماره تماس</th>
                    <th className="w-48 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">
                      <span className="truncate block">لینک وبسایت</span>
                    </th>
                    <th className="w-28 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">وضعیت</th>
                    <th className="w-28 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">کارایی</th>
                    <th className="w-28 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">دسترسی</th>
                    <th className="w-32 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">بهترین روش‌ها</th>
                    <th className="w-24 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">سئو</th>
                    <th className="w-36 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">آخرین بروزرسانی</th>
                    <th className="w-24 px-2 py-3 text-center font-semibold text-gray-500 uppercase border border-gray-300">حذف</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {currentAnalyses.map(a => (
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-2 py-2 text-center border border-gray-300">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(a.id)}
                          onChange={() => toggleSelect(a.id)}
                          className="border border-gray-400 rounded"
                        />
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-center border border-gray-300">
                        <button
                          onClick={() => previewPDF(a)}
                          disabled={generatingPDF}
                          className="bg-blue-600 hover:bg-blue-800 text-white px-3 py-2 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed border border-blue-700 text-sm whitespace-nowrap"
                        >
                          {generatingPDF ? 'در حال تولید...' : 'PDF'}
                        </button>
                      </td>
                      <td className="px-2 py-2 text-center border border-gray-300 truncate" title={a.name}>
                        <span className="truncate block">{a.name}</span>
                      </td>
                      <td className="px-2 py-2 text-center border border-gray-300 truncate" title={a.phoneNumber}>
                        <span className="truncate block">{a.phoneNumber}</span>
                      </td>
                      <td className="px-2 py-2 text-center border border-gray-300 truncate" title={a.url}>
                        <span className="truncate block text-sm">{a.url}</span>
                      </td>
                      <td className="px-2 py-2 text-center border border-gray-300">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getStatusColor(a.status)} whitespace-nowrap`}>
                          {a.status === 'completed' ? 'تکمیل شده' : a.status === 'processing' ? 'در حال پردازش' : a.status === 'failed' ? 'ناموفق' : a.status}
                        </span>
                      </td>
                      <td className="px-2 py-2 border border-gray-300"><MetricBadge score={a.performance} label="Performance" /></td>
                      <td className="px-2 py-2 border border-gray-300"><MetricBadge score={a.accessibility} label="Accessibility" /></td>
                      <td className="px-2 py-2 border border-gray-300"><MetricBadge score={a.bestPractices} label="Best Practices" /></td>
                      <td className="px-2 py-2 border border-gray-300"><MetricBadge score={a.seo} label="SEO" /></td>
                      <td className="px-2 py-2 text-sm text-gray-500 text-center border border-gray-300 whitespace-nowrap">
                        {formatDate(a.updatedAt)}
                      </td>
                      <td className="px-2 py-2 text-center border border-gray-300">
                        <button
                          onClick={() => deleteAnalysis(a.id)}
                          className="bg-red-600 hover:bg-red-800 text-white px-3 py-2 rounded-lg transition-colors duration-200 border border-red-700 text-sm whitespace-nowrap"
                          title="حذف"
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}