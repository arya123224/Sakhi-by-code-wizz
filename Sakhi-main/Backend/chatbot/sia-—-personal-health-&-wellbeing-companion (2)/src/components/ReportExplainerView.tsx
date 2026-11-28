import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  FileText,
  Loader2,
  Upload,
} from 'lucide-react';
import type { MedicalReportAnalysis } from '../types/sia';

interface ReportExplainerViewProps {
  reports: MedicalReportAnalysis[];
  onSaveReportAnalysis: (report: MedicalReportAnalysis) => void;
  onAddVisitPrepQuestion: (question: string, sourceLabel: string) => void;
}

const SAMPLE_LAB_REPORT_TEXT = `PATIENT LAB SUMMARY — METABOLIC & IRON PANEL
Lab Reference Ranges Printed on Report:
- Hemoglobin: 11.4 g/dL (Flag: Low) | Lab Ref Range: 12.0 - 15.5 g/dL
- Ferritin: 11 ng/mL (Flag: Low) | Lab Ref Range: 15 - 150 ng/mL
- TSH (Thyroid Stimulating Hormone): 2.4 mIU/L (Flag: Normal) | Lab Ref Range: 0.45 - 4.50 mIU/L
- Fasting Glucose: 91 mg/dL (Flag: Normal) | Lab Ref Range: 70 - 99 mg/dL
- 25-OH Vitamin D: [smudged / partially cut off on scan] ng/mL | Lab Ref Range: 30 - 100 ng/mL`;

export function ReportExplainerView({
  reports,
  onSaveReportAnalysis,
  onAddVisitPrepQuestion,
}: ReportExplainerViewProps) {
  const [reportText, setReportText] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedQuestions, setSavedQuestions] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeReport = reports[0] ?? null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setSelectedFile({
          name: file.name,
          mimeType: file.type,
          base64,
        });
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setReportText(text.slice(0, 15000));
        setSelectedFile(null);
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setSelectedFile(null);
    setReportText(SAMPLE_LAB_REPORT_TEXT);
  };

  const handleExplainReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim() && !selectedFile) {
      setErrorMessage('Upload a report image or paste report text before analyzing.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/report/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportText: reportText.trim() || undefined,
          imageBase64: selectedFile?.base64,
          mimeType: selectedFile?.mimeType,
          fileName: selectedFile?.name || 'Pasted lab report',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze the report.');
      }
      onSaveReportAnalysis({
        id: `rep-${Date.now()}`,
        fileName: data.fileName,
        analyzedAt: data.analyzedAt,
        overview: data.overview,
        uncertainOrIllegibleFields: data.uncertainOrIllegibleFields,
        items: data.items,
        contextCaveats: data.contextCaveats,
        clinicianQuestions: data.clinicianQuestions,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to explain report right now.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveQuestion = (q: string) => {
    onAddVisitPrepQuestion(q, 'Report Explainer');
    setSavedQuestions((prev) => ({ ...prev, [q]: true }));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-8">
      <div className="border-b border-stone-200 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917]">
          Medical report explainer
        </h1>
        <p className="mt-1 text-sm text-[#6B6560] max-w-2xl">
          Upload a clear photo of a lab report or paste its text. Sia explains terms using the report&apos;s own reference ranges, flags illegible areas, and helps prepare questions for your clinician—never diagnosing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload / Paste Form */}
        <section
          aria-label="Upload medical report"
          className="lg:col-span-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              Share a report
            </h2>
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-xs font-medium text-[#2D6A5E] hover:underline"
            >
              Load sample lab report
            </button>
          </div>

          <form onSubmit={handleExplainReport} className="space-y-4">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-[#FAF9F7] px-4 py-4 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1ED] transition-colors"
              >
                <Upload className="h-4 w-4 text-[#2D6A5E]" aria-hidden="true" />
                <span>
                  {selectedFile
                    ? `Selected: ${selectedFile.name}`
                    : 'Upload report image (PNG/JPG) or text file'}
                </span>
              </button>
            </div>

            <div>
              <label
                htmlFor="report-text-area"
                className="block text-xs font-medium text-[#6B6560] mb-1.5"
              >
                Or paste report text
              </label>
              <textarea
                id="report-text-area"
                rows={7}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Paste lab test names, values, units, and printed reference ranges…"
                className="w-full rounded-xl border border-stone-300 bg-[#FAF9F7] p-3 font-mono text-xs leading-relaxed text-[#1C1917] focus:border-[#2D6A5E] focus:outline-none"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D6A5E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#23544B] disabled:opacity-50 transition-colors min-h-[44px]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Reading report…</span>
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Explain report</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Explanation Output */}
        <section
          aria-label="Report explanation results"
          className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
        >
          {isAnalyzing && (
            <div className="space-y-4 py-4" aria-live="polite">
              <div className="h-5 w-48 rounded bg-stone-200 animate-pulse" />
              <div className="h-16 w-full rounded bg-stone-100 animate-pulse" />
              <div className="h-40 w-full rounded bg-stone-100 animate-pulse" />
            </div>
          )}

          {!isAnalyzing && !activeReport && (
            <div className="py-12 text-center max-w-md mx-auto">
              <FileText className="h-8 w-8 text-stone-400 mx-auto mb-3" aria-hidden="true" />
              <h2 className="font-display text-lg font-medium text-[#1C1917]">
                No report explained yet
              </h2>
              <p className="mt-1.5 text-sm text-[#6B6560]">
                Upload a scan or click &ldquo;Load sample lab report&rdquo; to see how Sia breaks down visible values, report-specific ranges, and clinician questions.
              </p>
            </div>
          )}

          {!isAnalyzing && activeReport && (
            <div data-testid="report-analysis-result" className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-3">
                <h2 className="font-display text-xl font-medium text-[#1C1917]">
                  {activeReport.fileName}
                </h2>
                <span className="text-xs text-[#6B6560] tabular-nums">
                  Reviewed {activeReport.analyzedAt}
                </span>
              </div>

              <p className="text-[15px] leading-relaxed text-[#292524]">
                {activeReport.overview}
              </p>

              {activeReport.uncertainOrIllegibleFields.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="font-semibold text-amber-900">
                    Unclear or unreadable details
                  </p>
                  <p className="mt-1 text-xs text-amber-900">
                    Sia did not guess these values. Please double-check the original document or upload a sharper image:
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 text-xs space-y-1">
                    {activeReport.uncertainOrIllegibleFields.map((field, idx) => (
                      <li key={idx}>{field}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeReport.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 text-xs text-[#6B6560]">
                        <th className="py-2.5 pr-4 font-medium w-1/2">Test</th>
                        <th className="py-2.5 pr-3 font-medium">Result</th>
                        <th className="py-2.5 pr-3 font-medium">Report range</th>
                        <th className="py-2.5 pr-3 font-medium">Flag</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {activeReport.items.map((item, idx) => (
                        <tr key={idx} className="align-top">
                          <td className="py-3 pr-3">
                            <p className="font-medium text-[#1C1917]">{item.testName}</p>
                            <p className="mt-1 text-xs text-[#6B6560] leading-relaxed">
                              {item.plainExplanation}
                            </p>
                          </td>
                          <td className="py-3 pr-3 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                            {item.observedValue} {item.unit}
                          </td>
                          <td className="py-3 pr-3 font-mono text-xs text-[#6B6560] tabular-nums whitespace-nowrap">
                            {item.reportReferenceRange}
                          </td>
                          <td className="py-3 pr-3 text-xs font-medium whitespace-nowrap">
                            <span
                              className={
                                item.flag === 'High' || item.flag === 'Low' || item.flag === 'Flagged'
                                  ? 'text-[#9D4D5D]'
                                  : item.flag === 'Unclear'
                                    ? 'text-amber-700'
                                    : 'text-[#2D6A5E]'
                              }
                            >
                              {item.flag}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4 text-xs text-[#6B6560]">
                  No structured lab test rows were detected in this document. Review the summary above or paste individual test lines for a breakdown.
                </p>
              )}

              {activeReport.contextCaveats.length > 0 && (
                <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4">
                  <p className="text-xs font-semibold text-[#1C1917] mb-1.5">
                    Important context
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[#6B6560]">
                    {activeReport.contextCaveats.map((caveat, idx) => (
                      <li key={idx}>{caveat}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeReport.clinicianQuestions.length > 0 && (
                <div>
                  <h3 className="font-display text-lg font-medium text-[#1C1917] mb-2.5">
                    Questions to ask your clinician
                  </h3>
                  <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-4">
                    {activeReport.clinicianQuestions.map((question, idx) => {
                      const isSaved = Boolean(savedQuestions[question]);
                      return (
                        <li
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                        >
                          <span className="text-[#292524] flex-1">{question}</span>
                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() => handleSaveQuestion(question)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-stone-100 disabled:text-[#2D6A5E] whitespace-nowrap shrink-0"
                          >
                            {isSaved ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Added to visit prep</span>
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Add to visit prep</span>
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
