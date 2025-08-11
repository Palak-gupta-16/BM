// src/validators/orderValidators.js
const Joi = require('joi');

const product = Joi.object({
  name: Joi.string().required(),
  dimensions: Joi.string().allow('', null),
  length: Joi.string().allow('', null),
  bundles: Joi.number().integer().min(0).optional(),
  weightPerBundle: Joi.number().min(0).optional(),
  quantity: Joi.number().min(0).optional()
});

const createOrder = Joi.object({
  type: Joi.string().valid('dispatch','purchase').required(),
  customerOrSupplier: Joi.string().allow('', null),
  vehicle: Joi.object({ number: Joi.string().required(), driverName: Joi.string().allow('', null) }).required(),
  products: Joi.array().items(product).min(1).required()
});

const weightRecord = Joi.object({
  emptyWeight: Joi.number().min(0),
  finalWeight: Joi.number().min(0),
  slipUrl: Joi.string().allow('', null)
});

const loadingComplete = Joi.object({
  bundles: Joi.number().integer().min(0).required(),
  weightPerBundle: Joi.number().min(0).required(),
  productLoads: Joi.array().items(Joi.object({
    productIndex: Joi.number().integer().min(0),
    bundles: Joi.number().integer().min(0),
    weightPerBundle: Joi.number().min(0)
  })).optional()
});

const generateInvoice = Joi.object({
  amount: Joi.number().min(0).required()
});

module.exports = { createOrder, weightRecord, loadingComplete, generateInvoice };
