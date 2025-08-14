const express = require("express");
const PDFDocument = require("pdfkit");
const { Product, ProductVariant, Category, Discount } = require("../models");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// Generate PDF report
router.get(
  "/products-pdf",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const products = await Product.findAll({
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["name"],
          },
          {
            model: ProductVariant,
            as: "variants",
            attributes: [
              "variant_type",
              "variant_value",
              "stock_quantity",
              "price",
            ],
          },
        ],
      });

      // Create PDF document
      const doc = new PDFDocument();

      // Set response headers
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="products-report.pdf"'
      );

      // Pipe PDF to response
      doc.pipe(res);

      // Add content
      doc.fontSize(20).text("Products Report", 100, 100);
      doc.moveDown();

      let yPosition = 150;

      products.forEach((product, index) => {
        if (yPosition > 700) {
          doc.addPage();
          yPosition = 50;
        }

        doc.fontSize(14).text(`${index + 1}. ${product.name}`, 100, yPosition);
        yPosition += 20;

        doc
          .fontSize(10)
          .text(`Category: ${product.category?.name || "N/A"}`, 120, yPosition);
        yPosition += 15;

        doc.text(`Base Price: ${product.base_price}`, 120, yPosition);
        yPosition += 15;

        if (product.variants && product.variants.length > 0) {
          doc.text("Variants:", 120, yPosition);
          yPosition += 15;

          product.variants.forEach((variant) => {
            doc.text(
              `- ${variant.variant_type}: ${variant.variant_value} (Stock: ${variant.stock_quantity})`,
              140,
              yPosition
            );
            yPosition += 12;
          });
        }

        yPosition += 10;
      });

      doc.end();
    } catch (error) {
      console.error("PDF generation error:", error);
      res.status(500).json({ error: "Failed to generate PDF report" });
    }
  }
);

module.exports = router;
