import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class TaxCalculatorController {
  
  /**
   * POST /api/tax-calculator/calculate
   * Calcula todos los impuestos de un producto
   */
  async calculateTaxes(req: Request, res: Response) {
    try {
      const { product_id, quantity, unit_price, discount_percentage, tip_percentage } = req.body;

      if (!product_id) {
        return res.status(400).json({
          success: false,
          message: 'product_id es requerido'
        });
      }

      console.log(`🧮 Calculando impuestos para producto: ${product_id}`);

      // Obtener producto con sus impuestos
      const product = await prisma.product.findUnique({
        where: { id_product: product_id },
        include: {
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: true
                }
              }
            },
            orderBy: {
              sort_order: 'asc'
            }
          }
        }
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
      }

      // Valores por defecto
      const qty = quantity || 1;
      const price = unit_price || Number(product.current_price);
      const discountPct = discount_percentage || 0;
      const tipPct = tip_percentage || 0;

      // 1. PRECIO BASE
      const precioBase = price * qty;

      // 2. DESCUENTO
      const descuento = precioBase * (discountPct / 100);
      const precioConDescuento = precioBase - descuento;

      // 3. CALCULAR IMPUESTOS EN ORDEN
      let baseActual = precioConDescuento;
      const impuestosCalculados: any[] = [];
      let totalImpuestos = 0;

      for (const pt of product.product_taxes) {
        const taxType = pt.tax_rate.tax_type;
        const taxRate = pt.tax_rate;

        let valorImpuesto = 0;

        // Calcular según tipo de impuesto
        if (taxRate.calc_mode === 'PERCENT') {
          // Impuesto porcentual (IVA, ICE)
          valorImpuesto = baseActual * (Number(taxRate.percent_value) / 100);
        } else if (taxRate.calc_mode === 'SPECIFIC') {
          // Impuesto específico (IRBPNR)
          valorImpuesto = Number(taxRate.specific_value) * qty;
        }

        impuestosCalculados.push({
          tax_type: taxType.name,
          tax_type_code: taxType.code,
          tariffCodeIva: taxRate.code_percentage,
          codeIva: taxType.code,
          rate: taxRate.percent_value ? Number(taxRate.percent_value) : Number(taxRate.specific_value),
          calc_mode: taxRate.calc_mode,
          baseImponible: baseActual,
          valueIva: Number(valorImpuesto.toFixed(2)),
          description: taxRate.description,
          sort_order: pt.sort_order
        });

        totalImpuestos += valorImpuesto;

        // Para el siguiente impuesto, la base incluye el impuesto anterior
        // (solo para impuestos en cascada como ICE → IVA)
        if (taxType.code === '1') { // ICE
          baseActual += valorImpuesto;
        }
      }

      // 4. CALCULAR PROPINA (sobre el subtotal sin impuestos)
      const propina = precioConDescuento * (tipPct / 100);

      // 5. TOTAL FINAL (subtotal + impuestos + propina)
      const subtotal = precioConDescuento;
      const total = subtotal + totalImpuestos + propina;

      // 6. PREPARAR RESPUESTA
      const resultado = {
        producto: {
          id_product: product.id_product,
          main_code: product.main_code,
          name: product.name,
          precio_catalogo: Number(product.current_price)
        },
        calculo: {
          cantidad: qty,
          precio_unitario: price,
          precio_base: Number(precioBase.toFixed(2)),
          descuento_porcentaje: discountPct,
          descuento_valor: Number(descuento.toFixed(2)),
          subtotal_sin_impuestos: Number(subtotal.toFixed(2)),
          propina_porcentaje: tipPct,
          propina_valor: Number(propina.toFixed(2))
        },
        impuestos: impuestosCalculados,
        totales: {
          total_impuestos: Number(totalImpuestos.toFixed(2)),
          propina: Number(propina.toFixed(2)),
          total_final: Number(total.toFixed(2))
        },
        detalle_para_factura: {
          mainCode: product.main_code,
          auxiliaryCode: product.auxiliary_code || "",
          description: product.name,
          unitValue: Number(price.toFixed(2)),
          amount: qty,
          discount: Number(descuento.toFixed(2)),
          subtotal: Number(subtotal.toFixed(2)),
          total: Number(total.toFixed(2)),
          propina: Number(propina.toFixed(2)),
          // Generar objetos de impuestos dinámicamente
          ...this.generateTaxObjects(impuestosCalculados)
        }
      };

      console.log(`✅ Cálculo completado: Total = $${total.toFixed(2)} (Propina: $${propina.toFixed(2)})`);

      res.json({
        code: "200",
        success: true,
        message: 'Cálculo de impuestos realizado exitosamente',
        data: resultado
      });

    } catch (error) {
      console.error('❌ Error en TaxCalculatorController.calculateTaxes:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Genera objetos de impuestos para el detalle de factura
   */
  private generateTaxObjects(impuestos: any[]): any {
    const result: any = {};

    impuestos.forEach(imp => {
      const taxName = imp.tax_type.toLowerCase();
      
      result[taxName] = {
        tariffCodeIva: imp.tariffCodeIva,
        codeIva: imp.codeIva,
        valueIva: imp.valueIva,
        baseImponible: imp.baseImponible
      };
    });

    return result;
  }

  /**
   * POST /api/tax-calculator/calculate-multiple
   * Calcula impuestos para múltiples productos
   */
  async calculateMultipleTaxes(req: Request, res: Response) {
    try {
      const { products } = req.body;

      if (!products || !Array.isArray(products)) {
        return res.status(400).json({
          success: false,
          message: 'Se requiere un array de productos'
        });
      }

      console.log(`🧮 Calculando impuestos para ${products.length} productos`);

      const resultados = [];
      let subtotalGeneral = 0;
      let totalImpuestosGeneral = 0;
      let totalGeneral = 0;

      for (const item of products) {
        const { product_id, quantity, unit_price, discount_percentage } = item;

        // Obtener producto
        const product = await prisma.product.findUnique({
          where: { id_product: product_id },
          include: {
            product_taxes: {
              include: {
                tax_rate: {
                  include: {
                    tax_type: true
                  }
                }
              },
              orderBy: {
                sort_order: 'asc'
              }
            }
          }
        });

        if (!product) {
          continue;
        }

        const qty = quantity || 1;
        const price = unit_price || Number(product.current_price);
        const discountPct = discount_percentage || 0;

        // Cálculos
        const precioBase = price * qty;
        const descuento = precioBase * (discountPct / 100);
        const precioConDescuento = precioBase - descuento;

        let baseActual = precioConDescuento;
        const impuestosCalculados: any[] = [];
        let totalImpuestos = 0;

        for (const pt of product.product_taxes) {
          const taxType = pt.tax_rate.tax_type;
          const taxRate = pt.tax_rate;

          let valorImpuesto = 0;

          if (taxRate.calc_mode === 'PERCENT') {
            valorImpuesto = baseActual * (Number(taxRate.percent_value) / 100);
          } else if (taxRate.calc_mode === 'SPECIFIC') {
            valorImpuesto = Number(taxRate.specific_value) * qty;
          }

          impuestosCalculados.push({
            tax_type: taxType.name,
            tariffCodeIva: taxRate.code_percentage,
            codeIva: taxType.code,
            valueIva: Number(valorImpuesto.toFixed(2)),
            baseImponible: Number(baseActual.toFixed(2))
          });

          totalImpuestos += valorImpuesto;

          if (taxType.code === '1') { // ICE
            baseActual += valorImpuesto;
          }
        }

        const total = precioConDescuento + totalImpuestos;

        // Generar objeto de impuestos
        const taxObjects: any = {};
        impuestosCalculados.forEach(imp => {
          const taxName = imp.tax_type.toLowerCase();
          taxObjects[taxName] = {
            tariffCodeIva: imp.tariffCodeIva,
            codeIva: imp.codeIva,
            valueIva: imp.valueIva,
            baseImponible: imp.baseImponible
          };
        });

        resultados.push({
          mainCode: product.main_code,
          auxiliaryCode: product.auxiliary_code || "",
          description: product.name,
          unitValue: Number(price.toFixed(2)),
          amount: qty,
          discount: Number(descuento.toFixed(2)),
          subtotal: Number(precioConDescuento.toFixed(2)),
          total: Number(total.toFixed(2)),
          ...taxObjects
        });

        subtotalGeneral += precioConDescuento;
        totalImpuestosGeneral += totalImpuestos;
        totalGeneral += total;
      }

      console.log(`✅ Cálculo completado: ${products.length} productos, Total = $${totalGeneral.toFixed(2)}`);

      res.json({
        code: "200",
        success: true,
        message: 'Cálculo de impuestos realizado exitosamente',
        data: {
          details: resultados,
          totales: {
            subtotal_sin_impuestos: Number(subtotalGeneral.toFixed(2)),
            total_impuestos: Number(totalImpuestosGeneral.toFixed(2)),
            total_factura: Number(totalGeneral.toFixed(2))
          }
        }
      });

    } catch (error) {
      console.error('❌ Error en TaxCalculatorController.calculateMultipleTaxes:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

// Función para configurar las rutas
export function setupTaxCalculatorRoutes(app: any) {
  const taxCalculatorController = new TaxCalculatorController();

  app.post('/api/tax-calculator/calculate', requireRoles(UserRole.CLIENTE), taxCalculatorController.calculateTaxes.bind(taxCalculatorController));
  app.post('/api/tax-calculator/calculate-multiple', requireRoles(UserRole.CLIENTE), taxCalculatorController.calculateMultipleTaxes.bind(taxCalculatorController));

  console.log('✅ Rutas de TaxCalculator configuradas');
}
