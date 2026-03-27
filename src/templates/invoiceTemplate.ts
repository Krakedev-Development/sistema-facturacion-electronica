/**
 * Plantilla HTML para factura electrónica ecuatoriana
 * Usa Handlebars para renderizar y CSS moderno para evitar superposición
 */

export const invoiceHtmlTemplate = `
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  /* Fuente segura con fallbacks */
  :root { 
    --font: {{fontFamily}};
    --fs-12: 12px;
    --fs-10: 10px;
    --fs-14: 14px;
    --fs-16: 16px;
    --fs-18: 18px;
  }
  
  * {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  
  body {
    font-family: var(--font);
    font-size: var(--fs-12);
    line-height: 1.4;
    color: #111;
    margin: 0;
    padding: 0;
  }
  
  .row {
    display: flex;
    gap: 12px;
    margin-bottom: 12px;
    align-items: flex-start; /* Alinear al inicio para que las alturas sean independientes */
  }
  
  .col {
    flex: 1;
  }
  
  /* Layout específico para el área de pagos y totales */
  .row.layout-compact {
    align-items: stretch; /* Hacer que ambas columnas tengan la misma altura */
  }
  
  .col-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .card {
    border: 1px solid #333;
    border-radius: 4px;
    padding: 12px;
    box-sizing: border-box;
  }
  
  h1, h2, h3, p {
    margin: 0;
    padding: 0;
  }
  
  .muted {
    color: #555;
  }
  
  .title {
    font-size: var(--fs-18);
    font-weight: 700;
    margin-bottom: 8px;
  }
  
  .subtitle {
    font-size: var(--fs-14);
    font-weight: 700;
    margin-bottom: 8px;
  }
  
  .small {
    font-size: var(--fs-10);
  }
  
  .mb8 {
    margin-bottom: 8px;
  }
  
  .mb12 {
    margin-bottom: 12px;
  }
  
  .mb16 {
    margin-bottom: 16px;
  }
  
  /* Tablas con layout fijo para evitar solapamiento */
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  
  th, td {
    border: 1px solid #333;
    padding: 6px 8px;
    vertical-align: top;
    word-wrap: break-word;
    overflow-wrap: anywhere;
    font-size: var(--fs-10);
  }
  
  th {
    background: #f3f4f6;
    text-align: left;
    font-weight: 700;
  }
  
  .right {
    text-align: right;
  }
  
  .center {
    text-align: center;
  }
  
  /* Header con grid para mejor alineación */
  .header {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;
  }
  
  .logo {
    width: 100px;
    height: auto;
    object-fit: contain;
    margin-bottom: 8px;
  }
  
  .barcode {
    width: 100%;
    max-width: 280px;
    height: auto;
    object-fit: contain;
    margin-top: 8px;
  }
  
  /* Totales sin bordes */
  .totals td {
    border: none;
    padding: 4px 8px;
  }
  
  .totals .label {
    text-align: right;
    padding-right: 8px;
    font-size: var(--fs-10);
  }
  
  .totals .value {
    text-align: right;
    min-width: 100px;
    font-size: var(--fs-10);
  }
  
  .totals .grand-total {
    font-weight: 700;
    font-size: var(--fs-12);
    border-top: 2px solid #333;
    padding-top: 6px;
  }
  
  /* Clave de acceso con word-break */
  .access-key {
    word-break: break-all;
    font-size: 9px;
    line-height: 1.3;
  }
  
</style>
</head>
<body>

  <!-- ========== ENCABEZADO ========== -->
  <div class="header">
    <!-- Columna izquierda: Emisor -->
    <div class="card">
      <div class="row" style="align-items: flex-start;">
        <div style="min-width:110px;">
          {{#if emisor.logoDataUrl}}
          <img class="logo" src="{{emisor.logoDataUrl}}" alt="Logo" />
          {{else}}
          <div style="width:100px; height:60px; border:1px solid #ccc; display:flex; align-items:center; justify-content:center; font-size:10px; color:#999;">
            LOGO
          </div>
          {{/if}}
        </div>
        <div class="col">
          <div class="title">{{emisor.razonSocial}}</div>
          <div class="small mb8">{{emisor.nombreComercial}}</div>
          <div class="small"><b>R.U.C.:</b> {{emisor.ruc}}</div>
          <div class="small"><b>Dirección:</b> {{emisor.dirMatriz}}</div>
          <div class="small"><b>Teléfono:</b> {{emisor.telefono}}</div>
          <div class="small"><b>Email:</b> {{emisor.email}}</div>
          <div class="small"><b>OBLIGADO A LLEVAR CONTABILIDAD:</b> {{emisor.obligadoContab}}</div>
        </div>
      </div>
    </div>

    <!-- Columna derecha: Factura -->
    <div class="card">
      <div class="title center mb8">FACTURA</div>
      <div class="center mb8"><b style="font-size:14px;">No. {{emisor.numero}}</b></div>
      
      <div class="small mb8">
        <b>NÚMERO DE AUTORIZACIÓN:</b>
      </div>
      <div class="access-key mb8">{{autorizacion.numeroAutorizacion}}</div>
      
      <div class="small mb8">
        <b>FECHA Y HORA AUTORIZACIÓN:</b><br/>
        {{autorizacion.fechaAutorizacion}}
      </div>
      
      <div class="small mb8">
        <b>AMBIENTE:</b> {{emisor.ambiente}}<br/>
        <b>EMISIÓN:</b> {{autorizacion.tipoEmision}}<br/>
        <b>CLAVE DE ACCESO:</b>
      </div>
      <div class="access-key mb8">{{autorizacion.claveAcceso}}</div>
      
      {{#if autorizacion.barcodeDataUrl}}
      <div class="center">
        <img class="barcode" src="{{autorizacion.barcodeDataUrl}}" alt="Código de Barras" />
      </div>
      {{/if}}
    </div>
  </div>

  <!-- ========== INFORMACIÓN DEL COMPRADOR ========== -->
  <div class="card mb12">
    <div class="subtitle">INFORMACIÓN DEL COMPRADOR</div>
    <div class="row">
      <div class="col">
        <div class="small"><b>Razón Social / Nombres y Apellidos:</b> {{comprador.razonSocial}}</div>
        <div class="small"><b>Identificación:</b> {{comprador.identificacion}}</div>
        <div class="small"><b>Fecha Emisión:</b> {{autorizacion.fechaEmision}}</div>
      </div>
      <div class="col">
        <div class="small"><b>Dirección:</b> {{comprador.direccion}}</div>
        <div class="small"><b>Teléfono:</b> {{comprador.telefono}}</div>
        <div class="small"><b>Correo:</b> {{comprador.email}}</div>
      </div>
    </div>
  </div>

  <!-- ========== DETALLES DE PRODUCTOS ========== -->
  <div class="card mb12">
    <div class="subtitle">DETALLES DE PRODUCTOS</div>
    <table>
      <thead>
        <tr>
          <th style="width:15%;">Cod. Principal</th>
          <th style="width:35%;">Descripción</th>
          <th class="right" style="width:10%;">Cant.</th>
          <th class="right" style="width:13%;">Precio Unit.</th>
          <th class="right" style="width:12%;">Descuento</th>
          <th class="right" style="width:15%;">Precio Total</th>
        </tr>
      </thead>
      <tbody>
        {{#each detalles}}
        <tr>
          <td>{{codigo}}</td>
          <td>{{descripcion}}</td>
          <td class="right">{{cantidad}}</td>
          <td class="right">\${{money precioUnitario}}</td>
          <td class="right">\${{money descuento}}</td>
          <td class="right">\${{money precioTotalSinImpuesto}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
  </div>

  <!-- ========== LAYOUT COMPACTO: IZQUIERDA (INFO+PAGO) + DERECHA (TOTALES) ========== -->
  <div class="row layout-compact">
    <!-- COLUMNA IZQUIERDA: Información Adicional + Forma de Pago (apiladas) -->
    <div class="col col-stack" style="width: 60%;">
      <!-- Información Adicional -->
      <div class="card">
        <div class="subtitle">Información Adicional</div>
        {{#each infoAdicional}}
        <div class="small">{{nombre}}: {{valor}}</div>
        {{/each}}
      </div>

      <!-- Forma de Pago -->
      <div class="card">
        <div class="subtitle">Forma de Pago</div>
        <table>
          <thead>
            <tr>
              <th>Forma Pago</th>
              <th class="right">Total</th>
              <th class="center">Plazo</th>
              <th class="center">Unidad Tiempo</th>
            </tr>
          </thead>
          <tbody>
            {{#each pagos}}
            <tr>
              <td>{{formaPago}}</td>
              <td class="right">\${{money total}}</td>
              <td class="center">{{plazo}}</td>
              <td class="center">{{unidadTiempo}}</td>
            </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    </div>

    <!-- COLUMNA DERECHA: Resumen de Totales (ocupando toda la altura) -->
    <div class="col" style="width: 40%;">
      <div class="card" style="height: 100%;">
      <div class="subtitle">RESUMEN DE TOTALES</div>
      <table class="totals">
        <tr>
          <td class="label">SUBTOTAL 15%:</td>
          <td class="value">\${{money totales.subtotal15}}</td>
        </tr>
        <tr>
          <td class="label">SUBTOTAL 0%:</td>
          <td class="value">\${{money totales.subtotal0}}</td>
        </tr>
        <tr>
          <td class="label">SUBTOTAL No objeto de IVA:</td>
          <td class="value">\${{money totales.subtotalNoObjeto}}</td>
        </tr>
        <tr>
          <td class="label">SUBTOTAL Exento de IVA:</td>
          <td class="value">\${{money totales.subtotalExento}}</td>
        </tr>
        <tr>
          <td class="label">SUBTOTAL SIN IMPUESTOS:</td>
          <td class="value">\${{money totales.subtotalSinImpuestos}}</td>
        </tr>
        <tr>
          <td class="label">TOTAL Descuentos:</td>
          <td class="value">\${{money totales.descuentos}}</td>
        </tr>
        <tr>
          <td class="label">ICE:</td>
          <td class="value">\${{money totales.ice}}</td>
        </tr>
        <tr>
          <td class="label">IVA 15%:</td>
          <td class="value">\${{money totales.iva15}}</td>
        </tr>
        <tr>
          <td class="label">IRBPNR:</td>
          <td class="value">\${{money totales.irbpnr}}</td>
        </tr>
        <tr>
          <td class="label">PROPINA:</td>
          <td class="value">\${{money totales.propina}}</td>
        </tr>
        <tr class="grand-total">
          <td class="label"><b>VALOR TOTAL:</b></td>
          <td class="value"><b>\${{money totales.importeTotal}}</b></td>
        </tr>
      </table>
    </div>
  </div>


</body>
</html>
`;

