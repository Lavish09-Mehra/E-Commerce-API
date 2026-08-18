import express from 'express';

import { Stock } from '../Database/ecomm.js';
import { Register } from '../Database/users.js';
import { VerifyToken, requireRole } from '../Middleware/auth.js';

const router = express.Router();
const requireAdmin = requireRole('admin');

router.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'I am Up Boss.. Ready'
    });
});

router.post('/api/store', VerifyToken, requireAdmin, async (req, res) => {
    try {
        const { productName, description, category, price, quantity, InStock } = req.body;

        if (!productName || !description || !category || price == null || quantity == null) {
            return res.status(400).json({ message: 'All required fields must be provided' });
        }

        const stock = new Stock({
            user: req.user.id,
            productName, description, category,
            price, quantity, InStock
        });
        await stock.save();
        res.status(201).json({
            message: 'Successfully filled the inventory..',
            product: stock
        });
    }
    catch (err) {
        res.status(500).json({
            message: 'oops.. something went wrong',
            error: err.message
        });
    }
});

router.get('/api/explore', VerifyToken, async (req, res) => {
    try {
        const { search, category, page = 1, limit = 20, inStock } = req.query;
        const query = {};

        if (search) {
            query.$or = [
                { productName: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }
        if (category) {
            query.category = category;
        }
        if (inStock !== undefined) {
            query.InStock = inStock === 'true';
        }

        const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
        const limitNumber = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

        const total = await Stock.countDocuments(query);
        const stock = await Stock.find(query)
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber);

        res.json({
            items: stock,
            total,
            page: pageNumber,
            totalPages: Math.ceil(total / limitNumber)
        });
    }
    catch (err) {
        res.status(404).json({ message: 'Aww.. Nothing found', error: err.message });
    }
});

router.get('/api/explore/:productCategory', VerifyToken, async (req, res) => {
    try {
        const productCategory = req.params.productCategory;
        const items = await Stock.find({ category: productCategory });

        if (!items.length) {
            return res.status(404).json({
                message: `${productCategory} Not found`
            });
        }
        return res.status(200).json({
            message: 'Succes..',
            items
        });
    }
    catch (err) {
        res.status(404).json({
            message: 'oops.. Not found',
            error: err.message
        });
    }
});

router.get('/api/products/:productId', VerifyToken, async (req, res) => {
    try {
        const product = await Stock.findById(req.params.productId);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }
        return res.status(200).json({ product });
    }
    catch (err) {
        res.status(404).json({
            message: 'oops.. Not found',
            error: err.message
        });
    }
});

router.put('/api/products/:productId', VerifyToken, requireAdmin, async (req, res) => {
    try {
        const { productName, description, category, price, quantity, InStock } = req.body;
        const product = await Stock.findByIdAndUpdate(
            req.params.productId,
            { productName, description, category, price, quantity, InStock },
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ message: 'Product updated', product });
    }
    catch (err) {
        res.status(400).json({
            message: 'oops.. Update failed',
            error: err.message
        });
    }
});

router.delete('/api/products/:productId', VerifyToken, requireAdmin, async (req, res) => {
    try {
        const product = await Stock.findByIdAndDelete(req.params.productId);

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ message: 'Product deleted' });
    }
    catch (err) {
        res.status(400).json({
            message: 'oops.. Delete failed',
            error: err.message
        });
    }
});

router.get('/api/profile/:userid', VerifyToken, async (req, res) => {
    try {
        const userId = req.params.userid;
        const profile = await Register.findById(userId);

        if (!profile) {
            return res.status(404).json({
                message: `User ${userId} not found`
            });
        }
        return res.status(200).json({ profile });
    }
    catch (err) {
        res.status(404).json({
            message: 'oops.. Not found',
            error: err.message
        });
    }
});

export default router;