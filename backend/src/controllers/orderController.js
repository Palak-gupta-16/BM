// src/controllers/orderController.js
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');
const ActivityLog = require('../models/ActivityLog');
const { getNextSequence } = require('../utils/counter');
const { canTransition } = require('../utils/stateMachine');

async function addHistory(order, user, from, to, note) {
  order.history = order.history || [];
  order.history.push({ by: user._id, from, to, note });
}

async function logActivity(user, action, resourceType, resourceId, payload) {
  await ActivityLog.create({ user: user._id, action, resourceType, resourceId, payload });
}

// Create order (dispatch / purchase)
const createOrder = async (req, res) => {
  try {
    const { type, customerOrSupplier, vehicle, products } = req.body;
    if (!type || !products || !Array.isArray(products) || products.length === 0) return res.status(400).json({ message: 'Missing fields' });

    const orderNumber = await getNextSequence('orderNumber');

    // initial status remains pending_guard_approval
    const order = await Order.create({
      orderNumber,
      type,
      status: 'pending_guard_approval',
      customerOrSupplier,
      vehicle,
      products,
      createdBy: req.user ? req.user._id : null
    });

    await addHistory(order, req.user, null, 'pending_guard_approval', 'Order created');
    await order.save();

    await logActivity(req.user, 'order_created', 'Order', order._id, { orderNumber, type });

    return res.status(201).json({ message: 'Order created', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// helper to move order state (validates transitions)
const transitionOrder = async (order, user, toState, note) => {
  const from = order.status;
  if (from === toState) return; // noop
  if (!canTransition(from, toState)) {
    const err = new Error(`Invalid transition from ${from} to ${toState}`);
    err.status = 400;
    throw err;
  }
  order.status = toState;
  await addHistory(order, user, from, toState, note || '');
};

// Guard approve (entry) -> set to inside_factory_pending_empty_weight (or _purchase variant)
const guardApprove = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const toState = order.type === 'dispatch' ? 'inside_factory_pending_empty_weight' : 'inside_factory_pending_empty_weight_purchase';
    await transitionOrder(order, req.user, toState, 'Guard approved entry');

    await order.save();
    await logActivity(req.user, 'guard_approved', 'Order', order._id, { toState });
    res.json({ message: 'Guard approved', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Record empty weight
const recordEmptyWeight = async (req, res) => {
  try {
    const { emptyWeight, slipUrl } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.weights = order.weights || {};
    order.weights.emptyWeight = emptyWeight;
    if (slipUrl) order.weights.emptySlipUrl = slipUrl;

    // move to next appropriate state
    const toState = order.type === 'dispatch' ? 'inside_factory_pending_loading' : 'inside_factory_pending_unloading';
    await transitionOrder(order, req.user, toState, 'Empty weight recorded');

    await order.save();
    await logActivity(req.user, 'record_empty_weight', 'Order', order._id, { emptyWeight, slipUrl, toState });
    res.json({ message: 'Empty weight recorded', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Ready for loading (Weighbridge / GM) => for dispatch: set inside_factory_pending_loading (if needed)
const readyForLoading = async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // this endpoint is mostly informational — keep idempotent
    await addHistory(order, req.user, order.status, order.status, 'Ready for loading signalled');
    await order.save();
    await logActivity(req.user, 'ready_for_loading', 'Order', order._id, {});
    res.json({ message: 'Ready for loading noted', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Accept for loading (Loading supervisor accepts)
const acceptForLoading = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // ensure proper status
    if (!['inside_factory_pending_loading'].includes(order.status)) {
      return res.status(400).json({ message: `Order not in loading state (current: ${order.status})` });
    }

    order.loadingDetails = order.loadingDetails || {};
    order.loadingDetails.acceptedBy = req.user._id;
    await addHistory(order, req.user, order.status, order.status, 'Loading accepted by supervisor');
    await order.save();
    await logActivity(req.user, 'accept_for_loading', 'Order', order._id, {});
    res.json({ message: 'Order accepted for loading', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Complete loading -> record bundles and compute totalLoadedWeight, decrement finished_product inventory for dispatch
const completeLoading = async (req, res) => {
  try {
    const { bundles, weightPerBundle, productLoads } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // only valid in loading stage
    if (!['inside_factory_pending_loading'].includes(order.status)) {
      return res.status(400).json({ message: `Order not in loading stage (current: ${order.status})` });
    }

    let totalLoadedWeight = 0;
    if (Array.isArray(productLoads) && productLoads.length > 0) {
      productLoads.forEach(p => {
        totalLoadedWeight += (p.bundles || 0) * (p.weightPerBundle || 0);
      });
    } else {
      totalLoadedWeight = (bundles || 0) * (weightPerBundle || 0);
    }

    order.loadingDetails = {
      ...order.loadingDetails,
      bundles,
      totalLoadedWeight
    };

    // decrement finished goods inventory for dispatch
    if (order.type === 'dispatch') {
      for (const prod of order.products) {
        const dec = prod.bundles || prod.quantity || 0;
        if (dec > 0) {
          await Inventory.findOneAndUpdate(
            { name: prod.name, type: 'finished_product' },
            { $inc: { quantity: -dec } },
            { upsert: false }
          );
        }
      }
    }

    // transition
    await transitionOrder(order, req.user, 'inside_factory_pending_final_weight', 'Loading completed');
    await order.save();

    await logActivity(req.user, 'complete_loading', 'Order', order._id, { totalLoadedWeight });
    res.json({ message: 'Loading completed', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Record final weight
const recordFinalWeight = async (req, res) => {
  try {
    const { finalWeight, slipUrl } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.weights = order.weights || {};
    if (typeof finalWeight === 'number') order.weights.finalWeight = finalWeight;
    if (slipUrl) order.weights.finalSlipUrl = slipUrl;

    // compute net weight
    if (order.weights.emptyWeight != null && order.weights.finalWeight != null) {
      order.netWeight = order.weights.finalWeight - order.weights.emptyWeight;
    }

    // decide next state: dispatch or purchase pathway
    const toState = order.type === 'dispatch' ? 'ready_for_billing' : 'ready_for_billing_purchase';

    // determine correct previous for purchase path
    // if purchase path had unloading states, ensure transition exists
    await transitionOrder(order, req.user, toState, 'Final weight recorded');

    await order.save();

    await logActivity(req.user, 'record_final_weight', 'Order', order._id, { finalWeight, slipUrl, toState });
    res.json({ message: 'Final weight recorded', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Generate invoice & change ready_for_dispatch or ready_for_exit_purchase accordingly
const generateInvoice = async (req, res) => {
  try {
    const { amount } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const billNumber = await getNextSequence('billNumber');
    order.invoice = { billNumber, amount, pdfUrl: null };

    // For dispatch -> ready_for_dispatch; for purchase -> ready_for_exit_purchase
    const toState = order.type === 'dispatch' ? 'ready_for_dispatch' : 'ready_for_exit_purchase';
    await transitionOrder(order, req.user, toState, 'Invoice generated');

    // Inventory: for purchases, add raw_material to stock (simulate immediate procurement)
    if (order.type === 'purchase') {
      for (const prod of order.products) {
        const qty = prod.quantity || prod.bundles || 0;
        if (qty > 0) {
          await Inventory.findOneAndUpdate(
            { name: prod.name, type: 'raw_material' },
            { $inc: { quantity: qty } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        }
      }
    }

    await order.save();
    await logActivity(req.user, 'generate_invoice', 'Order', order._id, { billNumber, amount, toState });
    res.json({ message: 'Invoice generated', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Mark exited -> completed
const markExited = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // For purchase pathway, ensure it's ready_for_exit_purchase; for dispatch ensure ready_for_dispatch
    const expected = order.type === 'dispatch' ? 'ready_for_dispatch' : 'ready_for_exit_purchase';
    if (order.status !== expected) {
      return res.status(400).json({ message: `Order must be in ${expected} before exit (current ${order.status})` });
    }

    await transitionOrder(order, req.user, 'completed', 'Vehicle exited / flow completed');

    await order.save();
    await logActivity(req.user, 'mark_exited', 'Order', order._id, {});
    res.json({ message: 'Vehicle exited, order completed', order });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message });
  }
};

// Get orders with filters and pagination
const getOrders = async (req, res) => {
  try {
    const { status, type, page = 1, perPage = 25 } = req.query;
    const q = {};
    if (status) q.status = status;
    if (type) q.type = type;
    const skip = (Math.max(1, parseInt(page)) - 1) * Math.max(1, parseInt(perPage));
    const orders = await Order.find(q).sort({ createdAt: -1 }).skip(skip).limit(Math.min(500, parseInt(perPage)));
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createOrder,
  guardApprove,
  recordEmptyWeight,
  readyForLoading,
  acceptForLoading,
  completeLoading,
  recordFinalWeight,
  generateInvoice,
  markExited,
  getOrders
};
