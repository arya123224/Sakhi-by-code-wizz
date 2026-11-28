/**
 * Placeholder Realtime Health Sync Service
 * Returns dummy data for Groq testing
 */

export const wearableHealthService = {
  async getLatest(userId: string) {
    // Return empty data for now - Groq will work without vitals
    return {
      connected: false,
      metrics: null,
      timestamp: new Date().toISOString()
    };
  }
};
