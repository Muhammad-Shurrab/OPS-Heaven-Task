const express = require("express");
const { Op } = require("sequelize");
const { Product, ProductVariant, Category, Discount } = require("../models");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const {
  productValidation,
  handleValidationErrors,
} = require("../middleware/validation");

const router = express.Router();

// Get all products with filtering, searching, and pagination
router.get("/", async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category_id,
      min_price,
      max_price,
      stock_level,
      sort_by = "created_at",
      sort_order = "DESC",
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    // Search functionality
    if (search) {
      where.name = { [Op.like]: `%${search}%` };
    }

    // Category filter
    if (category_id) {
      where.category_id = category_id;
    }

    // Price range filter
    if (min_price || max_price) {
      where.base_price = {};
      if (min_price) where.base_price[Op.gte] = min_price;
      if (max_price) where.base_price[Op.lte] = max_price;
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: ProductVariant,
          as: "variants",
          where: stock_level
            ? { stock_quantity: { [Op.gte]: stock_level } }
            : undefined,
          required: !!stock_level,
          attributes: [
            "id",
            "variant_type",
            "variant_value",
            "price",
            "stock_quantity",
            "sku",
          ],
        },
        {
          model: Discount,
          as: "discounts",
          through: { attributes: [] },
          where: { is_active: true },
          required: false,
        },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort_by, sort_order.toUpperCase()]],
      distinct: true,
    });

    res.json({
      products,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// Get single product
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: ProductVariant,
          as: "variants",
          attributes: [
            "id",
            "variant_type",
            "variant_value",
            "price",
            "stock_quantity",
            "sku",
            "is_active",
          ],
        },
        {
          model: Discount,
          as: "discounts",
          through: { attributes: [] },
          where: { is_active: true },
          required: false,
        },
      ],
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

// Create product (Admin only)
router.post(
  "/",
  authenticateToken,
  requireAdmin,
  productValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const { name, description, category_id, base_price, is_active } =
        req.body;

      const product = await Product.create({
        name,
        description,
        category_id,
        base_price,
        is_active,
      });

      // Fetch the created product with associations
      const createdProduct = await Product.findByPk(product.id, {
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name"],
          },
          {
            model: ProductVariant,
            as: "variants",
          },
        ],
      });

      res.status(201).json({
        message: "Product created successfully",
        product: createdProduct,
      });
    } catch (error) {
      console.error("Create product error:", error);
      res.status(500).json({ error: "Failed to create product" });
    }
  }
);

// Update product (Admin only)
router.put(
  "/:id",
  authenticateToken,
  requireAdmin,
  productValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const { name, description, category_id, base_price, is_active } =
        req.body;

      const [updatedRows] = await Product.update(
        { name, description, category_id, base_price, is_active },
        { where: { id: req.params.id } }
      );

      if (updatedRows === 0) {
        return res.status(404).json({ error: "Product not found" });
      }

      const updatedProduct = await Product.findByPk(req.params.id, {
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name"],
          },
          {
            model: ProductVariant,
            as: "variants",
          },
        ],
      });

      res.json({
        message: "Product updated successfully",
        product: updatedProduct,
      });
    } catch (error) {
      console.error("Update product error:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  }
);

// Delete product (Admin only)
router.delete("/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const deletedRows = await Product.destroy({
      where: { id: req.params.id },
    });

    if (deletedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

module.exports = router;
