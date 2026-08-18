import 'dotenv/config';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

import router from './Routes/routes.js';
import Loginroute from './Routes/loginRoute.js';
import cartRoute from './Routes/cart.js';

app.use(router);
app.use(Loginroute);
app.use(cartRoute);

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many auth attempts, please try again later'
});
app.use('/api/login', authLimiter);
app.use('/api/signup', authLimiter);

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) {
        return next(err);
    }
    res.status(err.status || 500).json({
        message: err.message || 'Internal server error'
    });
});

import mongoose from 'mongoose';
mongoose.connect(process.env.MONGO_URL)
    .then(() => {
        console.log('Database connected..');
        app.listen(process.env.PORT || 3000, () => {
            console.log(`server: http://localhost:${process.env.PORT || 3000}`);
        });
    })
    .catch((err) => {
        console.log(err.message);
    });