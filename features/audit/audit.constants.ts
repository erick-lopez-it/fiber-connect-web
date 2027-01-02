export const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  CREATE: { label: "Creado", color: "bg-(--t-good-soft) text-(--t-good)" },
  UPDATE: { label: "Actualizado", color: "bg-(--t-card-3) text-(--t-text)" },
  DELETE: { label: "Eliminado", color: "bg-(--t-bad-soft) text-(--t-bad)" },
  READ: { label: "Consulta", color: "bg-(--t-card-2) text-(--t-muted)" },
  SECURITY: { label: "Seguridad", color: "bg-(--t-warn-soft) text-(--t-warn)" },
};

export const ENTITY_LABELS: Record<string, string> = {
  Auth: "Autenticación",
  RefreshToken: "Sesión",
  User: "Usuario",
  Product: "Producto",
  Service: "Servicio",
  Order: "Orden",
  Quote: "Presupuesto",
  Customer: "Cliente",
  WhatsAppTemplate: "Plantilla WhatsApp",
  CompanySettings: "Configuración",
  RolePermission: "Permisos de rol",
  ApiKey: "API Key",
  ContactMessage: "Contacto",
  WebhookEndpoint: "Webhook",
  Dataset: "Dataset",
  CustomField: "Campo personalizado",
  ImportBatch: "Importación",
};
