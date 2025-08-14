const { body, validationResult } = require("express-validator");

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: "Validation failed",
      details: errors.array(),
    });
  }
  next();
};

const productValidation = [
  body("name").notEmpty().withMessage("Product name is required"),
  body("base_price")
    .isFloat({ min: 0 })
    .withMessage("Base price must be a positive number"),
  body("category_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Category ID must be a positive integer"),
];

const variantValidation = [
  body("product_id").isInt({ min: 1 }).withMessage("Product ID is required"),
  body("variant_type").notEmpty().withMessage("Variant type is required"),
  body("variant_value").notEmpty().withMessage("Variant value is required"),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a positive number"),
  body("stock_quantity")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock quantity must be non-negative"),
];

const discountValidation = [
  body("code").notEmpty().withMessage("Discount code is required"),
  body("discount_type")
    .isIn(["percentage", "fixed"])
    .withMessage("Discount type must be percentage or fixed"),
  body("discount_value")
    .isFloat({ min: 0 })
    .withMessage("Discount value must be positive"),
];

module.exports = {
  handleValidationErrors,
  productValidation,
  variantValidation,
  discountValidation,
};
