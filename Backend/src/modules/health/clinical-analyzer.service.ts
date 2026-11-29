/**
 * Placeholder Clinical Analyzer Service
 * Returns dummy data for Groq testing
 */

export const clinicalAnalyzerService = {
  analyzeClinical(snapshot: any, message: string, history: any[]) {
    return {
      risk_level: 'normal',
      flags: [],
      emergency_alert: false,
      data_freshness: 'unavailable',
      vitals_summary: 'No vitals available'
    };
  },
  
  formatWearableContext(snapshot: any, assessment: any) {
    return '';
  }
};
