const express = require("express");
const { ProductVariant, Product } = require("../models");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const {
  variantValidation,
  handleValidationErrors,
} = require("../middleware/validation");

const router = express.Router();

// Get all variants for a product
router.get("/product/:productId", async (req, res) => {
  try {
    const variants = await ProductVariant.findAll({
      where: { product_id: req.params.productId },
      include: [
        {
          model: Product,
          as: "product",
          attributes: ["id", "name"],
        },
      ],
    });

    res.json(variants);
  } catch (error) {
    console.error("Get variants error:", error);
    res.status(500).json({ error: "Failed to fetch variants" });
  }
});

// Create variant (Admin only)
router.post(
  "/",
  authenticateToken,
  requireAdmin,
  variantValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const {
        product_id,
        variant_type,
        variant_value,
        price,
        stock_quantity,
        sku,
      } = req.body;

      // Check if product exists
      const product = await Product.findByPk(product_id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      const variant = await ProductVariant.create({
        product_id,
        variant_type,
        variant_value,
        price,
        stock_quantity,
        sku,
      });

      res.status(201).json({
        message: "Variant created successfully",
        variant,
      });
    } catch (error) {
      console.error("Create variant error:", error);
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({ error: "SKU already exists" });
      }
      res.status(500).json({ error: "Failed to create variant" });
    }
  }
);

// Update variant (Admin only)
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      variant_type,
      variant_value,
      price,
      stock_quantity,
      sku,
      is_active,
    } = req.body;

    const [updatedRows] = await ProductVariant.update(
      { variant_type, variant_value, price, stock_quantity, sku, is_active },
      { where: { id: req.params.id } }
    );

    if (updatedRows === 0) {
      return res.status(404).json({ error: "Variant not found" });
    }

    const updatedVariant = await ProductVariant.findByPk(req.params.id);

    res.json({
      message: "Variant updated successfully",
      variant: updatedVariant,
    });
  } catch (error) {
    console.error("Update variant error:", error);
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ error: "SKU already exists" });
    }
    res.status(500).json({ error: "Failed to update variant" });
  }
});

// Delete variant (Admin only)
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const deletedRows = await ProductVariant.destroy({
      where: { id: req.params.id },
    });

    if (deletedRows === 0) {
      return res.status(404).json({ error: "Variant not found" });
    }

    res.json({ message: "Variant deleted successfully" });
  } catch (error) {
    console.error("Delete variant error:", error);
    res.status(500).json({ error: "Failed to delete variant" });
  }
});

module.exports = router;
