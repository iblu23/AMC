import express from 'express';
import multer from 'multer';
import {
    getStaffCertifications,
    uploadStaffCertificationPhotos,
    deleteStaffCertificationPhoto,
    reorderCertificationPhotos,
} from '../controllers/staffCertificationsController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.CONTENT_MANAGE)];

// Public routes - flat photo list (no certification metadata)
router.get('/photos', getStaffCertifications);

// Admin routes - photo management only
router.post(
    '/photos',
    authorizeAdmin,
    enforceAuth,
    upload.array('photos', 10),
    uploadStaffCertificationPhotos
);

router.delete('/photos/:photoId', authorizeAdmin, enforceAuth, deleteStaffCertificationPhoto);

router.patch('/photos/reorder', authorizeAdmin, enforceAuth, reorderCertificationPhotos);

export default router;
