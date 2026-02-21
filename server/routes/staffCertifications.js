import express from 'express';
import multer from 'multer';
import {
    getStaffCertifications,
    getCertificationById,
    createCertification,
    updateCertification,
    deleteCertification,
    uploadCertificationPhoto,
    deleteCertificationPhoto,
    reorderCertificationPhotos,
    reorderCertifications,
} from '../controllers/staffCertificationsController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true });
const upload = multer({ storage: multer.memoryStorage() });

// Public routes
router.get('/', getStaffCertifications);
router.get('/:id', getCertificationById);

// Admin routes
router.post('/', requireAuth, requireAdmin, createCertification);
router.put('/:id', requireAuth, requireAdmin, updateCertification);
router.delete('/:id', requireAuth, requireAdmin, deleteCertification);
router.patch('/reorder', requireAuth, requireAdmin, reorderCertifications);

// Photo management routes
router.post(
    '/:id/photos',
    requireAuth,
    requireAdmin,
    upload.single('photo'),
    uploadCertificationPhoto
);
router.delete('/:id/photos/:photoId', requireAuth, requireAdmin, deleteCertificationPhoto);
router.patch('/:id/photos/reorder', requireAuth, requireAdmin, reorderCertificationPhotos);

export default router;
