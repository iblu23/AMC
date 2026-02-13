import db from '../config/database.js';
import { persistFile, removeFile, getImageMetadata } from '../middleware/upload.js';

/**
 * Get all steps for a procedure
 * GET /api/procedures/:procedureId/steps
 */
export const getSteps = async (req, res) => {
    try {
        const { procedureId } = req.params;

        const { rows } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.procedure_id = $1
      ORDER BY ps.order_index ASC
    `,
            [procedureId]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching procedure steps:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch procedure steps' });
    }
};

/**
 * Create a new step for a procedure
 * POST /api/procedures/:procedureId/steps
 */
export const createStep = async (req, res) => {
    try {
        const { procedureId } = req.params;
        const { title, instructions, order_index } = req.body;

        // Verify procedure exists
        const { rows: procRows } = await db.query('SELECT id, name FROM procedures WHERE id = $1', [
            procedureId,
        ]);
        const procedure = procRows[0];
        if (!procedure) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        // Calculate order_index if not provided
        let finalOrderIndex = order_index;
        if (finalOrderIndex === undefined) {
            const { rows: maxRows } = await db.query(
                'SELECT MAX(order_index) as max_order FROM procedure_steps WHERE procedure_id = $1',
                [procedureId]
            );
            finalOrderIndex = (maxRows[0]?.max_order ?? -1) + 1;
        }

        let imageId = null;

        // Handle image upload if present
        if (req.file) {
            const categoryFolder = `procedures/${procedure.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
            const { url, filename } = await persistFile(req.file, categoryFolder);
            const { width, height } = await getImageMetadata(req.file);

            // Insert into images table with procedure category tag
            const { rows: imgRows } = await db.query(
                `
        INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `,
                [
                    filename,
                    req.file.originalname,
                    url,
                    `${procedure.name} - Step ${finalOrderIndex + 1}`,
                    `procedure-${procedureId}`,
                    req.file.size,
                    req.file.mimetype,
                    width || null,
                    height || null,
                ]
            );
            imageId = imgRows[0].id;
        }

        const { rows: insertRows } = await db.query(
            `
      INSERT INTO procedure_steps (procedure_id, order_index, title, instructions, image_id)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `,
            [procedureId, finalOrderIndex, title || null, instructions || null, imageId]
        );

        const { rows: newStepRows } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.id = $1
    `,
            [insertRows[0].id]
        );

        res.status(201).json({ success: true, data: newStepRows[0] });
    } catch (error) {
        console.error('Error creating procedure step:', error);
        res.status(500).json({ success: false, error: 'Failed to create procedure step' });
    }
};

/**
 * Update a procedure step
 * PUT /api/procedures/:procedureId/steps/:stepId
 */
export const updateStep = async (req, res) => {
    try {
        const { procedureId, stepId } = req.params;
        const { title, instructions, order_index, remove_image } = req.body;

        const { rows: existingRows } = await db.query(
            `
      SELECT ps.*, p.name as procedure_name 
      FROM procedure_steps ps
      JOIN procedures p ON ps.procedure_id = p.id
      WHERE ps.id = $1 AND ps.procedure_id = $2
    `,
            [stepId, procedureId]
        );

        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Step not found' });
        }

        let imageId = existing.image_id;

        // Handle image removal
        if (remove_image === 'true' || remove_image === true) {
            if (existing.image_id) {
                // Don't delete from gallery, just unlink
                imageId = null;
            }
        }

        // Handle new image upload
        if (req.file) {
            const categoryFolder = `procedures/${existing.procedure_name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
            const { url, filename } = await persistFile(req.file, categoryFolder);
            const { width, height } = await getImageMetadata(req.file);

            const { rows: imgRows } = await db.query(
                `
        INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `,
                [
                    filename,
                    req.file.originalname,
                    url,
                    `${existing.procedure_name} - Step`,
                    `procedure-${procedureId}`,
                    req.file.size,
                    req.file.mimetype,
                    width || null,
                    height || null,
                ]
            );
            imageId = imgRows[0].id;
        }

        await db.query(
            `
      UPDATE procedure_steps 
      SET title = $1, instructions = $2, order_index = $3, image_id = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
    `,
            [
                title !== undefined ? title : existing.title,
                instructions !== undefined ? instructions : existing.instructions,
                order_index !== undefined ? order_index : existing.order_index,
                imageId,
                stepId,
            ]
        );

        const { rows } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.id = $1
    `,
            [stepId]
        );

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating procedure step:', error);
        res.status(500).json({ success: false, error: 'Failed to update procedure step' });
    }
};

/**
 * Delete a procedure step
 * DELETE /api/procedures/:procedureId/steps/:stepId
 */
export const deleteStep = async (req, res) => {
    try {
        const { procedureId, stepId } = req.params;
        const { keep_in_gallery } = req.query;

        const { rows: existingRows } = await db.query(
            `
      SELECT ps.*, i.filename as image_filename, i.category as image_category
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.id = $1 AND ps.procedure_id = $2
    `,
            [stepId, procedureId]
        );

        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Step not found' });
        }

        // Handle image - either keep in gallery or delete completely
        if (existing.image_id) {
            if (keep_in_gallery !== 'true') {
                // Delete from storage and database
                if (existing.image_id) {
                    const { rows: imgRow } = await db.query(
                        'SELECT url FROM images WHERE id = $1',
                        [existing.image_id]
                    );
                    if (imgRow[0]?.url) {
                        await removeFile(imgRow[0].url);
                    }
                }
                await db.query('DELETE FROM images WHERE id = $1', [existing.image_id]);
            }
            // If keep_in_gallery is true, we leave the image in the images table
        }

        // Delete the step
        await db.query('DELETE FROM procedure_steps WHERE id = $1', [stepId]);

        // Reorder remaining steps
        await db.query(
            `
      UPDATE procedure_steps 
      SET order_index = (
        SELECT COUNT(*) FROM procedure_steps ps2 
        WHERE ps2.procedure_id = procedure_steps.procedure_id 
        AND ps2.order_index < procedure_steps.order_index
      )
      WHERE procedure_id = $1
    `,
            [procedureId]
        );

        res.json({ success: true, message: 'Step deleted successfully' });
    } catch (error) {
        console.error('Error deleting procedure step:', error);
        res.status(500).json({ success: false, error: 'Failed to delete procedure step' });
    }
};

/**
 * Reorder procedure steps
 * PATCH /api/procedures/:procedureId/steps/reorder
 */
export const reorderSteps = async (req, res) => {
    try {
        const { procedureId } = req.params;
        const { step_ids } = req.body; // Array of step IDs in new order

        if (!Array.isArray(step_ids) || step_ids.length === 0) {
            return res.status(400).json({ success: false, error: 'step_ids array is required' });
        }

        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (let index = 0; index < step_ids.length; index++) {
                await client.query(
                    'UPDATE procedure_steps SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND procedure_id = $3',
                    [index, step_ids[index], procedureId]
                );
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        // Return updated steps
        const { rows } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.procedure_id = $1
      ORDER BY ps.order_index ASC
    `,
            [procedureId]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error reordering procedure steps:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder procedure steps' });
    }
};

/**
 * Bulk save procedure steps (for full procedure editor save)
 * PUT /api/procedures/:procedureId/steps/bulk
 */
export const bulkSaveSteps = async (req, res) => {
    try {
        const { procedureId } = req.params;
        let { steps } = req.body;

        // Parse steps if it's a string (from FormData)
        if (typeof steps === 'string') {
            steps = JSON.parse(steps);
        }

        const { rows: procRows } = await db.query('SELECT id, name FROM procedures WHERE id = $1', [
            procedureId,
        ]);
        if (!procRows[0]) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        // Get existing steps
        const { rows: existingSteps } = await db.query(
            'SELECT id FROM procedure_steps WHERE procedure_id = $1',
            [procedureId]
        );
        const existingIds = new Set(existingSteps.map((s) => s.id));
        const incomingIds = new Set(steps.filter((s) => s.id).map((s) => s.id));

        // Find steps to delete
        const toDelete = existingSteps.filter((s) => !incomingIds.has(s.id));

        const client = await db.connect();
        try {
            await client.query('BEGIN');

            // Delete removed steps
            for (const step of toDelete) {
                await client.query('DELETE FROM procedure_steps WHERE id = $1', [step.id]);
            }

            // Upsert steps
            for (let index = 0; index < steps.length; index++) {
                const step = steps[index];
                if (step.id && existingIds.has(step.id)) {
                    // Update existing
                    await client.query(
                        `
            UPDATE procedure_steps 
            SET order_index = $1, title = $2, instructions = $3, updated_at = CURRENT_TIMESTAMP
            WHERE id = $4
          `,
                        [index, step.title || null, step.instructions || null, step.id]
                    );
                } else {
                    // Insert new
                    await client.query(
                        `
            INSERT INTO procedure_steps (procedure_id, order_index, title, instructions)
            VALUES ($1, $2, $3, $4)
          `,
                        [procedureId, index, step.title || null, step.instructions || null]
                    );
                }
            }

            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        // Return updated steps
        const { rows: updatedSteps } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.procedure_id = $1
      ORDER BY ps.order_index ASC
    `,
            [procedureId]
        );

        res.json({ success: true, data: updatedSteps });
    } catch (error) {
        console.error('Error bulk saving procedure steps:', error);
        res.status(500).json({ success: false, error: 'Failed to save procedure steps' });
    }
};
