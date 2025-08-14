const express = require("express");
const { Discount, Product, ProductDiscount } = require("../models");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const {
  discountValidation,
  handleValidationErrors,
} = require("../middleware/validation");

const router = express.Router();

// Get all discounts
router.get("/", async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows: discounts } = await Discount.findAndCountAll({
      include: [
        {
          model: Product,
          as: "products",
          through: { attributes: [] },
          attributes: ["id", "name"],
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["created_at", "DESC"]],
    });

    res.json({
      discounts,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Get discounts error:", error);
    res.status(500).json({ error: "Failed to fetch discounts" });
  }
});

// Create discount (Admin only)
router.post(
  "/",
  authenticateToken,
  requireAdmin,
  discountValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const {
        code,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount,
        start_date,
        end_date,
        usage_limit,
        product_ids,
      } = req.body;

      const discount = await Discount.create({
        code,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount,
        start_date,
        end_date,
        usage_limit,
      });

      // Associate with products if provided
      if (product_ids && product_ids.length > 0) {
        await discount.setProducts(product_ids);
      }

      res.status(201).json({
        message: "Discount created successfully",
        discount,
      });
    } catch (error) {
      console.error("Create discount error:", error);
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({ error: "Discount code already exists" });
      }
      res.status(500).json({ error: "Failed to create discount" });
    }
  }
);

// Update discount (Admin only)
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      start_date,
      end_date,
      is_active,
      usage_limit,
      product_ids,
    } = req.body;

    const [updatedRows] = await Discount.update(
      {
        code,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount,
        start_date,
        end_date,
        is_active,
        usage_limit,
      },
      { where: { id: req.params.id } }
    );

    if (updatedRows === 0) {
      return res.status(404).json({ error: "Discount not found" });
    }

    const discount = await Discount.findByPk(req.params.id);

    // Update product associations if provided
    if (product_ids) {
      await discount.setProducts(product_ids);
    }

    res.json({
      message: "Discount updated successfully",
      discount,
    });
  } catch (error) {
    console.error("Update discount error:", error);
    res.status(500).json({ error: "Failed to update discount" });
  }
});

// Delete discount (Admin only)
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const deletedRows = await Discount.destroy({
      where: { id: req.params.id },
    });

    if (deletedRows === 0) {
      return res.status(404).json({ error: "Discount not found" });
    }

    res.json({ message: "Discount deleted successfully" });
  } catch (error) {
    console.error("Delete discount error:", error);
    res.status(500).json({ error: "Failed to delete discount" });
  }
});

module.exports = router;
