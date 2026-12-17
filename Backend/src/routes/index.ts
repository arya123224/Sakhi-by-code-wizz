import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import profileRoutes from '../modules/profile/profile.routes.js';
import cycleRoutes from '../modules/cycle/cycle.routes.js';
import plannerRoutes from '../modules/planner/planner.routes.js';
import wellnessRoutes from '../modules/wellness/wellness.routes.js';
import sosRoutes from '../modules/sos/sos.routes.js';
import privacyRoutes from '../modules/privacy/privacy.routes.js';
import assistantRoutes from '../modules/assistant/assistant.routes.js';
import healthRoutes from '../modules/health/health.routes.js';
import chatbotRoutes from '../modules/chatbot/chatbot.routes.js';
import welfareRoutes from '../modules/welfare/welfare.routes.js';
import wristbandRoutes from '../modules/wristband/wristband.routes.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/profile', requireAuth, profileRoutes);
router.use('/cycle', requireAuth, cycleRoutes);
router.use('/planner', requireAuth, plannerRoutes);
router.use('/wellness', requireAuth, wellnessRoutes);
router.use('/welfare', welfareRoutes); // Public / guest access to browse welfare schemes
router.use('/sos', requireAuth, sosRoutes);
router.use('/privacy', requireAuth, privacyRoutes);
router.use('/health', requireAuth, healthRoutes);
router.use('/wristband', wristbandRoutes); // Dedicated wristband hardware & dashboard API slot
router.use('/chatbot', chatbotRoutes); // Chatbot with guest access
router.use('/', requireAuth, assistantRoutes);

export default router;
