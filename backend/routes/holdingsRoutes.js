import express from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import {
  createHolding,
  updateHolding,
  deleteHolding,
  bulkImportHoldings,
  getHoldingsByPortfolio
} from '../controllers/holdingsController.js';
import {
  createHoldingSchema,
  updateHoldingSchema
} from '../validators/holdingsValidator.js';

const router = express.Router();

// Configure multer for CSV upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Apply auth middleware to all routes
router.use(authMiddleware);

// Holdings routes
router.get('/:portfolioId', getHoldingsByPortfolio);
router.post('/:portfolioId', validateRequest(createHoldingSchema), createHolding);
router.put('/:portfolioId/:holdingId', validateRequest(updateHoldingSchema), updateHolding);
router.delete('/:portfolioId/:holdingId', deleteHolding);

// Bulk import route
router.post('/:portfolioId/import/csv', upload.single('file'), bulkImportHoldings);

export default router;
