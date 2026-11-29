/**
 * Persona Router Service
 * Routes between Sia and Maya personas
 */

export const personaRouterService = {
  selectPersona(personaPref: string | undefined, message: string, hasVitals: boolean) {
    // Default to maya if preference is set
    if (personaPref === 'maya') {
      return {
        persona: 'maya' as const,
        reason: 'User preference'
      };
    }
    
    if (personaPref === 'sia') {
      return {
        persona: 'sia' as const,
        reason: 'User preference'
      };
    }
    
    // Default to maya for health-related queries
    const healthKeywords = ['tired', 'pain', 'sick', 'doctor', 'health', 'symptom', 'anxious', 'stress'];
    const isHealthQuery = healthKeywords.some(keyword => message.toLowerCase().includes(keyword));
    
    if (isHealthQuery || hasVitals) {
      return {
        persona: 'maya' as const,
        reason: 'Health-related query'
      };
    }
    
    // Default to sia for general wellness
    return {
      persona: 'sia' as const,
      reason: 'General wellness query'
    };
  }
};
