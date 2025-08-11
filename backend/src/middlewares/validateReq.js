// src/middlewares/validateReq.js
module.exports = (schema) => (req, res, next) => {
  const obj = req.method === 'GET' ? req.query : req.body;
  const { error } = schema.validate(obj);
  if (error) return res.status(400).json({ message: error.details[0].message });
  next();
};
