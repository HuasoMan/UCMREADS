'use strict';

// Las pruebas usan SIEMPRE una base aislada (ucmreads_test), nunca la de desarrollo.
require('dotenv').config({ quiet: true });
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.DB_NAME_TEST || 'ucmreads_test';
process.env.SEED_DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'demo-ucmreads';
