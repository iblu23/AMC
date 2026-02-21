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
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true });
const upload = multer({ storage: multer.memoryStorage() });

// Public routes
router.get('/', getStaffCertifications);
router.get('/:id', getCertificationById);

// Admin routes
router.post('/', authMiddleware, adminOnly, createCertification);
router.put('/:id', authMiddleware, adminOnly, updateCertification);
router.delete('/:id', authMiddleware, adminOnly, deleteCertification);
router.patch('/reorder', authMiddleware, adminOnly, reorderCertifications);

// Photo management routes
router.post(
    '/:id/photos',
    authMiddleware,
    adminOnly,
    upload.single('photo'),
    uploadCertificationPhoto
);
router.delete('/:id/photos/:photoId', authMiddleware, adminOnly, deleteCertificationPhoto);
router.patch('/:id/photos/reorder', authMiddleware, adminOnly, reorderCertificationPhotos);

export default router;
