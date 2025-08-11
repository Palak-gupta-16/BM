// src/utils/stateMachine.js

const transitions = {
  // initial -> guard
  pending_guard_approval: ['inside_factory_pending_empty_weight'],

  // dispatch flow
  inside_factory_pending_empty_weight: ['inside_factory_pending_loading'],
  inside_factory_pending_loading: ['inside_factory_pending_final_weight'],
  inside_factory_pending_final_weight: ['ready_for_billing'],
  ready_for_billing: ['ready_for_dispatch'],
  ready_for_dispatch: ['completed'],

  // purchase flow
  inside_factory_pending_empty_weight_purchase: ['inside_factory_pending_unloading'],
  inside_factory_pending_unloading: ['inside_factory_pending_unloaded'],
  inside_factory_pending_unloaded: ['inside_factory_pending_final_weight_purchase'],
  inside_factory_pending_final_weight_purchase: ['ready_for_billing_purchase'],
  ready_for_billing_purchase: ['ready_for_exit_purchase'],
  ready_for_exit_purchase: ['completed'] // exit ends the flow for both types
};

function canTransition(from, to) {
  if (!from || !to) return false;
  const allowed = transitions[from] || [];
  return allowed.includes(to);
}

module.exports = { canTransition, transitions };
