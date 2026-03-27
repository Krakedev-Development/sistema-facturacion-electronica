/**
 * Determina si un contribuyente está obligado a llevar contabilidad
 * basado en su RUC y tipo de contribuyente
 */
export function determinarObligadoContabilidad(ruc: string, contribuyenteRimpe?: string): "SI" | "NO" {
  
  // 1. Si es RIMPE, NO está obligado
  if (contribuyenteRimpe && contribuyenteRimpe.includes("RIMPE")) {
    return "NO";
  }
  
  // 2. Por formato del RUC
  // Persona Natural (RUC numérico de 13 dígitos)
  if (/^\d{13}$/.test(ruc)) {
    // Personas naturales con ingresos ≤ $300,000 NO están obligadas
    // Por defecto asumimos que SÍ están obligadas (más seguro)
    return "SI";
  }
  
  // Persona Jurídica (RUC que empieza con letras)
  if (/^[A-Z]{1,3}\d{9,10}$/.test(ruc)) {
    // Personas jurídicas casi siempre están obligadas
    return "SI";
  }
  
  // 3. Por defecto, más seguro asumir que SÍ está obligado
  return "SI";
}

/**
 * Determina el tipo de contribuyente basado en el RUC
 */
export function determinarTipoContribuyente(ruc: string): {
  tipo: "PERSONA_NATURAL" | "PERSONA_JURIDICA" | "DESCONOCIDO";
  obligadoContabilidad: "SI" | "NO";
} {
  
  // Persona Natural: RUC de 13 dígitos numéricos
  if (/^\d{13}$/.test(ruc)) {
    return {
      tipo: "PERSONA_NATURAL",
      obligadoContabilidad: "SI" // Por defecto, pero depende de ingresos
    };
  }
  
  // Persona Jurídica: RUC que empieza con letras
  if (/^[A-Z]{1,3}\d{9,10}$/.test(ruc)) {
    return {
      tipo: "PERSONA_JURIDICA",
      obligadoContabilidad: "SI"
    };
  }
  
  return {
    tipo: "DESCONOCIDO",
    obligadoContabilidad: "SI" // Por defecto más seguro
  };
}

/**
 * Ejemplos de uso:
 * 
 * RUC Persona Natural: 1234567890001
 * RUC Persona Jurídica: 1791234567001
 * RUC RIMPE: 1791234567001 (con contribuyenteRimpe = "CONTRIBUYENTE RÉGIMEN RIMPE")
 */

