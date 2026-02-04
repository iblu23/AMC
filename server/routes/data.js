import express from 'express';

const router = express.Router();

// In-memory data store (replace with database in production)
let items = [
  { id: 1, title: 'Sample Item 1', description: 'Description for item 1', createdAt: new Date().toISOString() },
  { id: 2, title: 'Sample Item 2', description: 'Description for item 2', createdAt: new Date().toISOString() }
];
let nextId = 3;

// GET /api/data - Get all items
router.get('/', (req, res) => {
  const { page = 1, limit = 10, search } = req.query;
  
  let filteredItems = items;
  
  // Search filter
  if (search) {
    const searchLower = search.toLowerCase();
    filteredItems = items.filter(item => 
      item.title.toLowerCase().includes(searchLower) ||
      item.description.toLowerCase().includes(searchLower)
    );
  }
  
  // Pagination
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + parseInt(limit);
  const paginatedItems = filteredItems.slice(startIndex, endIndex);
  
  res.json({
    success: true,
    data: paginatedItems,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: filteredItems.length,
      totalPages: Math.ceil(filteredItems.length / limit)
    }
  });
});

// GET /api/data/:id - Get single item
router.get('/:id', (req, res) => {
  const item = items.find(i => i.id === parseInt(req.params.id));
  
  if (!item) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }
  
  res.json({ success: true, data: item });
});

// POST /api/data - Create new item
router.post('/', (req, res) => {
  const { title, description } = req.body;
  
  if (!title) {
    return res.status(400).json({ success: false, error: 'Title is required' });
  }
  
  const newItem = {
    id: nextId++,
    title,
    description: description || '',
    createdAt: new Date().toISOString()
  };
  
  items.push(newItem);
  
  res.status(201).json({ success: true, data: newItem });
});

// PUT /api/data/:id - Update item
router.put('/:id', (req, res) => {
  const index = items.findIndex(i => i.id === parseInt(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }
  
  const { title, description } = req.body;
  
  items[index] = {
    ...items[index],
    title: title || items[index].title,
    description: description !== undefined ? description : items[index].description,
    updatedAt: new Date().toISOString()
  };
  
  res.json({ success: true, data: items[index] });
});

// DELETE /api/data/:id - Delete item
router.delete('/:id', (req, res) => {
  const index = items.findIndex(i => i.id === parseInt(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }
  
  const deleted = items.splice(index, 1)[0];
  
  res.json({ success: true, data: deleted, message: 'Item deleted successfully' });
});

export default router;
